/**
 * K3 Dedicated Adaptive Dual-Market Engine
 * ========================================
 * Completely independent from the 11-Strategy WinGo engine.
 * Designed specifically for 3-Dice K3 (sum 3..18, Small 3–10 / Big 11–18, Even / Odd):
 *  - Evaluates BOTH binary markets independently: SIZE (BIG/SMALL) and PARITY (EVEN/ODD).
 *  - Decodes real 3-dice `premium` payloads (e.g. "653") when present (hot/cold dice,
 *    triple/double cooldown pressure, die-sum drift, carry momentum).
 *  - Uses fast exponential forgetting (EWMA) + Empirical Bayes shrinkage so the engine
 *    adapts rapidly to brand-new daily/yearly trends and regime shifts (New Year adaptive).
 *  - Competes SIZE vs PARITY causally and emits ONLY the single highest-probability pick
 *    (`BIG` | `SMALL` | `EVEN` | `ODD`) with calibrated confidence, Entry Grade, 2-level
 *    rescue stats, and top K3 sum candidates (3..18).
 */

export type K3Market = 'SIZE' | 'PARITY';
export type K3Pick = 'BIG' | 'SMALL' | 'EVEN' | 'ODD';
export type K3EntryGrade = 'A+' | 'A' | 'B' | 'SKIP';

export interface K3RawDraw {
  issueNumber: string;
  sum: number;
  dice?: [number, number, number] | null;
  premium?: string;
}

export interface K3SubModelVote {
  id: string;
  name: string;
  tag: string;
  market: K3Market;
  pick: K3Pick;
  probPct: number;
  causalL1Pct: number;
  causalL2Pct: number;
  weightPct: number;
  samples: number;
}

export interface K3MarketEvaluation {
  market: K3Market;
  pick: K3Pick;
  sideA: K3Pick; // BIG or EVEN
  sideB: K3Pick; // SMALL or ODD
  probSideA: number; // 0..1 calibrated
  pickProb: number; // 0..1 calibrated (>= 0.5)
  pickProbPct: number; // 50..95
  edgeScore: number; // Combined probability + causal accuracy + agreement score
  agreementCount: number;
  totalModels: number;
  streakLen: number;
  streakSide: K3Pick;
  regime: 'DRAGON' | 'MIRROR' | 'ZIGZAG' | 'BALANCED';
  regimeLabel: string;
  velocity: number; // Signed fast-vs-slow EWMA velocity (-1..+1)
  contRatePct: number; // Empirical 2x+ streak continuation %
  causalL1Pct: number; // Trailing causal L1 win %
  causalL2Pct: number; // Trailing causal 2-level fix win %
  causalSamples: number;
  models: K3SubModelVote[];
}

export interface K3DiceTelemetry {
  hasLiveDice: boolean;
  latestDice: [number, number, number] | null;
  latestPremium: string;
  latestSum: number;
  patternType: 'TRIPLE' | 'DOUBLE' | 'SINGLE' | 'UNKNOWN';
  tripleGap: number; // Rounds since last triple
  doubleRatePct: number; // Recent % of doubles
  hotDie: number; // 1..6
  coldDie: number; // 1..6
  meanSum12: number;
  meanSum40: number;
  dieCounts: Record<number, number>;
  parityFromDiceBias: 'EVEN' | 'ODD' | 'BALANCED';
  sizeFromDiceBias: 'BIG' | 'SMALL' | 'BALANCED';
}

export interface K3DedicatedAnalysis {
  period: string;
  engineName: string;
  market: K3Market; // Selected highest-probability market ONLY
  pick: K3Pick; // Single winning call: BIG | SMALL | EVEN | ODD
  sizePickEquivalent: 'BIG' | 'SMALL'; // Safe compatibility projection for generic size slots
  confidencePct: number; // Calibrated probability %
  edgeDeltaPct: number; // Edge advantage over runner-up market
  entryGrade: K3EntryGrade;
  shouldEnter: boolean;
  runnerUpMarket: K3Market;
  runnerUpPick: K3Pick;
  runnerUpProbPct: number;
  topSums: Array<{ sum: number; probPct: number; size: 'BIG' | 'SMALL'; parity: 'EVEN' | 'ODD' }>;
  sizeEval: K3MarketEvaluation;
  parityEval: K3MarketEvaluation;
  dice: K3DiceTelemetry;
  regimeShiftScore: number; // 0..100 — detects sudden trend/new-period shifts
  summary: string;
  sampleCount: number;
  isLiveFeedOnly: boolean;
  evaluatedAt: number;
}

// ---------------------------------------------------------------------------
// Parsing helpers (3-Dice `premium` e.g. "653" + `sum` 3..18)
// ---------------------------------------------------------------------------

export function parseK3Dice(premium?: string | null): [number, number, number] | null {
  if (!premium) return null;
  const digits = String(premium).replace(/\D/g, '');
  if (digits.length !== 3) return null;
  const a = Number(digits[0]);
  const b = Number(digits[1]);
  const c = Number(digits[2]);
  if (a < 1 || a > 6 || b < 1 || b > 6 || c < 1 || c > 6) return null;
  return [a, b, c];
}

