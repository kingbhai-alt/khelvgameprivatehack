import crypto from 'crypto';

export interface VerifiedKeyPayload {
  valid: boolean;
  tier?: 'VIP' | 'PREMIUM' | 'ENTERPRISE' | 'ADMIN' | 'USER';
  duration?: string;
  kid?: string;
  expiresAtMs?: number;
  hwTag?: string;
  deviceBound?: boolean;
  failureReason?: 'EMPTY' | 'BAD_FORMAT' | 'BAD_LENGTH' | 'DECRYPT_FAILED' | 'BAD_PAYLOAD';
}

const SUPPORTED_KEY_PREFIXES = new Set([
  'KHELVPENEL',
  'KHELV',
  'JUJUTSU',
  'KLP',
  'JJS',
  'KNOX',
  'DUCK',
]);

const ALLOWED_TIERS = new Set(['VIP', 'PREMIUM', 'ENTERPRISE', 'ADMIN', 'USER']);

const COMPACT_TIER_MAP: Record<string, VerifiedKeyPayload['tier']> = {
  V: 'VIP',
  P: 'PREMIUM',
  E: 'ENTERPRISE',
  A: 'ADMIN',
  U: 'USER',
};

const COMPACT_DURATION_MAP: Record<string, string> = {
  '1H': '1H',
  '1D': '1D',
  '7D': '7D',
  '30D': '30D',
  'LF': 'LIFETIME',
  'LIFETIME': 'LIFETIME',
};

export function sanitizeLicenseInput(raw: string): string {
  const cleaned = String(raw || '')
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '')
    .replace(/[‐‑‒–—―−]/g, '-')
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim();
  if (/^BP1\./i.test(cleaned)) {
    return cleaned.replace(/\s+/g, '').replace(/^bp1\./i, 'BP1.');
  }
  return cleaned;
}

export function isValidDeviceIdFormat(deviceId: string): boolean {
  const norm = sanitizeLicenseInput(deviceId).toUpperCase();
  return /^DEV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(norm);
}

function parseExpirySeconds(expRaw: string): number | null {
  if (!expRaw) return null;
  if (/^\d{13,14}$/.test(expRaw)) {
    const sec = Math.floor(Number(expRaw) / 1000);
    return sec >= 1_600_000_000 && sec <= 25_000_000_000 ? sec : null;
  }
  if (/^\d{10,11}$/.test(expRaw)) {
    const sec = Number(expRaw);
    return sec >= 1_600_000_000 && sec <= 25_000_000_000 ? sec : null;
  }
  if (/^[0-9A-F]{7,10}$/i.test(expRaw)) {
    const sec = parseInt(expRaw, 16);
    if (!Number.isNaN(sec) && sec >= 1_600_000_000 && sec <= 25_000_000_000) {
      return sec;
    }
  }
  if (/^[0-9A-Z]{5,9}$/i.test(expRaw)) {
    const sec = parseInt(expRaw, 36);
    if (!Number.isNaN(sec) && sec >= 1_600_000_000 && sec <= 25_000_000_000) {
      return sec;
    }
  }
  return null;
}

function parseCompactTierAndDuration(code: string): {
  tier: VerifiedKeyPayload['tier'];
  duration: string;
} | null {
  if (!code || code.length < 3 || code.length > 10) return null;
  const tierChar = code[0];
  const mappedTier = COMPACT_TIER_MAP[tierChar];
  if (!mappedTier) return null;
  const rawDur = code.slice(1);
  const mappedDur = COMPACT_DURATION_MAP[rawDur] || (/^\d+[HDM]$/.test(rawDur) ? rawDur : null);
  if (!mappedDur) return null;
  return { tier: mappedTier, duration: mappedDur };
}

