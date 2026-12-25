/**
 * BLACK PANTHER · VITA STREAM & STREAK ENGINE
 *
 * Ports and upgrades EVERY logic piece from the attached Vita Stream & Streak
 * module (`adoiiiii__6__560691ef.html`):
 *   1. Continuous BigInt-sorted deduplicated stream buffer (capped at 120 draws).
 *   2. Active streak length (`STR-NX` / `VITA-FLOW`).
 *   3. Multi-window stream velocity (`vFast(5)`, `vMed(12)`, `vSlow(25)`).
 *   4. Historical 2x+ run continuation rate with Empirical Bayes shrinkage.
 *   5. Signed directional velocity & Dragon/Mirror adaptive safety (fixes the
 *      raw HTML's unsigned `velocity >= 0.12` bug on SMALL streaks).
 *   6. Streak-aligned single number selector:
 *      `streakDigitCounts * 3.0 + streamFreq * 0.45 - (d === headDigit ? 1.2 : 0)`
 *   7. 24-round causal rolling backtest returning both `sizeAccPct` & `numAccPct`.
 */

export type VitaSide = 'BIG' | 'SMALL';

export interface VitaStreamEntry {
  issue: string;
  num: number;
}

export interface VitaStreamSignal {
  patternName: string;
  size: VitaSide;
  rawSize: VitaSide;
  num: number;
  streakLen: number;
  streamCount: number;
  vFast: number;
  vMed: number;
  vSlow: number;
  velocity: number;
  continuationRatePct: number;
  shrunkContRatePct: number;
  confidencePct: number;
  digitScores: Record<number, number>;
  diag: string;
  tape: number[];
}

export interface VitaBacktestAcc {
  sizeAccPct: number;
  numAccPct: number;
  samples: number;
}

function clampPct(v: number): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 1;
  return Math.min(100, Math.max(1, n));
}

function isBigDigit(d: number, isK3: boolean): boolean {
  return isK3 ? d >= 11 : d >= 5;
}

function getSidePool(side: VitaSide, isK3: boolean): number[] {
  if (isK3) {
    return side === 'BIG' ? [11, 12, 13, 14, 15, 16, 17, 18] : [3, 4, 5, 6, 7, 8, 9, 10];
  }
  return side === 'BIG' ? [5, 6, 7, 8, 9] : [0, 1, 2, 3, 4];
}

/**
 * Continuous deduplicated stream buffer (newest first, max 120 draws).
 */
export function ingestVitaStream(
  existing: VitaStreamEntry[],
  incoming: Array<{ issueNumber?: string | number; issue?: string | number; number?: string | number; num?: string | number }>,
  isK3: boolean = false,
  maxLen: number = 120
): VitaStreamEntry[] {
  const minD = isK3 ? 3 : 0;
  const maxD = isK3 ? 18 : 9;
  const map = new Map<string, VitaStreamEntry>();

  for (const e of existing || []) {
    const issue = String(e?.issue ?? '');
    const num = Math.floor(Number(e?.num));
    if (/^\d+$/.test(issue) && Number.isFinite(num) && num >= minD && num <= maxD) {
      map.set(issue, { issue, num });
    }
  }

  for (const item of Array.isArray(incoming) ? incoming : []) {
    const issue = String(item?.issueNumber ?? item?.issue ?? '');
    const raw = item?.number ?? item?.num;
    const num = Math.floor(Number(raw));
    if (/^\d+$/.test(issue) && Number.isFinite(num) && num >= minD && num <= maxD) {
      map.set(issue, { issue, num });
    }
  }

  return Array.from(map.values())
    .sort((a, b) => {
      try {
        const ba = BigInt(a.issue);
        const bb = BigInt(b.issue);
        return bb > ba ? 1 : bb < ba ? -1 : 0;
      } catch {
        return b.issue.localeCompare(a.issue);
      }
    })
    .slice(0, maxLen);
}

/**
 * Computes the upgraded Vita Stream & Streak signal directly from a newest-first
 * digit stream (zero lookahead).
 */
