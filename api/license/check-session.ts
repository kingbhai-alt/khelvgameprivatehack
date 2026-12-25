import crypto from 'crypto';

function getMasterAccessKey(): string {
  return process.env.MASTER_ACCESS_KEY?.trim() || 'ajayking';
}

function getSessionSecret(): string {
  const envSecret = process.env.LICENSE_SIGNING_SECRET?.trim();
  if (envSecret) return envSecret;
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

function verifyToken(token: string) {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expected = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('hex');
    if (!timingSafeMatch(sig, expected)) return null;
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    if (!parsed || typeof parsed.expiresAt !== 'number' || Date.now() >= parsed.expiresAt) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ active: false, reason: 'METHOD_NOT_ALLOWED' });
  }
  const authHeader = String(req?.headers?.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.keyId !== 'MASTER-KEY' || payload.isAdmin !== true) {
    return res.status(200).json({ active: false, reason: 'INVALID_SESSION_TOKEN' });
  }
  return res.status(200).json({ active: true, expiresAt: payload.expiresAt });
}