export function doesHardwareTagMatch(cleanDeviceId: string, hwTag: string): boolean {
  const normDev = sanitizeLicenseInput(cleanDeviceId).toUpperCase();
  const normTag = sanitizeLicenseInput(hwTag).toUpperCase();
  if (!normDev || !normTag) return false;
  const shaHex = crypto.createHash('sha256').update(normDev).digest('hex').toUpperCase();
  if (shaHex.slice(0, normTag.length) === normTag) return true;
  const compactDev = normDev.replace(/^DEV-/, '').replace(/-/g, '');
  const compactTag = normTag.replace(/-/g, '');
  if (compactTag.length >= 6 && compactDev.startsWith(compactTag)) return true;
  return normDev === normTag;
}

/**
 * Generates a small, professional Device-ID-bound KLP license key (~21-28 chars):
 * Timed:    KLP-<T><DUR>-<EXP36>-<KID4>-<SIG8>  (e.g. KLP-V7D-S6Y4M0-4F9A-8C3E1D2A)
 * Lifetime: KLP-<T>LF-<KID4>-<SIG8>            (e.g. KLP-ALF-4F9A-8C3E1D2A)
 */
export function mintCompactDeviceBoundKey(params: {
  signingSecret: string;
  tier: 'VIP' | 'PREMIUM' | 'ENTERPRISE' | 'ADMIN' | 'USER';
  duration: '1H' | '1D' | '7D' | '30D' | 'LIFETIME';
  targetDeviceId: string;
  kid4?: string;
  nowMs?: number;
}): {
  licenseKey: string;
  keyId: string;
  expiresAtMs: number;
} {
  const normDev = sanitizeLicenseInput(params.targetDeviceId).toUpperCase();
  if (!isValidDeviceIdFormat(normDev)) {
    throw new Error('Invalid Device ID format. Expected DEV-XXXX-XXXX-XXXX-XXXX.');
  }
  const tierCode =
    params.tier === 'ADMIN'
      ? 'A'
      : params.tier === 'ENTERPRISE'
      ? 'E'
      : params.tier === 'PREMIUM'
      ? 'P'
      : params.tier === 'USER'
      ? 'U'
      : 'V';
  const durCode = params.duration === 'LIFETIME' ? 'LF' : params.duration;
  const td = `${tierCode}${durCode}`;
  const kid4 = (params.kid4 || crypto.randomBytes(2).toString('hex')).toUpperCase().slice(0, 4);
  const nowSec = Math.floor((params.nowMs ?? Date.now()) / 1000);

  if (params.duration === 'LIFETIME') {
    const expSec = nowSec + 100 * 365 * 86400;
    const sig8 = crypto
      .createHmac('sha256', params.signingSecret)
      .update(`KLP:${td}:${kid4}:${normDev}`)
      .digest('hex')
      .slice(0, 8)
      .toUpperCase();
    return {
      licenseKey: `KLP-${td}-${kid4}-${sig8}`,
      keyId: `KLP-${kid4}`,
      expiresAtMs: expSec * 1000,
    };
  }

  const durSeconds =
    params.duration === '1H'
      ? 3600
      : params.duration === '1D'
      ? 86400
      : params.duration === '30D'
      ? 30 * 86400
      : 7 * 86400;
  const expSec = nowSec + durSeconds;
  const exp36 = expSec.toString(36).toUpperCase();
  const sig8 = crypto
    .createHmac('sha256', params.signingSecret)
    .update(`KLP:${td}:${exp36}:${kid4}:${normDev}`)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();

  return {
    licenseKey: `KLP-${td}-${exp36}-${kid4}-${sig8}`,
    keyId: `KLP-${kid4}`,
    expiresAtMs: expSec * 1000,
  };
}

