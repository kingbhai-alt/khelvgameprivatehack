/**
 * BLACK PANTHER · 6 BUILT-IN STRATEGIES ENGINE (ADDITIVE POWER MODULE)
 *
 * Implements 6 deterministic, causally backtested Built-In Strategies:
 *   1. Pattern Master
 *   2. Frequency Analyzer
 *   3. Hybrid Intelligence
 *   4. Repeat Trade
 *   5. Up/Down Trend
 *   6. Math Calculator
 *
 * Each strategy is causally evaluated over the trailing 100-round walk-forward
 * window to compute real L1 Accuracy %, 1-2 Level Fix-Win %, Busts, and
 * adaptive exponential weights. Strictly preserves 3x+ Dragon Ride invariants,
 * Conservative Shield caps, and `singleDigit9X ∈ pair` guarantees.
 */

import { BacktestSummary } from './backtestEngine';
import { TwelveCoreAnalysis } from './twelveCoreEngine';

export type BuiltInSide = 'BIG' | 'SMALL';

export type BuiltInStrategyId =
  | 'patternMaster'
  | 'frequencyAnalyzer'
  | 'hybridIntelligence'
  | 'repeatTrade'
  | 'upDownTrend'
  | 'mathCalculator';

export interface BuiltInStrategyConfig {
  patternMaster: boolean;
  frequencyAnalyzer: boolean;
  hybridIntelligence: boolean;
  repeatTrade: boolean;
  upDownTrend: boolean;
  mathCalculator: boolean;
}

export const DEFAULT_BUILTIN_STRATEGY_CONFIG: BuiltInStrategyConfig = {
  patternMaster: true,
  frequencyAnalyzer: true,
  hybridIntelligence: true,
  repeatTrade: true,
  upDownTrend: true,
  mathCalculator: true,
};

export interface BuiltInStrategyMeta {
  id: BuiltInStrategyId;
  name: string;
  shortTag: string;
  description: string;
}

export const BUILTIN_STRATEGY_CATALOG: BuiltInStrategyMeta[] = [
  {
    id: 'patternMaster',
    name: 'Pattern Master',
    shortTag: 'L2-L5 + MIRROR',
    description: 'Multi-order suffix sequences, 1-Cut Snap, Mirror AA-B-AA & Staircase detector.',
  },
  {
    id: 'frequencyAnalyzer',
    name: 'Frequency Analyzer',
    shortTag: 'Z-SCORE + GAP',
    description: '12/30/80-round Z-score equilibrium & digit inter-arrival renewal hazard.',
  },
  {
    id: 'hybridIntelligence',
    name: 'Hybrid Intelligence',
    shortTag: 'BAYES FUSION',
    description: 'Bayesian Markov Lag-1/2 log-odds fused with 34-Algo & 12-Core 1-2 LVL edge.',
  },
  {
    id: 'repeatTrade',
    name: 'Repeat Trade',
    shortTag: 'INERTIA / DRAGON',
    description: 'Streak persistence rate, 2x pair follow-through & mandatory 3x+ Dragon ride.',
  },
  {
    id: 'upDownTrend',
    name: 'Up/Down Trend',
    shortTag: 'EMA SLOPE',
    description: 'Dual numeric EMA(4 vs 14) momentum slope & staircase velocity wave.',
  },
  {
    id: 'mathCalculator',
    name: 'Math Calculator',
    shortTag: 'ROOT / FIB / MOD',
    description: '3-Way Digital Root, Fibonacci dot-product & Affine mod recurrence arithmetic.',
  },
];

export interface BuiltInStrategyVote {
  id: BuiltInStrategyId;
  name: string;
  shortTag: string;
  description: string;
  enabled: boolean;
  vote: BuiltInSide;
  confidencePct: number;
  weightPct: number;
  trailL1Pct: number;
  trailU2Pct: number;
  trailBusts: number;
  preferredDigit: number;
  signalNote: string;
}

