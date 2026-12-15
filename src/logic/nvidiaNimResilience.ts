/**
 * NVIDIA NIM & Multi-Provider Circuit Breaker / Resilience Helpers
 * Pure, deterministic helpers that prevent retrying DEGRADED (HTTP 400)
 * or timed-out upstream models on every 30-second prediction cycle.
 */

export const NVIDIA_PREFERRED_MODELS = [
  'google/gemma-3-12b-it',
  'google/gemma-3-4b-it',
  'nvidia/nemotron-3.5-lightning-30b-a3b',
  'mistralai/mistral-large-4-1t-a52b',
  'moonshotai/kimi-k3.1-pro',
  'z-ai/glm-5.3-flash',
  'minimaxai/minimax-m3.1-flash',
  'nvidia/nemotron-3.5-bolt-e4b',
] as const;

export const NVIDIA_DEGRADED_COOLDOWN_MS = 30 * 60 * 1000; // 30m for HTTP 400 DEGRADED function
export const NVIDIA_TIMEOUT_COOLDOWN_MS = 10 * 60 * 1000; // 10m for aborted/timeout or 5xx
export const NVIDIA_AUTH_COOLDOWN_MS = 15 * 60 * 1000; // 15m provider cooldown on 401/402/403/429
export const NVIDIA_RETIRED_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24h for 404/410

export interface NvidiaFailureClassification {
  skipRemainingPayloads: boolean;
  retirePermanently: boolean;
  fatalProviderAuthOrQuota: boolean;
  cooldownMs: number;
  reasonTag: 'RETIRED' | 'DEGRADED' | 'AUTH_QUOTA' | 'TIMEOUT' | 'UPSTREAM_5XX' | 'BAD_PAYLOAD';
}

export function isNvidiaDegradedOrRetiredError(
  httpStatus: number | null | undefined,
  errorBodyOrMessage: string
): boolean {
  if (httpStatus === 404 || httpStatus === 410) {
    return true;
  }
  const lower = String(errorBodyOrMessage || '').toLowerCase();
  return (
    lower.includes('degraded') ||
    lower.includes('cannot be invoked') ||
    lower.includes('function id') ||
    lower.includes('no longer available') ||
    lower.includes('model not found') ||
    lower.includes('does not exist') ||
    lower.includes('retired')
  );
}

export function classifyNvidiaFailure(params: {
  httpStatus: number | null;
  errorMessage: string;
  isException?: boolean;
}): NvidiaFailureClassification {
  const { httpStatus, errorMessage, isException } = params;
  const lower = String(errorMessage || '').toLowerCase();

  if (httpStatus === 404 || httpStatus === 410) {
    return {
      skipRemainingPayloads: true,
      retirePermanently: true,
      fatalProviderAuthOrQuota: false,
      cooldownMs: NVIDIA_RETIRED_COOLDOWN_MS,
      reasonTag: 'RETIRED',
    };
  }

  if (
    httpStatus === 401 ||
    httpStatus === 402 ||
    httpStatus === 403 ||
    httpStatus === 429
  ) {
    return {
      skipRemainingPayloads: true,
      retirePermanently: false,
      fatalProviderAuthOrQuota: true,
      cooldownMs: NVIDIA_AUTH_COOLDOWN_MS,
      reasonTag: 'AUTH_QUOTA',
    };
  }

  if (isNvidiaDegradedOrRetiredError(httpStatus, errorMessage)) {
    return {
      skipRemainingPayloads: true,
      retirePermanently: false,
      fatalProviderAuthOrQuota: false,
      cooldownMs: NVIDIA_DEGRADED_COOLDOWN_MS,
      reasonTag: 'DEGRADED',
    };
  }

  if (
    isException ||
    httpStatus === null ||
    lower.includes('aborted') ||
    lower.includes('timeout') ||
    lower.includes('etimedout') ||
    lower.includes('econnreset')
  ) {
    return {
      skipRemainingPayloads: true,
      retirePermanently: false,
      fatalProviderAuthOrQuota: false,
      cooldownMs: NVIDIA_TIMEOUT_COOLDOWN_MS,
      reasonTag: 'TIMEOUT',
    };
  }

  if (httpStatus >= 500) {
    return {
      skipRemainingPayloads: true,
      retirePermanently: false,
      fatalProviderAuthOrQuota: false,
      cooldownMs: NVIDIA_TIMEOUT_COOLDOWN_MS,
      reasonTag: 'UPSTREAM_5XX',
    };
  }

  // Only genuine parameter incompatibilities (e.g. response_format unsupported on 400/422) may retry plain payload once
  return {
    skipRemainingPayloads: httpStatus !== 400 && httpStatus !== 422,
    retirePermanently: false,
    fatalProviderAuthOrQuota: false,
    cooldownMs: 0,
    reasonTag: 'BAD_PAYLOAD',
  };
}

export function selectActiveNvidiaCandidates(params: {
  envModel?: string;
  activeWorkingModel?: string | null;
  retiredModels: ReadonlySet<string>;
  cooldownUntilByModel: ReadonlyMap<string, number>;
  nowMs?: number;
}): string[] {
  const now = params.nowMs ?? Date.now();
  const ordered = Array.from(
    new Set([
      ...(params.envModel?.trim() ? [params.envModel.trim()] : []),
      ...(params.activeWorkingModel ? [params.activeWorkingModel] : []),
      ...NVIDIA_PREFERRED_MODELS,
    ])
  );

  return ordered.filter((model) => {
    if (params.retiredModels.has(model)) return false;
    const until = params.cooldownUntilByModel.get(model) || 0;
    return now >= until;
  });
}