export function verifySignedLicenseKey(
  keyString: string,
  signingSecret: string,
  targetDeviceId?: string
): VerifiedKeyPayload {
  const cleanInput = sanitizeLicenseInput(keyString);
  if (!cleanInput || !signingSecret) return { valid: false };

  const normDevice = targetDeviceId
    ? sanitizeLicenseInput(targetDeviceId).toUpperCase()
    : '';
  const deviceHwTag8 = normDevice
    ? crypto.createHash('sha256').update(normDevice).digest('hex').slice(0, 8).toUpperCase()
    : '';
  const deviceHwTag6 = deviceHwTag8.slice(0, 6);

  const upperRaw = cleanInput
    .toUpperCase()
    .replace(/^KHELV[\s_-]*(?:GAME[\s_-]*)?PENEL(?=[-\s])/, 'KHELVPENEL')
    .replace(/\s+/g, '');

  let parts = upperRaw.split('-').filter(Boolean);
  if (parts.length === 7 && parts[0] === 'KHELVPENEL' && parts[1] === 'JUJUTSU') {
    parts = parts.slice(1);
  }

  const prefix = parts[0];
  if (!prefix || !SUPPORTED_KEY_PREFIXES.has(prefix)) {
    return { valid: false };
  }

  // -------------------------------------------------------------------------
  // FORMAT A: Compact Small & Professional Device-Verified Key Formats:
  //   1) Timed:    KLP-<TD>-<EXP36>-<KID4>-<SIG8>    (5 parts, e.g. KLP-V7D-S6Y4M0-4F9A-8C3E1D2A)
  //   2) Lifetime: KLP-<T>LF-<KID4>-<SIG8>           (4 parts, e.g. KLP-ALF-4F9A-8C3E1D2A)
  // -------------------------------------------------------------------------
  if (parts.length === 4 || parts.length === 5) {
    const compactMeta = parseCompactTierAndDuration(parts[1]);
    if (compactMeta) {
      const isCompactLifetime =
        parts.length === 4 &&
        (compactMeta.duration === 'LIFETIME' || parts[1].endsWith('LF'));
      const tdCode = parts[1];
      const kid = isCompactLifetime ? parts[2] : parts[3];
      const expRaw = isCompactLifetime ? '' : parts[2];
      const sig = isCompactLifetime ? parts[3] : parts[4];

      if (/^[0-9A-F]{8,64}$/.test(sig)) {
        const parsedExpSec = isCompactLifetime
          ? Math.floor(Date.now() / 1000) + 100 * 365 * 86400
          : parseExpirySeconds(expRaw);
        if (parsedExpSec) {
          const compactPayloads: Array<{ payload: string; deviceBound: boolean }> = [];
          const pfxList = Array.from(new Set([prefix, 'KLP']));
          const expList = isCompactLifetime
            ? ['LF', 'LIFETIME']
            : Array.from(
                new Set([
                  expRaw,
                  expRaw.toLowerCase(),
                  String(parsedExpSec),
                  parsedExpSec.toString(36).toUpperCase(),
                  parsedExpSec.toString(36).toLowerCase(),
                ])
              );

          if (normDevice) {
            for (const pfx of pfxList) {
              if (isCompactLifetime) {
                compactPayloads.push({ payload: `${pfx}-${tdCode}-${kid}|${normDevice}`, deviceBound: true });
                compactPayloads.push({ payload: `${pfx}:${tdCode}:${kid}|${normDevice}`, deviceBound: true });
                compactPayloads.push({ payload: `${pfx}:${tdCode}:${kid}:${normDevice}`, deviceBound: true });
                compactPayloads.push({ payload: `${pfx}-${tdCode}-${kid}-${normDevice}`, deviceBound: true });
                compactPayloads.push({ payload: `${pfx}:${tdCode}:LIFETIME:${kid}:${normDevice}`, deviceBound: true });
                if (deviceHwTag8) {
                  compactPayloads.push({ payload: `${pfx}-${tdCode}-${kid}|${deviceHwTag8}`, deviceBound: true });
                  compactPayloads.push({ payload: `${pfx}-${tdCode}-${kid}|${deviceHwTag6}`, deviceBound: true });
                  compactPayloads.push({ payload: `${pfx}:${tdCode}:${kid}:${deviceHwTag8}`, deviceBound: true });
                  compactPayloads.push({ payload: `${pfx}:${tdCode}:${kid}:${deviceHwTag6}`, deviceBound: true });
                }
              } else {
                for (const ev of expList) {
                  compactPayloads.push({ payload: `${pfx}-${tdCode}-${ev}-${kid}|${normDevice}`, deviceBound: true });
                  compactPayloads.push({ payload: `${pfx}:${tdCode}:${ev}:${kid}|${normDevice}`, deviceBound: true });
                  compactPayloads.push({ payload: `${pfx}:${tdCode}:${ev}:${kid}:${normDevice}`, deviceBound: true });
                  compactPayloads.push({ payload: `${pfx}-${tdCode}-${ev}-${kid}-${normDevice}`, deviceBound: true });
                  if (deviceHwTag8) {
                    compactPayloads.push({ payload: `${pfx}-${tdCode}-${ev}-${kid}|${deviceHwTag8}`, deviceBound: true });
                    compactPayloads.push({ payload: `${pfx}-${tdCode}-${ev}-${kid}|${deviceHwTag6}`, deviceBound: true });
                    compactPayloads.push({ payload: `${pfx}:${tdCode}:${ev}:${kid}:${deviceHwTag8}`, deviceBound: true });
                    compactPayloads.push({ payload: `${pfx}:${tdCode}:${ev}:${kid}:${deviceHwTag6}`, deviceBound: true });
                  }
                }
              }
            }
          }

          // Also support compact Admin-Panel-only payloads without device suffix if issued before hardware binding
          for (const pfx of pfxList) {
            if (isCompactLifetime) {
              compactPayloads.push({ payload: `${pfx}:${tdCode}:${kid}`, deviceBound: false });
              compactPayloads.push({ payload: `${pfx}-${tdCode}-${kid}`, deviceBound: false });
            } else {
              for (const ev of expList) {
                compactPayloads.push({ payload: `${pfx}:${tdCode}:${ev}:${kid}`, deviceBound: false });
                compactPayloads.push({ payload: `${pfx}-${tdCode}-${ev}-${kid}`, deviceBound: false });
              }
            }
          }

          for (const candidate of compactPayloads) {
            const expectedFull = crypto
              .createHmac('sha256', signingSecret)
              .update(candidate.payload)
              .digest('hex')
              .toUpperCase();
            const expectedSlice = expectedFull.slice(0, sig.length);
            if (
              expectedSlice.length === sig.length &&
              crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expectedSlice, 'utf8'))
            ) {
              return {
                valid: true,
                tier: compactMeta.tier,
                duration: compactMeta.duration,
                kid: `${prefix === 'JUJUTSU' ? 'JJS' : 'KLP'}-${kid}`,
                expiresAtMs: parsedExpSec * 1000,
                hwTag: candidate.deviceBound ? deviceHwTag8 || normDevice : undefined,
                deviceBound: candidate.deviceBound,
              };
            }
          }
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // FORMAT B: Standard 4 / 5 / 6 / 7-Part KHELV / JUJUTSU / KLP Signed Keys
  // -------------------------------------------------------------------------
  let tier = 'VIP';
  let duration = '7D';
  let kid = '';
  let expRaw = '';
  let hwTag: string | undefined;
  let sig = '';
  let isLifetimeNoExp = false;

  if (parts.length === 6) {
    tier = parts[1];
    duration = parts[2];
    kid = parts[3];
    expRaw = parts[4];
    sig = parts[5];
  } else if (parts.length === 7) {
    tier = parts[1];
    duration = parts[2];
    kid = parts[3];
    expRaw = parts[4];
    hwTag = parts[5];
    sig = parts[6];
  } else if (parts.length === 5) {
    sig = parts[4];
    if (ALLOWED_TIERS.has(parts[1])) {
      tier = parts[1];
      duration = parts[2];
      kid = parts[2];
      expRaw = parts[3];
      if (parts[2] === 'LIFETIME') {
        isLifetimeNoExp = true;
      }
    } else {
      tier = 'VIP';
      duration = parts[1];
      kid = parts[2];
      expRaw = parts[3];
    }
  } else if (parts.length === 4) {
    kid = parts[1];
    expRaw = parts[2];
    sig = parts[3];
  } else {
    return { valid: false };
  }

  if (!/^[0-9A-F]{8,64}$/.test(sig)) {
    return { valid: false };
  }

  const parsedExpSec = parseExpirySeconds(expRaw);
  const lifetimeExpSec = Math.floor(Date.now() / 1000) + 100 * 365 * 86400;
  const expSec = parsedExpSec ?? (isLifetimeNoExp ? lifetimeExpSec : null);
  if (!expSec) {
    return { valid: false };
  }

  const normalizedTier = (ALLOWED_TIERS.has(tier) ? tier : 'VIP') as VerifiedKeyPayload['tier'];
  const expMs = expSec * 1000;
  const expVariants = Array.from(
    new Set([
      ...(isLifetimeNoExp ? ['LIFETIME', String(lifetimeExpSec)] : []),
      ...(parsedExpSec
        ? [
            String(parsedExpSec),
            String(parsedExpSec * 1000),
            expRaw,
            expRaw.toLowerCase(),
            parsedExpSec.toString(16).toUpperCase(),
            parsedExpSec.toString(16).toLowerCase(),
          ]
        : []),
    ])
  );
  const kidVariants = Array.from(
    new Set(
      [
        kid,
        kid.toLowerCase(),
        ...(parts.length === 5 && isLifetimeNoExp ? [parts[3], parts[3].toLowerCase()] : []),
      ].filter(Boolean)
    )
  );
  const prefixVariants = Array.from(
    new Set([prefix, 'KLP', 'JJS', 'KHELV', 'KHELVPENEL', 'KHELV-PENEL', 'KNOX'])
  );

  const payloads: Array<{ payload: string; deviceBound: boolean }> = [];
  if (hwTag) {
    for (const pfx of prefixVariants) {
      for (const k of kidVariants) {
        for (const ev of expVariants) {
          payloads.push({ payload: `${pfx}:${tier}:${duration}:${k}:${ev}:${hwTag}`, deviceBound: true });
          payloads.push({ payload: `${pfx}-${tier}-${duration}-${k}-${ev}-${hwTag}`, deviceBound: true });
        }
      }
    }
  } else {
    for (const pfx of prefixVariants) {
      for (const k of kidVariants) {
        if (normDevice) {
          if (isLifetimeNoExp) {
            payloads.push({ payload: `${pfx}:${tier}:${duration}:${k}:${normDevice}`, deviceBound: true });
          }
          for (const ev of expVariants) {
            payloads.push({ payload: `${pfx}:${tier}:${duration}:${k}:${ev}:${normDevice}`, deviceBound: true });
            payloads.push({ payload: `${pfx}-${tier}-${duration}-${k}-${ev}-${normDevice}`, deviceBound: true });
          }
        }
        if (isLifetimeNoExp) {
          payloads.push({ payload: `${pfx}:${tier}:${duration}:${k}`, deviceBound: false });
          payloads.push({ payload: `${pfx}-${tier}-${duration}-${k}`, deviceBound: false });
        }
        for (const ev of expVariants) {
          payloads.push({ payload: `${pfx}:${tier}:${duration}:${k}:${ev}`, deviceBound: false });
          payloads.push({ payload: `${pfx}-${tier}-${duration}-${k}-${ev}`, deviceBound: false });
          payloads.push({ payload: `${pfx}|${tier}|${duration}|${k}|${ev}`, deviceBound: false });
          payloads.push({ payload: `${pfx}:${duration}:${k}:${ev}`, deviceBound: false });
          payloads.push({ payload: `${pfx}:${k}:${ev}`, deviceBound: false });
        }
      }
    }
    for (const ev of expVariants) {
      for (const k of kidVariants) {
        payloads.push({ payload: `${tier}:${duration}:${k}:${ev}`, deviceBound: false });
        payloads.push({ payload: `${k}:${ev}`, deviceBound: false });
      }
    }
  }

  let matchedItem: { payload: string; deviceBound: boolean } | null = null;
  for (const item of payloads) {
    const expectedFull = crypto
      .createHmac('sha256', signingSecret)
      .update(item.payload)
      .digest('hex')
      .toUpperCase();
    const expectedSlice = expectedFull.slice(0, sig.length);
    if (
      expectedSlice.length === sig.length &&
      crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expectedSlice, 'utf8'))
    ) {
      matchedItem = item;
      break;
    }
  }

  if (!matchedItem) {
    return { valid: false };
  }

  const finalExpMs = isLifetimeNoExp ? lifetimeExpSec * 1000 : expMs;
  const finalKid = parts.length === 5 && isLifetimeNoExp ? parts[3] : kid;

  return {
    valid: true,
    tier: normalizedTier,
    duration,
    kid: `${prefix === 'JUJUTSU' ? 'JJS' : 'KLP'}-${finalKid}`,
    expiresAtMs: finalExpMs,
    hwTag: hwTag || (matchedItem.deviceBound ? deviceHwTag8 || normDevice : undefined),
    deviceBound: matchedItem.deviceBound,
  };
}

