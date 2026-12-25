import crypto from 'crypto';

const verifyFailures = new Map<string, { count: number; resetAt: number }>();

function getMasterAccessKey(): string {
  return process.env.MASTER_ACCESS_KEY?.trim() || 'ajayking';
}

function getSessionSecret(): string {
  const envSecret = process.env.LICENSE_SIGNING_SECRET?.trim();
  if (envSecret) return envSecret;
  // Deterministic across stateless serverless instances without hardcoding a separate secret
  return crypto
    .createHmac('sha256', getMasterAccessKey())
    .update('black-panther-master-session-v1')
    .digest('hex');
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getClientIp(req: any): string {
  const fwd = String(req?.headers?.['x-forwarded-for'] || '');
  return (fwd.split(',')[0] || req?.socket?.remoteAddress || 'unknown').trim();
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = verifyFailures.get(ip);
  if (!entry) return false;
  if (now >= entry.resetAt) {
    verifyFailures.delete(ip);
    return false;
  }
  return entry.count >= 12;
}

function recordFailure(ip: string): void {
  const now = Date.now();
  const entry = verifyFailures.get(ip);
  if (!entry || now >= entry.resetAt) {
    verifyFailures.set(ip, { count: 1, resetAt: now + 5 * 60_000 });
  } else {
    entry.count += 1;
  }
}

async function readJsonBody(req: any): Promise<Record<string, any>> {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return await new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk: any) => {
      raw += String(chunk);
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sanitizeInput(val: unknown): string {
  return String(val || '')
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '')
    .trim()
    .slice(0, 128);
}

function issueSessionToken(payload: {
  keyId: string;
  deviceId: string;
  hardwareSig: string;
  isAdmin: boolean;
  expiresAt: number;
}): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('hex');
  return `${body}.${sig}`;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ valid: false, error: 'KEY_INVALID', message: 'Method not allowed.' });
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    return res.status(429).json({
      valid: false,
      error: 'RATE_LIMITED',
      message: 'Too many failed Master Key attempts. Wait 5 minutes and try again.',
    });
  }

  const body = await readJsonBody(req);
  const { licenseKey, deviceFingerprint, hardwareSig, deviceLabel } = body;

  if (!licenseKey || typeof licenseKey !== 'string' || !licenseKey.trim()) {
    return res.status(400).json({
      valid: false,
      error: 'KEY_INVALID',
      message: 'Master Key is required.',
    });
  }

  const candidate = licenseKey.trim();
  if (!timingSafeMatch(candidate, getMasterAccessKey())) {
    recordFailure(clientIp);
    return res.status(403).json({
      valid: false,
      error: 'KEY_INVALID',
      message: 'Invalid Master Key. Please enter the correct Master Key.',
    });
  }

  verifyFailures.delete(clientIp);
  const now = Date.now();
  const expiresAt = now + 3650 * 86400_000;
  const cleanDeviceId =
    typeof deviceFingerprint === 'string' && deviceFingerprint.trim()
      ? sanitizeInput(deviceFingerprint).toUpperCase()
      : 'MASTER-DEVICE';
  const cleanHwSig =
    typeof hardwareSig === 'string' && hardwareSig.trim()
      ? sanitizeInput(hardwareSig).toUpperCase()
      : '';

  const authToken = issueSessionToken({
    keyId: 'MASTER-KEY',
    deviceId: cleanDeviceId,
    hardwareSig: cleanHwSig,
    isAdmin: true,
    expiresAt,
  });

  return res.status(200).json({
    valid: true,
    message: 'Master Key accepted · Full access unlocked!',
    session: {
      key: 'MASTER-ACCESS',
      keyId: 'MASTER-KEY',
      tier: 'ADMIN',
      duration: 'MASTER · UNLIMITED',
      expiresAt,
      formattedExpiry: 'UNLIMITED',
      deviceId: cleanDeviceId,
      hardwareSig: cleanHwSig || undefined,
      deviceLabel: typeof deviceLabel === 'string' && deviceLabel.trim() ? deviceLabel.trim() : 'Authorized Device',
      activatedAt: now,
      isAdmin: true,
      authToken,
    },
  });
}
