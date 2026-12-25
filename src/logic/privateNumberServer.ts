import {
  calculateQuantumDriftAnalysis,
  WinGoMode,
} from '../services/lotteryService';

export type ServerSizeVote = 'BIG' | 'SMALL';

export interface PrivateNumberDigitRank {
  digit: number;
  probabilityPct: number;
}

export interface PrivateNumberServerSignal {
  activeModule: WinGoMode;
  period: string;
  serverSize: ServerSizeVote;
  pair: [number, number];
  singleDigit9X: number;
  topDigitsRanked: PrivateNumberDigitRank[];
  sizeConfidencePct: number;
  digitConfidencePct: number;
  quantumDriftBias: 'BIG' | 'SMALL' | 'NEUTRAL';
  datasetRounds: number;
  reason: string;
}

function getSize(num: number, isK3: boolean): ServerSizeVote {
  if (isK3 || num > 9) {
    return num >= 11 ? 'BIG' : 'SMALL';
  }
  return num >= 5 ? 'BIG' : 'SMALL';
}

function digitalRoot(n: number): number {
  let num = Math.abs(Math.floor(n));
  while (num >= 10) {
    let sum = 0;
    while (num > 0) {
      sum += num % 10;
      num = Math.floor(num / 10);
    }
    num = sum;
  }
  return num;
}

function getPool(size: ServerSizeVote, isK3: boolean): number[] {
  if (isK3) {
    return size === 'BIG'
      ? [11, 12, 13, 14, 15, 16, 17, 18]
      : [3, 4, 5, 6, 7, 8, 9, 10];
  }
  return size === 'BIG' ? [5, 6, 7, 8, 9] : [0, 1, 2, 3, 4];
}

interface DigitExpertScores {
  hot30: Record<number, number>;
  cold30: Record<number, number>;
  markov1: Record<number, number>;
  gapDue: Record<number, number>;
  quantumSurge: Record<number, number>;
  neighborEcho: Record<number, number>;
}

