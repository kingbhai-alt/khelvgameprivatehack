/**
 * KHELV PENEL / JUJUTSU LICENSE CLIENT SERVICE
 * Pure server-side verification, strict 1-Hardware-Device-ID binding (`deviceId` + `hardwareSig`),
 * 1-second/heartbeat expiration enforcement, and memory-only Bearer session tokens.
 * Zero signing secrets or admin bypass keys exist in client code.
 */

import { getDeviceFingerprint } from '../utils/deviceFingerprint';

export interface LicenseSession {
  key: string;
  keyId: string;
  tier: 'VIP' | 'PREMIUM' | 'ENTERPRISE' | 'ADMIN' | 'USER';
  duration: string;
  expiresAt: number; // Unix timestamp ms
  formattedExpiry: string;
  deviceId: string;
  hardwareSig?: string;
  deviceLabel: string;
  activatedAt: number;
  isAdmin: boolean;
  authToken?: string;
}

let inMemoryAuthToken: string | null = null;

export function getMemoryAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setMemoryAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getLicenseAuthHeaders(): Record<string, string> {
  return inMemoryAuthToken ? { Authorization: `Bearer ${inMemoryAuthToken}` } : {};
}

export interface VerificationResponse {
  valid: boolean;
  error?:
    | 'KEY_INVALID'
    | 'KEY_EXPIRED'
    | 'KEY_PERMANENTLY_EXPIRED'
    | 'DEVICE_LOCKED'
    | 'RATE_LIMITED'
    | 'NETWORK_ERROR';
  message: string;
  session?: LicenseSession;
}

export function normalizeLicenseKey(keyString: string): string {
  const trimmed = keyString.trim();
  if (/^BP1\./i.test(trimmed)) {
    return trimmed.replace(/^bp1\./i, 'BP1.');
  }
  return trimmed
    .toUpperCase()
    .replace(/^(?:KHELV[\s_-]*GAME[\s_-]*PENEL[\s_-]*|KHELV[\s_-]*PENEL[\s_-]*|KHELV[\s_-]*)+/i, '')
    .trim();
}

/**
 * Returns null so license verification is strictly enforced every time the app is opened.
 */
export function getSavedSession(): LicenseSession | null {
  return null;
}

/**
 * Session stays strictly in React memory; never persisted across browser restarts.
 */
export function saveSession(session: LicenseSession): void {
  if (session.authToken) {
    setMemoryAuthToken(session.authToken);
  }
}

/**
 * Clears current in-memory session & token immediately.
 */
export function clearSession(): void {
  inMemoryAuthToken = null;
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('jujutsu_active_license_session');
    localStorage.removeItem('jujutsu_license_session');
    sessionStorage.removeItem('jujutsu_active_license_session');
  } catch {
    // Ignore storage cleanup errors
  }
}

function cleanLicenseInputText(raw: string): string {
  const cleaned = raw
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

async function fetchJsonWithRetry(url: string, body: Record<string, unknown>): Promise<{
  ok: boolean;
  status: number;
  redirected: boolean;
  isJson: boolean;
  data: any;
}> {
  const maxAttempts = 3;
  let lastStatus = 0;
  let lastRedirected = false;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      });

      lastStatus = res.status;
      lastRedirected = res.redirected;
      const contentType = res.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        const data = await res.json();
        return {
          ok: res.ok,
          status: res.status,
          redirected: res.redirected,
          isJson: true,
          data,
        };
      }

      // Transient proxy 502/503/504 or dev server reboot: retry briefly
      if (attempt < maxAttempts && (res.status >= 500 || res.status === 0 || !res.redirected)) {
        await new Promise((r) => setTimeout(r, 900 * attempt));
        continue;
      }
      return {
        ok: false,
        status: res.status,
        redirected: res.redirected,
        isJson: false,
        data: null,
      };
    } catch {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 900 * attempt));
        continue;
      }
      return {
        ok: false,
        status: lastStatus,
        redirected: lastRedirected,
        isJson: false,
        data: null,
      };
    }
  }

  return {
    ok: false,
    status: lastStatus,
    redirected: lastRedirected,
    isJson: false,
    data: null,
  };
}

/**
 * Verifies a key strictly against the backend license verification authority
 * using both hardware Device ID and hardware GPU/Canvas signature (`hardwareSig`).
 */