export function getK3Size(sum: number): 'BIG' | 'SMALL' {
  return sum >= 11 ? 'BIG' : 'SMALL';
}

export function getK3Parity(sum: number): 'EVEN' | 'ODD' {
  return Math.abs(Math.round(sum)) % 2 === 0 ? 'EVEN' : 'ODD';
}

export function isK3PickHit(pick: K3Pick, actualSum: number): boolean {
  if (pick === 'BIG' || pick === 'SMALL') {
    return getK3Size(actualSum) === pick;
  }
  return getK3Parity(actualSum) === pick;
}

export function normalizeK3Draws(
  items: Array<{ issueNumber?: string; number?: string | number; sum?: number | string; premium?: string }>
): K3RawDraw[] {
  const seen = new Map<string, K3RawDraw>();
  for (const raw of items || []) {
    const issue = String(raw.issueNumber || '').trim();
    if (!issue) continue;
    const dice = parseK3Dice(raw.premium);
    const parsedSum =
      dice
        ? dice[0] + dice[1] + dice[2]
        : raw.sum !== undefined && raw.sum !== null && String(raw.sum) !== ''
        ? Number(raw.sum)
        : Number(raw.number);
    if (!Number.isFinite(parsedSum) || parsedSum < 3 || parsedSum > 18) continue;
    const sum = Math.round(parsedSum);
    const existing = seen.get(issue);
    // Prefer records with genuine live `premium` 3-dice string
    if (!existing || (!existing.dice && dice)) {
      seen.set(issue, {
        issueNumber: issue,
        sum,
        dice,
        premium: dice ? `${dice[0]}${dice[1]}${dice[2]}` : raw.premium ? String(raw.premium) : undefined,
      });
    }
  }
  const list = Array.from(seen.values());
  list.sort((a, b) => {
    try {
      const ba = BigInt(a.issueNumber.replace(/\D/g, '') || '0');
      const bb = BigInt(b.issueNumber.replace(/\D/g, '') || '0');
      if (bb > ba) return 1;
      if (bb < ba) return -1;
      return 0;
    } catch {
      return b.issueNumber.localeCompare(a.issueNumber);
    }
  });
  return list;
}