export interface BuiltInStrategiesAnalysis {
  config: BuiltInStrategyConfig;
  enabledCount: number;
  totalCount: number;
  consensusSize: BuiltInSide;
  consensusConfidencePct: number;
  alignedCount: number;
  bigWeightPct: number;
  smallWeightPct: number;
  combinedCausalL1Pct: number;
  combinedCausalU2Pct: number;
  preferredPair: [number, number];
  preferredSingleDigit9X: number;
  digitBoostScores: Record<number, number>;
  strategies: BuiltInStrategyVote[];
  summaryLabel: string;
}

export interface BuiltInStrategiesInput {
  period: string;
  numsDesc: number[];
  sizesDesc: BuiltInSide[];
  currentLevel: number;
  isK3: boolean;
  config?: Partial<BuiltInStrategyConfig>;
  conservativeMode?: boolean;
  intensityCap?: number;
  userCalcMasterVote?: BuiltInSide;
  backtestSummary?: BacktestSummary;
  twelveCore?: TwelveCoreAnalysis;
}

const BUILTIN_STORAGE_KEY = 'bp_builtin_strategies_v1';

export function normalizeBuiltInConfig(
  partial?: Partial<BuiltInStrategyConfig>
): BuiltInStrategyConfig {
  return {
    patternMaster: partial?.patternMaster ?? true,
    frequencyAnalyzer: partial?.frequencyAnalyzer ?? true,
    hybridIntelligence: partial?.hybridIntelligence ?? true,
    repeatTrade: partial?.repeatTrade ?? true,
    upDownTrend: partial?.upDownTrend ?? true,
    mathCalculator: partial?.mathCalculator ?? true,
  };
}

export function loadBuiltInStrategyConfig(): BuiltInStrategyConfig {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_BUILTIN_STRATEGY_CONFIG };
    const raw = localStorage.getItem(BUILTIN_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BUILTIN_STRATEGY_CONFIG };
    const parsed = JSON.parse(raw) as Partial<BuiltInStrategyConfig>;
    return normalizeBuiltInConfig(parsed);
  } catch {
    return { ...DEFAULT_BUILTIN_STRATEGY_CONFIG };
  }
}

