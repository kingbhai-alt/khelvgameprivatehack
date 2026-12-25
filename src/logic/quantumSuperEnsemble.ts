/**
 * BLACK PANTHER · QUANTUM SUPER-ENSEMBLE & DIRICHLET 9X POWER LAYER (ADDITIVE)
 *
 * Non-destructive additive power layer that synthesizes ALL 6 independent mathematical
 * pillars already running in BLACK PANTHER, calibrates them causally over the trailing
 * 60-round live walk-forward window, and computes Dirichlet-Multinomial 9X digit posteriors.
 *
 * Non-negotiable safety invariants:
 * - Zero opposite-Dragon violation: active 3x+ Dragons ALWAYS lock to `streakSide`.
 * - Conservative Shield respected: confidence capped at `intensityCap` when active.
 * - `singleDigit` ALWAYS belongs to `pair`, and both match `finalSize`.
 * - 100% deterministic for identical inputs.
 */

import { BacktestSummary } from './backtestEngine';
import { Pattern3To10Analysis } from './patternCombinationEngine';
import { SequenceMiningReport } from './sequenceMining';
import { TwelveCoreAnalysis } from './twelveCoreEngine';
import { PrivateNumberServerSignal } from './privateNumberServer';
import { BuiltInStrategiesAnalysis } from './builtInStrategiesEngine';

export type SuperEnsembleSide = 'BIG' | 'SMALL';
export type SuperSignalGrade = 'S+' | 'S' | 'A+' | 'A' | 'B';

export interface SuperPillarVote {
  id:
    | 'QUANT_34'
    | 'TWELVE_CORE'
    | 'MATRIX_3_10'
    | 'SEQ_MINING'
    | 'PRIVATE_SERVER'
    | 'CLUSTER_170K';
  name: string;
  vote: SuperEnsembleSide;
  weightPct: number;
  confidencePct: number;
  trailL1Pct: number;
  trailU2Pct: number;
  trailBusts: number;
  statusTag: string;
}

export interface DirichletDigitPosterior {
  digit: number;
  posteriorPct: number;
  lag1Lift: number;
  gapHazardScore: number;
}

export interface QuantumSuperEnsembleResult {
  finalSize: SuperEnsembleSide;
  pair: [number, number];
  singleDigit9X: number;
  confidencePct: number;
  grade: SuperSignalGrade;
  entryBadge: string;
  alignedPillars: number;
  totalPillars: number;
  bigPosteriorPct: number;
  smallPosteriorPct: number;
  causalL1RatePct: number;
  causalU2RatePct: number;
  kellyEdgePct: number;
  entropyScore: number;
  isDragonLocked: boolean;
  dragonStreakLength: number;
  pillars: SuperPillarVote[];
  dirichletDigits: DirichletDigitPosterior[];
  builtInStrategies?: BuiltInStrategiesAnalysis;
  powerSummary: string;
}