// Theoretical exact 3-dice sum distribution (out of 216 outcomes)
const K3_SUM_WAYS: Record<number, number> = {
  3: 1, 4: 3, 5: 6, 6: 10, 7: 15, 8: 21, 9: 25, 10: 27,
  11: 27, 12: 25, 13: 21, 14: 15, 15: 10, 16: 6, 17: 3, 18: 1,
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function ewmaMean(bitsDesc: number[], halfLife: number): number {
  if (bitsDesc.length === 0) return 0.5;
  const decay = Math.pow(0.5, 1 / Math.max(1, halfLife));
  let num = 0;
  let den = 0;
  let w = 1;
  const limit = Math.min(bitsDesc.length, Math.ceil(halfLife * 5));
  for (let i = 0; i < limit; i++) {
    num += w * bitsDesc[i];
    den += w;
    w *= decay;
  }
  return den > 0 ? num / den : 0.5;
}

function computeStreakAndRegime(bitsDesc: number[]): {
  streakLen: number;
  headBit: number;
  zigzagCount: number;
  mirrorLen: number;
  contRate: number;
  regime: 'DRAGON' | 'MIRROR' | 'ZIGZAG' | 'BALANCED';
  regimeLabel: string;
} {
  const n = bitsDesc.length;
  if (n === 0) {
    return {
      streakLen: 0,
      headBit: 1,
      zigzagCount: 0,
      mirrorLen: 0,
      contRate: 0.5,
      regime: 'BALANCED',
      regimeLabel: 'BALANCED',
    };
  }
  const headBit = bitsDesc[0];
  let streakLen = 1;
  while (streakLen < n && bitsDesc[streakLen] === headBit) streakLen++;

  let zigzagCount = 0;
  while (zigzagCount < n - 1 && bitsDesc[zigzagCount] !== bitsDesc[zigzagCount + 1]) {
    zigzagCount++;
  }

  // Mirror echo length: checks if recent prefix matches a reversed or repeated earlier block
  let mirrorLen = 0;
  for (let L = Math.min(8, Math.floor(n / 2)); L >= 3; L--) {
    let exactRepeat = true;
    let exactInverse = true;
    for (let i = 0; i < L; i++) {
      if (bitsDesc[i] !== bitsDesc[i + L]) exactRepeat = false;
      if (bitsDesc[i] === bitsDesc[i + L]) exactInverse = false;
    }
    if (exactRepeat || exactInverse) {
      mirrorLen = L;
      break;
    }
  }

  // Empirical 2x+ run continuation rate with EB shrinkage toward 0.50 (or stream bias)
  const sampleLimit = Math.min(n - 1, 140);
  let contHits = 0;
  let contTot = 0;
  let curRun = 1;
  // Walk chronologically (oldest -> newest)
  for (let i = sampleLimit; i >= 1; i--) {
    const prev = bitsDesc[i];
    const next = bitsDesc[i - 1];
    if (curRun >= 2) {
      contTot++;
      if (next === prev) contHits++;
    }
    if (next === prev) curRun++;
    else curRun = 1;
  }
  const contRate = (contHits + 3.0) / (contTot + 6.0);

  if (streakLen >= 3) {
    return {
      streakLen,
      headBit,
      zigzagCount,
      mirrorLen,
      contRate,
      regime: 'DRAGON',
      regimeLabel: `DRAGON ${streakLen}x`,
    };
  }
  if (zigzagCount >= 4) {
    return {
      streakLen,
      headBit,
      zigzagCount,
      mirrorLen,
      contRate,
      regime: 'ZIGZAG',
      regimeLabel: `ZIGZAG ${zigzagCount + 1}x`,
    };
  }
  if (mirrorLen >= 4) {
    return {
      streakLen,
      headBit,
      zigzagCount,
      mirrorLen,
      contRate,
      regime: 'MIRROR',
      regimeLabel: `MIRROR ${mirrorLen}`,
    };
  }
  return {
    streakLen,
    headBit,
    zigzagCount,
    mirrorLen,
    contRate,
    regime: 'BALANCED',
    regimeLabel: streakLen === 2 ? 'PAIR 2x' : 'BALANCED',
  };
}

// ---------------------------------------------------------------------------
// 6 Independent K3 Sub-Models (evaluated identically & causally for BOTH markets)
// Returns probability P(bit === 1) where 1 = BIG (for SIZE) or EVEN (for PARITY).
// ---------------------------------------------------------------------------

function modelMarkovEB(bitsDesc: number[]): number {
  const n = bitsDesc.length;
  if (n < 6) return 0.5;
  const globalBias = ewmaMean(bitsDesc, 60);
  let weightedSum = 0;
  let totalW = 0;

  for (let order = 1; order <= 5; order++) {
    if (n <= order + 4) continue;
    let c1 = 0;
    let c0 = 0;
    const maxScan = Math.min(n - 1, 220);
    // Exponential recency weighting so new year/session trends dominate
    const decay = Math.pow(0.5, 1 / 48);
    for (let i = 1; i <= maxScan - order + 1; i++) {
      let match = true;
      for (let k = 0; k < order; k++) {
        if (bitsDesc[i + k] !== bitsDesc[k]) {
          match = false;
          break;
        }
      }
      if (match) {
        const w = Math.pow(decay, i - 1);
        if (bitsDesc[i - 1] === 1) c1 += w;
        else c0 += w;
      }
    }
    const eff = c1 + c0;
    if (eff > 0.25) {
      const priorStrength = 4.5 + order * 1.1;
      const p = (c1 + globalBias * priorStrength) / (eff + priorStrength);
      const orderW = (0.7 + order * 0.45) * (eff / (eff + 3.0));
      weightedSum += p * orderW;
      totalW += orderW;
    }
  }
  return totalW > 0 ? clamp(weightedSum / totalW, 0.2, 0.8) : globalBias;
}

function modelStreakAdapter(bitsDesc: number[]): number {
  const st = computeStreakAndRegime(bitsDesc);
  const globalBias = ewmaMean(bitsDesc, 45);
  if (bitsDesc.length < 4) return globalBias;

  if (st.regime === 'DRAGON') {
    // Follow strong persistent dragons OR snap when historical continuation rate is low
    const stayProb = st.contRate * 0.7 + (st.headBit === 1 ? globalBias : 1 - globalBias) * 0.3;
    const pHead = clamp(stayProb + (st.streakLen >= 5 ? 0.03 : 0), 0.3, 0.84);
    return st.headBit === 1 ? pHead : 1 - pHead;
  }
  if (st.regime === 'ZIGZAG') {
    // Measure exact recent alternation rate
    let flips = 0;
    let tot = 0;
    const scan = Math.min(bitsDesc.length - 1, 28);
    for (let i = 0; i < scan; i++) {
      tot++;
      if (bitsDesc[i] !== bitsDesc[i + 1]) flips++;
    }
    const flipProb = (flips + 2.5) / (tot + 5.0);
    const pFlip = clamp(flipProb * 0.75 + 0.125, 0.35, 0.76);
    const oppBit = st.headBit === 1 ? 0 : 1;
    return oppBit === 1 ? pFlip : 1 - pFlip;
  }
  // Short runs (1-2): blend continuation tendency with global stream bias
  const pHead = clamp(st.contRate * 0.55 + (st.headBit === 1 ? globalBias : 1 - globalBias) * 0.45, 0.3, 0.75);
  return st.headBit === 1 ? pHead : 1 - pHead;
}

function modelMirrorEcho(bitsDesc: number[]): number {
  const n = bitsDesc.length;
  if (n < 10) return 0.5;
  let score1 = 0;
  let score0 = 0;
  const maxScan = Math.min(n - 2, 160);
  for (let L = 3; L <= 7; L++) {
    for (let i = L; i <= maxScan - L; i++) {
      let same = 0;
      let inv = 0;
      for (let k = 0; k < L; k++) {
        if (bitsDesc[k] === bitsDesc[i + k]) same++;
        else inv++;
      }
      if (same === L) {
        const w = (L - 1.5) * Math.pow(0.97, i);
        if (bitsDesc[i - 1] === 1) score1 += w;
        else score0 += w;
      } else if (inv === L) {
        const w = (L - 2.0) * Math.pow(0.97, i);
        // Inverse echo predicts opposite of the historical next bit
        if (bitsDesc[i - 1] === 0) score1 += w;
        else score0 += w;
      }
    }
  }
  const tot = score1 + score0;
  if (tot < 0.5) return ewmaMean(bitsDesc, 40);
  return clamp((score1 + 2.5) / (tot + 5.0), 0.25, 0.75);
}

function modelEwmaVelocity(bitsDesc: number[]): number {
  if (bitsDesc.length < 6) return 0.5;
  const fast = ewmaMean(bitsDesc, 4);
  const med = ewmaMean(bitsDesc, 12);
  const slow = ewmaMean(bitsDesc, 32);
  const longBias = ewmaMean(bitsDesc, 90);
  // Check autocorrelation in recent 30 rounds to decide momentum vs mean-reversion
  let sameAdj = 0;
  let totAdj = 0;
  const scan = Math.min(bitsDesc.length - 1, 36);
  for (let i = 0; i < scan; i++) {
    totAdj++;
    if (bitsDesc[i] === bitsDesc[i + 1]) sameAdj++;
  }
  const persistency = totAdj > 0 ? sameAdj / totAdj : 0.5;
  if (persistency >= 0.52) {
    // Momentum regime: ride the fast/medium flow
    return clamp(fast * 0.42 + med * 0.34 + slow * 0.14 + longBias * 0.10, 0.2, 0.8);
  }
  // Mean-reverting / choppy regime: gently pull extreme short windows back to slow/long bias
  const reverted = longBias + (longBias - fast) * 0.32;
  return clamp(reverted * 0.55 + med * 0.25 + slow * 0.20, 0.22, 0.78);
}

function modelSumDrift(sumsDesc: number[], market: K3Market): number {
  if (sumsDesc.length < 6) return 0.5;
  if (market === 'SIZE') {
    const mean6 = sumsDesc.slice(0, Math.min(6, sumsDesc.length)).reduce((a, b) => a + b, 0) / Math.min(6, sumsDesc.length);
    const mean24 = sumsDesc.slice(0, Math.min(24, sumsDesc.length)).reduce((a, b) => a + b, 0) / Math.min(24, sumsDesc.length);
    const mean80 = sumsDesc.slice(0, Math.min(80, sumsDesc.length)).reduce((a, b) => a + b, 0) / Math.min(80, sumsDesc.length);
    // Check if mean6 aligns with mean24 drift (persistent) or overshoots sharply
    const baseline = 10.5;
    const structuralBias = (mean80 - baseline) / 4.2;
    const recentTrend = (mean24 - mean80) / 5.0;
    const shock = (mean6 - mean24) / 7.5;
    // Detect extreme overshoot (>3.2 sum points) for snap-back, otherwise track drift
    const adj = Math.abs(mean6 - mean24) > 2.8 ? -shock * 0.55 : shock * 0.42;
    return clamp(0.5 + structuralBias * 0.45 + recentTrend * 0.38 + adj * 0.45, 0.2, 0.8);
  }
  // PARITY sum-gap pressure: tracks mod-2 step transitions conditioned on last sum zone (low/mid/high)
  const latest = sumsDesc[0];
  const zone = latest <= 8 ? 0 : latest <= 12 ? 1 : 2;
  let evenHits = 0;
  let tot = 0;
  const maxScan = Math.min(sumsDesc.length - 1, 140);
  const decay = Math.pow(0.5, 1 / 45);
  for (let i = 1; i <= maxScan; i++) {
    const sPrev = sumsDesc[i];
    const zPrev = sPrev <= 8 ? 0 : sPrev <= 12 ? 1 : 2;
    if (zPrev === zone) {
      const w = Math.pow(decay, i - 1);
      tot += w;
      if (sumsDesc[i - 1] % 2 === 0) evenHits += w;
    }
  }
  const bits = sumsDesc.map((s) => (s % 2 === 0 ? 1 : 0));
  const bias = ewmaMean(bits, 50);
  return clamp((evenHits + bias * 5.0) / (tot + 5.0), 0.22, 0.78);
}

function modelDiceMatrix(drawsDesc: K3RawDraw[], market: K3Market): number {
  const withDice = drawsDesc.filter((d) => d.dice !== null && d.dice !== undefined).slice(0, 60);
  if (withDice.length < 4) {
    // Fallback to exact sum frequency parity/size EWMA when historical seeds lack dice
    const bits = drawsDesc.map((d) =>
      market === 'SIZE' ? (d.sum >= 11 ? 1 : 0) : d.sum % 2 === 0 ? 1 : 0
    );
    return ewmaMean(bits, 25);
  }

  // Condition on recent dice pattern (triple / double / single) & individual die carry
  const head = withDice[0];
  const headDice = head.dice!;
  const isTriple = headDice[0] === headDice[1] && headDice[1] === headDice[2];
  const isDouble =
    !isTriple &&
    (headDice[0] === headDice[1] || headDice[1] === headDice[2] || headDice[0] === headDice[2]);
  const headType = isTriple ? 'T' : isDouble ? 'D' : 'S';

  let hits1 = 0;
  let tot = 0;
  for (let i = 1; i < withDice.length; i++) {
    const d = withDice[i].dice!;
    const t = d[0] === d[1] && d[1] === d[2] ? 'T' : d[0] === d[1] || d[1] === d[2] || d[0] === d[2] ? 'D' : 'S';
    if (t === headType) {
      const nextSum = withDice[i - 1].sum;
      const w = Math.pow(0.96, i);
      tot += w;
      if (market === 'SIZE' ? nextSum >= 11 : nextSum % 2 === 0) hits1 += w;
    }
  }

  // Also factor recent 5-round sum momentum using EXACT 3-dice sum parity (NOT individual die faces,
  // since 2 EVEN + 1 ODD = ODD sum and 1 EVEN + 2 ODD = EVEN sum!).
  let highDice = 0;
  let evenSumRolls = 0;
  const recentN = Math.min(5, withDice.length);
  for (let i = 0; i < recentN; i++) {
    const d = withDice[i].dice!;
    const rollSum = d[0] + d[1] + d[2];
    if (getK3Parity(rollSum) === 'EVEN') evenSumRolls++;
    for (const face of d) {
      if (face >= 4) highDice++;
    }
  }
  const diceFrac =
    market === 'SIZE' ? highDice / (recentN * 3) : evenSumRolls / recentN;
  const typeProb = (hits1 + diceFrac * 4.0) / (tot + 4.0);
  return clamp(typeProb * 0.72 + diceFrac * 0.28, 0.22, 0.78);
}

interface SubModelDef {
  id: string;
  name: string;
  tag: string;
  fn: (bits: number[], sums: number[], draws: K3RawDraw[], market: K3Market) => number;
}

const K3_SUBMODELS: SubModelDef[] = [
  { id: 'k3_markov', name: 'Markov EB 1–5', tag: 'MARKOV', fn: (b) => modelMarkovEB(b) },
  { id: 'k3_streak', name: 'Streak & Dragon', tag: 'REGIME', fn: (b) => modelStreakAdapter(b) },
  { id: 'k3_mirror', name: 'Mirror Echo', tag: 'MIRROR', fn: (b) => modelMirrorEcho(b) },
  { id: 'k3_ewma', name: 'EWMA Velocity', tag: 'ADAPT', fn: (b) => modelEwmaVelocity(b) },
  { id: 'k3_drift', name: 'Sum 3–18 Drift', tag: 'SUMS', fn: (_b, s, _d, m) => modelSumDrift(s, m) },
  { id: 'k3_dice', name: '3-Dice Matrix', tag: 'DICE', fn: (_b, _s, d, m) => modelDiceMatrix(d, m) },
];

// ---------------------------------------------------------------------------
// Evaluate a single K3 binary market (SIZE or PARITY) causally
// ---------------------------------------------------------------------------

function evaluateSingleMarket(drawsDesc: K3RawDraw[], market: K3Market): K3MarketEvaluation {
  const sideA: K3Pick = market === 'SIZE' ? 'BIG' : 'EVEN';
  const sideB: K3Pick = market === 'SIZE' ? 'SMALL' : 'ODD';
  const sumsDesc = drawsDesc.map((d) => d.sum);
  const bitsDesc = drawsDesc.map((d) =>
    market === 'SIZE' ? (d.sum >= 11 ? 1 : 0) : d.sum % 2 === 0 ? 1 : 0
  );

  const st = computeStreakAndRegime(bitsDesc);
  const fast = ewmaMean(bitsDesc, 5);
  const slow = ewmaMean(bitsDesc, 25);
  const velocity = clamp((fast - slow) * 2.2, -1, 1);

  // Causal trailing walk-forward backtest (up to 48 rounds) to weight each sub-model honestly
  const evalWindow = Math.min(48, Math.max(0, drawsDesc.length - 12));
  const modelHits = K3_SUBMODELS.map(() => 0);
  const modelL2Hits = K3_SUBMODELS.map(() => 0);
  const modelL2Tot = K3_SUBMODELS.map(() => 0);
  let ensembleL1 = 0;
  let ensembleL2 = 0;
  let ensembleL2Tot = 0;

  if (evalWindow >= 4) {
    // Walk oldest -> newest for honest L1/L2 sequencing
    const prevEnsembleHit: Array<boolean | null> = [];
    const prevModelHit: boolean[][] = K3_SUBMODELS.map(() => []);
    for (let idx = evalWindow; idx >= 1; idx--) {
      const histDraws = drawsDesc.slice(idx);
      const histSums = sumsDesc.slice(idx);
      const histBits = bitsDesc.slice(idx);
      const actualBit = bitsDesc[idx - 1];

      let stepProbSum = 0;
      for (let m = 0; m < K3_SUBMODELS.length; m++) {
        const p1 = K3_SUBMODELS[m].fn(histBits, histSums, histDraws, market);
        stepProbSum += p1;
        const predBit = p1 >= 0.5 ? 1 : 0;
        const hit = predBit === actualBit;
        if (hit) modelHits[m]++;
        const prevHits = prevModelHit[m];
        if (prevHits.length === 0 || prevHits[prevHits.length - 1] === true) {
          // Was L1; count if L1 won or next resolves
        } else {
          modelL2Tot[m]++;
          if (hit) modelL2Hits[m]++;
        }
        prevHits.push(hit);
      }

      const avgP = stepProbSum / K3_SUBMODELS.length;
      const ePred = avgP >= 0.5 ? 1 : 0;
      const eHit = ePred === actualBit;
      if (eHit) ensembleL1++;
      const lastE = prevEnsembleHit.length > 0 ? prevEnsembleHit[prevEnsembleHit.length - 1] : null;
      if (lastE === false) {
        ensembleL2Tot++;
        if (eHit) ensembleL2++;
      }
      prevEnsembleHit.push(eHit);
    }
  }

  // Dynamic model weights from trailing causal accuracy + softmax emphasis
  const rawWeights = K3_SUBMODELS.map((_, m) => {
    const acc = evalWindow >= 4 ? modelHits[m] / evalWindow : 0.5;
    return Math.exp((acc - 0.5) * 6.5);
  });
  const sumW = rawWeights.reduce((a, b) => a + b, 0) || 1;

  let probSideA = 0;
  const models: K3SubModelVote[] = K3_SUBMODELS.map((def, m) => {
    const p1 = def.fn(bitsDesc, sumsDesc, drawsDesc, market);
    const w = rawWeights[m] / sumW;
    probSideA += p1 * w;
    const pick: K3Pick = p1 >= 0.5 ? sideA : sideB;
    const pickP = p1 >= 0.5 ? p1 : 1 - p1;
    const l1Pct = evalWindow >= 4 ? Math.round((modelHits[m] / evalWindow) * 100) : 50;
    const l2Rate =
      modelL2Tot[m] > 0
        ? clamp(l1Pct + Math.round(((modelL2Hits[m] / modelL2Tot[m]) * (100 - l1Pct)) * 0.9), l1Pct, 96)
        : clamp(Math.round((1 - Math.pow(1 - l1Pct / 100, 2)) * 100), 50, 96);
    return {
      id: def.id,
      name: def.name,
      tag: def.tag,
      market,
      pick,
      probPct: Math.round(clamp(pickP * 100, 50, 95)),
      causalL1Pct: l1Pct,
      causalL2Pct: l2Rate,
      weightPct: Math.round(w * 100),
      samples: evalWindow,
    };
  });

  probSideA = clamp(probSideA, 0.08, 0.92);
  const pick: K3Pick = probSideA >= 0.5 ? sideA : sideB;
  const pickProb = probSideA >= 0.5 ? probSideA : 1 - probSideA;
  const pickProbPct = Math.round(clamp(pickProb * 100, 50, 95));
  const agreementCount = models.filter((m) => m.pick === pick).length;

  const causalL1Pct = evalWindow >= 4 ? Math.round((ensembleL1 / evalWindow) * 100) : 50;
  const l2RescueRate = ensembleL2Tot > 0 ? ensembleL2 / ensembleL2Tot : causalL1Pct / 100;
  const causalL2Pct =
    evalWindow >= 4
      ? clamp(Math.round(causalL1Pct + (100 - causalL1Pct) * l2RescueRate), causalL1Pct, 98)
      : 75;

  // Unified Edge Score combines calibrated probability, model consensus, and trailing causal accuracy
  const edgeScore =
    (pickProb - 0.5) * 140 +
    (agreementCount / K3_SUBMODELS.length - 0.5) * 26 +
    (causalL1Pct - 50) * 0.45 +
    (causalL2Pct - 75) * 0.22;

  return {
    market,
    pick,
    sideA,
    sideB,
    probSideA,
    pickProb,
    pickProbPct,
    edgeScore,
    agreementCount,
    totalModels: K3_SUBMODELS.length,
    streakLen: st.streakLen,
    streakSide: st.headBit === 1 ? sideA : sideB,
    regime: st.regime,
    regimeLabel: st.regimeLabel,
    velocity: Number(velocity.toFixed(2)),
    contRatePct: Math.round(st.contRate * 100),
    causalL1Pct,
    causalL2Pct,
    causalSamples: evalWindow,
    models,
  };
}

// ---------------------------------------------------------------------------
// 3-Dice Telemetry & Top Sums (3..18)
// ---------------------------------------------------------------------------

function buildDiceTelemetry(drawsDesc: K3RawDraw[]): K3DiceTelemetry {
  const latest = drawsDesc[0];
  const dieCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const withDice = drawsDesc.filter((d) => d.dice !== null && d.dice !== undefined).slice(0, 80);

  let tripleGap = withDice.length;
  let doubles = 0;
  let highFaces = 0;
  let evenSumRolls = 0;
  let totalFaces = 0;

  for (let i = 0; i < withDice.length; i++) {
    const d = withDice[i].dice!;
    const rollSum = d[0] + d[1] + d[2];
    if (getK3Parity(rollSum) === 'EVEN') evenSumRolls++;
    const isTriple = d[0] === d[1] && d[1] === d[2];
    const isDouble = !isTriple && (d[0] === d[1] || d[1] === d[2] || d[0] === d[2]);
    if (isTriple && tripleGap === withDice.length) tripleGap = i;
    if (isDouble) doubles++;
    for (const face of d) {
      dieCounts[face]++;
      if (face >= 4) highFaces++;
      totalFaces++;
    }
  }

  let hotDie = 4;
  let coldDie = 1;
  let maxC = -1;
  let minC = Infinity;
  for (let f = 1; f <= 6; f++) {
    if (dieCounts[f] > maxC) {
      maxC = dieCounts[f];
      hotDie = f;
    }
    if (dieCounts[f] < minC) {
      minC = dieCounts[f];
      coldDie = f;
    }
  }

  const latestDice = latest?.dice ?? null;
  let patternType: K3DiceTelemetry['patternType'] = 'UNKNOWN';
  if (latestDice) {
    if (latestDice[0] === latestDice[1] && latestDice[1] === latestDice[2]) patternType = 'TRIPLE';
    else if (
      latestDice[0] === latestDice[1] ||
      latestDice[1] === latestDice[2] ||
      latestDice[0] === latestDice[2]
    ) {
      patternType = 'DOUBLE';
    } else {
      patternType = 'SINGLE';
    }
  }

  const slice12 = drawsDesc.slice(0, 12);
  const slice40 = drawsDesc.slice(0, 40);
  const meanSum12 = slice12.length ? slice12.reduce((a, b) => a + b.sum, 0) / slice12.length : 10.5;
  const meanSum40 = slice40.length ? slice40.reduce((a, b) => a + b.sum, 0) / slice40.length : 10.5;

  const highRatio = totalFaces > 0 ? highFaces / totalFaces : 0.5;
  const evenRatio = withDice.length > 0 ? evenSumRolls / withDice.length : 0.5;

  return {
    hasLiveDice: withDice.length > 0,
    latestDice,
    latestPremium: latest?.premium || (latestDice ? latestDice.join('') : ''),
    latestSum: latest?.sum ?? 10,
    patternType,
    tripleGap,
    doubleRatePct: withDice.length ? Math.round((doubles / withDice.length) * 100) : 0,
    hotDie,
    coldDie,
    meanSum12: Number(meanSum12.toFixed(1)),
    meanSum40: Number(meanSum40.toFixed(1)),
    dieCounts,
    parityFromDiceBias: evenRatio >= 0.55 ? 'EVEN' : evenRatio <= 0.45 ? 'ODD' : 'BALANCED',
    sizeFromDiceBias: highRatio >= 0.55 ? 'BIG' : highRatio <= 0.45 ? 'SMALL' : 'BALANCED',
  };
}

function rankTopK3Sums(
  drawsDesc: K3RawDraw[],
  primaryMarket: K3Market,
  primaryPick: K3Pick,
  lastPredictedSum?: number
): K3DedicatedAnalysis['topSums'] {
  const n = drawsDesc.length;
  const counts: Record<number, number> = {};
  const lastSeenGap: Record<number, number> = {};
  const markovSum: Record<number, number> = {};
  const markovZone: Record<number, number> = {};
  for (let s = 3; s <= 18; s++) {
    counts[s] = 0;
    lastSeenGap[s] = n;
    markovSum[s] = 0;
    markovZone[s] = 0;
  }

  // 1. Faster recency-weighted frequency (halfLife 14 instead of sluggish 35)
  const scan = Math.min(n, 90);
  const decay = Math.pow(0.5, 1 / 14);
  let totalW = 0;
  for (let i = 0; i < scan; i++) {
    const s = drawsDesc[i].sum;
    const w = Math.pow(decay, i);
    counts[s] = (counts[s] || 0) + w;
    totalW += w;
    if (lastSeenGap[s] === n) lastSeenGap[s] = i;
  }

  // 2. Dynamic Markov transition from the latest sum & latest zone (low/mid/high)
  const latestSum = drawsDesc[0]?.sum ?? 10;
  const latestZone = latestSum <= 7 ? 0 : latestSum <= 13 ? 1 : 2;
  const mScan = Math.min(n - 1, 220);
  let mSumTot = 0;
  let mZoneTot = 0;
  for (let i = 1; i <= mScan; i++) {
    const prevS = drawsDesc[i].sum;
    const nextS = drawsDesc[i - 1].sum;
    const w = Math.pow(0.985, i - 1);
    if (prevS === latestSum) {
      markovSum[nextS] += w;
      mSumTot += w;
    }
    const prevZ = prevS <= 7 ? 0 : prevS <= 13 ? 1 : 2;
    if (prevZ === latestZone) {
      markovZone[nextS] += w;
      mZoneTot += w;
    }
  }

  // 3. Also blend exact dice-sum mirror step delta (prevents getting glued to 7 or 12)
  const scored: Array<{ sum: number; score: number; size: 'BIG' | 'SMALL'; parity: 'EVEN' | 'ODD' }> = [];
  for (let s = 3; s <= 18; s++) {
    const size = getK3Size(s);
    const parity = getK3Parity(s);
    const matchesPrimary =
      primaryMarket === 'SIZE' ? size === primaryPick : parity === primaryPick;
    if (!matchesPrimary) continue;

    const prior = K3_SUM_WAYS[s] / 216;
    // Lighter prior strength so live Markov & gap signals meaningfully move the #1 pick
    const empirical = totalW > 0 ? (counts[s] + prior * 4.5) / (totalW + 4.5) : prior;
    const mSumProb = mSumTot > 0 ? (markovSum[s] + prior * 2.5) / (mSumTot + 2.5) : prior;
    const mZoneProb = mZoneTot > 0 ? (markovZone[s] + prior * 4.0) / (mZoneTot + 4.0) : prior;

    // Overdue gap ratio (capped gently so extremes like 3 or 18 don't dominate blindly)
    const expectedGap = 216 / K3_SUM_WAYS[s];
    const gapRatio = Math.min(2.0, lastSeenGap[s] / Math.max(1, expectedGap));
    const gapFactor = 0.85 + 0.25 * gapRatio;

    // Base blended score
    let score = (empirical * 0.34 + mSumProb * 0.36 + mZoneProb * 0.30) * gapFactor;

    // Slight damp on exact back-to-back repeat of the last actual drawn sum
    if (s === latestSum) {
      score *= 0.82;
    }
    // Strong anti-repeat damp if caller reports this exact sum was just predicted on previous round
    if (lastPredictedSum !== undefined && s === lastPredictedSum) {
      score *= 0.55;
    }
    scored.push({ sum: s, score, size, parity });
  }
  const sumScore = scored.reduce((a, b) => a + b.score, 0) || 1;
  scored.sort((a, b) => b.score - a.score);
  // Strict anti-repeat guarantee: if #1 still equals the immediately previous round's predicted sum,
  // rotate to the #2 highest-probability distinct sum strictly on the same winning side.
  if (lastPredictedSum !== undefined && scored.length > 1 && scored[0].sum === lastPredictedSum) {
    const tmp = scored[0];
    scored[0] = scored[1];
    scored[1] = tmp;
  }
  return scored.slice(0, 4).map((it) => ({
    sum: it.sum,
    probPct: Math.round((it.score / sumScore) * 100),
    size: it.size,
    parity: it.parity,
  }));
}

// ---------------------------------------------------------------------------
// MAIN ENTRY: evaluateK3DedicatedEngine
// ---------------------------------------------------------------------------

export function evaluateK3DedicatedEngine(
  targetPeriod: string,
  rawDraws: Array<{ issueNumber?: string; number?: string | number; sum?: number | string; premium?: string }>,
  lastPredictedSum?: number
): K3DedicatedAnalysis {
  const normalized = normalizeK3Draws(rawDraws);
  // Prefer pure live 3-dice K3 feed when we have >= 15 live dice rounds; otherwise use all K3 sums
  const liveDiceOnly = normalized.filter((d) => d.dice !== null && d.dice !== undefined);
  const useLiveOnly = liveDiceOnly.length >= 15;
  const drawsDesc = useLiveOnly ? liveDiceOnly : normalized;

  const sizeEval = evaluateSingleMarket(drawsDesc, 'SIZE');
  const parityEval = evaluateSingleMarket(drawsDesc, 'PARITY');
  const dice = buildDiceTelemetry(drawsDesc);

  // Dual-Market Winner Selection: pick ONLY the highest-edge market (SIZE or PARITY)
  const winner = sizeEval.edgeScore >= parityEval.edgeScore ? sizeEval : parityEval;
  const runnerUp = winner.market === 'SIZE' ? parityEval : sizeEval;
  const edgeDeltaPct = Math.max(0, Math.round(winner.edgeScore - runnerUp.edgeScore));

  // New-Year / Regime-Shift detector (divergence between fast & slow EWMA on both markets)
  const regimeShiftScore = Math.round(
    clamp((Math.abs(sizeEval.velocity) + Math.abs(parityEval.velocity)) * 55, 0, 100)
  );

  // Honest Entry Grade gating
  let entryGrade: K3EntryGrade = 'B';
  if (
    winner.pickProbPct >= 59 &&
    winner.agreementCount >= 5 &&
    winner.causalL2Pct >= 78
  ) {
    entryGrade = 'A+';
  } else if (
    winner.pickProbPct >= 56 &&
    winner.agreementCount >= 4 &&
    winner.causalL2Pct >= 74
  ) {
    entryGrade = 'A';
  } else if (winner.pickProbPct < 52 || winner.agreementCount <= 3) {
    entryGrade = 'SKIP';
  }

  const sizePickEquivalent: 'BIG' | 'SMALL' =
    sizeEval.pick === 'BIG' || sizeEval.pick === 'SMALL' ? sizeEval.pick : 'BIG';

  const topSums = rankTopK3Sums(drawsDesc, winner.market, winner.pick, lastPredictedSum);

  return {
    period: targetPeriod,
    engineName: 'K3 ADAPTIVE DUAL-MARKET ENGINE',
    market: winner.market,
    pick: winner.pick,
    sizePickEquivalent,
    confidencePct: winner.pickProbPct,
    edgeDeltaPct,
    entryGrade,
    shouldEnter: entryGrade !== 'SKIP',
    runnerUpMarket: runnerUp.market,
    runnerUpPick: runnerUp.pick,
    runnerUpProbPct: runnerUp.pickProbPct,
    topSums,
    sizeEval,
    parityEval,
    dice,
    regimeShiftScore,
    summary: `K3 ${winner.market} -> ${winner.pick} (${winner.pickProbPct}% · ${winner.agreementCount}/${winner.totalModels} · ${entryGrade})`,
    sampleCount: drawsDesc.length,
    isLiveFeedOnly: useLiveOnly,
    evaluatedAt: Date.now(),
  };
}