/**
 * Deterministic SHA-256 digest of a normalized license key for permanent burn-list storage
 * (prevents storing plaintext expired/revoked keys inside the burn registry).
 */
export function hashLicenseKeyForBurnList(keyString: string): string {
  const norm = sanitizeLicenseInput(keyString)
    .replace(/^(?:KHELV[\s_-]*(?:GAME[\s_-]*)?PENEL[\s_-]*|KHELV[\s_-]*|JUJUTSU[\s_-]*)+/i, '')
    .trim();
  const isEncryptedBp = norm.startsWith('BP1.') || norm.toUpperCase().startsWith('BP1.');
  const canonical = isEncryptedBp ? norm.replace(/^bp1\./i, 'BP1.') : norm.toUpperCase();
  return crypto.createHash('sha256').update(`BP-BURN:${canonical}`).digest('hex');
}

function deriveAesKey(signingSecret: string): Buffer {
  return crypto
    .createHash('sha256')
    .update(`${signingSecret}:BLACK_PANTHER_AES256GCM_V1`)
    .digest();
}

export function getDurationMs(duration: '1H' | '6H' | '12H' | '1D' | '7D' | '30D' | 'LIFETIME'): number {
  switch (duration) {
    case '1H':
      return 3600 * 1000;
    case '6H':
      return 6 * 3600 * 1000;
    case '12H':
      return 12 * 3600 * 1000;
    case '1D':
      return 86400 * 1000;
    case '7D':
      return 7 * 86400 * 1000;
    case '30D':
      return 30 * 86400 * 1000;
    case 'LIFETIME':
      return 100 * 365 * 86400 * 1000;
  }
}

