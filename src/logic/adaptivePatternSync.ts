export type BinarySide = 'BIG' | 'SMALL';

export interface AdaptivePatternSignal {
  side: BinarySide;
  edgePct: number;
  agreementPct: number;
  signalQuality: 'STRONG' | 'MODERATE' | 'CHOPPY_WAIT';
  patternLabel: string;
  dominantDriver: 'CHOP_FADE' | 'MOMENTUM_FOLLOW' | 'EQUILIBRIUM_MR12' | 'MACRO_MR50' | 'DRAGON_LOCK';
  driverWinRates: {
    fade: number;
    follow: number;
    mr12: number;
    mr50: number;
  };
  bigScore: number;
  smallScore: number;
  shouldAdviseWait: boolean;
  reason: string;
  dragonSnapRiskPct?: number;
  dragonSnapSamples?: number;
}

function flipSide(s: BinarySide): BinarySide {
  return s === 'BIG' ? 'SMALL' : 'BIG';
}

function meanReversionVote(sizesDesc: BinarySide[], startIdx: number, windowLen: number): BinarySide | null {
  const end = Math.min(sizesDesc.length, startIdx + windowLen);
  const count = end - startIdx;
  if (count < 4) return null;
  let bigCount = 0;
  for (let i = startIdx; i < end; i++) {
    if (sizesDesc[i] === 'BIG') bigCount++;
  }
  if (bigCount * 2 === count) return null;
  return bigCount * 2 > count ? 'SMALL' : 'BIG';
}

function detectCompactPattern(sizesDesc: BinarySide[]): {
  label: string;
  streakLen: number;
  streakSide: BinarySide;
  isAlternating: boolean;
  isDoublePair: boolean;
} {
  const s0 = sizesDesc[0] || 'BIG';
  let streakLen = 1;
  for (let i = 1; i < Math.min(sizesDesc.length, 16); i++) {
    if (sizesDesc[i] === s0) streakLen++;
    else break;
  }

  let flips = 0;
  const checkN = Math.min(sizesDesc.length - 1, 6);
  for (let i = 0; i < checkN; i++) {
    if (sizesDesc[i] !== sizesDesc[i + 1]) flips++;
  }
  const isAlternating = checkN >= 4 && flips >= checkN - 1;

  const isDoublePair =
    sizesDesc.length >= 6 &&
    sizesDesc[0] === sizesDesc[1] &&
    sizesDesc[2] === sizesDesc[3] &&
    sizesDesc[4] === sizesDesc[5] &&
    sizesDesc[0] !== sizesDesc[2] &&
    sizesDesc[2] !== sizesDesc[4];

  if (streakLen >= 3) {
    return { label: `DRAGON ${streakLen}x`, streakLen, streakSide: s0, isAlternating, isDoublePair };
  }
  if (isAlternating) {
    return { label: 'ZIG-ZAG', streakLen, streakSide: s0, isAlternating, isDoublePair };
  }
  if (isDoublePair) {
    return { label: '2-2 PAIR', streakLen, streakSide: s0, isAlternating, isDoublePair };
  }
  if (streakLen === 2) {
    return { label: 'DOUBLE RUN', streakLen, streakSide: s0, isAlternating, isDoublePair };
  }
  return { label: 'BALANCED', streakLen, streakSide: s0, isAlternating, isDoublePair };
}

/**
 * Pure causal Adaptive Pattern-Sync Engine.
 * Evaluates 4 orthogonal fast signals (Alternation Fade, Momentum Follow,
 * 12-draw Equilibrium Rebalance, and 50-draw Macro Equilibrium) purely from
 * past draws, weighting each by its real rolling out-of-sample hit rate.
 * Eliminates phase-lag and surfaces honest CHOPPY_WAIT caution badges.
 */