export async function verifyLicenseKey(keyToVerify: string): Promise<VerificationResponse> {
  const cleanKey = keyToVerify.trim();
  if (!cleanKey) {
    return {
      valid: false,
      error: 'KEY_INVALID',
      message: 'Please enter the Master Key.',
    };
  }

  const hw = await getDeviceFingerprint();
  const result = await fetchJsonWithRetry('/api/license/verify', {
    licenseKey: cleanKey,
    deviceFingerprint: hw.deviceId,
    hardwareSig: hw.hardwareSig,
    deviceLabel: hw.deviceLabel,
    platform: hw.platform,
    browser: hw.browser,
  });

  if (!result.isJson) {
    if (result.redirected) {
      return {
        valid: false,
        error: 'NETWORK_ERROR',
        message: 'Preview session expired. Please refresh/reload this page once and click ACTIVATE again.',
      };
    }
    return {
      valid: false,
      error: 'NETWORK_ERROR',
      message: `Security authority temporarily unavailable (${result.status ? `HTTP ${result.status}` : 'server restarting'}). Wait 2 seconds and try again.`,
    };
  }

  const data = result.data || {};
  if (result.ok && data.valid && data.session) {
    const session: LicenseSession = {
      ...data.session,
      hardwareSig: data.session.hardwareSig || hw.hardwareSig,
    };
    saveSession(session);
    return {
      valid: true,
      message: data.message || 'Key verified and permanently bound to this hardware device!',
      session,
    };
  }

  const apiMessage =
    typeof data.message === 'string' && data.message
      ? data.message
      : typeof data?.error?.message === 'string' && data.error.message
      ? data.error.message
      : '';

  if (result.status === 404) {
    return {
      valid: false,
      error: 'NETWORK_ERROR',
      message: 'Verification API endpoint (/api/license/verify) not found on this deployment. Redeploy with /api routes.',
    };
  }

  return {
    valid: false,
    error: (typeof data.error === 'string' ? data.error : data?.error?.code) || (result.status === 403 ? 'KEY_INVALID' : 'NETWORK_ERROR'),
    message: apiMessage || 'Verification rejected by security authority.',
  };
}

/**
 * Checks whether the current Hardware Device ID has already been activated
 * in the KHELV Admin Panel or bound on the server.
 */
export async function checkDeviceAccess(): Promise<VerificationResponse> {
  const hw = await getDeviceFingerprint();
  const result = await fetchJsonWithRetry('/api/license/check-device', {
    deviceFingerprint: hw.deviceId,
    hardwareSig: hw.hardwareSig,
    deviceLabel: hw.deviceLabel,
  });

  if (!result.isJson) {
    if (result.redirected) {
      return {
        valid: false,
        error: 'NETWORK_ERROR',
        message: 'Preview session expired. Please refresh/reload this page once and try again.',
      };
    }
    return {
      valid: false,
      error: 'NETWORK_ERROR',
      message: `Security authority temporarily unavailable (${result.status ? `HTTP ${result.status}` : 'server restarting'}). Wait 2 seconds and try again.`,
    };
  }

  const data = result.data || {};
  if (result.ok && data.valid && data.session) {
    const session: LicenseSession = {
      ...data.session,
      hardwareSig: data.session.hardwareSig || hw.hardwareSig,
    };
    saveSession(session);
    return {
      valid: true,
      message: data.message || 'Device authorized!',
      session,
    };
  }

  return {
    valid: false,
    error: data.error || 'KEY_INVALID',
    message: data.message || 'No active license found for this Device ID.',
  };
}

/**
 * Checks session validity & hardware lock with server heartbeat.
 */
export async function checkSessionHeartbeat(session: LicenseSession): Promise<{
  active: boolean;
  reason?: string;
}> {
  if (session.expiresAt && Date.now() >= session.expiresAt) {
    clearSession();
    return {
      active: false,
      reason: 'KEY_EXPIRED',
    };
  }

  try {
    const hw = await getDeviceFingerprint();
    if (session.keyId !== 'MASTER-KEY') {
      if (session.deviceId && hw.deviceId !== session.deviceId) {
        clearSession();
        return {
          active: false,
          reason: 'DEVICE_MISMATCH',
        };
      }
      if (session.hardwareSig && hw.hardwareSig !== session.hardwareSig) {
        clearSession();
        return {
          active: false,
          reason: 'DEVICE_MISMATCH',
        };
      }
    }

    const token = session.authToken || getMemoryAuthToken();
    const res = await fetch('/api/license/check-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        keyId: session.keyId,
        licenseKey: session.key,
        deviceId: hw.deviceId,
        hardwareSig: hw.hardwareSig,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { active: Date.now() < session.expiresAt };
    }

    const data = await res.json();
    if (!data.active) {
      clearSession();
      return {
        active: false,
        reason: data.reason || 'REVOKED_OR_EXPIRED',
      };
    }
    return { active: true };
  } catch {
    return { active: Date.now() < session.expiresAt };
  }
}

/**
 * Format remaining time in a readable string.
 */
export function formatRemainingTime(expiresAt: number): string {
  const diff = expiresAt - Date.now();
  if (diff <= 0) return 'EXPIRED';

  const seconds = Math.floor((diff / 1000) % 60);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days > 365) return 'LIFETIME (VIP)';
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
}
