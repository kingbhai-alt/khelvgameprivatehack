export type BinarySize = 'BIG' | 'SMALL';

export interface SequenceMiningOptions {
  minLength?: number;
  maxLength?: number;
  minSampleCount?: number;
}

export interface MinedSequencePattern {
  patternCode: string; // Chronological e.g. "BSB" (oldest -> newest)
  patternReadable: string; // e.g. "B→S→B"
  length: number; // 2..5
  count: number; // Total consecutive window occurrences in observed periods
  samples: number; // Settled transitions with an observed next outcome (nextBigCount + nextSmallCount)
  nextBigCount: number;
  nextSmallCount: number;
  mostFrequentNextCount: number;
  predictedNext: BinarySize;
  historicalHitRate: number; // mostFrequentNextCount / samples (0..1)
  historicalHitRatePct: number; // 0..100 rounded to 1 decimal
  frequency: number; // count / observedTotalPeriods (0..1)
  frequencyPct: number; // 0..100 rounded to 1 decimal
  qualified: boolean; // samples >= minSampleCount
  isLiveMatch: boolean; // True when this pattern matches the current trailing window
}

export interface LiveSequenceWindowMatch extends MinedSequencePattern {
  rankByHitRate: number | null; // 1-based rank among qualified patterns if qualified
}

export interface SequenceMiningReport {
  minLength: number;
  maxLength: number;
  minSampleCount: number;
  observedTotalPeriods: number;
  totalCatalogCombinations: number; // Sum of 2^k for k=2..5 => 60
  totalQualifiedPatterns: number;
  liveWindows: LiveSequenceWindowMatch[]; // Length 2..5 matching trailing rounds
  qualifiedSequences: MinedSequencePattern[]; // All sequences with samples >= minSampleCount
  bestLiveWindow: LiveSequenceWindowMatch | null;
  recommendedNext: BinarySize;
  consensusHitRatePct: number;
  qualifiedLiveCount: number;
}

const DEFAULT_MIN_LEN = 2;
const DEFAULT_MAX_LEN = 5;
const DEFAULT_MIN_SAMPLES = 3;

/**
 * Pure Length 2-5 Consecutive BIG/SMALL Sequence Miner.
 *
 * Input: `sizesDesc` where index 0 is the NEWEST closed round and
 * index `sizesDesc.length - 1` is the OLDEST closed round.
 *
 * Exact mathematical definitions:
 * - Consecutive windows: chronological windows of length k in [minLength..maxLength] (2..5)
 * - Minimum pattern sample count: `samples >= minSampleCount` (default 3)
 * - Historical hit rate: `Math.max(nextBigCount, nextSmallCount) / samples`
 * - Frequency: `count / observedTotalPeriods`
 */