function computeRawExpertVectors(
  numsDesc: number[],
  pool: number[],
  isK3: boolean,
  startIdx: number
): DigitExpertScores {
  const hot30: Record<number, number> = {};
  const cold30: Record<number, number> = {};
  const markov1: Record<number, number> = {};
  const gapDue: Record<number, number> = {};
  const quantumSurge: Record<number, number> = {};
  const neighborEcho: Record<number, number> = {};

  const n = numsDesc.length;
  const lastDrawn = numsDesc[startIdx] ?? pool[0];
  const prevDrawn = numsDesc[startIdx + 1] ?? lastDrawn;

  // Initialize scores
  for (const d of pool) {
    hot30[d] = 0.01;
    cold30[d] = 0.01;
    markov1[d] = 0.01;
    gapDue[d] = 0.01;
    quantumSurge[d] = 0.01;
    neighborEcho[d] = 0.01;
  }

  // 1. Hot-30 / Cold-30 frequency distribution
  const hEnd = Math.min(n, startIdx + 36);
  const counts30: Record<number, number> = {};
  for (const d of pool) counts30[d] = 0;
  for (let i = startIdx; i < hEnd; i++) {
    const val = numsDesc[i];
    if (counts30[val] !== undefined) counts30[val]++;
  }
  let maxH = 1;
  for (const d of pool) {
    if (counts30[d] > maxH) maxH = counts30[d];
  }
  for (const d of pool) {
    hot30[d] = 0.1 + counts30[d];
    cold30[d] = 0.1 + (maxH - counts30[d] + 0.5);
  }

  // 2. Laplace 1st & 2nd order Markov transitions across historical window (capped at 750 for latency)
  const mEnd = Math.min(n - 2, startIdx + 750);
  const t1: Record<number, number> = {};
  const t2: Record<number, number> = {};
  for (const d of pool) {
    t1[d] = 1.2; // Laplace smoothing prior
    t2[d] = 0.6;
  }
  for (let i = startIdx; i < mEnd; i++) {
    if (numsDesc[i + 1] === lastDrawn) {
      const target = numsDesc[i];
      if (t1[target] !== undefined) {
        const recW = i - startIdx < 90 ? 1.45 : i - startIdx < 320 ? 1.05 : 0.75;
        t1[target] += recW;
        if (numsDesc[i + 2] === prevDrawn) {
          t2[target] += recW;
        }
      }
    }
  }
  for (const d of pool) {
    markov1[d] = t1[d] * 1.15 + t2[d] * 1.85;
  }

  // 3. Inter-arrival gap renewal hazard
  for (const d of pool) {
    let gap = 24;
    const scanMax = Math.min(n, startIdx + 60);
    for (let i = startIdx; i < scanMax; i++) {
      if (numsDesc[i] === d) {
        gap = i - startIdx;
        break;
      }
    }
    // Gentle renewal hazard peaking around expected inter-arrival gap (~9..18 for WinGo, ~12..26 for K3)
    const idealLow = isK3 ? 9 : 6;
    const idealHigh = isK3 ? 28 : 19;
    gapDue[d] =
      gap >= idealLow && gap <= idealHigh
        ? 2.2 + (gap - idealLow) * 0.14
        : 0.6 + Math.min(gap, 24) * 0.05;
  }

  // 4. Quantum short-term velocity (last 12 vs prev 28)
  const q12 = Math.min(n, startIdx + 12);
  const q40 = Math.min(n, startIdx + 40);
  for (const d of pool) {
    let c12 = 0;
    let c28 = 0;
    for (let i = startIdx; i < q12; i++) {
      if (numsDesc[i] === d) c12++;
    }
    for (let i = q12; i < q40; i++) {
      if (numsDesc[i] === d) c28++;
    }
    const r12 = c12 / Math.max(1, q12 - startIdx);
    const r28 = c28 / Math.max(1, q40 - q12);
    const vel = r12 - r28;
    quantumSurge[d] = Math.max(0.2, 1.5 + vel * 6.5);
  }

  // 5. Repeat & ±1 Neighbor Echo (empirical clustering in recent draws)
  const eSpan = Math.min(n - 1, startIdx + 120);
  let sameHits = 1.0;
  let adjHits = 1.0;
  let sameOpp = 1.0;
  for (let i = startIdx; i < eSpan; i++) {
    const cur = numsDesc[i];
    const prv = numsDesc[i + 1];
    const diff = Math.abs(cur - prv);
    const rw = i - startIdx < 32 ? 1.5 : 0.85;
    sameOpp += rw;
    if (diff === 0) sameHits += rw;
    else if (diff === 1) adjHits += rw;
  }
  const sameRate = sameHits / sameOpp;
  const adjRate = adjHits / sameOpp;
  for (const d of pool) {
    const dist = Math.abs(d - lastDrawn);
    const prevDist = Math.abs(d - prevDrawn);
    let score = 0.7;
    if (dist === 0) score += 1.2 + sameRate * 6.0;
    else if (dist === 1) score += 0.9 + adjRate * 3.8;
    if (prevDist === 0) score += 0.5 + sameRate * 2.2;
    else if (prevDist === 1) score += 0.35 + adjRate * 1.4;
    neighborEcho[d] = score;
  }

  // Soft-normalize each vector so all experts share comparable scale
  const normalize = (vec: Record<number, number>) => {
    let sum = 0;
    for (const d of pool) sum += vec[d] || 0;
    const denom = sum > 0 ? sum : 1;
    for (const d of pool) {
      vec[d] = (vec[d] || 0) / denom;
    }
  };
  normalize(hot30);
  normalize(cold30);
  normalize(markov1);
  normalize(gapDue);
  normalize(quantumSurge);
  normalize(neighborEcho);

  return { hot30, cold30, markov1, gapDue, quantumSurge, neighborEcho };
}

/**
 * Pure server-grade consensus engine for BIG / SMALL + [Pair] + 9X Single Number Server.
 * Uses causal walk-forward expert calibration across the last 36 rounds, plus 3-Way Digital Root
 * and 50-round Quantum Drift alignment.
 */