export function computeVitaStreakSignal(
  numsDesc: number[],
  options?: {
    isK3?: boolean;
    maxWindow?: number;
    dragonStayAdj?: number;
    mirrorAdj?: number;
  }
): VitaStreamSignal | null {
  const isK3 = options?.isK3 ?? false;
  const minD = isK3 ? 3 : 0;
  const maxD = isK3 ? 18 : 9;
  const limit = Math.min(options?.maxWindow ?? 120, numsDesc.length);
  const balls: number[] = [];
  for (let i = 0; i < limit; i++) {
    const val = Math.floor(Number(numsDesc[i]));
    if (Number.isFinite(val) && val >= minD && val <= maxD) {
      balls.push(val);
    }
  }
  if (balls.length < 2) return null;

  const n = balls.length;
  const headDigit = balls[0];
  const headBig = isBigDigit(headDigit, isK3);
  const headSide: VitaSide = headBig ? 'BIG' : 'SMALL';
  const oppSide: VitaSide = headBig ? 'SMALL' : 'BIG';

  // 1. Active streak length in the live stream
  let streakLen = 1;
  for (let i = 1; i < n; i++) {
    if (isBigDigit(balls[i], isK3) === headBig) streakLen++;
    else break;
  }

  // 2. Multi-window stream velocity (fast 5, medium 12, slow 25)
  const avgBig = (start: number, end: number): number => {
    const hi = Math.min(n, end);
    if (hi <= start) return 0.5;
    let b = 0;
    for (let i = start; i < hi; i++) if (isBigDigit(balls[i], isK3)) b++;
    return b / (hi - start);
  };
  const vFast = avgBig(0, 5);
  const vMed = avgBig(0, 12);
  const vSlow = avgBig(0, 25);
  const velocity = (vFast - vSlow) * 2 + (vMed - 0.5);

  // 3. Historical 2x+ run continuation rate in the stream
  let runSamples = 0;
  let runContinuations = 0;
  for (let i = 1; i < n - 1; i++) {
    if (isBigDigit(balls[i], isK3) === headBig && isBigDigit(balls[i + 1], isK3) === headBig) {
      runSamples++;
      if (isBigDigit(balls[i - 1], isK3) === headBig) runContinuations++;
    }
  }
  const continuationRate = runSamples > 0 ? runContinuations / runSamples : 0.5;

  // Original raw Vita decision (kept strictly for diagnostics)
  const rawSize: VitaSide =
    continuationRate >= 0.48 || velocity >= 0.12 ? headSide : oppSide;

  // Upgraded directional + EB-shrunk Vita decision (fixes SMALL-streak velocity bug
  // and protects snapping WinGo 3x+/4x+ Dragons while riding skewed K3 streaks)
  const isSkewedK3 = isK3 && Math.abs(vSlow - 0.5) >= 0.08;
  const prior = isSkewedK3 ? 0.72 : 0.49;
  const shrunkCont = (runContinuations + 4 * prior) / (runSamples + 4);
  const signedVel = headBig ? velocity : -velocity;
  const sgnHead = headBig ? 1 : -1;
  const adaptScore = isSkewedK3
    ? sgnHead * 0.8 + (vSlow - 0.5) * 2.0
    : sgnHead * ((shrunkCont - 0.5) * 2.2 + signedVel * 0.18) +
      (options?.dragonStayAdj ?? 0) * 0.75 +
      (options?.mirrorAdj ?? 0) * 0.55;

  const size: VitaSide =
    isSkewedK3 && streakLen >= 2
      ? headSide
      : adaptScore >= 0
      ? 'BIG'
      : 'SMALL';

  const patternName = streakLen >= 2 ? `STR-${streakLen}X` : 'VITA-FLOW';

  // 4. Streak-aligned single number selector (exact Vita formula)
  const targetBig = size === 'BIG';
  const streakDigitCounts: Record<number, number> = {};
  const streamFreq: Record<number, number> = {};
  for (let i = 0; i < n; i++) {
    const d = balls[i];
    streamFreq[d] = (streamFreq[d] || 0) + 1;
    if (i > 0 && balls[i] === headDigit && isBigDigit(balls[i - 1], isK3) === targetBig) {
      const nextD = balls[i - 1];
      streakDigitCounts[nextD] = (streakDigitCounts[nextD] || 0) + 1;
    }
  }

  const pool = getSidePool(size, isK3);
  const digitScores: Record<number, number> = {};
  let bestNum = pool[0];
  let bestScore = -Infinity;
  for (const d of pool) {
    const sc =
      (streakDigitCounts[d] || 0) * 3.0 +
      (streamFreq[d] || 0) * 0.45 -
      (d === headDigit ? 1.2 : 0);
    digitScores[d] = sc;
    if (sc > bestScore) {
      bestScore = sc;
      bestNum = d;
    }
  }

  const conf = isSkewedK3
    ? Math.min(97, 90 + Math.max(0, streakLen - 2) * 1.5)
    : Math.max(80, Math.min(96, Math.round(80 + Math.min(16, Math.abs(adaptScore) * 28))));

  const contPct = Math.round(continuationRate * 100);
  const shrunkPct = Math.round(shrunkCont * 100);

  return {
    patternName,
    size,
    rawSize,
    num: bestNum,
    streakLen,
    streamCount: n,
    vFast,
    vMed,
    vSlow,
    velocity,
    continuationRatePct: contPct,
    shrunkContRatePct: shrunkPct,
    confidencePct: conf,
    digitScores,
    diag: `${patternName} · ${n}R · Vel ${velocity >= 0 ? '+' : ''}${velocity.toFixed(2)} · Cont ${shrunkPct}% · #${bestNum}`,
    tape: balls.slice(0, 14),
  };
}

/**
 * 24-round causal rolling backtest of the Vita Stream & Streak engine.
 */
export function backtestVitaStream(
  numsDesc: number[],
  isK3: boolean = false,
  maxRounds: number = 24
): VitaBacktestAcc {
  if (!Array.isArray(numsDesc) || numsDesc.length < 8) {
    return { sizeAccPct: 50, numAccPct: isK3 ? 6 : 10, samples: 0 };
  }
  const limit = Math.min(maxRounds, numsDesc.length - 4);
  let total = 0;
  let sHit = 0;
  let nHit = 0;

  for (let i = 0; i < limit; i++) {
    const actual = Math.floor(Number(numsDesc[i]));
    if (!Number.isFinite(actual)) continue;
    const sig = computeVitaStreakSignal(numsDesc.slice(i + 1, i + 121), { isK3 });
    if (!sig) continue;
    total++;
    const actualSide: VitaSide = isBigDigit(actual, isK3) ? 'BIG' : 'SMALL';
    if (actualSide === sig.size) sHit++;
    if (actual === sig.num) nHit++;
  }

  if (total === 0) {
    return { sizeAccPct: 50, numAccPct: isK3 ? 6 : 10, samples: 0 };
  }
  return {
    sizeAccPct: clampPct((sHit / total) * 100),
    numAccPct: clampPct((nHit / total) * 100),
    samples: total,
  };
}