/**
 * Mints a genuinely encrypted AES-256-GCM license token:
 *   BP1.<iv_b64url>.<ciphertext_b64url>.<tag_b64url>
 * Payload is opaque (tier, duration, expiry, and optional target device ID are all encrypted & authenticated).
 */
export function mintEncryptedLicenseKey(params: {
  signingSecret: string;
  tier: 'VIP' | 'PREMIUM' | 'ENTERPRISE' | 'ADMIN' | 'USER';
  duration: '1H' | '6H' | '12H' | '1D' | '7D' | '30D' | 'LIFETIME';
  targetDeviceId?: string | null;
  kid?: string;
  nowMs?: number;
}): {
  licenseKey: string;
  keyId: string;
  expiresAtMs: number;
} {
  const nowMs = params.nowMs ?? Date.now();
  const expiresAtMs = nowMs + getDurationMs(params.duration);
  const rawKid = (params.kid || crypto.randomBytes(4).toString('hex')).toUpperCase().slice(0, 8);
  const keyId = rawKid.startsWith('BPK-') ? rawKid : `BPK-${rawKid}`;

  let cleanTargetDev: string | null = null;
  if (params.targetDeviceId && params.targetDeviceId.trim()) {
    const normDev = sanitizeLicenseInput(params.targetDeviceId).toUpperCase();
    if (!isValidDeviceIdFormat(normDev)) {
      throw new Error('Invalid Device ID format. Expected DEV-XXXX-XXXX-XXXX-XXXX.');
    }
    cleanTargetDev = normDev;
  }

  const payload = JSON.stringify({
    v: 1,
    k: keyId,
    t: params.tier,
    d: params.duration,
    e: expiresAtMs,
    dev: cleanTargetDev,
    b: cleanTargetDev ? 1 : 0,
  });

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveAesKey(params.signingSecret), iv);
  const ciphertext = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    licenseKey: `BP1.${iv.toString('base64url')}.${ciphertext.toString('base64url')}.${tag.toString('base64url')}`,
    keyId,
    expiresAtMs,
  };
}