export function saveBuiltInStrategyConfig(config: BuiltInStrategyConfig): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(BUILTIN_STORAGE_KEY, JSON.stringify(normalizeBuiltInConfig(config)));
  } catch {
    // Ignore storage quota errors
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getPool(size: BuiltInSide, isK3: boolean): number[] {
  if (isK3) {
    return size === 'BIG' ? [11, 12, 13, 14, 15, 16, 17, 18] : [3, 4, 5, 6, 7, 8, 9, 10];
  }
  return size === 'BIG' ? [5, 6, 7, 8, 9] : [0, 1, 2, 3, 4];
}

function digitalRoot(n: number): number {
  let num = Math.abs(Math.floor(n));
  while (num >= 10) {
    let s = 0;
    while (num > 0) {
      s += num % 10;
      num = Math.floor(num / 10);
    }
    num = s;
  }
  return num;
}

function computeSingleRoundStrategiesAt(params: {
  idx: number;
  period: string;
  numsDesc: number[];
  sizesDesc: BuiltInSide[];
  isK3: boolean;
  userCalcMasterVote?: BuiltInSide;
  backtestSummary?: BacktestSummary;
  twelveCore?: TwelveCoreAnalysis;
}): Record<BuiltInStrategyId, { vote: BuiltInSide; conf: number; note: string; digitHint: number }> {
  const { idx, period, numsDesc, sizesDesc, isK3, userCalcMasterVote, backtestSummary, twelveCore } =
    params;
  const n = sizesDesc.length;
  const s0 = sizesDesc[idx] || 'BIG';
  const s1 = sizesDesc[idx + 1] || s0;
  const s2 = sizesDesc[idx + 2] || s1;
  const s3 = sizesDesc[idx + 3] || s2;
  const s4 = sizesDesc[idx + 4] || s3;

  const d0 = numsDesc[idx] ?? 5;
  const d1 = numsDesc[idx + 1] ?? d0;
  const d2 = numsDesc[idx + 2] ?? d1;
  const d3 = numsDesc[idx + 3] ?? d2;
  const d4 = numsDesc[idx + 4] ?? d3;

  let streak = 1;
  for (let k = idx + 1; k < Math.min(n, idx + 14); k++) {
    if (sizesDesc[k] === s0) streak++;
    else break;
  }
  const isDragon3 = streak >= 3;

  // 1. PATTERN MASTER: L2-L5 suffix match + 1-Cut Snap + Mirror AA-B-AA + Staircase
  let pmVote: BuiltInSide = s0;
  let pmConf = 78;
  let pmNote = 'Suffix Scan';
  if (isDragon3) {
    pmVote = s0;
    pmConf = 93;
    pmNote = `Dragon ${streak}x Lock`;
  } else if (s0 !== s1 && s1 === s2 && s2 === s3) {
    pmVote = s1;
    pmConf = 86;
    pmNote = '1-Cut Snap Rebound';
  } else if (idx + 4 < n && s0 === s1 && s1 !== s2 && s3 === s4 && s0 === s3) {
    pmVote = s0;
    pmConf = 85;
    pmNote = 'Mirror AA-B-AA';
  } else if (idx + 3 < n && s0 === s1 && s2 === s3 && s0 !== s2) {
    pmVote = s0 === 'BIG' ? 'SMALL' : 'BIG';
    pmConf = 83;
    pmNote = 'Staircase BBSS Shift';
  } else {
    let bScore = 0;
    let sScore = 0;
    const scanMax = Math.min(n - 5, idx + 220);
    for (let j = idx + 1; j < scanMax; j++) {
      if (sizesDesc[j] === s0 && sizesDesc[j + 1] === s1) {
        const w = sizesDesc[j + 2] === s2 ? (sizesDesc[j + 3] === s3 ? 3.2 : 2.0) : 1.0;
        if (sizesDesc[j - 1] === 'BIG') bScore += w;
        else sScore += w;
      }
    }
    pmVote = bScore >= sScore ? 'BIG' : 'SMALL';
    const tot = bScore + sScore;
    pmConf = tot > 0 ? clamp(Math.round(74 + (Math.abs(bScore - sScore) / tot) * 24), 74, 94) : 78;
    pmNote = `L2-L4 Match (${Math.round(bScore)}B/${Math.round(sScore)}S)`;
  }

  // 2. FREQUENCY ANALYZER: 12/30/80 Z-score drift + dominant density
  let b12 = 0;
  let b30 = 0;
  let b80 = 0;
  const w80 = Math.min(80, n - idx);
  const w30 = Math.min(30, n - idx);
  const w12 = Math.min(12, n - idx);
  for (let k = 0; k < w80; k++) {
    if (sizesDesc[idx + k] === 'BIG') {
      if (k < 12) b12++;
      if (k < 30) b30++;
      b80++;
    }
  }
  const r12 = b12 / Math.max(1, w12);
  const r30 = b30 / Math.max(1, w30);
  const r80 = b80 / Math.max(1, w80);
  const z12 = (b12 - w12 * 0.5) / Math.sqrt(Math.max(1, w12 * 0.25));
  let faVote: BuiltInSide = s0;
  let faConf = 79;
  let faNote = `Z12=${z12.toFixed(1)}`;
  if (isDragon3) {
    faVote = s0;
    faConf = 91;
    faNote = `Dragon Override (${streak}x)`;
  } else if (Math.abs(z12) >= 1.35) {
    faVote = z12 > 0 ? 'SMALL' : 'BIG';
    faConf = clamp(Math.round(78 + Math.abs(z12) * 5.5), 78, 92);
    faNote = `Mean Revert Z=${z12.toFixed(2)}`;
  } else {
    const weightedR = r12 * 0.5 + r30 * 0.3 + r80 * 0.2;
    faVote = weightedR >= 0.5 ? 'BIG' : 'SMALL';
    faConf = clamp(Math.round(75 + Math.abs(weightedR - 0.5) * 40), 75, 90);
    faNote = `Density ${Math.round(weightedR * 100)}% B`;
  }

  // 3. HYBRID INTELLIGENCE: Bayesian Markov Lag-1/Lag-2 + top quant/12-core signals
  let lagB = 1.0;
  let lagS = 1.0;
  const markovLim = Math.min(n - 3, idx + 280);
  for (let j = idx + 1; j < markovLim; j++) {
    const rec = j - idx < 45 ? 1.4 : 0.9;
    if (sizesDesc[j] === s0) {
      const m2 = sizesDesc[j + 1] === s1 ? 2.1 : 1.0;
      if (sizesDesc[j - 1] === 'BIG') lagB += rec * m2;
      else lagS += rec * m2;
    }
  }
  let hyBig = Math.log(lagB / lagS);
  if (idx === 0 && backtestSummary) {
    hyBig += backtestSummary.recommendedSizeForLevel === 'BIG' ? 0.35 : -0.35;
  }
  if (idx === 0 && twelveCore) {
    hyBig += twelveCore.consensusDirection === 'BIG' ? 0.38 : -0.38;
  }
  let hyVote: BuiltInSide = hyBig >= 0 ? 'BIG' : 'SMALL';
  let hyConf = clamp(Math.round(77 + Math.min(18, Math.abs(hyBig) * 14)), 76, 95);
  let hyNote = `Markov LogOdds ${hyBig >= 0 ? '+' : ''}${hyBig.toFixed(2)}`;
  if (isDragon3) {
    hyVote = s0;
    hyConf = 93;
    hyNote = `Hybrid Dragon ${streak}x Lock`;
  }

  // 4. REPEAT TRADE: Transition stickiness (repeat rate) + 2x pair follow-through
  let stayCount = 0;
  const stickSpan = Math.min(24, Math.max(1, n - idx - 1));
  for (let k = 0; k < stickSpan; k++) {
    if (sizesDesc[idx + k] === sizesDesc[idx + k + 1]) stayCount++;
  }
  const stayRate = stayCount / stickSpan;
  let rtVote: BuiltInSide = s0;
  let rtConf = 78;
  let rtNote = `Repeat ${Math.round(stayRate * 100)}%`;
  if (isDragon3) {
    rtVote = s0;
    rtConf = 94;
    rtNote = `Dragon Repeat ${streak}x`;
  } else if (streak === 2 && stayRate >= 0.44) {
    rtVote = s0;
    rtConf = 85;
    rtNote = `2x Pair Continue (${Math.round(stayRate * 100)}%)`;
  } else if (stayRate >= 0.52) {
    rtVote = s0;
    rtConf = clamp(Math.round(76 + (stayRate - 0.5) * 45), 76, 92);
    rtNote = `Sticky Flow ${Math.round(stayRate * 100)}%`;
  } else {
    rtVote = s0 === 'BIG' ? 'SMALL' : 'BIG';
    rtConf = clamp(Math.round(76 + (0.5 - stayRate) * 45), 76, 91);
    rtNote = `Flip Regime ${Math.round((1 - stayRate) * 100)}%`;
  }

  // 5. UP/DOWN TREND: EMA-4 vs EMA-14 numeric momentum & staircase slope
  let ema4 = d0;
  let ema14 = d0;
  const spanUp = Math.min(14, n - idx);
  for (let k = spanUp - 1; k >= 0; k--) {
    const val = numsDesc[idx + k] ?? d0;
    ema4 = ema4 * 0.6 + val * 0.4;
    ema14 = ema14 * 0.85 + val * 0.15;
  }
  const slope3 = (d0 - d2) / 2;
  const midPoint = isK3 ? 10.5 : 4.5;
  const trendSignal = ema4 - midPoint + (ema4 - ema14) * 0.9 + slope3 * 0.35;
  let udVote: BuiltInSide = trendSignal >= 0 ? 'BIG' : 'SMALL';
  let udConf = clamp(Math.round(76 + Math.min(18, Math.abs(trendSignal) * 5.2)), 76, 93);
  let udNote = `EMA4=${ema4.toFixed(1)} vs ${ema14.toFixed(1)}`;
  if (isDragon3) {
    udVote = s0;
    udConf = 92;
    udNote = `Trend Dragon ${streak}x`;
  }

  // 6. MATH CALCULATOR: 3-Way Digital Root + Affine Mod + Fibonacci dot-product
  const root1 = digitalRoot(d0 + d2);
  const root2 = digitalRoot((numsDesc[idx + 7] ?? d1) + (numsDesc[idx + 9] ?? d3));
  const cleanP = period.replace(/\D/g, '').padStart(3, '0');
  const pLast3 = cleanP.slice(-3);
  const root3 =
    idx === 0 && userCalcMasterVote
      ? userCalcMasterVote === 'BIG'
        ? 7
        : 2
      : digitalRoot(Number(pLast3[0] || 0) + Number(pLast3[2] || 0) + (idx % 9));
  const fibDot = d0 * 8 + d1 * 5 + d2 * 3 + d3 * 2 + d4;
  const modSpan = isK3 ? 16 : 10;
  const fibVal = (fibDot % modSpan) + (isK3 ? 3 : 0);
  const affineVal = ((d0 * 3 + d1 * 7 + d2 * 1 + 5) % modSpan) + (isK3 ? 3 : 0);

  let mcBig = 0;
  if (root1 >= 5) mcBig += 1.2;
  if (root2 >= 5) mcBig += 1.0;
  if (root3 >= 5) mcBig += 1.1;
  if (fibVal >= (isK3 ? 11 : 5)) mcBig += 0.95;
  if (affineVal >= (isK3 ? 11 : 5)) mcBig += 0.85;
  const mcMax = 5.1;
  let mcVote: BuiltInSide = mcBig >= mcMax * 0.5 ? 'BIG' : 'SMALL';
  let mcConf = clamp(Math.round(76 + Math.abs(mcBig - mcMax * 0.5) * 7.5), 76, 94);
  let mcNote = `R(${root1},${root2},${root3}) Fib=${fibVal}`;
  if (isDragon3) {
    mcVote = s0;
    mcConf = 91;
    mcNote = `Math Dragon ${streak}x`;
  }

  // Pick a side-consistent preferred digit hint per strategy
  const pickDigit = (side: BuiltInSide, seedVal: number): number => {
    const pool = getPool(side, isK3);
    return pool[Math.abs(Math.floor(seedVal)) % pool.length];
  };

  return {
    patternMaster: {
      vote: pmVote,
      conf: pmConf,
      note: pmNote,
      digitHint: pickDigit(pmVote, d0 + d2 + d4),
    },
    frequencyAnalyzer: {
      vote: faVote,
      conf: faConf,
      note: faNote,
      digitHint: pickDigit(faVote, b12 + b30 + d1),
    },
    hybridIntelligence: {
      vote: hyVote,
      conf: hyConf,
      note: hyNote,
      digitHint: pickDigit(hyVote, Math.round(lagB * 3 + lagS * 2) + d0),
    },
    repeatTrade: {
      vote: rtVote,
      conf: rtConf,
      note: rtNote,
      digitHint: pickDigit(rtVote, d0 * 2 + stayCount),
    },
    upDownTrend: {
      vote: udVote,
      conf: udConf,
      note: udNote,
      digitHint: pickDigit(udVote, Math.round(ema4 * 2)),
    },
    mathCalculator: {
      vote: mcVote,
      conf: mcConf,
      note: mcNote,
      digitHint: pickDigit(mcVote, fibVal + root1 + root2),
    },
  };
}

export function evaluateBuiltInStrategies(
  input: BuiltInStrategiesInput
): BuiltInStrategiesAnalysis {
  const {
    period,
    numsDesc,
    sizesDesc,
    isK3,
    conservativeMode = false,
    intensityCap = 78,
    userCalcMasterVote,
    backtestSummary,
    twelveCore,
  } = input;

  const config = normalizeBuiltInConfig(input.config);
  const n = sizesDesc.length;
  const s0 = sizesDesc[0] || 'BIG';
  let dragonStreak = 1;
  for (let i = 1; i < Math.min(n, 20); i++) {
    if (sizesDesc[i] === s0) dragonStreak++;
    else break;
  }
  const isDragonLocked = dragonStreak >= 3;

  // 1. Causal Trailing 100-Round Walk-Forward Calibration for all 6 Built-In Strategies
  const evalWindow = Math.min(100, Math.max(0, n - 18));
  const ids = BUILTIN_STRATEGY_CATALOG.map((m) => m.id);
  const trackers: Record<
    BuiltInStrategyId,
    { l1Hits: number; u2Hits: number; busts: number; inLoss: number; total: number }
  > = {
    patternMaster: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    frequencyAnalyzer: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    hybridIntelligence: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    repeatTrade: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    upDownTrend: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    mathCalculator: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
  };

  let combL1Hits = 0;
  let combU2Hits = 0;
  let combBusts = 0;
  let combInLoss = 0;
  let combTotal = 0;

  for (let idx = evalWindow; idx >= 1; idx--) {
    const actual = sizesDesc[idx - 1];
    const roundRes = computeSingleRoundStrategiesAt({
      idx,
      period,
      numsDesc,
      sizesDesc,
      isK3,
    });

    // Causal weighted vote of currently enabled strategies
    let cBig = 0;
    let cSmall = 0;
    let enabledThisRound = 0;
    for (const id of ids) {
      if (!config[id]) continue;
      enabledThisRound++;
      const tr = trackers[id];
      const u2Rate = tr.u2Hits / Math.max(1, tr.u2Hits + tr.busts);
      const w = Math.exp(clamp(u2Rate - 0.72, -0.25, 0.25) * 3.5);
      if (roundRes[id].vote === 'BIG') cBig += w;
      else cSmall += w;
    }

    const combCall: BuiltInSide =
      enabledThisRound === 0
        ? roundRes.hybridIntelligence.vote
        : cBig >= cSmall
        ? 'BIG'
        : 'SMALL';
    combTotal++;
    if (combCall === actual) {
      combL1Hits++;
      combU2Hits++;
      combInLoss = 0;
    } else {
      combInLoss++;
      if (combInLoss >= 2) {
        combBusts++;
        combInLoss = 0;
      }
    }

    for (const id of ids) {
      const tr = trackers[id];
      tr.total++;
      if (roundRes[id].vote === actual) {
        tr.l1Hits++;
        tr.u2Hits++;
        tr.inLoss = 0;
      } else {
        tr.inLoss++;
        if (tr.inLoss >= 2) {
          tr.busts++;
          tr.inLoss = 0;
        }
      }
    }
  }

  // 2. Evaluate Live Target Round (idx = 0)
  const liveSignals = computeSingleRoundStrategiesAt({
    idx: 0,
    period,
    numsDesc,
    sizesDesc,
    isK3,
    userCalcMasterVote,
    backtestSummary,
    twelveCore,
  });

  const statById = {} as Record<
    BuiltInStrategyId,
    { trailL1Pct: number; trailU2Pct: number; trailBusts: number; rawWeight: number }
  >;

  let activeTotalWeight = 0;
  let bigWeight = 0;
  let smallWeight = 0;

  for (const id of ids) {
    const tr = trackers[id];
    const l1 = evalWindow >= 10 ? Math.round((tr.l1Hits / Math.max(1, tr.total)) * 100) : 55;
    const closed = tr.u2Hits + tr.busts;
    const u2 =
      evalWindow >= 10 && closed > 0 ? Math.round((tr.u2Hits / closed) * 100) : 80;
    const bustPenalty = tr.busts * 0.038;
    const edgeScore = (u2 - 72) / 100 + (l1 - 50) / 180 - bustPenalty;
    const dynWeight = clamp(Math.exp(edgeScore * 2.3), 0.7, 2.4) * (liveSignals[id].conf / 82);

    statById[id] = {
      trailL1Pct: l1,
      trailU2Pct: u2,
      trailBusts: tr.busts,
      rawWeight: dynWeight,
    };

    if (config[id]) {
      activeTotalWeight += dynWeight;
      if (liveSignals[id].vote === 'BIG') bigWeight += dynWeight;
      else smallWeight += dynWeight;
    }
  }

  const enabledCount = ids.filter((id) => config[id]).length;
  const fallbackSide = liveSignals.hybridIntelligence.vote;
  let consensusSize: BuiltInSide =
    enabledCount === 0 ? fallbackSide : bigWeight >= smallWeight ? 'BIG' : 'SMALL';
  if (isDragonLocked) {
    consensusSize = s0;
  }

  const denomW = Math.max(0.01, bigWeight + smallWeight);
  const bigWeightPct =
    enabledCount === 0
      ? consensusSize === 'BIG'
        ? 55
        : 45
      : Math.round((bigWeight / denomW) * 100);
  const smallWeightPct = 100 - bigWeightPct;

  const strategies: BuiltInStrategyVote[] = BUILTIN_STRATEGY_CATALOG.map((meta) => {
    const sig = liveSignals[meta.id];
    const st = statById[meta.id];
    const isEnabled = config[meta.id];
    const weightPct =
      isEnabled && activeTotalWeight > 0
        ? Math.round((st.rawWeight / activeTotalWeight) * 1000) / 10
        : 0;
    return {
      id: meta.id,
      name: meta.name,
      shortTag: meta.shortTag,
      description: meta.description,
      enabled: isEnabled,
      vote: sig.vote,
      confidencePct: conservativeMode ? Math.min(intensityCap, sig.conf) : sig.conf,
      weightPct,
      trailL1Pct: st.trailL1Pct,
      trailU2Pct: st.trailU2Pct,
      trailBusts: st.trailBusts,
      preferredDigit: sig.digitHint,
      signalNote: sig.note,
    };
  });

  const alignedCount = strategies.filter((s) => s.enabled && s.vote === consensusSize).length;
  const combClosed = combU2Hits + combBusts;
  const combinedCausalL1Pct =
    evalWindow >= 10 ? Math.round((combL1Hits / Math.max(1, combTotal)) * 100) : 56;
  const combinedCausalU2Pct =
    evalWindow >= 10 && combClosed > 0 ? Math.round((combU2Hits / combClosed) * 100) : 81;

  // Compute digit affinity boosts within the consensusSize pool from enabled strategies
  const pool = getPool(consensusSize, isK3);
  const digitBoostScores: Record<number, number> = {};
  for (const d of pool) digitBoostScores[d] = 0.05;

  for (const s of strategies) {
    if (!s.enabled) continue;
    const mappedDigit = pool.includes(s.preferredDigit)
      ? s.preferredDigit
      : pool[Math.abs(s.preferredDigit) % pool.length];
    const boost = (s.weightPct / 100) * (s.vote === consensusSize ? 1.0 : 0.35);
    digitBoostScores[mappedDigit] = (digitBoostScores[mappedDigit] || 0) + boost;
  }

  // Factor trailing digit frequencies for precision tie-breaking
  const freqMap: Record<number, number> = {};
  const scanN = Math.min(n, 160);
  for (let i = 0; i < scanN; i++) {
    const val = numsDesc[i];
    if (digitBoostScores[val] !== undefined) {
      freqMap[val] = (freqMap[val] || 0) + (i < 40 ? 1.3 : 0.8);
    }
  }
  for (const d of pool) {
    digitBoostScores[d] += (freqMap[d] || 0) * 0.012;
  }

  const rankedPool = [...pool].sort((a, b) => digitBoostScores[b] - digitBoostScores[a]);
  const dA = rankedPool[0];
  const dB = rankedPool[1] !== undefined ? rankedPool[1] : rankedPool[0];
  const preferredPair: [number, number] = [Math.min(dA, dB), Math.max(dA, dB)];
  const preferredSingleDigit9X = dA;

  const avgActiveConf =
    enabledCount > 0
      ? strategies.filter((s) => s.enabled).reduce((acc, s) => acc + s.confidencePct, 0) /
        enabledCount
      : 80;
  const rawConsensusConf = clamp(
    Math.round(avgActiveConf + Math.max(0, alignedCount - 3) * 1.8 + (isDragonLocked ? 2 : 0)),
    78,
    99
  );
  const consensusConfidencePct = conservativeMode
    ? Math.min(intensityCap, rawConsensusConf)
    : rawConsensusConf;

  const summaryLabel = `${enabledCount}/6 ACTIVE -> ${consensusSize} (${alignedCount}/${Math.max(1, enabledCount)} Aligned · 1-2 LVL ${combinedCausalU2Pct}%)`;

  return {
    config,
    enabledCount,
    totalCount: 6,
    consensusSize,
    consensusConfidencePct,
    alignedCount,
    bigWeightPct,
    smallWeightPct,
    combinedCausalL1Pct,
    combinedCausalU2Pct,
    preferredPair,
    preferredSingleDigit9X,
    digitBoostScores,
    strategies,
    summaryLabel,
  };
}