export function computePrivateNumberServerSignal(params: {
  period: string;
  numsDesc: number[];
  sizesDesc?: ServerSizeVote[];
  mode?: WinGoMode;
  isK3?: boolean;
  forcedDirection?: ServerSizeVote;
}): PrivateNumberServerSignal {
  const mode: WinGoMode = params.mode || '1M';
  const isK3 = Boolean(params.isK3 ?? mode.startsWith('K3'));
  const numsDesc = params.numsDesc.length > 0 ? params.numsDesc : isK3 ? [11, 8, 12, 7] : [7, 2, 8, 3];
  const sizesDesc: ServerSizeVote[] =
    params.sizesDesc && params.sizesDesc.length === numsDesc.length
      ? params.sizesDesc
      : numsDesc.map((n) => getSize(n, isK3));

  const n = numsDesc.length;
  const s0 = sizesDesc[0] || 'BIG';
  let streakLen = 1;
  for (let i = 1; i < Math.min(n, 20); i++) {
    if (sizesDesc[i] === s0) streakLen++;
    else break;
  }

  // Quantum drift analysis (50-round velocity + acceleration)
  const driftItems = numsDesc.slice(0, 60).map((num, idx) => ({
    issueNumber: String(idx),
    number: String(num),
    size: sizesDesc[idx],
  }));
  const qd = calculateQuantumDriftAnalysis(driftItems, isK3);

  // Server BIG / SMALL consensus (respects 3x+ active Dragon ride rule)
  let serverSize: ServerSizeVote;
  let sizeConfidencePct = 86;

  if (params.forcedDirection) {
    serverSize = params.forcedDirection;
    sizeConfidencePct = streakLen >= 3 ? 96 : 91;
  } else if (streakLen >= 3) {
    serverSize = s0;
    sizeConfidencePct = Math.min(98, 91 + streakLen);
  } else {
    // Combine Laplace Order-1..3 sequence weights + Quantum Drift + Digital Root
    let bigScore = 0;
    let smallScore = 0;

    // 1. Order 1..3 conditional Laplace frequencies over up to 250 rounds
    for (let ord = 1; ord <= 3; ord++) {
      if (n <= ord + 5) continue;
      let bHit = 0;
      let sHit = 0;
      const limit = Math.min(n - ord - 1, 240);
      for (let i = 1; i <= limit; i++) {
        let match = true;
        for (let k = 0; k < ord; k++) {
          if (sizesDesc[i + k] !== sizesDesc[k]) {
            match = false;
            break;
          }
        }
        if (match) {
          const rw = i < 40 ? 1.4 : i < 110 ? 1.05 : 0.75;
          if (sizesDesc[i - 1] === 'BIG') bHit += rw;
          else sHit += rw;
        }
      }
      const tot = bHit + sHit;
      if (tot >= 3) {
        const pB = (bHit + 3.5) / (tot + 7.0);
        const w = 1.0 + ord * 0.45;
        bigScore += pB * w;
        smallScore += (1 - pB) * w;
      }
    }

    // 2. Quantum drift bias
    if (qd.driftBias === 'BIG') bigScore += 1.15;
    else if (qd.driftBias === 'SMALL') smallScore += 1.15;
    else {
      bigScore += 0.5;
      smallScore += 0.5;
    }

    // 3. 3-Way Digital Root tie-breaker
    const r1 = digitalRoot((numsDesc[0] ?? 0) + (numsDesc[2] ?? numsDesc[1] ?? 0));
    const r2 = digitalRoot((numsDesc[7] ?? numsDesc[0] ?? 0) + (numsDesc[9] ?? numsDesc[1] ?? 0));
    const pDigits = String(params.period).replace(/\D/g, '').padStart(3, '0').slice(-3);
    const r3 = digitalRoot(Number(pDigits[0] || 0) + Number(pDigits[2] || 0));
    const rBig = (r1 >= 5 ? 1 : 0) + (r2 >= 5 ? 1 : 0) + (r3 >= 5 ? 1 : 0);
    bigScore += (rBig / 3) * 0.9;
    smallScore += ((3 - rBig) / 3) * 0.9;

    serverSize = bigScore >= smallScore ? 'BIG' : 'SMALL';
    const margin = Math.abs(bigScore - smallScore) / Math.max(0.01, bigScore + smallScore);
    sizeConfidencePct = Math.round(Math.min(97, Math.max(78, 82 + margin * 42)));
  }

  const pool = getPool(serverSize, isK3);

  // Causal walk-forward weighting across last 34 rounds on the same side (`serverSize`)
  const wfWindow = Math.min(34, Math.max(0, n - 45));
  const expertHits: Record<keyof DigitExpertScores, number> = {
    hot30: 1.4,
    markov1: 1.5,
    cold30: 1.0,
    gapDue: 1.1,
    quantumSurge: 1.0,
    neighborEcho: 1.25,
  };

  for (let idx = 1; idx <= wfWindow; idx++) {
    const actualNum = numsDesc[idx - 1];
    const actualSide = sizesDesc[idx - 1];
    if (actualSide !== serverSize || !pool.includes(actualNum)) continue;

    const ex = computeRawExpertVectors(numsDesc, pool, isK3, idx);
    (Object.keys(expertHits) as Array<keyof DigitExpertScores>).forEach((key) => {
      const vec = ex[key];
      const sorted = [...pool].sort((a, b) => (vec[b] || 0) - (vec[a] || 0));
      if (sorted[0] === actualNum) {
        expertHits[key] += 2.1; // Exact 9X match
      } else if (sorted[1] === actualNum) {
        expertHits[key] += 1.1; // Top-2 Pair match
      }
    });
  }

  // Normalize calibrated expert weights
  const liveVec = computeRawExpertVectors(numsDesc, pool, isK3, 0);
  const wSum =
    expertHits.hot30 +
    expertHits.markov1 +
    expertHits.cold30 +
    expertHits.gapDue +
    expertHits.quantumSurge +
    expertHits.neighborEcho;

  // Digital root favored digit inside chosen pool
  const drAnchor = digitalRoot((numsDesc[0] ?? 0) + (numsDesc[2] ?? numsDesc[1] ?? 0));
  const drDigit = isK3
    ? (drAnchor % 8) + (serverSize === 'BIG' ? 11 : 3)
    : (drAnchor % 5) + (serverSize === 'BIG' ? 5 : 0);

  const k3BellWeights: Record<number, number> = {
    3: 0.46, 18: 0.46,
    4: 1.39, 17: 1.39,
    5: 2.78, 16: 2.78,
    6: 4.63, 15: 4.63,
    7: 6.94, 14: 6.94,
    8: 9.72, 13: 9.72,
    9: 11.57, 12: 11.57,
    10: 12.5, 11: 12.5,
  };

  const compositeScores: Record<number, number> = {};
  for (const d of pool) {
    let sc =
      (expertHits.hot30 / wSum) * liveVec.hot30[d] * 4.2 +
      (expertHits.markov1 / wSum) * liveVec.markov1[d] * 4.4 +
      (expertHits.cold30 / wSum) * liveVec.cold30[d] * 2.8 +
      (expertHits.gapDue / wSum) * liveVec.gapDue[d] * 3.1 +
      (expertHits.quantumSurge / wSum) * liveVec.quantumSurge[d] * 2.6 +
      (expertHits.neighborEcho / wSum) * liveVec.neighborEcho[d] * 3.4;

    if (d === drDigit) sc += 0.08;
    if (qd.quantumSurgeDigits.includes(d)) sc += 0.12;
    if (isK3) {
      sc += ((k3BellWeights[d] || 1) / 12.5) * 0.45;
    }
    compositeScores[d] = sc;
  }

  let totalScore = 0;
  for (const d of pool) totalScore += compositeScores[d] || 0;
  const denom = totalScore > 0 ? totalScore : 1;

  const ranked = [...pool].sort((a, b) => (compositeScores[b] || 0) - (compositeScores[a] || 0));
  const top1 = ranked[0];
  const top2 = ranked[1] !== undefined ? ranked[1] : ranked[0];
  const pair: [number, number] = [Math.min(top1, top2), Math.max(top1, top2)];
  const singleDigit9X = top1;

  const topDigitsRanked: PrivateNumberDigitRank[] = ranked.slice(0, 3).map((d) => ({
    digit: d,
    probabilityPct: Math.round(((compositeScores[d] || 0) / denom) * 1000) / 10,
  }));

  const pairProbSum =
    ((compositeScores[pair[0]] || 0) + (compositeScores[pair[1]] || 0)) / denom;
  const digitConfidencePct = Math.round(
    Math.min(98, Math.max(76, 62 + pairProbSum * 68))
  );

  // Pick dominant calibrated expert label for concise UI explanation
  const bestExpert = (Object.keys(expertHits) as Array<keyof DigitExpertScores>).sort(
    (a, b) => expertHits[b] - expertHits[a]
  )[0];
  const expertLabels: Record<keyof DigitExpertScores, string> = {
    hot30: 'Hot-36 Velocity',
    markov1: 'Markov 1-2 Transition',
    cold30: 'Mean-Reversion Cold',
    gapDue: 'Renewal Gap Hazard',
    quantumSurge: 'Quantum Surge',
    neighborEcho: 'Repeat & ±1 Neighbor Echo',
  };

  return {
    activeModule: mode,
    period: params.period,
    serverSize,
    pair,
    singleDigit9X,
    topDigitsRanked,
    sizeConfidencePct,
    digitConfidencePct,
    quantumDriftBias: qd.driftBias,
    datasetRounds: n,
    reason: `${expertLabels[bestExpert]} + Quantum Drift (${qd.driftBias}) · ${n} Rds`,
  };
}