/**
 * Decrypts and authenticates a BP1.<iv>.<ciphertext>.<tag> AES-256-GCM key.
 */
export function verifyEncryptedLicenseKey(
  keyString: string,
  signingSecret: string,
  targetDeviceId?: string
): VerifiedKeyPayload {
  const clean = sanitizeLicenseInput(keyString);
  if (!clean || !signingSecret) return { valid: false, failureReason: 'EMPTY' };
  if (!/^BP1\./i.test(clean)) return { valid: false, failureReason: 'BAD_FORMAT' };

  const parts = clean.split('.');
  if (parts.length !== 4) return { valid: false, failureReason: 'BAD_FORMAT' };

  try {
    const iv = Buffer.from(parts[1], 'base64url');
    const ciphertext = Buffer.from(parts[2], 'base64url');
    const tag = Buffer.from(parts[3], 'base64url');
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
      return { valid: false, failureReason: 'BAD_LENGTH' };
    }

    const decipher = crypto.createDecipheriv('aes-256-gcm', deriveAesKey(signingSecret), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted) as {
      v?: number;
      k?: string;
      t?: string;
      d?: string;
      e?: number;
      dev?: string | null;
      b?: number;
    };

    if (!parsed || parsed.v !== 1 || !parsed.k || typeof parsed.e !== 'number') {
      return { valid: false, failureReason: 'BAD_PAYLOAD' };
    }

    const normalizedExpMs = parsed.e < 10_000_000_000 ? parsed.e * 1000 : parsed.e;

    const normTier = (
      parsed.t && ALLOWED_TIERS.has(parsed.t.toUpperCase()) ? parsed.t.toUpperCase() : 'VIP'
    ) as VerifiedKeyPayload['tier'];
    const normDev = targetDeviceId ? sanitizeLicenseInput(targetDeviceId).toUpperCase() : '';
    const prelockedDev =
      parsed.dev && typeof parsed.dev === 'string' && parsed.dev.trim()
        ? sanitizeLicenseInput(parsed.dev).toUpperCase()
        : null;

    // If pre-locked to a specific device, compute hwTag so caller enforces strict mismatch error
    const hwTag = prelockedDev
      ? crypto.createHash('sha256').update(prelockedDev).digest('hex').slice(0, 8).toUpperCase()
      : undefined;

    if (prelockedDev && normDev && prelockedDev !== normDev) {
      return {
        valid: true,
        tier: normTier,
        duration: parsed.d || '7D',
        kid: parsed.k.toUpperCase(),
        expiresAtMs: normalizedExpMs,
        hwTag,
        deviceBound: true,
      };
    }

    return {
      valid: true,
      tier: normTier,
      duration: parsed.d || '7D',
      kid: parsed.k.toUpperCase(),
      expiresAtMs: normalizedExpMs,
      hwTag,
      deviceBound: Boolean(prelockedDev || parsed.b === 1),
    };
  } catch {
    return { valid: false, failureReason: 'DECRYPT_FAILED' };
  }
}

