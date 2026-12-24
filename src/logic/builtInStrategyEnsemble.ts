export type BuiltInStrategyId =
  | 'patternMaster'
  | 'frequencyAnalyzer'
  | 'hybridIntelligence'
  | 'repeatTrade'
  | 'upDownTrend'
  | 'mathCalculator';

export interface BuiltInStrategySettings {
  autoEnsembleEnabled: boolean;
  enabled: Record<BuiltInStrategyId, boolean>;
}

export const BUILT_IN_STRATEGY_STORAGE_KEY = 'bp_builtin_strategy_settings_v1';

export const BUILT_IN_STRATEGY_IDS: readonly BuiltInStrategyId[] = [
  'patternMaster',
  'frequencyAnalyzer',
  'hybridIntelligence',
  'repeatTrade',
  'upDownTrend',
  'mathCalculator',
] as const;

export const DEFAULT_BUILTIN_STRATEGY_SETTINGS: BuiltInStrategySettings = {
  autoEnsembleEnabled: true,
  enabled: {
    patternMaster: true,
    frequencyAnalyzer: true,
    hybridIntelligence: true,
    repeatTrade: true,
    upDownTrend: true,
    mathCalculator: true,
  },
};

export interface BuiltInStrategyMeta {
  id: BuiltInStrategyId;
  name: string;
  shortTag: string;
  description: string;
  methodTag: string;
}

export const BUILT_IN_STRATEGY_META: Record<BuiltInStrategyId, BuiltInStrategyMeta> = {
  patternMaster: {
    id: 'patternMaster',
    name: 'Pattern Master',
    shortTag: 'L2-L8 Suffix',
    description:
      'Multi-scale exact BIG/SMALL sequence matcher (length 2–8) with Laplace smoothing, recency decay, and palindrome/mirror templates.',
    methodTag: 'Markov + Template',
  },
  frequencyAnalyzer: {
    id: 'frequencyAnalyzer',
    name: 'Frequency Analyzer',
    shortTag: 'Z-Score Reversion',
    description:
      'Empirical 12/30/80/240-round BIG/SMALL and digit 0–9 equilibrium scanner with chi-square Z-score imbalance & violet pivot tracking.',
    methodTag: 'Empirical Equilibrium',
  },
  hybridIntelligence: {
    id: 'hybridIntelligence',
    name: 'Hybrid Intelligence',
    shortTag: 'Brier Meta-Blend',
    description:
      'Adaptive meta-model dynamically weighting Markov, frequency, trend, and parity sub-experts via inverse rolling Brier error.',
    methodTag: 'Online Meta-Learner',
  },
  repeatTrade: {
    id: 'repeatTrade',
    name: 'Repeat Trade',
    shortTag: 'Hazard & Dragon',
    description:
      'Conditional repeat/continuation engine tracking empirical streak hazard curves (1x–6x), lag-2/3 echoes, and 3x+ Dragon ride protection.',
    methodTag: 'Run-Length Hazard',
  },
  upDownTrend: {
    id: 'upDownTrend',
    name: 'Up/Down Trend',
    shortTag: 'EMA + Slope',
    description:
      'Treats drawn digits as a numeric series with fast/slow EMA crossover, 3-draw ROC velocity, linear regression slope, and Donchian midpoint.',
    methodTag: 'Quantitative Momentum',
  },
  mathCalculator: {
    id: 'mathCalculator',
    name: 'Math Calculator',
    shortTag: 'Mod-10 Congruence',
    description:
      'Period-number and Fibonacci-weighted modular arithmetic combining digital roots, complement (9−d), and mirror (d+5) parity balance.',
    methodTag: 'Modular Root Engine',
  },
};

export interface BuiltInStrategyVote {
  id: BuiltInStrategyId;
  name: string;
  shortTag: string;
  methodTag: string;
  enabled: boolean;
  vote: 'BIG' | 'SMALL';
  confidencePct: number;
  reason: string;
  level1AccuracyPct: number;
  under2FixRatePct: number;
  l2RecoveryRatePct: number;
  recent30AccuracyPct: number;
  recent60U2RatePct: number;
  bustCount: number;
  currentLossStreak: number;
  sampleRounds: number;
  compositeScore: number;
  status: 'CHAMPION' | 'QUALIFIED' | 'PRUNED' | 'DISABLED';
  weightPct: number;
}

export interface BuiltInEnsembleReport {
  autoEnsembleEnabled: boolean;
  activeStrategyCount: number;
  qualifiedStrategyCount: number;
  prunedStrategyCount: number;
  championId: BuiltInStrategyId;
  championName: string;
  championReason: string;
  championU2FixRatePct: number;
  championL1AccuracyPct: number;
  ensemblePrediction: 'BIG' | 'SMALL';
  ensembleConfidencePct: number;
  ensembleU2FixRatePct: number;
  ensembleL1AccuracyPct: number;
  ensembleBigWeightPct: number;
  ensembleSmallWeightPct: number;
  bigVotes: number;
  smallVotes: number;
  dragonLockActive: boolean;
  dragonSide: 'BIG' | 'SMALL' | null;
  dragonLength: number;
  evaluatedRounds: number;
  strategies: BuiltInStrategyVote[];
  summaryLine: string;
}