export function mineBigSmallSequences(
  sizesDesc: BinarySize[],
  options: SequenceMiningOptions = {}
): SequenceMiningReport {
  const minLength = Math.max(2, Math.floor(options.minLength ?? DEFAULT_MIN_LEN));
  const maxLength = Math.max(minLength, Math.floor(options.maxLength ?? DEFAULT_MAX_LEN));
  const minSampleCount = Math.max(1, Math.floor(options.minSampleCount ?? DEFAULT_MIN_SAMPLES));

  const observedTotalPeriods = sizesDesc.length;
  // Chronological array: index 0 = oldest, index N-1 = newest
  const chronChars: Array<'B' | 'S'> = new Array(observedTotalPeriods);
  for (let i = 0; i < observedTotalPeriods; i++) {
    chronChars[i] = sizesDesc[observedTotalPeriods - 1 - i] === 'BIG' ? 'B' : 'S';
  }
  const chronStr = chronChars.join('');

  interface Accumulator {
    length: number;
    code: string;
    count: number;
    nextBigCount: number;
    nextSmallCount: number;
  }

  const map = new Map<string, Accumulator>();
  const liveCodeSet = new Set<string>();
  const liveCodesByLength: Array<{ length: number; code: string }> = [];

  for (let len = minLength; len <= maxLength; len++) {
    if (observedTotalPeriods >= len) {
      const liveCode = chronStr.slice(observedTotalPeriods - len);
      liveCodeSet.add(`${len}:${liveCode}`);
      liveCodesByLength.push({ length: len, code: liveCode });

      const lastStart = observedTotalPeriods - len;
      for (let start = 0; start <= lastStart; start++) {
        const code = chronStr.slice(start, start + len);
        const key = `${len}:${code}`;
        let acc = map.get(key);
        if (!acc) {
          acc = { length: len, code, count: 0, nextBigCount: 0, nextSmallCount: 0 };
          map.set(key, acc);
        }
        acc.count += 1;

        const nextIdx = start + len;
        if (nextIdx < observedTotalPeriods) {
          if (chronChars[nextIdx] === 'B') {
            acc.nextBigCount += 1;
          } else {
            acc.nextSmallCount += 1;
          }
        }
      }
    }
  }

  const allPatterns: MinedSequencePattern[] = [];
  for (const acc of map.values()) {
    const samples = acc.nextBigCount + acc.nextSmallCount;
    const mostFrequentNextCount = Math.max(acc.nextBigCount, acc.nextSmallCount);
    const historicalHitRate = samples > 0 ? mostFrequentNextCount / samples : 0;
    const historicalHitRatePct = Math.round(historicalHitRate * 1000) / 10;
    const frequency = observedTotalPeriods > 0 ? acc.count / observedTotalPeriods : 0;
    const frequencyPct = Math.round(frequency * 1000) / 10;

    let predictedNext: BinarySize;
    if (acc.nextBigCount > acc.nextSmallCount) {
      predictedNext = 'BIG';
    } else if (acc.nextSmallCount > acc.nextBigCount) {
      predictedNext = 'SMALL';
    } else {
      predictedNext = acc.code[acc.code.length - 1] === 'B' ? 'BIG' : 'SMALL';
    }

    const qualified = samples >= minSampleCount;
    const isLiveMatch = liveCodeSet.has(`${acc.length}:${acc.code}`);

    allPatterns.push({
      patternCode: acc.code,
      patternReadable: acc.code.split('').join('→'),
      length: acc.length,
      count: acc.count,
      samples,
      nextBigCount: acc.nextBigCount,
      nextSmallCount: acc.nextSmallCount,
      mostFrequentNextCount,
      predictedNext,
      historicalHitRate,
      historicalHitRatePct,
      frequency,
      frequencyPct,
      qualified,
      isLiveMatch,
    });
  }

  const qualifiedSequences = allPatterns
    .filter((p) => p.qualified)
    .sort(
      (a, b) =>
        b.historicalHitRate - a.historicalHitRate ||
        b.samples - a.samples ||
        b.length - a.length ||
        a.patternCode.localeCompare(b.patternCode)
    );

  const qualifiedRankMap = new Map<string, number>();
  qualifiedSequences.forEach((p, idx) => {
    qualifiedRankMap.set(`${p.length}:${p.patternCode}`, idx + 1);
  });

  const byKey = new Map<string, MinedSequencePattern>();
  for (const p of allPatterns) {
    byKey.set(`${p.length}:${p.patternCode}`, p);
  }

  const liveWindows: LiveSequenceWindowMatch[] = liveCodesByLength.map(({ length, code }) => {
    const key = `${length}:${code}`;
    const found = byKey.get(key)!;
    return {
      ...found,
      rankByHitRate: qualifiedRankMap.get(key) ?? null,
    };
  });

  const qualifiedLive = liveWindows.filter((w) => w.qualified);
  const bestLiveWindow =
    qualifiedLive.length > 0
      ? [...qualifiedLive].sort(
          (a, b) =>
            b.historicalHitRate - a.historicalHitRate ||
            b.length - a.length ||
            b.samples - a.samples
        )[0]
      : liveWindows.length > 0
      ? liveWindows[liveWindows.length - 1]
      : null;

  let bigScore = 0;
  let smallScore = 0;
  for (const w of qualifiedLive) {
    const edge = Math.max(0.01, w.historicalHitRate - 0.5);
    const weight = edge * Math.sqrt(w.samples) * (1 + (w.length - minLength) * 0.25);
    if (w.predictedNext === 'BIG') bigScore += weight;
    else smallScore += weight;
  }

  let recommendedNext: BinarySize = sizesDesc[0] || 'BIG';
  if (bigScore > smallScore) recommendedNext = 'BIG';
  else if (smallScore > bigScore) recommendedNext = 'SMALL';
  else if (bestLiveWindow) recommendedNext = bestLiveWindow.predictedNext;

  const consensusHitRatePct =
    qualifiedLive.length > 0
      ? Math.round(
          (qualifiedLive.reduce((sum, w) => sum + w.historicalHitRate, 0) / qualifiedLive.length) *
            1000
        ) / 10
      : 50;

  let totalCatalogCombinations = 0;
  for (let len = minLength; len <= maxLength; len++) {
    totalCatalogCombinations += Math.pow(2, len);
  }

  return {
    minLength,
    maxLength,
    minSampleCount,
    observedTotalPeriods,
    totalCatalogCombinations,
    totalQualifiedPatterns: qualifiedSequences.length,
    liveWindows,
    qualifiedSequences,
    bestLiveWindow,
    recommendedNext,
    consensusHitRatePct,
    qualifiedLiveCount: qualifiedLive.length,
  };
}