export function evaluateAdaptivePatternSync(
  sizesDesc: BinarySide[],
  options?: {
    preserveDragon3?: boolean;
    consecutiveLosses?: number;
  }
): AdaptivePatternSignal {
  const preserveDragon3 = options?.preserveDragon3 ?? true;
  const consecutiveLosses = options?.consecutiveLosses ?? 0;

  if (!sizesDesc || sizesDesc.length < 4) {
    return {
      side: sizesDesc?.[0] === 'BIG' ? 'SMALL' : 'BIG',
      edgePct: 0,
      agreementPct: 50,
      signalQuality: 'CHOPPY_WAIT',
      patternLabel: 'WARMING UP',
      dominantDriver: 'CHOP_FADE',
      driverWinRates: { fade: 50, follow: 50, mr12: 50, mr50: 50 },
      bigScore: 50,
      smallScore: 50,
      shouldAdviseWait: true,
      reason: 'Insufficient live draws for adaptive calibration',
    };
  }

  const pattern = detectCompactPattern(sizesDesc);
  const s0 = sizesDesc[0];

  // Causal rolling accuracy over recent 40 draws (faster adaptation, lower lag)
  const evalWindow = Math.min(40, sizesDesc.length - 14);
  let fadeHits = 0;
  let followHits = 0;
  let mr12Hits = 0;
  let mr12Total = 0;
  let mr50Hits = 0;
  let mr50Total = 0;

  for (let i = 0; i < evalWindow; i++) {
    const actual = sizesDesc[i];
    const prev = sizesDesc[i + 1];
    if (flipSide(prev) === actual) fadeHits++;
    if (prev === actual) followHits++;

    const m12 = meanReversionVote(sizesDesc, i + 1, 12);
    if (m12) {
      mr12Total++;
      if (m12 === actual) mr12Hits++;
    }
    const m50 = meanReversionVote(sizesDesc, i + 1, 50);
    if (m50) {
      mr50Total++;
      if (m50 === actual) mr50Hits++;
    }
  }

  const fadeRate = evalWindow > 0 ? fadeHits / evalWindow : 0.5;
  const followRate = evalWindow > 0 ? followHits / evalWindow : 0.5;
  const mr12Rate = mr12Total >= 6 ? mr12Hits / mr12Total : 0.5;
  const mr50Rate = mr50Total >= 6 ? mr50Hits / mr50Total : 0.5;

  // Compute live next-round vote for each orthogonal driver
  const vFade: BinarySide = flipSide(s0);
  const vFollow: BinarySide = s0;
  const vMr12: BinarySide = meanReversionVote(sizesDesc, 0, 12) ?? vFade;
  const vMr50: BinarySide = meanReversionVote(sizesDesc, 0, 50) ?? vMr12;

  // Weight each driver by empirical edge above 46% + structural pattern prior
  const wFade = Math.max(0.25, fadeRate - 0.35) * (pattern.isAlternating ? 1.45 : 1.05);
  const wFollow = Math.max(0.2, followRate - 0.36) * (pattern.streakLen >= 2 ? 1.15 : 0.9);
  const wMr12 = Math.max(0.3, mr12Rate - 0.35) * 1.12;
  const wMr50 = Math.max(0.25, mr50Rate - 0.36) * 1.05;

  let bigScore = 0;
  let smallScore = 0;
  const addVote = (side: BinarySide, weight: number) => {
    if (side === 'BIG') bigScore += weight;
    else smallScore += weight;
  };
  addVote(vFade, wFade);
  addVote(vFollow, wFollow);
  addVote(vMr12, wMr12);
  addVote(vMr50, wMr50);

  // Subtle double-pair break awareness (BB SS BB -> predict S)
  if (pattern.isDoublePair) {
    addVote(flipSide(s0), 0.18);
  }

  const totalScore = bigScore + smallScore || 1;
  const chosenRaw: BinarySide = bigScore >= smallScore ? 'BIG' : 'SMALL';
  const margin = Math.abs(bigScore - smallScore) / totalScore;
  const agreementPct = Math.round(50 + margin * 50);

  // Pick dominant driver label for transparent UI
  const candidates: Array<{
    key: AdaptivePatternSignal['dominantDriver'];
    rate: number;
    vote: BinarySide;
  }> = [
    { key: 'CHOP_FADE', rate: fadeRate, vote: vFade },
    { key: 'MOMENTUM_FOLLOW', rate: followRate, vote: vFollow },
    { key: 'EQUILIBRIUM_MR12', rate: mr12Rate, vote: vMr12 },
    { key: 'MACRO_MR50', rate: mr50Rate, vote: vMr50 },
  ];
  candidates.sort((a, b) => b.rate - a.rate);
  const bestDriver = candidates[0];
  const edgePct = Math.round((bestDriver.rate - 0.5) * 1000) / 10;

  // Measure empirical 3x+ and 4x+ Dragon streak break rates over trailing 120 draws
  const snapScan = Math.min(sizesDesc.length - 1, 120);
  let r3Total = 0;
  let r3Breaks = 0;
  let r4Total = 0;
  let r4Breaks = 0;
  for (let i = 1; i <= snapScan; i++) {
    const sj = sizesDesc[i];
    let runLen = 1;
    for (let k = i + 1; k < Math.min(sizesDesc.length, i + 12); k++) {
      if (sizesDesc[k] === sj) runLen++;
      else break;
    }
    const broke = sizesDesc[i - 1] !== sj;
    if (runLen >= 3) {
      r3Total++;
      if (broke) r3Breaks++;
    }
    if (runLen >= 4) {
      r4Total++;
      if (broke) r4Breaks++;
    }
  }
  const r4BreakPct = r4Total > 0 ? Math.round((r4Breaks / r4Total) * 100) : 0;
  const r3BreakPct = r3Total > 0 ? Math.round((r3Breaks / r3Total) * 100) : 0;
  const useR4 = r4Total >= 6;
  const dragonSnapRiskPct = useR4 ? r4BreakPct : r3Total >= 8 ? r3BreakPct : 0;
  const dragonSnapSamples = useR4 ? r4Total : r3Total >= 8 ? r3Total : 0;
  const isHighSnapRisk =
    pattern.streakLen >= 3 &&
    ((r4Total >= 6 && r4BreakPct >= 60) || (r3Total >= 8 && r3BreakPct >= 62));

  let finalSide: BinarySide = chosenRaw;
  let dominantDriver: AdaptivePatternSignal['dominantDriver'] = bestDriver.key;
  let reason = `${pattern.label} · ${bestDriver.key.replace('_', ' ')} (${Math.round(bestDriver.rate * 100)}% last ${evalWindow}R)`;

  if (preserveDragon3 && pattern.streakLen >= 3) {
    finalSide = pattern.streakSide;
    dominantDriver = 'DRAGON_LOCK';
    reason = isHighSnapRisk
      ? `DRAGON ${pattern.streakLen}x ${pattern.streakSide} · SNAP RISK ${dragonSnapRiskPct}% (${dragonSnapSamples}R)`
      : `DRAGON ${pattern.streakLen}x ${pattern.streakSide} RIDE`;
  }

  const shouldAdviseWait =
    consecutiveLosses >= 2 ||
    isHighSnapRisk ||
    (margin < 0.12 && pattern.streakLen < 3 && Math.abs(edgePct) < 5);

  const signalQuality: AdaptivePatternSignal['signalQuality'] = shouldAdviseWait
    ? 'CHOPPY_WAIT'
    : margin >= 0.28 || bestDriver.rate >= 0.58 || pattern.streakLen >= 4
    ? 'STRONG'
    : 'MODERATE';

  const patternLabel =
    isHighSnapRisk
      ? `DRAGON ${pattern.streakLen}x · SNAP RISK`
      : shouldAdviseWait && pattern.streakLen < 3
      ? 'CHOPPY · WAIT'
      : pattern.label;

  return {
    side: finalSide,
    edgePct,
    agreementPct,
    signalQuality,
    patternLabel,
    dominantDriver,
    driverWinRates: {
      fade: Math.round(fadeRate * 100),
      follow: Math.round(followRate * 100),
      mr12: Math.round(mr12Rate * 100),
      mr50: Math.round(mr50Rate * 100),
    },
    bigScore: Math.round((bigScore / totalScore) * 100),
    smallScore: Math.round((smallScore / totalScore) * 100),
    shouldAdviseWait,
    reason,
    ...(dragonSnapSamples > 0 ? { dragonSnapRiskPct, dragonSnapSamples } : {}),
  };
}