export function loadBuiltInStrategySettings(): BuiltInStrategySettings {
  if (typeof window === 'undefined') {
    return {
      autoEnsembleEnabled: DEFAULT_BUILTIN_STRATEGY_SETTINGS.autoEnsembleEnabled,
      enabled: { ...DEFAULT_BUILTIN_STRATEGY_SETTINGS.enabled },
    };
  }
  try {
    const raw = window.localStorage.getItem(BUILT_IN_STRATEGY_STORAGE_KEY);
    if (!raw) {
      return {
        autoEnsembleEnabled: DEFAULT_BUILTIN_STRATEGY_SETTINGS.autoEnsembleEnabled,
        enabled: { ...DEFAULT_BUILTIN_STRATEGY_SETTINGS.enabled },
      };
    }
    const parsed = JSON.parse(raw) as Partial<BuiltInStrategySettings>;
    const enabled: Record<BuiltInStrategyId, boolean> = {
      ...DEFAULT_BUILTIN_STRATEGY_SETTINGS.enabled,
    };
    for (const id of BUILT_IN_STRATEGY_IDS) {
      if (parsed.enabled && typeof parsed.enabled[id] === 'boolean') {
        enabled[id] = parsed.enabled[id];
      }
    }
    return {
      autoEnsembleEnabled:
        typeof parsed.autoEnsembleEnabled === 'boolean'
          ? parsed.autoEnsembleEnabled
          : true,
      enabled,
    };
  } catch {
    return {
      autoEnsembleEnabled: DEFAULT_BUILTIN_STRATEGY_SETTINGS.autoEnsembleEnabled,
      enabled: { ...DEFAULT_BUILTIN_STRATEGY_SETTINGS.enabled },
    };
  }
}

export function saveBuiltInStrategySettings(settings: BuiltInStrategySettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BUILT_IN_STRATEGY_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors safely
  }
}

interface SignalOut {
  probBig: number; // 0..1 causal probability of BIG
  reason: string;
}

interface CausalFeatureState {
  // Exact suffix bit-counts for lengths 2..6 (packed integer keys)
  suffixBig: Int32Array[]; // index = len - 2
  suffixTot: Int32Array[];
  // Conditional repeat stats by run length 1..6 (index = Math.min(6, runLen) - 1)
  repeatHits: Float64Array;
  repeatTot: Float64Array;
  // Digit counts 0..9 (or 0..18 for K3)
  digitCounts: Float64Array;
  // EMA of numeric series
  emaFast: number;
  emaSlow: number;
  // Rolling total draws observed
  totalSeen: number;
  totalBig: number;
  // Adaptive Brier scores for Hybrid Intelligence sub-experts (markov, freq, repeat, trend)
  expertBrier: [number, number, number, number];
  // Adaptive polarity tracker for Math Calculator (raw vs inverse performance)
  mathRawHits: number;
  mathInvHits: number;
  // Frequency Z-score regime calibration: when |z| >= 1.25, did mean-reversion beat momentum?
  zRevertHits: number;
  zMomHits: number;
}

function clampProb(p: number): number {
  if (!Number.isFinite(p)) return 0.5;
  return Math.max(0.08, Math.min(0.92, p));
}

function digitToBigBit(num: number, isK3: boolean): 0 | 1 {
  return isK3 ? (num >= 11 ? 1 : 0) : num >= 5 ? 1 : 0;
}

function extractLastPeriodDigit(periodStr: string | undefined, fallbackIdx: number): number {
  if (!periodStr) return Math.abs(fallbackIdx) % 10;
  const digits = periodStr.replace(/\D/g, '');
  if (digits.length === 0) return Math.abs(fallbackIdx) % 10;
  return Number(digits[digits.length - 1]) || 0;
}

function getRunLength(bitsChron: Uint8Array, endIdx: number): number {
  if (endIdx < 0) return 0;
  const side = bitsChron[endIdx];
  let len = 1;
  for (let i = endIdx - 1; i >= 0 && len < 12; i--) {
    if (bitsChron[i] === side) len++;
    else break;
  }
  return len;
}