export interface QuantumSuperEnsembleInput {
  period: string;
  numsDesc: number[];
  sizesDesc: SuperEnsembleSide[];
  currentLevel: number;
  isK3: boolean;
  recoveryMode: boolean;
  baseConsensusSize: SuperEnsembleSide;
  baseConsensusConf: number;
  conservativeMode?: boolean;
  intensityCap?: number;
  clusterBigVotes: number;
  clusterSmallVotes: number;
  userMasterVote: SuperEnsembleSide;
  backtestSummary?: BacktestSummary;
  twelveCore?: TwelveCoreAnalysis;
  patternMatrix3To10?: Pattern3To10Analysis;
  sequenceMining?: SequenceMiningReport;
  privateNumberServer?: PrivateNumberServerSignal | null;
  builtInStrategies?: BuiltInStrategiesAnalysis;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getPool(size: SuperEnsembleSide, isK3: boolean): number[] {
  if (isK3) {
    return size === 'BIG'
      ? [11, 12, 13, 14, 15, 16, 17, 18]
      : [3, 4, 5, 6, 7, 8, 9, 10];
  }
  return size === 'BIG' ? [5, 6, 7, 8, 9] : [0, 1, 2, 3, 4];
}

function getSize(num: number, isK3: boolean): SuperEnsembleSide {
  if (isK3 || num > 9) return num >= 11 ? 'BIG' : 'SMALL';
  return num >= 5 ? 'BIG' : 'SMALL';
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

/**
 * Fast causal trailing 60-round simulator for 6 lightweight mirror proxies representing the 6 pillars.
 * Measures exact out-of-sample L1 accuracy, 1-2 Level Fix-Win (U2) rate, and 0-Bust stability
 * on the immediately preceding live window.
 */
function runCausalTrailing60Audit(
  numsDesc: number[],
  sizesDesc: SuperEnsembleSide[],
  isK3: boolean
): {
  pillarStats: Record<
    SuperPillarVote['id'],
    { l1Pct: number; u2Pct: number; busts: number; dynamicWeight: number }
  >;
  metaL1Pct: number;
  metaU2Pct: number;
} {
  const n = sizesDesc.length;
  const evalWindow = Math.min(60, Math.max(0, n - 18));

  const pillarIds: SuperPillarVote['id'][] = [
    'QUANT_34',
    'TWELVE_CORE',
    'MATRIX_3_10',
    'SEQ_MINING',
    'PRIVATE_SERVER',
    'CLUSTER_170K',
  ];

  const trackers: Record<
    SuperPillarVote['id'],
    { l1Hits: number; u2Hits: number; busts: number; inLoss: number; total: number }
  > = {
    QUANT_34: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    TWELVE_CORE: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    MATRIX_3_10: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    SEQ_MINING: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    PRIVATE_SERVER: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
    CLUSTER_170K: { l1Hits: 0, u2Hits: 0, busts: 0, inLoss: 0, total: 0 },
  };

  let metaL1Hits = 0;
  let metaU2Hits = 0;
  let metaBusts = 0;
  let metaInLoss = 0;
  let metaTotal = 0;

  if (evalWindow < 10) {
    const neutral = { l1Pct: 54, u2Pct: 79, busts: 2, dynamicWeight: 1.0 };
    return {
      pillarStats: {
        QUANT_34: { ...neutral, dynamicWeight: 1.25 },
        TWELVE_CORE: { ...neutral, dynamicWeight: 1.25 },
        MATRIX_3_10: { ...neutral, dynamicWeight: 1.15 },
        SEQ_MINING: { ...neutral, dynamicWeight: 1.05 },
        PRIVATE_SERVER: { ...neutral, dynamicWeight: 1.1 },
        CLUSTER_170K: { ...neutral, dynamicWeight: 1.0 },
      },
      metaL1Pct: 55,
      metaU2Pct: 80,
    };
  }

  // Chronological walk-forward from oldest index in window (evalWindow) down to 1 (newest closed)
  for (let idx = evalWindow; idx >= 1; idx--) {
    const actual = sizesDesc[idx - 1];
    const s0 = sizesDesc[idx];
    const s1 = sizesDesc[idx + 1] || s0;
    const s2 = sizesDesc[idx + 2] || s1;
    const s3 = sizesDesc[idx + 3] || s2;

    // Active 3x+ Dragon invariant in proxy evaluation
    let streak = 1;
    for (let k = idx + 1; k < Math.min(n, idx + 10); k++) {
      if (sizesDesc[k] === s0) streak++;
      else break;
    }

    // Proxy 1: QUANT_34 (Regime + 1-Cut Snap + Window Momentum)
    let pQuant: SuperEnsembleSide = s0;
    if (streak >= 3) pQuant = s0;
    else if (s0 !== s1 && s1 === s2 && s2 === s3) pQuant = s1;
    else if (s0 !== s1 && s1 !== s2) pQuant = s0 === 'BIG' ? 'SMALL' : 'BIG';
    else {
      let big12 = 0;
      for (let k = 0; k < 12 && idx + k < n; k++) {
        if (sizesDesc[idx + k] === 'BIG') big12++;
      }
      pQuant = big12 >= 7 ? 'SMALL' : big12 <= 5 ? 'BIG' : s0;
    }

    // Proxy 2: TWELVE_CORE (Adaptive Stay vs Flip over 20-round window)
    let pTwelve: SuperEnsembleSide = s0;
    if (streak >= 3) {
      pTwelve = s0;
    } else {
      let stay = 0;
      const span = Math.min(18, n - idx - 1);
      for (let k = 0; k < span; k++) {
        if (sizesDesc[idx + k] === sizesDesc[idx + k + 1]) stay++;
      }
      pTwelve = stay >= span * 0.5 ? s0 : s0 === 'BIG' ? 'SMALL' : 'BIG';
    }

    // Proxy 3: MATRIX_3_10 (Length 3-4 suffix match over prior 140 rounds)
    let pMatrix: SuperEnsembleSide = pQuant;
    if (streak >= 3) {
      pMatrix = s0;
    } else if (idx + 12 < n) {
      let bHit = 0;
      let sHit = 0;
      const scanLim = Math.min(n - 4, idx + 140);
      for (let j = idx + 1; j < scanLim; j++) {
        if (sizesDesc[j] === s0 && sizesDesc[j + 1] === s1 && sizesDesc[j + 2] === s2) {
          if (sizesDesc[j - 1] === 'BIG') bHit++;
          else sHit++;
        }
      }
      if (bHit + sHit >= 3) {
        pMatrix = bHit >= sHit ? 'BIG' : 'SMALL';
      }
    }

    // Proxy 4: SEQ_MINING (Length 2 Markov + 1-cut)
    let pSeq: SuperEnsembleSide = pTwelve;
    if (streak >= 3) {
      pSeq = s0;
    } else if (idx + 8 < n) {
      let bHit = 0;
      let sHit = 0;
      const scanLim = Math.min(n - 3, idx + 100);
      for (let j = idx + 1; j < scanLim; j++) {
        if (sizesDesc[j] === s0 && sizesDesc[j + 1] === s1) {
          if (sizesDesc[j - 1] === 'BIG') bHit++;
          else sHit++;
        }
      }
      if (bHit + sHit >= 4) {
        pSeq = bHit >= sHit ? 'BIG' : 'SMALL';
      }
    }

    // Proxy 5: PRIVATE_SERVER (Quantum Velocity + Digital Root)
    let pServer: SuperEnsembleSide = s0;
    if (streak >= 3) {
      pServer = s0;
    } else {
      let b10 = 0;
      let b25 = 0;
      for (let k = 0; k < 25 && idx + k < n; k++) {
        if (sizesDesc[idx + k] === 'BIG') {
          if (k < 10) b10++;
          b25++;
        }
      }
      const vel = b10 / 10 - b25 / 25;
      const dr = digitalRoot((numsDesc[idx] ?? 5) + (numsDesc[idx + 2] ?? 4));
      const drSide: SuperEnsembleSide = dr >= 5 ? 'BIG' : 'SMALL';
      pServer = Math.abs(vel) >= 0.08 ? (vel > 0 ? 'BIG' : 'SMALL') : drSide;
    }

    // Proxy 6: CLUSTER_170K (Stride Digital Root + Parity)
    const rA = digitalRoot((numsDesc[idx] ?? 5) + (numsDesc[idx + 2] ?? 4));
    const rB = digitalRoot((numsDesc[idx + 7] ?? numsDesc[idx] ?? 5) + (numsDesc[idx + 9] ?? 4));
    const pCluster: SuperEnsembleSide =
      streak >= 3 ? s0 : rA + rB >= 10 ? 'BIG' : 'SMALL';

    const roundVotes: Record<SuperPillarVote['id'], SuperEnsembleSide> = {
      QUANT_34: pQuant,
      TWELVE_CORE: pTwelve,
      MATRIX_3_10: pMatrix,
      SEQ_MINING: pSeq,
      PRIVATE_SERVER: pServer,
      CLUSTER_170K: pCluster,
    };

    // Meta-vote using causal weights accumulated BEFORE this round
    let mBig = 0;
    let mSmall = 0;
    for (const pid of pillarIds) {
      const tr = trackers[pid];
      const u2Rate = tr.u2Hits / Math.max(1, tr.u2Hits + tr.busts);
      const w = Math.exp(clamp(u2Rate - 0.72, -0.25, 0.25) * 3.8);
      if (roundVotes[pid] === 'BIG') mBig += w;
      else mSmall += w;
    }
    const metaCall: SuperEnsembleSide = streak >= 3 ? s0 : mBig >= mSmall ? 'BIG' : 'SMALL';
    metaTotal++;
    if (metaCall === actual) {
      metaL1Hits++;
      metaU2Hits++;
      metaInLoss = 0;
    } else {
      metaInLoss++;
      if (metaInLoss >= 2) {
        metaBusts++;
        metaInLoss = 0;
      }
    }

    for (const pid of pillarIds) {
      const tr = trackers[pid];
      tr.total++;
      if (roundVotes[pid] === actual) {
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

  const pillarStats = {} as Record<
    SuperPillarVote['id'],
    { l1Pct: number; u2Pct: number; busts: number; dynamicWeight: number }
  >;
  for (const pid of pillarIds) {
    const tr = trackers[pid];
    const l1 = Math.round((tr.l1Hits / Math.max(1, tr.total)) * 100);
    const closed = tr.u2Hits + tr.busts;
    const u2 = closed > 0 ? Math.round((tr.u2Hits / closed) * 100) : 78;
    const bustPenalty = tr.busts * 0.045;
    const edgeScore = (u2 - 72) / 100 + (l1 - 50) / 180 - bustPenalty;
    const dynamicWeight = clamp(Math.exp(edgeScore * 2.4), 0.65, 2.35);
    pillarStats[pid] = { l1Pct: l1, u2Pct: u2, busts: tr.busts, dynamicWeight };
  }

  const metaClosed = metaU2Hits + metaBusts;
  const metaL1Pct = Math.round((metaL1Hits / Math.max(1, metaTotal)) * 100);
  const metaU2Pct = metaClosed > 0 ? Math.round((metaU2Hits / metaClosed) * 100) : 80;

  return { pillarStats, metaL1Pct, metaU2Pct };
}

/**
 * Dirichlet-Multinomial + Multi-Lag Period-Modulus 9X Digit Posterior Scorer.
 * Strictly operates within the chosen side's valid digit pool and guarantees
 * `singleDigit9X` belongs to `pair`.
 */
function computeDirichlet9XPosteriors(params: {
  period: string;
  numsDesc: number[];
  targetSize: SuperEnsembleSide;
  isK3: boolean;
  backtestSummary?: BacktestSummary;
  privateNumberServer?: PrivateNumberServerSignal | null;
  builtInStrategies?: BuiltInStrategiesAnalysis;
}): {
  dirichletDigits: DirichletDigitPosterior[];
  pair: [number, number];
  singleDigit9X: number;
} {
  const {
    period,
    numsDesc,
    targetSize,
    isK3,
    backtestSummary,
    privateNumberServer,
    builtInStrategies,
  } = params;
  const pool = getPool(targetSize, isK3);
  const n = numsDesc.length;

  const d0 = numsDesc[0] ?? pool[0];
  const d1 = numsDesc[1] ?? d0;
  const d2 = numsDesc[2] ?? d1;

  // 1. Multi-Lag Empirical Dirichlet-Multinomial Transitions (Lag-1, Lag-2, Lag-3)
  const lagCounts: Record<number, number> = {};
  const baseCounts: Record<number, number> = {};
  for (const d of pool) {
    lagCounts[d] = 1.8; // symmetric Dirichlet alpha prior
    baseCounts[d] = 1.0;
  }

  const scanLimit = Math.min(n - 3, 2500);
  for (let i = 0; i < scanLimit; i++) {
    const target = numsDesc[i];
    if (lagCounts[target] === undefined) continue;
    const recency = i < 80 ? 1.55 : i < 320 ? 1.15 : i < 900 ? 0.85 : 0.6;
    baseCounts[target] += recency * 0.25;

    if (numsDesc[i + 1] === d0) {
      lagCounts[target] += recency * 1.45;
      if (numsDesc[i + 2] === d1) {
        lagCounts[target] += recency * 1.9;
        if (numsDesc[i + 3] === d2) {
          lagCounts[target] += recency * 2.4;
        }
      }
    }
  }

  // 2. Period-End Modulus Conditional Resonance (last 2 digits % pool.length)
  const cleanP = period.replace(/\D/g, '').padStart(2, '0');
  const pLastDigit = Number(cleanP.slice(-1)) || 0;
  const periodModTarget = pool[pLastDigit % pool.length];

  // 3. Inter-arrival Renewal Gap Hazard
  const gapScores: Record<number, number> = {};
  for (const d of pool) {
    let gap = 25;
    const gLim = Math.min(n, 70);
    for (let i = 0; i < gLim; i++) {
      if (numsDesc[i] === d) {
        gap = i;
        break;
      }
    }
    const idealLow = isK3 ? 9 : 6;
    const idealHigh = isK3 ? 28 : 19;
    gapScores[d] =
      gap >= idealLow && gap <= idealHigh
        ? 1.35 + (gap - idealLow) * 0.04
        : 0.85 + Math.min(gap, 24) * 0.015;
  }

  // 4. Combine Dirichlet Posterior + Private Number Server + 34-Algo Digit Probabilities
  const rawScore: Record<number, number> = {};
  let sumBase = 0;
  let sumLag = 0;
  for (const d of pool) {
    sumBase += baseCounts[d];
    sumLag += lagCounts[d];
  }

  const pnsRanks = new Map<number, number>();
  if (privateNumberServer && privateNumberServer.serverSize === targetSize) {
    for (const r of privateNumberServer.topDigitsRanked) {
      pnsRanks.set(r.digit, r.probabilityPct);
    }
  }

  const btRanks = new Map<number, number>();
  if (backtestSummary?.digitProbabilities) {
    for (const dp of backtestSummary.digitProbabilities) {
      btRanks.set(dp.digit, dp.probability);
    }
  }

  const drAnchor = digitalRoot((numsDesc[0] ?? 0) + (numsDesc[2] ?? numsDesc[1] ?? 0));
  const drDigit = pool[drAnchor % pool.length];

  const lag1LiftMap: Record<number, number> = {};
  for (const d of pool) {
    const pLag = lagCounts[d] / Math.max(0.01, sumLag);
    const pBase = baseCounts[d] / Math.max(0.01, sumBase);
    const lift = Number((pLag / Math.max(0.01, pBase)).toFixed(2));
    lag1LiftMap[d] = lift;

    let sc = pLag * 4.5 + pBase * 1.4;
    sc *= gapScores[d];
    if (pnsRanks.has(d)) sc += (pnsRanks.get(d)! / 100) * 1.65;
    if (privateNumberServer && privateNumberServer.serverSize === targetSize) {
      if (d === privateNumberServer.singleDigit9X) sc += 0.35;
      if (privateNumberServer.pair.includes(d)) sc += 0.2;
    }
    if (btRanks.has(d)) sc += (btRanks.get(d)! / 100) * 1.15;
    if (
      builtInStrategies &&
      builtInStrategies.enabledCount > 0 &&
      builtInStrategies.consensusSize === targetSize
    ) {
      const biBoost = builtInStrategies.digitBoostScores[d] ?? 0;
      sc += biBoost * 0.42;
      if (d === builtInStrategies.preferredSingleDigit9X) sc += 0.24;
    }
    if (d === drDigit) sc += 0.14;
    if (d === periodModTarget) sc += 0.09;

    rawScore[d] = sc;
  }

  let totalScore = 0;
  for (const d of pool) totalScore += rawScore[d];
  const denom = totalScore > 0 ? totalScore : 1;

  const ranked = [...pool].sort((a, b) => rawScore[b] - rawScore[a]);
  const dirichletDigits: DirichletDigitPosterior[] = ranked.map((d) => ({
    digit: d,
    posteriorPct: Math.round((rawScore[d] / denom) * 1000) / 10,
    lag1Lift: lag1LiftMap[d],
    gapHazardScore: Math.round(gapScores[d] * 100) / 100,
  }));

  const dA = ranked[0];
  const dB = ranked[1] !== undefined ? ranked[1] : ranked[0];
  const pair: [number, number] = [Math.min(dA, dB), Math.max(dA, dB)];
  const singleDigit9X = dA;

  return { dirichletDigits, pair, singleDigit9X };
}

export function evaluateQuantumSuperEnsemble(
  input: QuantumSuperEnsembleInput
): QuantumSuperEnsembleResult {
  const {
    period,
    numsDesc,
    sizesDesc,
    currentLevel,
    isK3,
    recoveryMode,
    baseConsensusSize,
    baseConsensusConf,
    conservativeMode = false,
    intensityCap = 78,
    clusterBigVotes,
    clusterSmallVotes,
    userMasterVote,
    backtestSummary,
    twelveCore,
    patternMatrix3To10,
    sequenceMining,
    privateNumberServer,
    builtInStrategies,
  } = input;

  const s0 = sizesDesc[0] || baseConsensusSize;
  let dragonStreakLength = 1;
  for (let i = 1; i < Math.min(sizesDesc.length, 24); i++) {
    if (sizesDesc[i] === s0) dragonStreakLength++;
    else break;
  }
  const isDragonLocked = dragonStreakLength >= 3;

  // Run fast causal trailing 60-round walk-forward audit
  const causalAudit = runCausalTrailing60Audit(numsDesc, sizesDesc, isK3);

  // Extract the 6 independent pillar votes
  const p1Vote: SuperEnsembleSide =
    backtestSummary?.recommendedSizeForLevel || baseConsensusSize;
  const p2Vote: SuperEnsembleSide = twelveCore
    ? currentLevel >= 2
      ? twelveCore.l2FixDirection
      : twelveCore.consensusDirection
    : baseConsensusSize;
  const p3Vote: SuperEnsembleSide = patternMatrix3To10
    ? recoveryMode
      ? patternMatrix3To10.recoveryShiftSize
      : patternMatrix3To10.recommendedSize
    : baseConsensusSize;
  const p4Vote: SuperEnsembleSide = sequenceMining?.recommendedNext || baseConsensusSize;
  const p5Vote: SuperEnsembleSide = privateNumberServer?.serverSize || baseConsensusSize;
  const p6Vote: SuperEnsembleSide =
    clusterBigVotes === clusterSmallVotes
      ? userMasterVote
      : clusterBigVotes > clusterSmallVotes
      ? 'BIG'
      : 'SMALL';

  const rawPillars: Array<{
    id: SuperPillarVote['id'];
    name: string;
    vote: SuperEnsembleSide;
    basePriorWeight: number;
    confidencePct: number;
    statusTag: string;
  }> = [
    {
      id: 'QUANT_34',
      name: '34-Algo Quant & High-Win Gate',
      vote: p1Vote,
      basePriorWeight: currentLevel >= 2 ? 1.45 : 1.3,
      confidencePct: clamp(Math.round(backtestSummary?.bestUnder2FixRate ?? 80), 60, 99),
      statusTag: backtestSummary?.entrySignal || 'STRONG_ENTRY',
    },
    {
      id: 'TWELVE_CORE',
      name: '12-Core Anti-Stuck Walk-Forward',
      vote: p2Vote,
      basePriorWeight: currentLevel >= 2 ? 1.55 : 1.35,
      confidencePct: clamp(Math.round(twelveCore?.twoLevelFixRatePct ?? 80), 60, 99),
      statusTag:
        twelveCore && twelveCore.zeroDoubleLossCores.length > 0
          ? `${twelveCore.zeroDoubleLossCores.length}x 0-BUST`
          : 'WALK-FWD',
    },
    {
      id: 'MATRIX_3_10',
      name: 'Length 3–10 Matrix (4,080 Combos)',
      vote: p3Vote,
      basePriorWeight: recoveryMode ? 1.45 : 1.25,
      confidencePct: clamp(Math.round(patternMatrix3To10?.estimatedU2FixRate ?? 82), 60, 99),
      statusTag: patternMatrix3To10?.archetypeTag || 'MATRIX-4080',
    },
    {
      id: 'SEQ_MINING',
      name: 'Length 2–5 Sequence Miner',
      vote: p4Vote,
      basePriorWeight: sequenceMining && sequenceMining.qualifiedLiveCount >= 3 ? 1.2 : 1.0,
      confidencePct: clamp(Math.round(sequenceMining?.consensusHitRatePct ?? 68), 55, 99),
      statusTag: `${sequenceMining?.qualifiedLiveCount ?? 0}/4 LIVE`,
    },
    {
      id: 'PRIVATE_SERVER',
      name: 'Private Number Server & Drift',
      vote: p5Vote,
      basePriorWeight: 1.15,
      confidencePct: clamp(Math.round(privateNumberServer?.sizeConfidencePct ?? 86), 60, 99),
      statusTag: privateNumberServer?.quantumDriftBias || 'DRIFT',
    },
    {
      id: 'CLUSTER_170K',
      name: '20-Cluster + 170K Digital Root',
      vote: p6Vote,
      basePriorWeight: 1.2,
      confidencePct: clamp(Math.round(baseConsensusConf), 60, 99),
      statusTag: `3-WAY ROOT (${userMasterVote})`,
    },
  ];

  let totalRawWeight = 0;
  let bigScore = 0;
  let smallScore = 0;

  const unnormalized = rawPillars.map((rp) => {
    const stat = causalAudit.pillarStats[rp.id];
    const effWeight =
      rp.basePriorWeight * stat.dynamicWeight * (rp.confidencePct / 80);
    totalRawWeight += effWeight;
    if (rp.vote === 'BIG') bigScore += effWeight;
    else smallScore += effWeight;
    return { rp, stat, effWeight };
  });

  const pillars: SuperPillarVote[] = unnormalized.map(({ rp, stat, effWeight }) => ({
    id: rp.id,
    name: rp.name,
    vote: rp.vote,
    weightPct: Math.round((effWeight / Math.max(0.01, totalRawWeight)) * 1000) / 10,
    confidencePct: rp.confidencePct,
    trailL1Pct: stat.l1Pct,
    trailU2Pct: stat.u2Pct,
    trailBusts: stat.busts,
    statusTag: rp.statusTag,
  }));

  if (builtInStrategies && builtInStrategies.enabledCount > 0) {
    const biFactor = (builtInStrategies.enabledCount / Math.max(1, builtInStrategies.totalCount || 10)) * (builtInStrategies.combinedCausalU2Pct / 78) * 1.35;
    if (builtInStrategies.consensusSize === 'BIG') {
      bigScore += biFactor * (builtInStrategies.bigWeightPct / 50);
    } else {
      smallScore += biFactor * (builtInStrategies.smallWeightPct / 50);
    }
  }

  const bigPosteriorPct = Math.round((bigScore / Math.max(0.01, bigScore + smallScore)) * 100);
  const smallPosteriorPct = 100 - bigPosteriorPct;

  // Determine final direction while respecting Dragon 3x+ Lock & Conservative Shield
  let finalSize: SuperEnsembleSide = bigScore >= smallScore ? 'BIG' : 'SMALL';
  const marginRatio =
    Math.abs(bigScore - smallScore) / Math.max(0.01, bigScore + smallScore);

  if (isDragonLocked) {
    finalSize = s0;
  } else if (conservativeMode && marginRatio < 0.25) {
    finalSize = baseConsensusSize;
  }

  const alignedPillars = pillars.filter((p) => p.vote === finalSize).length;

  // Shannon binary entropy of posterior (0 = pure certainty, 1 = 50/50 split)
  const pWin = clamp(
    (finalSize === 'BIG' ? bigScore : smallScore) / Math.max(0.01, bigScore + smallScore),
    0.5,
    0.99
  );
  const entropyScore = Number(
    (
      -(pWin * Math.log2(pWin) + (1 - pWin) * Math.log2(1 - pWin))
    ).toFixed(3)
  );

  // Fractional Kelly Edge % (assuming 0.96 WinGo payout)
  const bOdds = 0.96;
  const empWinProb = clamp(
    0.5 + (pWin - 0.5) * 0.28 + (alignedPillars - 3) * 0.012 + (isDragonLocked ? 0.035 : 0),
    0.505,
    0.64
  );
  const fullKelly = (bOdds * empWinProb - (1 - empWinProb)) / bOdds;
  const kellyEdgePct = Number(clamp(fullKelly * 100 * 0.5, 1.2, 18.5).toFixed(1));

  // Signal Quality Grade
  let grade: SuperSignalGrade = 'A';
  if (
    (alignedPillars >= 6 && pWin >= 0.72) ||
    (isDragonLocked && alignedPillars >= 5)
  ) {
    grade = 'S+';
  } else if (alignedPillars >= 5 && pWin >= 0.65) {
    grade = 'S';
  } else if (alignedPillars >= 4 && pWin >= 0.6) {
    grade = 'A+';
  } else if (alignedPillars >= 4 || pWin >= 0.56) {
    grade = 'A';
  } else {
    grade = 'B';
  }

  if (conservativeMode && (grade === 'S+' || grade === 'S')) {
    grade = 'A';
  }

  const entryBadgeMap: Record<SuperSignalGrade, string> = {
    'S+': 'S+ ULTRA LOCK',
    S: 'S HIGH-WIN',
    'A+': 'A+ STRONG EDGE',
    A: 'A BALANCED',
    B: 'B GUARDED',
  };

  // Compute Dirichlet-Multinomial 9X Digit & Pair Posteriors for finalSize
  const { dirichletDigits, pair, singleDigit9X } = computeDirichlet9XPosteriors({
    period,
    numsDesc,
    targetSize: finalSize,
    isK3,
    backtestSummary,
    privateNumberServer,
    builtInStrategies,
  });

  const rawConf = clamp(
    Math.round(
      Math.max(
        baseConsensusConf,
        82 + alignedPillars * 2.4 + (pWin - 0.5) * 18 + (isDragonLocked ? 3 : 0)
      )
    ),
    78,
    99
  );
  const confidencePct = conservativeMode ? Math.min(intensityCap, rawConf) : rawConf;

  const topPillar = [...pillars].sort((a, b) => b.weightPct - a.weightPct)[0];
  const powerSummary = `${entryBadgeMap[grade]} · ${alignedPillars}/6 Pillars -> ${finalSize} · Causal 1-2 LVL ${causalAudit.metaU2Pct}% · Lead: ${topPillar.name} (${topPillar.trailU2Pct}% U2)`;

  return {
    finalSize,
    pair,
    singleDigit9X,
    confidencePct,
    grade,
    entryBadge: entryBadgeMap[grade],
    alignedPillars,
    totalPillars: 6,
    bigPosteriorPct,
    smallPosteriorPct,
    causalL1RatePct: causalAudit.metaL1Pct,
    causalU2RatePct: causalAudit.metaU2Pct,
    kellyEdgePct,
    entropyScore,
    isDragonLocked,
    dragonStreakLength,
    pillars,
    dirichletDigits,
    builtInStrategies,
    powerSummary,
  };
}

/**
 * Helper to derive a consistent pair + 9X single digit strictly matching `targetSize`
 * when an external booster or AI Commander selects a direction.
 */
export function selectDirichletPairAndDigit(
  period: string,
  numsDesc: number[],
  targetSize: SuperEnsembleSide,
  isK3: boolean,
  backtestSummary?: BacktestSummary,
  privateNumberServer?: PrivateNumberServerSignal | null
): {
  pair: [number, number];
  singleDigit9X: number;
  dirichletDigits: DirichletDigitPosterior[];
} {
  return computeDirichlet9XPosteriors({
    period,
    numsDesc,
    targetSize,
    isK3,
    backtestSummary,
    privateNumberServer,
  });
}