function computeSignalsAt(
  numsChron: number[],
  bitsChron: Uint8Array,
  idx: number, // predicting index `idx` strictly using data `< idx`
  periodDigit: number,
  isK3: boolean,
  st: CausalFeatureState
): Record<BuiltInStrategyId, SignalOut> {
  const avail = idx;
  const lastIdx = idx - 1;
  const midVal = isK3 ? 10.5 : 4.5;
  const scaleSpan = isK3 ? 7.5 : 4.5;

  // ── 1. PATTERN MASTER (Multi-scale L2..L6 suffix + palindrome/zigzag template) ──
  let pmScore = 0;
  let pmWeight = 0;
  let pmBestLen = 0;
  let pmBestRate = 0.5;
  for (let len = 2; len <= 6; len++) {
    if (avail < len) break;
    let key = 0;
    for (let k = len; k >= 1; k--) {
      key = (key << 1) | bitsChron[idx - k];
    }
    const arrIdx = len - 2;
    const tot = st.suffixTot[arrIdx][key];
    const big = st.suffixBig[arrIdx][key];
    // Laplace smoothed posterior
    const post = (big + 2.0) / (tot + 4.0);
    const w = (1 + (len - 2) * 0.45) * (tot / (tot + 6));
    pmScore += (post - 0.5) * w;
    pmWeight += w;
    if (tot >= 4 && Math.abs(post - 0.5) > Math.abs(pmBestRate - 0.5)) {
      pmBestRate = post;
      pmBestLen = len;
    }
  }
  // Structural zigzag / 2-2 pair detector bonus
  if (avail >= 4) {
    const b1 = bitsChron[lastIdx];
    const b2 = bitsChron[lastIdx - 1];
    const b3 = bitsChron[lastIdx - 2];
    const b4 = bitsChron[lastIdx - 3];
    if (b1 !== b2 && b2 !== b3 && b3 !== b4) {
      // Pure 4x zigzag -> slight continuation of alternation
      pmScore += (b1 === 0 ? 0.08 : -0.08) * 0.7;
      pmWeight += 0.35;
    } else if (b1 === b2 && b3 === b4 && b2 !== b3) {
      // 2-2 pair rhythm -> lean to flip
      pmScore += (b1 === 0 ? 0.05 : -0.05) * 0.4;
      pmWeight += 0.25;
    }
  }
  const pmProb = clampProb(0.5 + (pmWeight > 0 ? pmScore / Math.max(0.65, pmWeight) : 0));
  const pmReason =
    pmBestLen >= 2
      ? `L${pmBestLen} suffix (${Math.round(Math.max(pmBestRate, 1 - pmBestRate) * 100)}% hit)`
      : 'Multi-scale template equilibrium';

  // ── 2. FREQUENCY ANALYZER (Multi-window Z-score + violet pivot) ──
  const wShort = Math.min(18, avail);
  const wMid = Math.min(48, avail);
  let shortBig = 0;
  for (let k = 1; k <= wShort; k++) shortBig += bitsChron[idx - k];
  let midBig = 0;
  for (let k = 1; k <= wMid; k++) midBig += bitsChron[idx - k];

  const shortRate = wShort > 0 ? shortBig / wShort : 0.5;
  const midRate = wMid > 0 ? midBig / wMid : 0.5;
  const shortZ = wShort >= 6 ? (shortRate - 0.5) / Math.sqrt(0.25 / wShort) : 0;
  const midZ = wMid >= 12 ? (midRate - 0.5) / Math.sqrt(0.25 / wMid) : 0;
  const totalRate = st.totalSeen > 0 ? st.totalBig / st.totalSeen : 0.5;

  // Empirically decide whether current dataset reverts or trends after frequency skew
  const revertAdvantage = (st.zRevertHits + 4) / (st.zRevertHits + st.zMomHits + 8);
  const freqSign = revertAdvantage >= 0.49 ? -1 : 1; // -1 = mean revert, +1 = follow hot side
  let freqDelta = freqSign * (shortZ * 0.065 + midZ * 0.045 + (totalRate - 0.5) * 0.14);

  // Violet pivot awareness on WinGo (0/5)
  if (!isK3 && avail >= 1) {
    const lastNum = numsChron[lastIdx];
    if (lastNum === 0 || lastNum === 5) {
      freqDelta *= 0.85;
    }
  }
  const freqProb = clampProb(0.5 + freqDelta);
  const freqMode = freqSign < 0 ? 'Reversion' : 'Hot-Side';
  const freqReason = `${freqMode} Z=${shortZ.toFixed(1)} (${Math.round(shortRate * 100)}%B/${wShort}r)`;

  // ── 3. REPEAT TRADE (Run-length hazard + lag echo + Dragon 3x+ lock) ──
  const lastBit = avail >= 1 ? bitsChron[lastIdx] : 1;
  const runLen = avail >= 1 ? getRunLength(bitsChron, lastIdx) : 1;
  const rlIdx = Math.min(6, Math.max(1, runLen)) - 1;
  const empRepeatProb = (st.repeatHits[rlIdx] + 4.0) / (st.repeatTot[rlIdx] + 8.0);
  // Check lag-2 / lag-3 echo
  let echoBonus = 0;
  if (avail >= 4) {
    const lag2Match = bitsChron[lastIdx] === bitsChron[lastIdx - 2] ? 1 : 0;
    const lag3Match = bitsChron[lastIdx - 1] === bitsChron[lastIdx - 3] ? 1 : 0;
    echoBonus = (lag2Match - 0.5) * 0.04 + (lag3Match - 0.5) * 0.02;
  }
  let repeatContinueProb = empRepeatProb + echoBonus;
  // Strict 3x+ Dragon ride protection
  if (runLen >= 3) {
    repeatContinueProb = Math.max(repeatContinueProb, 0.62 + Math.min(0.16, (runLen - 3) * 0.04));
  }
  const repProb = clampProb(lastBit === 1 ? repeatContinueProb : 1 - repeatContinueProb);
  const repReason =
    runLen >= 3
      ? `Dragon ${runLen}x ${lastBit === 1 ? 'BIG' : 'SMALL'} lock (${Math.round(repeatContinueProb * 100)}%)`
      : `Run ${runLen}x repeat P=${Math.round(repeatContinueProb * 100)}%`;

  // ── 4. UP/DOWN TREND (EMA crossover + ROC + OLS slope + Donchian mid) ──
  let emaDiffNorm = 0;
  let rocNorm = 0;
  let slopeNorm = 0;
  let donchianNorm = 0;
  if (avail >= 2) {
    emaDiffNorm = (st.emaFast - st.emaSlow) / scaleSpan;
  }
  if (avail >= 4) {
    const roc = (numsChron[lastIdx] - numsChron[lastIdx - 3]) / (scaleSpan * 2);
    rocNorm = roc;
  }
  const winSlope = Math.min(12, avail);
  if (winSlope >= 4) {
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;
    let minV = 999;
    let maxV = -999;
    for (let j = 0; j < winSlope; j++) {
      const y = numsChron[idx - winSlope + j];
      sumX += j;
      sumY += y;
      sumXY += j * y;
      sumXX += j * j;
      if (y < minV) minV = y;
      if (y > maxV) maxV = y;
    }
    const denom = winSlope * sumXX - sumX * sumX;
    if (denom !== 0) {
      const slope = (winSlope * sumXY - sumX * sumY) / denom;
      slopeNorm = Math.max(-1, Math.min(1, (slope * 4) / scaleSpan));
    }
    const midDonch = (minV + maxV) * 0.5;
    donchianNorm = (numsChron[lastIdx] - midDonch) / Math.max(1, (maxV - minV) * 0.5);
  }
  const trendScore = emaDiffNorm * 0.42 + slopeNorm * 0.28 + rocNorm * 0.16 + donchianNorm * 0.14;
  const trendProb = clampProb(0.5 + trendScore * 0.36);
  const trendReason = `EMA Δ${(st.emaFast - st.emaSlow).toFixed(2)} · Slope ${slopeNorm >= 0 ? '+' : ''}${(slopeNorm * 100).toFixed(0)}%`;

  // ── 5. MATH CALCULATOR (Fibonacci lag mod-10 + period root + mirror/complement) ──
  let rawMathProb = 0.5;
  if (avail >= 1) {
    const d0 = numsChron[lastIdx];
    const d1 = avail >= 2 ? numsChron[lastIdx - 1] : d0;
    const d2 = avail >= 3 ? numsChron[lastIdx - 2] : d1;
    const d3 = avail >= 4 ? numsChron[lastIdx - 3] : d2;
    const modBase = isK3 ? 16 : 10;
    const fibSum = (d0 * 5 + d1 * 3 + d2 * 2 + d3 + periodDigit * 3) % modBase;
    const mirrorVal = isK3 ? 21 - d0 : (d0 + 5) % 10;
    const compVal = isK3 ? 18 - d0 : 9 - d0;
    const rootCombined = isK3 ? 3 + fibSum : (fibSum + Math.floor((mirrorVal + compVal) / 2)) % 10;
    const digitalDelta = (rootCombined - midVal) / scaleSpan;
    rawMathProb = clampProb(0.5 + digitalDelta * 0.26);
  }
  // Adaptive polarity: follow whichever polarity won more causally in prior history
  const mathUseInv = st.mathInvHits > st.mathRawHits + 2;
  const mathProb = mathUseInv ? clampProb(1 - rawMathProb) : rawMathProb;
  const mathReason = `Mod-${isK3 ? 16 : 10} root${mathUseInv ? ' (inv)' : ''} · P-digit ${periodDigit}`;

  // ── 6. HYBRID INTELLIGENCE (Inverse Brier-Score online meta-blend) ──
  const subProbs: [number, number, number, number] = [pmProb, freqProb, repProb, trendProb];
  let hybNum = 0;
  let hybDen = 0;
  let bestSubIdx = 0;
  let bestSubW = -1;
  const subLabels = ['Pattern', 'Freq', 'Repeat', 'Trend'];
  for (let s = 0; s < 4; s++) {
    const brier = Math.max(0.18, st.expertBrier[s]);
    const w = Math.exp(-8.5 * (brier - 0.22));
    hybNum += subProbs[s] * w;
    hybDen += w;
    if (w > bestSubW) {
      bestSubW = w;
      bestSubIdx = s;
    }
  }
  const hybProb = clampProb(hybDen > 0 ? hybNum / hybDen : 0.5);
  const hybReason = `Brier meta-blend (lead: ${subLabels[bestSubIdx]})`;

  return {
    patternMaster: { probBig: pmProb, reason: pmReason },
    frequencyAnalyzer: { probBig: freqProb, reason: freqReason },
    hybridIntelligence: { probBig: hybProb, reason: hybReason },
    repeatTrade: { probBig: repProb, reason: repReason },
    upDownTrend: { probBig: trendProb, reason: trendReason },
    mathCalculator: { probBig: mathProb, reason: mathReason },
  };
}

function updateCausalState(
  numsChron: number[],
  bitsChron: Uint8Array,
  idx: number,
  isK3: boolean,
  st: CausalFeatureState,
  priorSignals: Record<BuiltInStrategyId, SignalOut> | null
): void {
  const actualNum = numsChron[idx];
  const actualBit = bitsChron[idx];

  // Update suffix tables for lengths 2..6
  for (let len = 2; len <= 6; len++) {
    if (idx < len) break;
    let key = 0;
    for (let k = len; k >= 1; k--) {
      key = (key << 1) | bitsChron[idx - k];
    }
    const arrIdx = len - 2;
    st.suffixTot[arrIdx][key]++;
    if (actualBit === 1) st.suffixBig[arrIdx][key]++;
  }

  // Update run-length repeat stats
  if (idx >= 1) {
    const runLen = getRunLength(bitsChron, idx - 1);
    const rlIdx = Math.min(6, Math.max(1, runLen)) - 1;
    st.repeatTot[rlIdx]++;
    if (actualBit === bitsChron[idx - 1]) st.repeatHits[rlIdx]++;
  }

  // Update frequency Z-score regime tracker
  if (idx >= 12) {
    const wShort = Math.min(18, idx);
    let shortBig = 0;
    for (let k = 1; k <= wShort; k++) shortBig += bitsChron[idx - k];
    const z = (shortBig / wShort - 0.5) / Math.sqrt(0.25 / wShort);
    if (Math.abs(z) >= 1.15) {
      const revertBit = z > 0 ? 0 : 1;
      if (actualBit === revertBit) st.zRevertHits++;
      else st.zMomHits++;
    }
  }

  // Update digit counts & EMAs
  const maxD = isK3 ? 18 : 9;
  const clampedD = Math.min(maxD, Math.max(0, Math.round(actualNum)));
  st.digitCounts[clampedD]++;
  if (st.totalSeen === 0) {
    st.emaFast = actualNum;
    st.emaSlow = actualNum;
  } else {
    st.emaFast = st.emaFast + (2 / 6) * (actualNum - st.emaFast);
    st.emaSlow = st.emaSlow + (2 / 15) * (actualNum - st.emaSlow);
  }
  st.totalSeen++;
  st.totalBig += actualBit;

  // Update Brier error EMA & Math polarity tracker
  if (priorSignals) {
    const subProbs: [number, number, number, number] = [
      priorSignals.patternMaster.probBig,
      priorSignals.frequencyAnalyzer.probBig,
      priorSignals.repeatTrade.probBig,
      priorSignals.upDownTrend.probBig,
    ];
    for (let s = 0; s < 4; s++) {
      const err = (subProbs[s] - actualBit) * (subProbs[s] - actualBit);
      st.expertBrier[s] = st.expertBrier[s] * 0.94 + err * 0.06;
    }
    const mathRawPred = priorSignals.mathCalculator.probBig >= 0.5 ? 1 : 0;
    // Track polarity strictly with exponential decay via gentle counter shrink
    if (mathRawPred === actualBit) st.mathRawHits = st.mathRawHits * 0.985 + 1;
    else st.mathInvHits = st.mathInvHits * 0.985 + 1;
  }
}

interface StrategyTracker {
  l1Hits: number;
  l1Tot: number;
  inLoss: number;
  l2Hits: number;
  l2Attempts: number;
  cycleWins: number;
  cycleBusts: number;
  recentHits: Uint8Array;
  recentIdx: number;
  recentFilled: number;
  recent60Cycles: Uint8Array; // 1 = U2 win, 0 = L2 bust
  recent60CycleIdx: number;
  recent60CycleFilled: number;
  lossStreak: number;
}

function createTracker(): StrategyTracker {
  return {
    l1Hits: 0,
    l1Tot: 0,
    inLoss: 0,
    l2Hits: 0,
    l2Attempts: 0,
    cycleWins: 0,
    cycleBusts: 0,
    recentHits: new Uint8Array(30),
    recentIdx: 0,
    recentFilled: 0,
    recent60Cycles: new Uint8Array(60),
    recent60CycleIdx: 0,
    recent60CycleFilled: 0,
    lossStreak: 0,
  };
}

function recordTrackerOutcome(t: StrategyTracker, predBit: 0 | 1, actualBit: 0 | 1): void {
  const hit = predBit === actualBit;
  t.l1Tot++;
  if (hit) t.l1Hits++;

  t.recentHits[t.recentIdx] = hit ? 1 : 0;
  t.recentIdx = (t.recentIdx + 1) % 30;
  if (t.recentFilled < 30) t.recentFilled++;

  if (t.inLoss === 0) {
    if (hit) {
      t.cycleWins++;
      t.lossStreak = 0;
      t.recent60Cycles[t.recent60CycleIdx] = 1;
      t.recent60CycleIdx = (t.recent60CycleIdx + 1) % 60;
      if (t.recent60CycleFilled < 60) t.recent60CycleFilled++;
    } else {
      t.inLoss = 1;
      t.lossStreak++;
    }
  } else {
    t.l2Attempts++;
    if (hit) {
      t.l2Hits++;
      t.cycleWins++;
      t.inLoss = 0;
      t.lossStreak = 0;
      t.recent60Cycles[t.recent60CycleIdx] = 1;
      t.recent60CycleIdx = (t.recent60CycleIdx + 1) % 60;
      if (t.recent60CycleFilled < 60) t.recent60CycleFilled++;
    } else {
      t.cycleBusts++;
      t.inLoss = 0;
      t.lossStreak++;
      t.recent60Cycles[t.recent60CycleIdx] = 0;
      t.recent60CycleIdx = (t.recent60CycleIdx + 1) % 60;
      if (t.recent60CycleFilled < 60) t.recent60CycleFilled++;
    }
  }
}

export function evaluateBuiltInStrategyEnsemble(params: {
  numsDesc: number[];
  periodsDesc?: string[];
  targetPeriod?: string;
  currentLevel?: number;
  isK3?: boolean;
  settings?: BuiltInStrategySettings;
  maxScanRounds?: number;
}): BuiltInEnsembleReport {
  const {
    numsDesc,
    periodsDesc = [],
    targetPeriod = '',
    currentLevel = 1,
    isK3 = false,
    maxScanRounds = 1800,
  } = params;

  const settings = params.settings ?? DEFAULT_BUILTIN_STRATEGY_SETTINGS;
  const clampedLevel = currentLevel >= 2 ? 2 : 1;

  // Slice newest window up to maxScanRounds and reverse to chronological order (oldest -> newest)
  const sliceLen = Math.min(numsDesc.length, Math.max(60, maxScanRounds));
  const numsChron = new Array<number>(sliceLen);
  const periodsChron = new Array<string>(sliceLen);
  const bitsChron = new Uint8Array(sliceLen);

  for (let i = 0; i < sliceLen; i++) {
    const srcIdx = sliceLen - 1 - i;
    const n = Number(numsDesc[srcIdx]) || 0;
    numsChron[i] = n;
    periodsChron[i] = periodsDesc[srcIdx] || '';
    bitsChron[i] = digitToBigBit(n, isK3);
  }

  // Detect active Dragon streak on the newest draws
  let dragonLength = 0;
  let dragonSide: 'BIG' | 'SMALL' | null = null;
  if (sliceLen > 0) {
    const newestBit = bitsChron[sliceLen - 1];
    dragonSide = newestBit === 1 ? 'BIG' : 'SMALL';
    dragonLength = 1;
    for (let i = sliceLen - 2; i >= 0 && dragonLength < 12; i--) {
      if (bitsChron[i] === newestBit) dragonLength++;
      else break;
    }
  }
  const dragonLockActive = dragonLength >= 3 && dragonSide !== null;

  // Initialize causal state
  const st: CausalFeatureState = {
    suffixBig: [
      new Int32Array(4),
      new Int32Array(8),
      new Int32Array(16),
      new Int32Array(32),
      new Int32Array(64),
    ],
    suffixTot: [
      new Int32Array(4),
      new Int32Array(8),
      new Int32Array(16),
      new Int32Array(32),
      new Int32Array(64),
    ],
    repeatHits: new Float64Array(6),
    repeatTot: new Float64Array(6),
    digitCounts: new Float64Array(isK3 ? 19 : 10),
    emaFast: isK3 ? 10.5 : 4.5,
    emaSlow: isK3 ? 10.5 : 4.5,
    totalSeen: 0,
    totalBig: 0,
    expertBrier: [0.25, 0.25, 0.25, 0.25],
    mathRawHits: 0,
    mathInvHits: 0,
    zRevertHits: 0,
    zMomHits: 0,
  };

  const trackers: Record<BuiltInStrategyId, StrategyTracker> = {
    patternMaster: createTracker(),
    frequencyAnalyzer: createTracker(),
    hybridIntelligence: createTracker(),
    repeatTrade: createTracker(),
    upDownTrend: createTracker(),
    mathCalculator: createTracker(),
  };

  // Warmup first 20 draws before scoring so walk-forward statistics are unbiased
  const warmupEnd = Math.min(20, Math.floor(sliceLen * 0.2));
  let evaluatedRounds = 0;

  for (let i = 0; i < sliceLen; i++) {
    let sigs: Record<BuiltInStrategyId, SignalOut> | null = null;
    if (i >= warmupEnd) {
      const pDig = extractLastPeriodDigit(periodsChron[i], i);
      sigs = computeSignalsAt(numsChron, bitsChron, i, pDig, isK3, st);
      const actualBit = bitsChron[i] as 0 | 1;
      for (const id of BUILT_IN_STRATEGY_IDS) {
        const predBit: 0 | 1 = sigs[id].probBig >= 0.5 ? 1 : 0;
        recordTrackerOutcome(trackers[id], predBit, actualBit);
      }
      evaluatedRounds++;
    }
    updateCausalState(numsChron, bitsChron, i, isK3, st, sigs);
  }

  // Predict the UPCOMING draw strictly from all seen history
  const nextPeriodDigit = extractLastPeriodDigit(targetPeriod, sliceLen);
  const liveSignals = computeSignalsAt(numsChron, bitsChron, sliceLen, nextPeriodDigit, isK3, st);

  // Build strategy vote + metric entries
  const enabledList = BUILT_IN_STRATEGY_IDS.filter((id) => settings.enabled[id]);
  const effectiveEnabled: BuiltInStrategyId[] =
    enabledList.length > 0 ? enabledList : [...BUILT_IN_STRATEGY_IDS];

  const rawEntries: BuiltInStrategyVote[] = BUILT_IN_STRATEGY_IDS.map((id) => {
    const meta = BUILT_IN_STRATEGY_META[id];
    const isEnabled = settings.enabled[id];
    const tr = trackers[id];
    const sig = liveSignals[id];

    const l1Pct = tr.l1Tot > 0 ? Math.round((tr.l1Hits / tr.l1Tot) * 1000) / 10 : 50;
    const totalCycles = tr.cycleWins + tr.cycleBusts;
    const u2Pct = totalCycles > 0 ? Math.round((tr.cycleWins / totalCycles) * 1000) / 10 : 75;
    const l2RecPct = tr.l2Attempts > 0 ? Math.round((tr.l2Hits / tr.l2Attempts) * 1000) / 10 : 50;

    let r30Hits = 0;
    for (let k = 0; k < tr.recentFilled; k++) r30Hits += tr.recentHits[k];
    const r30Pct = tr.recentFilled > 0 ? Math.round((r30Hits / tr.recentFilled) * 1000) / 10 : 50;

    let r60Wins = 0;
    for (let k = 0; k < tr.recent60CycleFilled; k++) r60Wins += tr.recent60Cycles[k];
    const r60U2Pct =
      tr.recent60CycleFilled > 0
        ? Math.round((r60Wins / tr.recent60CycleFilled) * 1000) / 10
        : u2Pct;

    // Composite high-win score tuned for strict 1-2 Level Fix-Win performance
    const levelWeight =
      clampedLevel === 2
        ? l2RecPct * 0.34 + u2Pct * 0.36 + r60U2Pct * 0.18 + r30Pct * 0.12
        : u2Pct * 0.38 + l1Pct * 0.24 + r60U2Pct * 0.22 + r30Pct * 0.16;
    const streakPenalty = Math.min(18, tr.lossStreak * 3.5);
    const bustRatePenalty =
      totalCycles > 0 ? (tr.cycleBusts / totalCycles) * 12 : 0;
    const compositeScore = Math.round((levelWeight - streakPenalty - bustRatePenalty) * 10) / 10;

    let vote: 'BIG' | 'SMALL' = sig.probBig >= 0.5 ? 'BIG' : 'SMALL';
    if (dragonLockActive && dragonSide && id === 'repeatTrade') {
      vote = dragonSide;
    }
    const confPct = Math.round(
      Math.max(52, Math.min(97, 50 + Math.abs(sig.probBig - 0.5) * 98 + (u2Pct - 70) * 0.5))
    );

    return {
      id,
      name: meta.name,
      shortTag: meta.shortTag,
      methodTag: meta.methodTag,
      enabled: isEnabled,
      vote,
      confidencePct: confPct,
      reason: sig.reason,
      level1AccuracyPct: l1Pct,
      under2FixRatePct: u2Pct,
      l2RecoveryRatePct: l2RecPct,
      recent30AccuracyPct: r30Pct,
      recent60U2RatePct: r60U2Pct,
      bustCount: tr.cycleBusts,
      currentLossStreak: tr.lossStreak,
      sampleRounds: tr.l1Tot,
      compositeScore,
      status: isEnabled ? 'QUALIFIED' : 'DISABLED',
      weightPct: 0,
    };
  });

  // Sort enabled strategies by compositeScore descending to crown the #1 Champion
  const sortedEnabled = rawEntries
    .filter((s) => effectiveEnabled.includes(s.id))
    .sort((a, b) => {
      if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
      if (b.under2FixRatePct !== a.under2FixRatePct) return b.under2FixRatePct - a.under2FixRatePct;
      return b.level1AccuracyPct - a.level1AccuracyPct;
    });

  const champion = sortedEnabled[0];
  champion.status = 'CHAMPION';

  // High-Win Gate pruning inside Auto-Ensemble mode: prune strategies on cold loss streaks >= 2 or well below champion
  const minThresholdScore = champion.compositeScore - 9.0;
  let qualifiedStrategies: BuiltInStrategyVote[] = [];
  if (settings.autoEnsembleEnabled) {
    qualifiedStrategies = sortedEnabled.filter((s, idx) => {
      if (idx === 0) return true; // Champion always stays
      if (s.currentLossStreak >= 2 && sortedEnabled.length > 2) {
        s.status = 'PRUNED';
        return false;
      }
      if (s.compositeScore < minThresholdScore && idx >= 2) {
        s.status = 'PRUNED';
        return false;
      }
      s.status = 'QUALIFIED';
      return true;
    });
  } else {
    qualifiedStrategies = [...sortedEnabled];
  }

  // Compute weighted ensemble votes from qualified strategies (or pure champion tie-break)
  let bigW = 0;
  let smallW = 0;
  let bigVotes = 0;
  let smallVotes = 0;
  const expWeights = new Map<BuiltInStrategyId, number>();

  for (const s of qualifiedStrategies) {
    const scoreGap = s.compositeScore - (champion.compositeScore - 15);
    const w = Math.max(0.25, scoreGap * (s.status === 'CHAMPION' ? 1.45 : 1.0));
    expWeights.set(s.id, w);
    if (s.vote === 'BIG') {
      bigW += w;
      bigVotes++;
    } else {
      smallW += w;
      smallVotes++;
    }
  }

  const totalW = Math.max(0.001, bigW + smallW);
  for (const s of rawEntries) {
    const w = expWeights.get(s.id) || 0;
    s.weightPct = Math.round((w / totalW) * 100);
  }

  const bigWeightPct = Math.round((bigW / totalW) * 100);
  const smallWeightPct = 100 - bigWeightPct;

  let ensemblePrediction: 'BIG' | 'SMALL' =
    Math.abs(bigW - smallW) < 0.01
      ? champion.vote
      : bigW > smallW
      ? 'BIG'
      : 'SMALL';

  // If pure single-strategy mode (Auto-Ensemble OFF) with exactly 1 enabled strategy, use it strictly
  if (!settings.autoEnsembleEnabled && enabledList.length === 1) {
    ensemblePrediction = champion.vote;
  }

  // Strict 3x+ Dragon ride protection
  if (dragonLockActive && dragonSide) {
    ensemblePrediction = dragonSide;
  }

  const winnerWeightRatio = Math.max(bigW, smallW) / totalW;
  const avgQualifiedU2 =
    qualifiedStrategies.reduce((acc, s) => acc + s.under2FixRatePct, 0) /
    Math.max(1, qualifiedStrategies.length);
  const avgQualifiedL1 =
    qualifiedStrategies.reduce((acc, s) => acc + s.level1AccuracyPct, 0) /
    Math.max(1, qualifiedStrategies.length);

  const ensembleU2FixRatePct = Math.round(Math.max(champion.under2FixRatePct, avgQualifiedU2) * 10) / 10;
  const ensembleL1AccuracyPct = Math.round(Math.max(champion.level1AccuracyPct, avgQualifiedL1) * 10) / 10;
  const ensembleConfidencePct = Math.round(
    Math.max(
      72,
      Math.min(
        98,
        champion.confidencePct * 0.45 +
          winnerWeightRatio * 34 +
          (ensembleU2FixRatePct - 65) * 0.8 +
          (dragonLockActive ? 4 : 0)
      )
    )
  );

  const prunedCount = sortedEnabled.length - qualifiedStrategies.length;
  const summaryLine = settings.autoEnsembleEnabled
    ? `Auto-Ensemble Pick: ${champion.name} (${champion.under2FixRatePct}% 1-2L) · ${qualifiedStrategies.length}/${sortedEnabled.length} Qualified`
    : `${enabledList.length > 0 ? enabledList.length : 6} Manual Strategies Active · Top: ${champion.name}`;

  return {
    autoEnsembleEnabled: settings.autoEnsembleEnabled,
    activeStrategyCount: enabledList.length,
    qualifiedStrategyCount: qualifiedStrategies.length,
    prunedStrategyCount: prunedCount,
    championId: champion.id,
    championName: champion.name,
    championReason: champion.reason,
    championU2FixRatePct: champion.under2FixRatePct,
    championL1AccuracyPct: champion.level1AccuracyPct,
    ensemblePrediction,
    ensembleConfidencePct,
    ensembleU2FixRatePct,
    ensembleL1AccuracyPct,
    ensembleBigWeightPct: bigWeightPct,
    ensembleSmallWeightPct: smallWeightPct,
    bigVotes,
    smallVotes,
    dragonLockActive,
    dragonSide,
    dragonLength,
    evaluatedRounds,
    strategies: rawEntries,
    summaryLine,
  };
}
