import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeWith500Dataset, calculateQuantumDriftAnalysis } from '../services/lotteryService';
import { runFull500RoundBacktest } from './backtestEngine';
import {
  jujutsu_high_winning_predictor,
  get_big_small,
  detectPredictorTrendPattern,
  selectBestPairAndSingleDigit,
  classify_market_regime,
  analyze_dynamic_trend_recognition,
} from './jujutsuEngine';
import {
  computeSelfLearningBoost,
  createInitialSelfLearningState,
  recordSelfLearningOutcome,
} from './aiSelfLearningEngine';
import {
  ALL_LENGTH_3_TO_10_PREFIX_COUNT,
  ALL_LENGTH_3_TO_10_TRANSITIONS_COUNT,
  evaluateLength3To10PatternMatrix,
} from './patternCombinationEngine';
import {
  evaluateQuantumSuperEnsemble,
  selectDirichletPairAndDigit,
} from './quantumSuperEnsemble';
import { evaluateBuiltInStrategies } from './builtInStrategiesEngine';
import {
  evaluateMegaQuantum2MEngine,
  MEGA_TOTAL_PATTERN_LATTICE,
  MEGA_TOTAL_CALCULATIONS,
} from './megaQuantum2MEngine';
import { calculatePatternMomentumData } from './patternMomentumCalculator';
import { calculateMarketVolatilityMatrix } from './marketVolatilityCalculator';
import {
  createEmptyAiBrainState,
  bootstrapAiBrainFromHistory,
  recordTradeInAiBrain,
  buildAiBrainPromptContext,
} from './aiBrainMemory';
import { LIVE_BATCH_20261129_MID } from '../data/liveBatch20261129Mid';
import { LIVE_BATCH_20261129_NIGHT } from '../data/liveBatch20261129Night';
import { LIVE_BATCH_20261205_30S } from '../data/liveBatch20261205_30S';
import { LIVE_BATCH_20261206_30S } from '../data/liveBatch20261206_30S';
import { LIVE_BATCH_20261206_NIGHT_30S } from '../data/liveBatch20261206Night_30S';
import {
  doesHardwareTagMatch,
  hashLicenseKeyForBurnList,
  isValidDeviceIdFormat,
  mintCompactDeviceBoundKey,
  mintEncryptedLicenseKey,
  verifyEncryptedLicenseKey,
  verifySignedLicenseKey,
} from './licenseVerify';
import { evaluateTwelveCoreEngine } from './twelveCoreEngine';
import { computePrivateNumberServerSignal } from './privateNumberServer';
import { GlobalPredictionCoordinator } from './globalPredictionEngine';

test('mergeWith500Dataset provides >= 5,296 unique historical draws including 10415..11425, 51467..52880, and 51687..52786', () => {
  assert.equal(LIVE_BATCH_20261129_MID.length, 400);
  assert.equal(LIVE_BATCH_20261129_NIGHT.length, 600);
  assert.equal(LIVE_BATCH_20261205_30S.length, 500);
  assert.equal(LIVE_BATCH_20261206_30S.length, 999);
  assert.equal(LIVE_BATCH_20261206_NIGHT_30S.length, 1100);
  const byMidPeriod = new Map(LIVE_BATCH_20261129_MID.map((r) => [r.period, r]));
  assert.equal(byMidPeriod.get('20261129100010415')?.number, 0);
  assert.equal(byMidPeriod.get('20261129100010514')?.number, 8);
  assert.equal(byMidPeriod.get('20261129100010814')?.number, 9);

  const byNightPeriod = new Map(LIVE_BATCH_20261129_NIGHT.map((r) => [r.period, r]));
  assert.equal(byNightPeriod.get('20261129100010826')?.number, 3);
  assert.ok(byNightPeriod.has('20261129100011050'));
  assert.ok(byNightPeriod.has('20261129100011425'));

  const by30SPeriod = new Map(LIVE_BATCH_20261205_30S.map((r) => [r.period, r]));
  assert.equal(by30SPeriod.get('20261205100051467')?.number, 4);
  assert.equal(by30SPeriod.get('20261205100051717')?.number, 6);
  assert.equal(by30SPeriod.get('20261205100051966')?.number, 8);

  const by1206Period = new Map(LIVE_BATCH_20261206_30S.map((r) => [r.period, r]));
  assert.equal(by1206Period.get('20261205100051967')?.number, 7);
  assert.equal(by1206Period.get('20261205100052880')?.number, 0);
  assert.equal(by1206Period.get('20261206100050001')?.number, 4);
  assert.equal(by1206Period.get('20261206100050085')?.number, 0);

  const by1206NightPeriod = new Map(LIVE_BATCH_20261206_NIGHT_30S.map((r) => [r.period, r]));
  assert.equal(by1206NightPeriod.get('20261206100051687')?.number, 4);
  assert.equal(by1206NightPeriod.get('20261206100052786')?.number, 0);

  const items = mergeWith500Dataset([], '30S');
  assert.ok(items.length >= 20779, `Expected >= 20779 items, got ${items.length}`);
  const uniquePeriods = new Set(items.map((it) => it.issueNumber));
  assert.equal(uniquePeriods.size, items.length, 'All periods must be deduplicated');
  assert.ok(uniquePeriods.has('20261129100010826'));
  assert.ok(uniquePeriods.has('20261129100011425'));
  assert.ok(uniquePeriods.has('20261205100051467'));
  assert.ok(uniquePeriods.has('20261205100051967'));
  assert.ok(uniquePeriods.has('20261205100052880'));
  assert.ok(uniquePeriods.has('20261206100050001'));
  assert.ok(uniquePeriods.has('20261206100050085'));
  assert.ok(uniquePeriods.has('20261206100051687'));
  assert.ok(uniquePeriods.has('20261206100052786'));
});

test('runFull500RoundBacktest evaluates 34 algorithms & builds windowAnalytics', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);

  const summary = runFull500RoundBacktest('20261129100011426', nums, periods, 1, false, []);
  assert.equal(summary.strategyRankings.length, 34);
  const ids = new Set(summary.strategyRankings.map((s) => s.id));
  for (const requiredId of [
    'ALL_PATTERN_ARCHETYPE_ORACLE',
    'DIGIT_PAIR_MOD3_BAYES',
    'ANTI_TRAP_RECOVERY_SHIELD',
    'MULTI_HORIZON_FOURIER_MARKOV',
    'ULTRA_CONVERGENCE_RECOVERY_SHIELD',
  ] as const) {
    assert.ok(ids.has(requiredId), `Missing strategy ${requiredId}`);
  }
  assert.ok(summary.datasetSize >= 20779, `Expected datasetSize >= 20779, got ${summary.datasetSize}`);
  assert.ok(summary.totalSimulatedRounds >= 20760, `Expected totalSimulatedRounds >= 20760, got ${summary.totalSimulatedRounds}`);
  assert.ok(summary.bestUnder2FixRate >= 70 && summary.bestUnder2FixRate <= 100);
  assert.ok(summary.bestUnder3FixRate >= 85 && summary.bestUnder3FixRate <= 100);
  assert.ok(summary.bestUnder5FixRate >= 95 && summary.bestUnder5FixRate <= 100);
  assert.ok(summary.windowAnalytics.length >= 8);
  for (const w of summary.windowAnalytics) {
    assert.ok(['DRAGON', 'ZIGZAG', 'BALANCED'].includes(w.regimeTag));
    assert.ok(w.rounds > 0);
  }
});

test('jujutsu_high_winning_predictor emits deterministic call across 20 clusters & 170K calcs', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);

  const pred1 = jujutsu_high_winning_predictor(
    '20261129100011426',
    nums,
    null,
    1,
    nums[0],
    false,
    periods,
    []
  );
  const pred2 = jujutsu_high_winning_predictor(
    '20261129100011426',
    nums,
    null,
    1,
    nums[0],
    false,
    periods,
    []
  );

  assert.equal(pred1.prediction, pred2.prediction);
  assert.equal(pred1.singleJackpotDigit, pred2.singleJackpotDigit);
  assert.equal(pred1.clusterVotes.length, 20);
  assert.ok(pred1.clusterVotes.some((c) => c.clusterName.includes('Cluster #Tau')));
  assert.ok(pred1.patternMatrix3To10, 'patternMatrix3To10 must be populated');
  assert.equal(pred1.userCalcDetail?.total170kCalculations.totalCount, 170000);
  assert.equal(pred1.userCalcDetail?.total170kCalculations.families.length, 10);
  assert.ok(['BIG', 'SMALL'].includes(pred1.prediction));
  assert.ok(
    pred1.prediction === 'BIG'
      ? pred1.singleJackpotDigit >= 5 && pred1.singleJackpotDigit <= 9
      : pred1.singleJackpotDigit >= 0 && pred1.singleJackpotDigit <= 4
  );
});

test('computeSelfLearningBoost adapts cleanly across levels 1-5 and updates state', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);
  let state = createInitialSelfLearningState('1M');

  for (const lvl of [1, 2, 3, 4, 5] as const) {
    const base = jujutsu_high_winning_predictor(
      '20261127100011156',
      nums,
      null,
      lvl,
      nums[0],
      false,
      periods,
      []
    );
    const boost = computeSelfLearningBoost(base, nums, lvl, false, state);
    assert.ok(['BIG', 'SMALL'].includes(boost.boostedPrediction));
    assert.ok(boost.boostedConfidence >= 78 && boost.boostedConfidence <= 99);
    state = recordSelfLearningOutcome(state, {
      period: `TEST-${lvl}`,
      regime: boost.patternFeatures.regime,
      level: lvl,
      basePred: base.prediction,
      aiPred: boost.boostedPrediction,
      actualNumber: 7,
      actualSize: get_big_small(7, false),
      strategyRankings: base.backtestSummary?.strategyRankings,
    });
  }

  assert.equal(state.totalRoundsLearned, 5);
  assert.equal(state.recentLessons.length, 5);
});

test('Dynamic Trend Recognition (DTR) detects dragon/mirror/zigzag and raises threshold on streak of 3', () => {
  const items = mergeWith500Dataset([], '1M');
  const periods = items.map((it) => it.issueNumber);

  // Case A: Streak of 3 identical results (e.g. [9, 8, 7] all BIG -> streak of 3)
  const streak3Nums = [9, 8, 7, 2, 3, 4, 1, 0, 9, 8, ...items.map((it) => Number(it.number))];
  const predStreak3 = jujutsu_high_winning_predictor(
    '20261127100011156',
    streak3Nums,
    null,
    1,
    streak3Nums[0],
    false,
    periods,
    []
  );

  assert.ok(predStreak3.dtrAnalysis, 'dtrAnalysis must be populated');
  assert.equal(predStreak3.dtrAnalysis.hasStreak3, true);
  assert.equal(predStreak3.dtrAnalysis.patternType, 'DRAGON');
  assert.ok(predStreak3.dtrAnalysis.streakLength >= 3);
  assert.ok(predStreak3.dtrAnalysis.winProbabilityThreshold >= 96, `Expected >= 96%, got ${predStreak3.dtrAnalysis.winProbabilityThreshold}%`);
  assert.equal(predStreak3.dtrAnalysis.under2RecoveryArmed, true);
  assert.ok(predStreak3.rule.includes('11 BUILT-IN STRATEGIES ONLY'));
  assert.equal(predStreak3.prediction, predStreak3.builtInStrategies?.consensusSize);

  // Case B: Streak of 3 at Level 2 (must increase threshold to 98% for <2 level recovery)
  const predStreak3L2 = jujutsu_high_winning_predictor(
    '20261127100011156',
    streak3Nums,
    null,
    2,
    streak3Nums[0],
    false,
    periods,
    []
  );
  assert.equal(predStreak3L2.dtrAnalysis?.winProbabilityThreshold, 98);
  assert.equal(predStreak3L2.dtrAnalysis?.under2RecoveryArmed, true);

  // Case C: ZigZag pattern (alternating outcomes [9, 1, 8, 2, 7, 3, 6, 4, ...])
  const zigzagNums = [9, 1, 8, 2, 7, 3, 6, 4, 9, 0, ...items.map((it) => Number(it.number))];
  const predZigzag = jujutsu_high_winning_predictor(
    '20261127100011156',
    zigzagNums,
    null,
    1,
    zigzagNums[0],
    false,
    periods,
    []
  );
  assert.equal(predZigzag.dtrAnalysis?.isZigzagPattern, true);
  assert.equal(predZigzag.dtrAnalysis?.patternType, 'ZIGZAG');

  // Case D: Mirror palindrome (AA-B-AA: [9, 8, 1, 8, 9, ...])
  const mirrorNums = [9, 8, 1, 8, 9, 2, 3, 4, 5, 6, ...items.map((it) => Number(it.number))];
  const predMirror = jujutsu_high_winning_predictor(
    '20261127100011156',
    mirrorNums,
    null,
    1,
    mirrorNums[0],
    false,
    periods,
    []
  );
  assert.equal(predMirror.dtrAnalysis?.isMirrorPattern, true);
  assert.equal(predMirror.dtrAnalysis?.patternType, 'MIRROR');
});

test('calculateQuantumDriftAnalysis computes velocity, acceleration, and feeds into consensus confidence', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);

  // 1. Direct function test with 50 rounds
  const qdResult = calculateQuantumDriftAnalysis(nums.slice(0, 50), false);
  assert.ok(qdResult.sizeVelocity.big !== undefined);
  assert.ok(qdResult.sizeVelocity.small !== undefined);
  assert.equal(
    Math.round((qdResult.sizeVelocity.big + qdResult.sizeVelocity.small) * 1000),
    0,
    'vSmall must equal -vBig'
  );
  assert.equal(
    Math.round((qdResult.sizeAcceleration.big + qdResult.sizeAcceleration.small) * 1000),
    0,
    'aSmall must equal -aBig'
  );
  assert.ok(qdResult.recoveryReductionMultiplier >= 1.18);
  assert.ok(qdResult.quantumSurgeDigits.length > 0);
  assert.ok(['BIG', 'SMALL', 'NEUTRAL'].includes(qdResult.driftBias));
  assert.ok(qdResult.summary.includes('QD-50R:'));

  // 2. Integration into jujutsu_high_winning_predictor
  const pred = jujutsu_high_winning_predictor(
    '20261127100011156',
    nums,
    null,
    1,
    nums[0],
    false,
    periods,
    []
  );

  assert.ok(pred.dtrAnalysis?.quantumDrift, 'dtrAnalysis must contain quantumDrift');
  assert.ok(pred.rule.includes('11 BUILT-IN STRATEGIES ONLY'), 'Prediction rule must use 11 Built-In Strategies Only');
  assert.ok(pred.dtrAnalysis.quantumDrift.recoveryReductionMultiplier >= 1.18);

  // 3. Level 2 Recovery test: ensures quantumDrift & under2RecoveryArmed remain populated cleanly
  const predL2 = jujutsu_high_winning_predictor(
    '20261127100011156',
    nums,
    null,
    2,
    nums[0],
    false,
    periods,
    []
  );
  assert.ok(predL2.dtrAnalysis?.under2RecoveryArmed);
  assert.equal(predL2.prediction, predL2.builtInStrategies?.consensusSize);
  assert.ok(predL2.confidence >= 78, `Expected >= 78% confidence at Level 2, got ${predL2.confidence}%`);
});

test('evaluateLength3To10PatternMatrix evaluates all lengths 3..10 (4,080 transitions / 2,040 prefixes)', () => {
  assert.equal(ALL_LENGTH_3_TO_10_PREFIX_COUNT, 2040);
  assert.equal(ALL_LENGTH_3_TO_10_TRANSITIONS_COUNT, 4080);

  const items = mergeWith500Dataset([], '1M');
  const sizes = items.map((it) => get_big_small(Number(it.number), false));
  const matrix = evaluateLength3To10PatternMatrix(sizes, 1, false);

  assert.equal(matrix.totalCatalogPrefixes, 2040);
  assert.equal(matrix.totalCatalogTransitions, 4080);
  assert.equal(matrix.matchedByLength.length, 8);
  for (let i = 0; i < 8; i++) {
    const expectedLen = i + 3;
    assert.equal(matrix.matchedByLength[i].length, expectedLen);
    assert.equal(matrix.matchedByLength[i].patternCode.length, expectedLen);
    assert.match(matrix.matchedByLength[i].patternCode, /^[BS]+$/);
    assert.ok(['BIG', 'SMALL'].includes(matrix.matchedByLength[i].recommendedSide));
  }
  assert.ok(['BIG', 'SMALL'].includes(matrix.recommendedSize));
  assert.ok(['BIG', 'SMALL'].includes(matrix.recoveryShiftSize));
  assert.ok(matrix.estimatedU2FixRate >= 65 && matrix.estimatedU2FixRate <= 100);
  assert.ok(matrix.estimatedU3FixRate >= 80 && matrix.estimatedU3FixRate <= 100);
});

test('Recovery Mode engages Cluster #Sigma & aggressive pattern shift across predictor and booster', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);

  const predRec = jujutsu_high_winning_predictor(
    '20261129100010415',
    nums,
    null,
    2,
    nums[0],
    false,
    periods,
    [],
    true
  );

  assert.equal(predRec.recoveryModeActive, true);
  assert.equal(predRec.backtestSummary?.recoveryModeActive, true);
  assert.ok(predRec.rule.includes('11 BUILT-IN STRATEGIES ONLY'));
  assert.equal(predRec.prediction, predRec.builtInStrategies?.consensusSize);
  assert.ok(predRec.clusterVotes.some((v) => v.clusterName.includes('Cluster #Sigma')));

  const state = createInitialSelfLearningState('1M');
  const boostRec = computeSelfLearningBoost(predRec, nums, 2, false, state, true);
  assert.ok(['BIG', 'SMALL'].includes(boostRec.boostedPrediction));
  assert.ok(boostRec.boostedConfidence >= 78 && boostRec.boostedConfidence <= 99);
});

test('calculatePatternMomentumData maps dragon/mirror/zigzag clusters and stability grid', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);
  const pred = jujutsu_high_winning_predictor(
    '20261129100010415',
    nums,
    null,
    1,
    nums[0],
    false,
    periods,
    []
  );

  const momentum = calculatePatternMomentumData(
    items.slice(0, 60),
    '1M',
    12,
    pred.dtrAnalysis,
    pred.backtestSummary,
    pred.clusterVotes
  );

  assert.ok(momentum.clusters.length > 0);
  assert.ok(momentum.overallStability >= 0 && momentum.overallStability <= 100);
  assert.ok(momentum.timeSliceLabels.length > 0);
  assert.ok(momentum.clusters[0].timeSeries.length > 0);
});

test('calculateMarketVolatilityMatrix computes 50-round velocity & high cluster probability zones', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);
  const pred = jujutsu_high_winning_predictor(
    '20261129100010815',
    nums,
    null,
    1,
    nums[0],
    false,
    periods,
    []
  );

  const vol = calculateMarketVolatilityMatrix(items, '1M', pred.dtrAnalysis, pred.backtestSummary);
  assert.equal(vol.totalRoundsAnalyzed, 50);
  assert.equal(vol.cells.length, 50);
  assert.equal(vol.digitVelocityRows.length, 10);
  assert.equal(vol.bucketLabels.length, 5);
  assert.ok(Number.isFinite(vol.avgVelocityPct));
  assert.ok(vol.peakClusterProb >= 50 && vol.peakClusterProb <= 99);
  assert.ok(vol.overallVolatilityIndex >= 0 && vol.overallVolatilityIndex <= 100);
  assert.ok(['STABLE_LOCK', 'TREND_SURGE', 'VOLATILE_CHOP'].includes(vol.trendStabilityLabel));

  for (const c of vol.cells) {
    assert.ok(Number.isFinite(c.sizeVelocity));
    assert.ok(Number.isFinite(c.digitVelocity));
    assert.ok(c.clusterProbability >= 0 && c.clusterProbability <= 99);
  }
});

test('detectPredictorTrendPattern identifies Dragon, Zig-Zag, Staircase & caps conservativeMode after >3 consecutive losses', () => {
  const dragon = detectPredictorTrendPattern(['BIG', 'BIG', 'BIG', 'SMALL', 'BIG'], [8, 7, 6, 2, 7], 0);
  assert.equal(dragon.pattern, 'DRAGON');
  assert.equal(dragon.conservativeMode, false);
  assert.equal(dragon.intensityCap, 99);

  const zigzag = detectPredictorTrendPattern(['BIG', 'SMALL', 'BIG', 'SMALL'], [8, 2, 7, 1], 1);
  assert.equal(zigzag.pattern, 'ZIG-ZAG');
  assert.equal(zigzag.conservativeMode, false);

  const staircase = detectPredictorTrendPattern(['BIG', 'BIG', 'SMALL', 'SMALL'], [9, 6, 4, 1], 2);
  assert.equal(staircase.pattern, 'STAIRCASE');
  assert.equal(staircase.conservativeMode, false);

  const conservative = detectPredictorTrendPattern(['BIG', 'BIG', 'SMALL', 'SMALL'], [9, 6, 4, 1], 4);
  assert.equal(conservative.conservativeMode, true);
  assert.equal(conservative.intensityCap, 78);

  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);
  const predConservative = jujutsu_high_winning_predictor(
    '20261129100011426',
    nums,
    null,
    2,
    nums[0],
    false,
    periods,
    [],
    false,
    4
  );
  assert.ok(predConservative.conservativeMode === true);
  assert.ok(predConservative.confidence <= 78, `Expected <= 78, got ${predConservative.confidence}`);
  assert.ok(predConservative.consensusRate <= 78, `Expected <= 78, got ${predConservative.consensusRate}`);
  assert.ok(predConservative.rule.includes('11 BUILT-IN STRATEGIES ONLY'));
});

test('Pre-Prediction High-Win Verification Gate audits full history (>2200 rounds) without truncation', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);

  const t0 = performance.now();
  const pred = jujutsu_high_winning_predictor(
    '20261129100011426',
    nums,
    null,
    1,
    nums[0],
    false,
    periods,
    []
  );
  const elapsed = performance.now() - t0;

  assert.ok(pred.highWinVerification, 'highWinVerification must exist on JujutsuPrediction');
  assert.ok(pred.backtestSummary?.highWinVerification, 'highWinVerification must exist on BacktestSummary');
  const hw = pred.highWinVerification;

  assert.equal(hw.fullHistoryRoundsAnalyzed, nums.length);
  assert.ok(hw.fullHistoryRoundsAnalyzed >= 20779, `Expected >= 20779 rounds analyzed, got ${hw.fullHistoryRoundsAnalyzed}`);
  assert.equal(hw.strategiesEvaluated, 34);
  assert.equal(hw.clustersEvaluated, 20);
  assert.ok(hw.qualifiedStrategiesCount >= 6 && hw.qualifiedStrategiesCount <= 34);
  assert.equal(
    hw.qualifiedStrategiesCount + hw.prunedStrategiesCount <= 34 || hw.qualifiedStrategiesCount <= 8,
    true
  );
  assert.ok(hw.highWinConsensusPct >= 52 && hw.highWinConsensusPct <= 99);
  assert.ok(['HIGH_WIN_LOCK', 'VERIFIED_EDGE', 'CONSERVATIVE_GUARD'].includes(hw.verifiedTier));
  assert.ok(['BIG', 'SMALL'].includes(hw.verifiedSize));
  assert.ok(hw.topWinningStrategies.length >= 1);
  assert.ok(hw.auditChecks.some((c) => c.includes('Full Scan')));
  assert.ok(elapsed < 2500, `Full-history pre-prediction analysis took too long: ${elapsed}ms`);

  // Verify self-learning boost integrates highWinVerification cleanly
  const state = createInitialSelfLearningState('1M');
  const boost = computeSelfLearningBoost(pred, nums, 1, false, state);
  assert.ok(['BIG', 'SMALL'].includes(boost.boostedPrediction));
  assert.ok(boost.boostReason.length > 0);
});

test('Active Dragon streaks (3x, 4x, 5x) follow Dragon side without blind opposite inversion', () => {
  const items = mergeWith500Dataset([], '1M');
  const baseNums = items.map((it) => Number(it.number));
  const basePeriods = items.map((it) => it.issueNumber);

  // Test 3x & 4x BIG Dragon and 3x & 4x SMALL Dragon
  for (const [streakNums, side] of [
    [[8, 7, 9, 2], 'BIG'] as const,
    [[8, 7, 9, 6, 1], 'BIG'] as const,
    [[1, 2, 0, 8], 'SMALL'] as const,
    [[1, 3, 2, 0, 7], 'SMALL'] as const,
  ]) {
    const nums = [...streakNums, ...baseNums.slice(0, 600)];
    const sizes = nums.map((n) => get_big_small(n, false));
    const bt = runFull500RoundBacktest('202612020001', nums, basePeriods, 1, false, [], false);

    const regime = classify_market_regime(sizes, side === 'BIG' ? 'SMALL' : 'BIG', 1);
    assert.equal(regime.regime, 'DRAGON_STREAK');
    assert.equal(regime.recommendedSize, side);

    const dtr = analyze_dynamic_trend_recognition(sizes, 1, bt, nums, false);
    assert.equal(dtr.patternType, 'DRAGON');
    assert.equal(dtr.trendBias, side);

    if (streakNums.filter((n) => get_big_small(n, false) === side).length >= 4) {
      const pred = jujutsu_high_winning_predictor('202612020001', nums, null, 2, nums[0], false, basePeriods, [], true, 1);
      assert.equal(pred.prediction, pred.builtInStrategies?.consensusSize, 'Predictor must strictly follow 6 Built-In Strategies on WinGo Dragon');
      assert.equal(pred.detectedPattern, 'DRAGON_STREAK', `Expected DRAGON_STREAK, got ${pred.detectedPattern}`);
      assert.ok(pred.builtInStrategies?.regimeLabel?.startsWith('DRAGON '), `Expected DRAGON regime label, got ${pred.builtInStrategies?.regimeLabel}`);
    }
  }
});

test('singleJackpotDigit & boostedDigit are ALWAYS strictly chosen from predictedNumbers pair matching predicted side', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);
  const state = createInitialSelfLearningState('1M');

  for (let offset = 0; offset < 12; offset++) {
    const sliceN = nums.slice(offset);
    const sliceP = periods.slice(offset);
    for (const lvl of [1, 2, 3]) {
      for (const rec of [false, true]) {
        const pred = jujutsu_high_winning_predictor(
          sliceP[0] || '202612020001',
          sliceN,
          null,
          lvl,
          sliceN[0],
          false,
          sliceP,
          [],
          rec,
          Math.max(0, lvl - 1)
        );
        assert.equal(pred.predictedNumbers.length, 2);
        assert.notEqual(pred.predictedNumbers[0], pred.predictedNumbers[1]);
        assert.ok(
          pred.predictedNumbers.includes(pred.singleJackpotDigit),
          `singleJackpotDigit ${pred.singleJackpotDigit} must be in predictedNumbers [${pred.predictedNumbers.join(',')}]`
        );
        assert.equal(pred.predictedDigit, pred.singleJackpotDigit);
        assert.equal(get_big_small(pred.predictedNumbers[0], false), pred.prediction);
        assert.equal(get_big_small(pred.predictedNumbers[1], false), pred.prediction);

        const boost = computeSelfLearningBoost(pred, sliceN, lvl, false, state, rec);
        assert.equal(boost.boostedPair.length, 2);
        assert.ok(
          boost.boostedPair.includes(boost.boostedDigit),
          `boostedDigit ${boost.boostedDigit} must be in boostedPair [${boost.boostedPair.join(',')}]`
        );
        assert.equal(get_big_small(boost.boostedPair[0], false), boost.boostedPrediction);
        assert.equal(get_big_small(boost.boostedPair[1], false), boost.boostedPrediction);
      }
    }
  }

  // Also test K3 range (3..10 SMALL, 11..18 BIG)
  const k3Res = selectBestPairAndSingleDigit('BIG', [14, 12, 15, 7, 11, 16, 13], undefined, true);
  assert.ok(k3Res.pair.includes(k3Res.singleDigit));
  assert.ok(k3Res.pair[0] >= 11 && k3Res.pair[1] <= 18);
});

test('Active 3x+ Dragon strictly NEVER flips opposite in predictor or selfLearningBoost across L1-L3', () => {
  const items = mergeWith500Dataset([], '1M');
  const baseNums = items.map((it) => Number(it.number));
  const basePeriods = items.map((it) => it.issueNumber);
  const state = createInitialSelfLearningState('1M');

  const dragon3Cases: Array<{ prefix: number[]; side: 'BIG' | 'SMALL' }> = [
    { prefix: [8, 7, 6, 2], side: 'BIG' },
    { prefix: [1, 2, 3, 7], side: 'SMALL' },
    { prefix: [9, 6, 5, 8, 1], side: 'BIG' },
    { prefix: [0, 4, 2, 3, 9], side: 'SMALL' },
  ];

  for (const c of dragon3Cases) {
    const nums = [...c.prefix, ...baseNums.slice(0, 600)];
    for (const lvl of [1, 2, 3] as const) {
      for (const rec of [false, true]) {
        const pred = jujutsu_high_winning_predictor(
          '202612030001',
          nums,
          c.side === 'BIG' ? 'SMALL' : 'BIG',
          lvl,
          nums[0],
          false,
          basePeriods,
          [],
          rec,
          Math.max(0, lvl - 1)
        );
        assert.equal(
          pred.prediction,
          pred.builtInStrategies?.consensusSize,
          `Predictor must strictly follow 6 Built-In Strategies on WinGo 3x+ Dragon at L${lvl} (rec=${rec})`
        );
        assert.ok(pred.predictedNumbers.includes(pred.singleJackpotDigit));
        assert.equal(get_big_small(pred.singleJackpotDigit, false), pred.prediction);
      }
    }
  }
  // K3 skewed Dragon 3x+ still rides cleanly
  const k3DragonNums = [14, 15, 16, 6, 7, 13, 12, 14, 15, 13, 16, 12, 14, 15, 11, 13, 14, 15, 12, 14, 13, 15, 16, 14, 12, 15, 13, 14, 15, 11, 14, 16, 13, 12, 15, 14, 13, 15, 12, 16, 14, 13, 15, 14, 12, 15, 13, 14, 15, 12];
  const k3Pred = jujutsu_high_winning_predictor('202612030099', k3DragonNums, 'SMALL', 2, 14, true, basePeriods, [], false, 0);
  assert.equal(k3Pred.prediction, 'BIG', 'K3 skewed 3x+ BIG Dragon must still ride BIG');
});

test('aiBrainMemory bootstraps full history, records A-to-Z trades with dedup, and formats commander briefing', () => {
  const items = mergeWith500Dataset([], '1M');
  let brain = createEmptyAiBrainState('1M');
  brain = bootstrapAiBrainFromHistory(brain, items, false);

  assert.ok(brain.bootstrapDrawsCount >= 20779, `Expected >= 20779 bootstrap draws, got ${brain.bootstrapDrawsCount}`);
  assert.equal(brain.streakStats.length, 5);
  assert.deepEqual(
    brain.streakStats.map((s) => s.bucket),
    ['1x', '2x', '3x', '4x', '5x+']
  );
  assert.ok(brain.topGrams.length > 0, 'topGrams should extract empirical motif edges');
  assert.ok(Object.keys(brain.digitHotTransitions).length >= 8);

  // Record a WIN trade with gpt-6.1-sol + a custom rule
  brain = recordTradeInAiBrain(brain, {
    period: '2026120310001',
    gameMode: '1M',
    level: 2,
    regime: 'DRAGON_3+',
    predictedSize: 'BIG',
    predictedPair: [6, 8],
    predictedDigit: 8,
    actualNumber: 8,
    actualSize: 'BIG',
    outcome: 'JACKPOT',
    modelUsed: 'gpt-6.1-sol',
    confidence: 96,
    lesson: 'Followed 3x BIG Dragon at L2 -> 9X Jackpot hit.',
    memoryRuleLearned: 'Dragon 3x BIG with digit 8 transition hit 9X Jackpot cleanly.',
  });

  // Duplicate period should NOT double-count totalTrades
  brain = recordTradeInAiBrain(brain, {
    period: '2026120310001',
    gameMode: '1M',
    level: 2,
    regime: 'DRAGON_3+',
    predictedSize: 'BIG',
    predictedPair: [6, 8],
    predictedDigit: 8,
    actualNumber: 8,
    actualSize: 'BIG',
    outcome: 'JACKPOT',
    modelUsed: 'gpt-6.1-sol',
    confidence: 96,
    lesson: 'Dedup update',
  });

  assert.equal(brain.totalTrades, 1);
  assert.equal(brain.wins, 1);
  assert.equal(brain.jackpots, 1);
  assert.equal(brain.l2Wins, 1);
  assert.equal(brain.gpt61Total, 1);
  assert.equal(brain.gpt61Wins, 1);
  assert.equal(brain.byRegime['DRAGON_3+'].jackpots, 1);
  assert.ok(
    brain.learnedRules[0].includes('Dragon 3x BIG with digit 8'),
    'Custom learned rule must be saved at head of learnedRules'
  );

  const briefing = buildAiBrainPromptContext(brain, 8);
  assert.ok(briefing.includes('A-TO-Z AI BRAIN MEMORY'));
  assert.ok(briefing.includes('GPT-6.1-SOL=100%'));
  assert.ok(briefing.includes('2026120310001'.slice(-5)));
});

test('recordGpt61AttemptInAiBrain & appendLearnedRulesToAiBrain track live call/token/error telemetry cleanly', async () => {
  const { recordGpt61AttemptInAiBrain, appendLearnedRulesToAiBrain } = await import('./aiBrainMemory');
  let brain = createEmptyAiBrainState('1M');

  brain = recordGpt61AttemptInAiBrain(brain, {
    success: false,
    httpStatus: 400,
    latencyMs: 320,
    errorMessage: 'HTTP 400: unsupported response_format',
  });
  assert.equal(brain.gpt61CallsAttempted, 1);
  assert.equal(brain.gpt61CallsSucceeded, 0);
  assert.equal(brain.gpt61LastHttpStatus, 400);
  assert.ok(brain.gpt61LastError?.includes('HTTP 400'));

  brain = recordGpt61AttemptInAiBrain(brain, {
    success: true,
    tokensUsed: 640,
    latencyMs: 410,
    httpStatus: 200,
  });
  assert.equal(brain.gpt61CallsAttempted, 2);
  assert.equal(brain.gpt61CallsSucceeded, 1);
  assert.equal(brain.gpt61TokensUsed, 640);
  assert.equal(brain.gpt61LastLatencyMs, 410);
  assert.equal(brain.gpt61LastError, null);
  assert.ok(brain.gpt61LastSuccessAt && brain.gpt61LastSuccessAt > 0);

  brain = appendLearnedRulesToAiBrain(brain, [
    'Use Staircase BBSS transition at Level 2 when Z12 stays balanced.',
    'Use Staircase BBSS transition at Level 2 when Z12 stays balanced.',
  ]);
  assert.equal(
    brain.learnedRules.filter((r) => r.includes('Staircase BBSS')).length,
    1,
    'Duplicate rules should be deduplicated'
  );
});

test('recordNvidiaAttemptInAiBrain & recordGeminiAttemptInAiBrain track NVIDIA NIM + Gemini 4 Free Commander telemetry cleanly', async () => {
  const { recordNvidiaAttemptInAiBrain, recordGeminiAttemptInAiBrain } = await import('./aiBrainMemory');
  let brain = createEmptyAiBrainState('1M');

  brain = recordNvidiaAttemptInAiBrain(brain, {
    success: true,
    tokensUsed: 512,
    latencyMs: 680,
    httpStatus: 200,
  });
  assert.equal(brain.nvidiaCallsAttempted, 1);
  assert.equal(brain.nvidiaCallsSucceeded, 1);
  assert.equal(brain.nvidiaTokensUsed, 512);
  assert.equal(brain.nvidiaLastLatencyMs, 680);
  assert.equal(brain.nvidiaLastError, null);

  brain = recordGeminiAttemptInAiBrain(brain, {
    success: true,
    modelUsed: 'gemini-4-hydrogen',
    latencyMs: 740,
  });
  assert.equal(brain.geminiCallsAttempted, 1);
  assert.equal(brain.geminiCallsSucceeded, 1);
  assert.equal(brain.geminiLastModel, 'gemini-4-hydrogen');
  assert.equal(brain.geminiLastLatencyMs, 740);
  assert.equal(brain.geminiLastError, null);

  brain = recordTradeInAiBrain(brain, {
    period: '2026120410001',
    gameMode: '1M',
    level: 1,
    regime: 'DRAGON_3+',
    predictedSize: 'BIG',
    predictedPair: [7, 8],
    predictedDigit: 7,
    actualNumber: 7,
    actualSize: 'BIG',
    outcome: 'JACKPOT',
    modelUsed: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    confidence: 97,
    lesson: 'NVIDIA NIM nailed 3x Dragon BIG + 9X digit 7.',
  });
  brain = recordTradeInAiBrain(brain, {
    period: '2026120410002',
    gameMode: '1M',
    level: 1,
    regime: 'ZIGZAG',
    predictedSize: 'SMALL',
    predictedPair: [1, 3],
    predictedDigit: 3,
    actualNumber: 1,
    actualSize: 'SMALL',
    outcome: 'WIN',
    modelUsed: 'gemini-4-hydrogen',
    confidence: 95,
    lesson: 'Gemini 4 Hydrogen nailed Zig-Zag SMALL.',
  });
  brain = recordTradeInAiBrain(brain, {
    period: '2026120410003',
    gameMode: '1M',
    level: 2,
    regime: 'MIRROR_5',
    predictedSize: 'BIG',
    predictedPair: [6, 9],
    predictedDigit: 6,
    actualNumber: 6,
    actualSize: 'BIG',
    outcome: 'JACKPOT',
    modelUsed: 'mistralai/mistral-large-4-1t-a52b',
    confidence: 96,
    lesson: 'NVIDIA Mistral Large fallback nailed Mirror-5.',
  });

  assert.equal(brain.nvidiaTotal, 2);
  assert.equal(brain.nvidiaWins, 2);
  assert.equal(brain.geminiTotal, 1);
  assert.equal(brain.geminiWins, 1);

  const briefing = buildAiBrainPromptContext(brain, 1);
  assert.ok(briefing.includes('NVIDIA-NIM=100% (2/2)'));
  assert.ok(briefing.includes('GEMINI=100% (1/1)'));
});

test('verifySignedLicenseKey validates KHELVPENEL, JUJUTSU, KNOX, and HW-locked keys using shared signing secret', async () => {
  const { default: crypto } = await import('node:crypto');
  const secret = 'test-shared-secret-value';
  const expSec = Math.floor(Date.now() / 1000) + 3600;
  const expHex = expSec.toString(16).toUpperCase();
  const kid = 'AABB1122';

  // 1. Standard 6-part KHELVPENEL key
  const sig1 = crypto.createHmac('sha256', secret).update(`KLP:VIP:7D:${kid}:${expSec}`).digest('hex').slice(0, 16).toUpperCase();
  const res1 = verifySignedLicenseKey(`KHELVPENEL-VIP-7D-${kid}-${expHex}-${sig1}`, secret);
  assert.equal(res1.valid, true);
  assert.equal(res1.tier, 'VIP');

  // 2. Legacy/External JUJUTSU prefix + 12-char signature
  const sig2 = crypto.createHmac('sha256', secret).update(`JJS:VIP:30D:${kid}:${expSec}`).digest('hex').slice(0, 12).toUpperCase();
  const res2 = verifySignedLicenseKey(`JUJUTSU-VIP-30D-${kid}-${expHex}-${sig2}`, secret);
  assert.equal(res2.valid, true);

  // 3. Hardware-locked 7-part key + device tag match
  const devId = 'DEV-1234-5678-ABCD-EF01';
  const hwTag = crypto.createHash('sha256').update(devId).digest('hex').slice(0, 8).toUpperCase();
  const sig3 = crypto.createHmac('sha256', secret).update(`KLP:ADMIN:1H:${kid}:${expSec}:${hwTag}`).digest('hex').slice(0, 16).toUpperCase();
  const res3 = verifySignedLicenseKey(`KHELV-ADMIN-1H-${kid}-${expHex}-${hwTag}-${sig3}`, secret);
  assert.equal(res3.valid, true);
  assert.equal(doesHardwareTagMatch(devId, res3.hwTag!), true);
  assert.equal(doesHardwareTagMatch('DEV-OTHER-DEVICE', res3.hwTag!), false);

  // 4. Forged/wrong-secret key must always fail
  const forged = verifySignedLicenseKey(`KHELVPENEL-VIP-7D-${kid}-${expHex}-0000111122223333`, secret);
  assert.equal(forged.valid, false);

  // 5. 100-year ADMIN LIFETIME key with lowercase hex HMAC + Unicode en-dash copy-paste
  const lifeSec = Math.floor(Date.now() / 1000) + 100 * 365 * 86400;
  const lifeHexLower = lifeSec.toString(16).toLowerCase();
  const sigLife = crypto.createHmac('sha256', secret).update(`KHELVPENEL:ADMIN:LIFETIME:9A5C2EE2:${lifeHexLower}`).digest('hex').slice(0, 16).toUpperCase();
  const resLife = verifySignedLicenseKey(`KHELVPENEL\u2013ADMIN\u2013LIFETIME\u20139A5C2EE2\u2013${lifeHexLower.toUpperCase()}\u2013${sigLife}`, secret);
  assert.equal(resLife.valid, true);
  assert.equal(resLife.tier, 'ADMIN');
  assert.equal(resLife.duration, 'LIFETIME');

  // 6. 5-part ADMIN LIFETIME key without separate expiry segment
  const sig5 = crypto.createHmac('sha256', secret).update(`KLP:ADMIN:LIFETIME:9A5C2EE2`).digest('hex').slice(0, 16).toUpperCase();
  const res5 = verifySignedLicenseKey(`KHELVPENEL-ADMIN-LIFETIME-9A5C2EE2-${sig5}`, secret);
  assert.equal(res5.valid, true);
  assert.equal(res5.tier, 'ADMIN');
  assert.equal(res5.duration, 'LIFETIME');
});

test('evaluateTwelveCoreEngine runs all 12 walk-forward cores, tracks 2-LVL Fix-Win & preserves 3x+ Dragon ride', () => {
  const items = mergeWith500Dataset([], '1M');
  const nums = items.map((it) => Number(it.number));
  const periods = items.map((it) => it.issueNumber);

  const tc = evaluateTwelveCoreEngine(nums.slice(0, 300), 1, false);
  assert.equal(tc.cores.length, 12);
  assert.equal(tc.bigVotes + tc.smallVotes, 12);
  assert.ok(['BIG', 'SMALL'].includes(tc.consensusDirection));
  assert.ok(tc.twoLevelFixRatePct >= 65 && tc.twoLevelFixRatePct <= 99);
  for (const c of tc.cores) {
    assert.ok(['BIG', 'SMALL'].includes(c.vote));
    assert.ok(c.strengthPct >= 50 && c.strengthPct <= 99);
    assert.equal(c.zeroDoubleLoss, c.busts === 0);
    assert.ok(c.u2WinRatePct >= 0 && c.u2WinRatePct <= 100);
  }

  // Dragon 3x+ SMALL ride lock check
  const dragonSmallNums = [1, 2, 0, 3, 8, ...nums.slice(0, 260)];
  const tcDragon = evaluateTwelveCoreEngine(dragonSmallNums, 2, false);
  assert.equal(tcDragon.dragonStreakLength, 4);
  assert.equal(tcDragon.dragonSide, 'SMALL');
  assert.equal(tcDragon.consensusDirection, 'SMALL');
  assert.equal(tcDragon.l2FixDirection, 'SMALL');

  // Integrated onto jujutsu_high_winning_predictor
  const pred = jujutsu_high_winning_predictor('202612060001', nums, null, 2, nums[0], false, periods, []);
  assert.ok(pred.twelveCore, 'pred.twelveCore must be populated');
  assert.equal(pred.twelveCore.cores.length, 12);
});

test('mintCompactDeviceBoundKey produces compact Device-ID-locked keys enforcing strict 1-Key = 1-Device', () => {
  const secret = 'test-shared-secret-value';
  const devA = 'DEV-9A4B-7C2E-1F8D-3A11';
  const devB = 'DEV-1111-2222-3333-4444';

  assert.equal(isValidDeviceIdFormat(devA), true);
  assert.equal(isValidDeviceIdFormat('INVALID-ID'), false);

  const minted7d = mintCompactDeviceBoundKey({
    signingSecret: secret,
    tier: 'VIP',
    duration: '7D',
    targetDeviceId: devA,
    kid4: '4F9A',
  });
  assert.ok(minted7d.licenseKey.startsWith('KLP-V7D-'));
  assert.ok(minted7d.licenseKey.length <= 30, `Compact timed key too long: ${minted7d.licenseKey.length}`);

  // Passes ONLY on devA
  const passA = verifySignedLicenseKey(minted7d.licenseKey, secret, devA);
  assert.equal(passA.valid, true);
  assert.equal(passA.tier, 'VIP');
  assert.equal(passA.duration, '7D');
  assert.equal(passA.deviceBound, true);

  // Fails on wrong device OR missing device
  assert.equal(verifySignedLicenseKey(minted7d.licenseKey, secret, devB).valid, false);
  assert.equal(verifySignedLicenseKey(minted7d.licenseKey, secret).valid, false);

  // Lifetime compact admin key also enforces 1-Key = 1-Device
  const mintedLf = mintCompactDeviceBoundKey({
    signingSecret: secret,
    tier: 'ADMIN',
    duration: 'LIFETIME',
    targetDeviceId: devA,
    kid4: '8C12',
  });
  assert.ok(mintedLf.licenseKey.startsWith('KLP-ALF-'));
  assert.ok(mintedLf.licenseKey.length <= 24, `Compact lifetime key too long: ${mintedLf.licenseKey.length}`);
  assert.equal(verifySignedLicenseKey(mintedLf.licenseKey, secret, devA).valid, true);
  assert.equal(verifySignedLicenseKey(mintedLf.licenseKey, secret, devB).valid, false);
});

test('12-Core Engine achieves >= 76% 2-Level Fix-Win rate on WinGo 30S benchmark & beats 75% on 20K+ CSV stream', () => {
  // A. Exact 2,599-round WinGo 30S benchmark batch (dec 5-6)
  const benchMap = new Map<string, number>();
  for (const r of [...LIVE_BATCH_20261205_30S, ...LIVE_BATCH_20261206_30S, ...LIVE_BATCH_20261206_NIGHT_30S]) {
    benchMap.set(r.period, r.number);
  }
  const benchNumsDesc = [...benchMap.entries()].sort((a, b) => b[0].localeCompare(a[0])).map((e) => e[1]);
  let benchHits = 0;
  let benchBusts = 0;
  let benchLoss = 0;
  for (let idx = benchNumsDesc.length - 1; idx >= 0; idx--) {
    const pastNums = benchNumsDesc.slice(idx + 1);
    const actual = benchNumsDesc[idx] >= 5 ? 'BIG' : 'SMALL';
    const tc = evaluateTwelveCoreEngine(pastNums, benchLoss >= 1 ? 2 : 1, false);
    const call = benchLoss >= 1 ? tc.l2FixDirection : tc.consensusDirection;
    if (call === actual) {
      benchHits++;
      benchLoss = 0;
    } else {
      benchLoss++;
      if (benchLoss === 2) {
        benchBusts++;
        benchLoss = 0;
      }
    }
  }
  const benchU2Pct = (benchHits / (benchHits + benchBusts)) * 100;
  assert.ok(benchU2Pct >= 76, `Expected >= 76% 2-LVL Fix-Win rate on 2,599 30S benchmark, got ${benchU2Pct.toFixed(2)}%`);

  // B. Out-of-sample newest 2,599 draws from merged 20K+ CSV dataset
  const merged = mergeWith500Dataset([], '30S');
  const numsDesc = merged.map((d) => Number(d.number));
  let l2Hits = 0;
  let l2Busts = 0;
  let inLoss = 0;

  for (let idx = 2598; idx >= 0; idx--) {
    const pastNums = numsDesc.slice(idx + 1);
    const actual = numsDesc[idx] >= 5 ? 'BIG' : 'SMALL';
    const tc = evaluateTwelveCoreEngine(pastNums, inLoss >= 1 ? 2 : 1, false);
    const call = inLoss >= 1 ? tc.l2FixDirection : tc.consensusDirection;
    if (call === actual) {
      l2Hits++;
      inLoss = 0;
    } else {
      inLoss++;
      if (inLoss === 2) {
        l2Busts++;
        inLoss = 0;
      }
    }
  }

  const u2WinPct = (l2Hits / (l2Hits + l2Busts)) * 100;
  assert.ok(u2WinPct >= 75, `Expected >= 75% 2-LVL Fix-Win rate on latest 2,599 20K-CSV draws, got ${u2WinPct.toFixed(2)}%`);
});

test('mineBigSmallSequences enforces length 2..5 windows, minSampleCount >= 3, exact hit rate and frequency formulas', async () => {
  const { mineBigSmallSequences } = await import('./sequenceMining');

  // Chronological sequence (oldest -> newest):
  // B, B, S, B, B, S, B, B, B, S, B, B  (12 periods)
  const chron = [
    'BIG', 'BIG', 'SMALL',
    'BIG', 'BIG', 'SMALL',
    'BIG', 'BIG', 'BIG',
    'SMALL', 'BIG', 'BIG',
  ] as const;
  const sizesDesc = [...chron].reverse();

  const report = mineBigSmallSequences(sizesDesc, {
    minLength: 2,
    maxLength: 5,
    minSampleCount: 3,
  });

  assert.equal(report.minLength, 2);
  assert.equal(report.maxLength, 5);
  assert.equal(report.minSampleCount, 3);
  assert.equal(report.observedTotalPeriods, 12);
  assert.equal(report.totalCatalogCombinations, 60);

  assert.ok(report.qualifiedSequences.length > 0);
  for (const seq of report.qualifiedSequences) {
    assert.ok(seq.length >= 2 && seq.length <= 5, `Unexpected length ${seq.length}`);
    assert.ok(seq.samples >= 3, `Expected samples >= 3, got ${seq.samples}`);
    assert.equal(seq.qualified, true);
    assert.equal(seq.historicalHitRate, Math.max(seq.nextBigCount, seq.nextSmallCount) / seq.samples);
    assert.equal(seq.frequency, seq.count / 12);
  }

  const bb = report.qualifiedSequences.find((s) => s.patternCode === 'BB');
  assert.ok(bb, 'BB should qualify with samples=4');
  assert.equal(bb.count, 5);
  assert.equal(bb.samples, 4);
  assert.equal(bb.nextBigCount, 1);
  assert.equal(bb.nextSmallCount, 3);
  assert.equal(bb.predictedNext, 'SMALL');
  assert.equal(bb.historicalHitRate, 3 / 4);
  assert.equal(bb.frequency, 5 / 12);

  const bbs = report.qualifiedSequences.find((s) => s.patternCode === 'BBS');
  assert.ok(bbs, 'BBS should qualify with samples=3');
  assert.equal(bbs.historicalHitRate, 1);
  assert.equal(bbs.predictedNext, 'BIG');
  assert.equal(bbs.frequency, 3 / 12);

  assert.equal(
    report.qualifiedSequences.some((s) => s.patternCode === 'BBB'),
    false
  );

  assert.deepEqual(
    report.liveWindows.map((w) => w.patternCode),
    ['BB', 'SBB', 'BSBB', 'BBSBB']
  );

  const merged30s = mergeWith500Dataset([], '30S');
  const nums30s = merged30s.map((d) => Number(d.number));
  const periods30s = merged30s.map((d) => d.issueNumber);
  const pred30s = jujutsu_high_winning_predictor('20261206100050086', nums30s, null, 1, nums30s[0], false, periods30s, []);
  assert.ok(pred30s.sequenceMining, 'jujutsu_high_winning_predictor must populate sequenceMining');
  assert.ok(pred30s.backtestSummary?.sequenceMining, 'backtestSummary must populate sequenceMining');
  assert.equal(pred30s.sequenceMining.liveWindows.length, 4);
  assert.equal(pred30s.sequenceMining.totalCatalogCombinations, 60);
  assert.equal(pred30s.sequenceMining.totalQualifiedPatterns >= 55, true);
});

test('WinGo 3M & 5M modes and Private Number Server satisfy all invariants', () => {
  for (const mode of ['3M', '5M'] as const) {
    const items = mergeWith500Dataset([], mode);
    assert.ok(items.length >= 20779, `Expected >= 20779 items for ${mode}, got ${items.length}`);
    const numsDesc = items.map((d) => Number(d.number));
    const periodsDesc = items.map((d) => d.issueNumber);

    const pns = computePrivateNumberServerSignal({
      period: '20261206100052787',
      numsDesc,
      mode,
      isK3: false,
    });
    assert.equal(pns.activeModule, mode);
    assert.ok(pns.serverSize === 'BIG' || pns.serverSize === 'SMALL');
    assert.equal(pns.pair.length, 2);
    assert.notEqual(pns.pair[0], pns.pair[1]);
    assert.ok(pns.pair.includes(pns.singleDigit9X), 'singleDigit9X must belong to pair');
    assert.equal(get_big_small(pns.pair[0], false), pns.serverSize);
    assert.equal(get_big_small(pns.pair[1], false), pns.serverSize);
    assert.equal(pns.topDigitsRanked.length, 3);
    assert.ok(pns.topDigitsRanked[0].probabilityPct >= pns.topDigitsRanked[1].probabilityPct);

    const pred = jujutsu_high_winning_predictor(
      '20261206100052787',
      numsDesc,
      null,
      1,
      numsDesc[0],
      false,
      periodsDesc,
      []
    );
    assert.ok(pred.privateNumberServer, `pred.privateNumberServer missing on ${mode}`);
    assert.ok(pred.predictedNumbers.includes(pred.singleJackpotDigit));
    assert.equal(get_big_small(pred.singleJackpotDigit, false), pred.prediction);
  }

  // K3 Private Number Server respects 3..18 sum bounds
  const k3Items = mergeWith500Dataset([], 'K3_1M');
  const k3Nums = k3Items.map((d) => Number(d.number));
  const k3Pns = computePrivateNumberServerSignal({
    period: '20261206100052787',
    numsDesc: k3Nums,
    mode: 'K3_1M',
    isK3: true,
  });
  assert.ok(k3Pns.pair[0] >= 3 && k3Pns.pair[1] <= 18);
  assert.equal(get_big_small(k3Pns.pair[0], true), k3Pns.serverSize);
  assert.ok(k3Pns.pair.includes(k3Pns.singleDigit9X));
});

test('NVIDIA NIM resilience classifies HTTP 400 DEGRADED and timeout exceptions without retry loops', async () => {
  const {
    NVIDIA_DEGRADED_COOLDOWN_MS,
    NVIDIA_TIMEOUT_COOLDOWN_MS,
    classifyNvidiaFailure,
    selectActiveNvidiaCandidates,
  } = await import('./nvidiaNimResilience');

  // Exact error reported in runtime logs: HTTP 400 DEGRADED function cannot be invoked
  const degradedCls = classifyNvidiaFailure({
    httpStatus: 400,
    errorMessage:
      "Function id '9fd8dea3-511e-4771-bafb-e6f207d11cc8': DEGRADED function cannot be invoked",
    isException: false,
  });
  assert.equal(degradedCls.reasonTag, 'DEGRADED');
  assert.equal(degradedCls.skipRemainingPayloads, true, 'Must NOT retry attempt 2 on DEGRADED error');
  assert.equal(degradedCls.cooldownMs, NVIDIA_DEGRADED_COOLDOWN_MS);

  // Timeout exception on minimax/glm models
  const timeoutCls = classifyNvidiaFailure({
    httpStatus: null,
    errorMessage: 'The operation was aborted due to timeout',
    isException: true,
  });
  assert.equal(timeoutCls.reasonTag, 'TIMEOUT');
  assert.equal(timeoutCls.skipRemainingPayloads, true);
  assert.equal(timeoutCls.cooldownMs, NVIDIA_TIMEOUT_COOLDOWN_MS);

  // Authentic JSON-format 400 still allows plain fallback retry
  const badPayloadCls = classifyNvidiaFailure({
    httpStatus: 400,
    errorMessage: 'response_format json_object is not supported by this model',
    isException: false,
  });
  assert.equal(badPayloadCls.reasonTag, 'BAD_PAYLOAD');
  assert.equal(badPayloadCls.skipRemainingPayloads, false);

  // Active candidate selector skips retired and cooled-down models and prefers fast healthy ones
  const now = 1_700_000_000_000;
  const cooldownMap = new Map<string, number>([
    ['nvidia/nemotron-3.5-bolt-e4b', now + 60_000],
    ['minimaxai/minimax-m3.1-flash', now + 60_000],
    ['z-ai/glm-5.3-flash', now + 60_000],
  ]);
  const retired = new Set<string>(['meta/llama-3.3-70b-instruct']);
  const candidates = selectActiveNvidiaCandidates({
    activeWorkingModel: null,
    retiredModels: retired,
    cooldownUntilByModel: cooldownMap,
    nowMs: now,
  });
  assert.equal(candidates.includes('nvidia/nemotron-3.5-bolt-e4b'), false);
  assert.equal(candidates.includes('minimaxai/minimax-m3.1-flash'), false);
  assert.equal(candidates.includes('z-ai/glm-5.3-flash'), false);
  assert.equal(candidates[0], 'google/gemma-3-12b-it');
});

test('Strict 1-2 Level Fix-Win prioritizes L2 recovery and closes cycles after L2', () => {
  const items = mergeWith500Dataset([], '30S');
  const nums = items.map((d) => Number(d.number));
  const periods = items.map((d) => d.issueNumber);

  // At Level 2, backtestEngine must lock onto 1-2 Fix-Win ranking (l2RecoveryRate + under2FixRate)
  const l2Summary = runFull500RoundBacktest('20261206100052787', nums, periods, 2, false, []);
  assert.ok(
    l2Summary.entryReason.includes('1-2 Fix-Win Lock'),
    `Expected L2 entryReason to mention 1-2 Fix-Win Lock, got: ${l2Summary.entryReason}`
  );
  assert.ok(l2Summary.strategyRankings.length === 34);
  assert.ok(l2Summary.bestUnder2FixRate >= 72);

  // Self-learning cycle tracking strictly closes a cycle on an L2 miss (without waiting for L3-L5)
  let sl = createInitialSelfLearningState('30S');
  sl = recordSelfLearningOutcome(sl, {
    period: '202612150001',
    regime: 'CHOPPY_MIXED',
    level: 1,
    basePred: 'BIG',
    aiPred: 'BIG',
    actualNumber: 1,
    actualSize: 'SMALL',
  });
  assert.equal(sl.cyclesTotal, 0, 'L1 miss arms L2 without closing cycle');
  assert.equal(sl.lossesOverL3, 0);

  sl = recordSelfLearningOutcome(sl, {
    period: '202612150002',
    regime: 'CHOPPY_MIXED',
    level: 2,
    basePred: 'BIG',
    aiPred: 'BIG',
    actualNumber: 2,
    actualSize: 'SMALL',
  });
  assert.equal(sl.cyclesTotal, 1, 'L2 miss must close the 2-level cycle');
  assert.equal(sl.lossesOverL3, 1, 'L2 miss must increment 2-level bust counter');
});

test('Quantum Super-Ensemble & Dirichlet 9X enforces 6 pillars, determinism, Dragon lock & Conservative Shield', () => {
  const items = mergeWith500Dataset([], '30S');
  const nums = items.slice(0, 600).map((d) => Number(d.number));
  const periods = items.slice(0, 600).map((d) => d.issueNumber);

  // Full end-to-end predictor attaches superEnsemble cleanly
  const predA = jujutsu_high_winning_predictor(
    '20261215100050101',
    nums,
    null,
    1,
    nums[0],
    false,
    periods,
    [],
    false,
    0
  );
  const predB = jujutsu_high_winning_predictor(
    '20261215100050101',
    nums,
    null,
    1,
    nums[0],
    false,
    periods,
    [],
    false,
    0
  );

  assert.ok(predA.superEnsemble, 'superEnsemble must be attached to predictor output');
  const se = predA.superEnsemble!;
  assert.equal(se.pillars.length, 6, 'Must evaluate all 6 independent mathematical pillars');
  assert.equal(se.totalPillars, 6);
  const weightSum = se.pillars.reduce((acc, p) => acc + p.weightPct, 0);
  assert.ok(Math.abs(weightSum - 100) <= 1.2, `Expected pillar weights sum ~100%, got ${weightSum}`);
  assert.ok(['S+', 'S', 'A+', 'A', 'B'].includes(se.grade));
  assert.equal(se.bigPosteriorPct + se.smallPosteriorPct, 100);
  assert.ok(se.causalU2RatePct >= 50 && se.causalU2RatePct <= 100);
  assert.ok(se.kellyEdgePct >= 1 && se.kellyEdgePct <= 20);

  // Dirichlet 9X posterior invariants
  assert.equal(se.dirichletDigits.length, 5, 'WinGo BIG/SMALL pool has 5 digits');
  const postSum = se.dirichletDigits.reduce((acc, d) => acc + d.posteriorPct, 0);
  assert.ok(Math.abs(postSum - 100) <= 1.2, `Expected Dirichlet posteriors sum ~100%, got ${postSum}`);
  assert.ok(se.pair.includes(se.singleDigit9X), 'singleDigit9X must belong to pair');
  assert.equal(get_big_small(se.singleDigit9X, false), se.finalSize);

  // Deterministic check
  assert.equal(predA.prediction, predB.prediction);
  assert.equal(predA.singleJackpotDigit, predB.singleJackpotDigit);
  assert.equal(se.finalSize, predB.superEnsemble!.finalSize);
  assert.equal(se.singleDigit9X, predB.superEnsemble!.singleDigit9X);

  // Active 3x+ Dragon ride invariant in Super-Ensemble
  const dragonNums = [8, 7, 9, 6, ...nums.slice(4)];
  const dragonPred = jujutsu_high_winning_predictor(
    '20261215100050102',
    dragonNums,
    null,
    1,
    8,
    false,
    periods,
    [],
    false,
    0
  );
  assert.equal(dragonPred.prediction, dragonPred.builtInStrategies?.consensusSize);
  assert.equal(dragonPred.superEnsemble?.isDragonLocked, true);
  assert.equal(dragonPred.superEnsemble?.finalSize, 'BIG');

  // Conservative Shield cap invariant (>3 consecutive losses)
  const shieldPred = jujutsu_high_winning_predictor(
    '20261215100050103',
    nums,
    null,
    2,
    nums[0],
    false,
    periods,
    [],
    true,
    4
  );
  assert.equal(shieldPred.conservativeMode, true);
  assert.ok(shieldPred.confidence <= 78);
  assert.ok((shieldPred.superEnsemble?.confidencePct ?? 0) <= 78);

  // K3 Dirichlet helper check
  const k3Dir = selectDirichletPairAndDigit('20261215001', [14, 12, 16, 11, 6, 8], 'BIG', true);
  assert.equal(k3Dir.dirichletDigits.length, 8);
  assert.ok(k3Dir.pair.includes(k3Dir.singleDigit9X));
  assert.equal(get_big_small(k3Dir.singleDigit9X, true), 'BIG');

  // Direct evaluateQuantumSuperEnsemble call verification
  const directSe = evaluateQuantumSuperEnsemble({
    period: '20261215002',
    numsDesc: nums.slice(0, 80),
    sizesDesc: nums.slice(0, 80).map((n) => get_big_small(n, false)),
    currentLevel: 1,
    isK3: false,
    recoveryMode: false,
    baseConsensusSize: 'BIG',
    baseConsensusConf: 90,
    clusterBigVotes: 14,
    clusterSmallVotes: 6,
    userMasterVote: 'BIG',
  });
  assert.equal(directSe.pillars.length, 6);
  assert.ok(directSe.pair.includes(directSe.singleDigit9X));
});

test('11 Built-In Strategies Engine evaluates all 11 strategies (+ Vita), honors toggles, L2R/Grade & Conservative Shield', () => {
  const items = mergeWith500Dataset([], '30S');
  const nums = items.slice(0, 600).map((d) => Number(d.number));
  const periods = items.slice(0, 600).map((d) => d.issueNumber);

  const predAll = jujutsu_high_winning_predictor(
    '20261215100050901',
    nums,
    null,
    1,
    nums[0],
    false,
    periods,
    [],
    false,
    0
  );
  assert.ok(predAll.builtInStrategies, 'builtInStrategies must be attached by default');
  const bi = predAll.builtInStrategies!;
  assert.equal(bi.enabledCount, 11);
  assert.equal(bi.totalCount, 11);
  assert.deepEqual(
    bi.strategies.map((s) => s.name),
    [
      'Pattern Master',
      'Frequency Analyzer',
      'Hybrid Intelligence',
      'Repeat Trade',
      'Up/Down Trend',
      'Math Calculator',
      '2-LVL Fix Lock',
      'Dragon Snap Sniper',
      'Mirror Motif EB',
      'Balance & Entry Gate',
      'Vita Stream & Streak',
    ]
  );
  assert.ok(bi.vitaTelemetry, 'vitaTelemetry must be populated');
  assert.ok(['A+', 'A', 'B', 'SKIP'].includes(bi.entryGrade || ''));
  assert.ok(typeof bi.combinedL2RescuePct === 'number' && bi.combinedL2RescuePct >= 0 && bi.combinedL2RescuePct <= 100);
  const weightSum = bi.strategies.reduce((acc, s) => acc + s.weightPct, 0);
  assert.ok(Math.abs(weightSum - 100) <= 1.2, `Expected weightSum ~100%, got ${weightSum}`);
  assert.ok(bi.combinedCausalU2Pct >= 50 && bi.combinedCausalU2Pct <= 100);
  assert.ok(bi.preferredPair.includes(bi.preferredSingleDigit9X));
  assert.equal(get_big_small(bi.preferredSingleDigit9X, false), bi.consensusSize);

  // Toggle subset of strategies (e.g., only Pattern Master & Math Calculator ON)
  const partialBi = evaluateBuiltInStrategies({
    period: '20261215100050901',
    numsDesc: nums.slice(0, 200),
    sizesDesc: nums.slice(0, 200).map((n) => get_big_small(n, false)),
    currentLevel: 1,
    isK3: false,
    config: {
      patternMaster: true,
      frequencyAnalyzer: false,
      hybridIntelligence: false,
      repeatTrade: false,
      upDownTrend: false,
      mathCalculator: true,
      l2RecoveryLock: false,
      dragonSnapSniper: false,
      mirrorMotifEB: false,
      balanceEntropyGate: false,
      vitaStreamStreak: false,
    },
  });
  assert.equal(partialBi.enabledCount, 2);
  const enabledWeights = partialBi.strategies.filter((s) => s.enabled).reduce((a, b) => a + b.weightPct, 0);
  const disabledWeights = partialBi.strategies.filter((s) => !s.enabled).reduce((a, b) => a + b.weightPct, 0);
  assert.ok(Math.abs(enabledWeights - 100) <= 0.5);
  assert.equal(disabledWeights, 0);

  // Active 3x+ Dragon on WinGo uses causal adaptive defense (never blindly locks)
  const dragonBi = evaluateBuiltInStrategies({
    period: '20261215100050902',
    numsDesc: [9, 8, 7, 6, ...nums.slice(4, 150)],
    sizesDesc: [9, 8, 7, 6, ...nums.slice(4, 150)].map((n) => get_big_small(n, false)),
    currentLevel: 2,
    isK3: false,
  });
  assert.equal(dragonBi.detectedRegime, 'DRAGON');
  assert.ok(['BIG', 'SMALL'].includes(dragonBi.consensusSize));

  // Conservative Shield cap invariant
  const shieldBi = evaluateBuiltInStrategies({
    period: '20261215100050903',
    numsDesc: nums.slice(0, 150),
    sizesDesc: nums.slice(0, 150).map((n) => get_big_small(n, false)),
    currentLevel: 2,
    isK3: false,
    conservativeMode: true,
    intensityCap: 78,
  });
  assert.ok(shieldBi.consensusConfidencePct <= 78);
});

test('GlobalPredictionCoordinator enforces identical prediction across browsers, canonical L1->L2 settlement, AI lock & restart hydration', () => {
  const coordinator = new GlobalPredictionCoordinator();
  const baseItems = mergeWith500Dataset([], '30S').slice(0, 600);

  // Browser 1 & Browser 2 poll the exact same live draws
  const b1 = coordinator.resolveOrGetPrediction({
    mode: '30S',
    drawsDesc: baseItems,
    isK3: false,
  });
  const b2 = coordinator.resolveOrGetPrediction({
    mode: '30S',
    drawsDesc: baseItems,
    isK3: false,
  });

  assert.equal(b1.locked.targetPeriod, b2.locked.targetPeriod);
  assert.equal(b1.locked.prediction, b2.locked.prediction);
  assert.deepEqual(b1.locked.predictedNumbers, b2.locked.predictedNumbers);
  assert.equal(b1.locked.singleJackpotDigit, b2.locked.singleJackpotDigit);
  assert.equal(b1.locked.confidence, b2.locked.confidence);
  assert.equal(b1.locked.currentLevel, 1);

  // AI Commander upgrades targetPeriod globally -> Browser 2 sees the exact upgraded prediction
  const targetPeriod = b1.locked.targetPeriod;
  const flippedSide = b1.locked.prediction === 'BIG' ? 'SMALL' : 'BIG';
  const flippedPair: [number, number] = flippedSide === 'BIG' ? [6, 8] : [1, 3];
  const isDragon3 = b1.locked.patternFeatures.streakLength >= 3;
  const aiAppliedLock = coordinator.applyAiDecision({
    mode: '30S',
    targetPeriod,
    isK3: false,
    insight: {
      ok: true,
      provider: 'NVIDIA_NIM',
      model: 'google/gemma-3-12b-it',
      period: targetPeriod,
      prediction: flippedSide,
      pair: flippedPair,
      singleDigit: flippedPair[0],
      confidence: 95,
      detectedPattern: 'Global Test Lock',
      analysisReason: 'Unified across browsers',
    },
  });
  assert.ok(aiAppliedLock);
  assert.equal(aiAppliedLock!.aiApplied, false, 'External AI must NEVER override the 6 Built-In Strategies');
  assert.equal(aiAppliedLock!.prediction, b1.locked.prediction);

  const b2AfterAi = coordinator.resolveOrGetPrediction({
    mode: '30S',
    drawsDesc: baseItems,
    isK3: false,
  });
  assert.equal(b2AfterAi.locked.prediction, b1.locked.prediction);
  assert.deepEqual(b2AfterAi.locked.predictedNumbers, b1.locked.predictedNumbers);
  assert.equal(b2AfterAi.locked.singleJackpotDigit, b1.locked.singleJackpotDigit);

  // Canonical settlement: force a losing draw for targetPeriod so L1 transitions once to L2
  const losingNumber = aiAppliedLock!.prediction === 'BIG' ? 1 : 8;
  const nextDrawsAfterMiss = [
    {
      issueNumber: targetPeriod,
      number: String(losingNumber),
      colour: losingNumber >= 5 ? 'green' : 'red',
      sum: losingNumber,
    },
    ...baseItems,
  ];

  const b1Next = coordinator.resolveOrGetPrediction({
    mode: '30S',
    drawsDesc: nextDrawsAfterMiss,
    isK3: false,
  });
  // Browser 2 polling the same new draw must NOT double-settle or diverge from L2!
  const b2Next = coordinator.resolveOrGetPrediction({
    mode: '30S',
    drawsDesc: nextDrawsAfterMiss,
    isK3: false,
  });

  assert.ok(b1Next.settledRound);
  assert.equal(b1Next.settledRound?.outcome, 'LOSS');
  assert.equal(b2Next.settledRound, null, 'Second browser poll must not double-settle');
  assert.equal(b1Next.locked.currentLevel, 2);
  assert.equal(b2Next.locked.currentLevel, 2);
  assert.equal(b1Next.locked.prediction, b2Next.locked.prediction);
  assert.deepEqual(b1Next.locked.predictedNumbers, b2Next.locked.predictedNumbers);

  // Serialize & re-hydrate across server restart -> mid-round lock & L2 state preserved
  const snapshot = coordinator.serialize();
  const restartedCoordinator = new GlobalPredictionCoordinator(snapshot);
  const afterRestart = restartedCoordinator.resolveOrGetPrediction({
    mode: '30S',
    drawsDesc: nextDrawsAfterMiss,
    isK3: false,
  });
  assert.equal(afterRestart.locked.currentLevel, 2);
  assert.equal(afterRestart.locked.targetPeriod, b1Next.locked.targetPeriod);
  assert.equal(afterRestart.locked.prediction, b1Next.locked.prediction);
  assert.deepEqual(afterRestart.locked.predictedNumbers, b1Next.locked.predictedNumbers);
});

test('MegaQuantum2MEngine evaluates 2,097,150 Pattern Lattice (L1-20), 2,040,000 Calcs (12 families), 16 Algos & 26 Patterns deterministically and fast', () => {
  const items = mergeWith500Dataset([], '30S');
  const nums = items.map((d) => Number(d.number));
  const periods = items.map((d) => d.issueNumber);

  // 1. Direct evaluation & performance benchmark on full 20K+ history
  const t0 = performance.now();
  const megaA = evaluateMegaQuantum2MEngine({
    period: '20261215100059001',
    numsDesc: nums,
    currentLevel: 1,
    isK3: false,
  });
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 200, `Expected megaEngine < 200ms on full corpus, took ${elapsedMs.toFixed(1)}ms`);

  const megaB = evaluateMegaQuantum2MEngine({
    period: '20261215100059001',
    numsDesc: nums,
    currentLevel: 1,
    isK3: false,
  });

  // 2. Verify exact 2,097,150 Pattern Lattice & 2,040,000 Calc totals
  assert.equal(megaA.totalPatternLattice, MEGA_TOTAL_PATTERN_LATTICE);
  assert.equal(megaA.totalPatternLattice, 2_097_150);
  assert.equal(megaA.patternMatches.length, 20);
  const latticeSum = megaA.patternMatches.reduce((acc, m) => acc + m.spaceSize, 0);
  assert.equal(latticeSum, 2_097_150);

  assert.equal(megaA.totalCalculations, MEGA_TOTAL_CALCULATIONS);
  assert.equal(megaA.totalCalculations, 2_040_000);
  assert.equal(megaA.calcFamilies.length, 12);
  for (const fam of megaA.calcFamilies) {
    assert.equal(fam.opsCount, 170_000);
    assert.equal(fam.bigVotes + fam.smallVotes, 170_000);
  }

  // 3. Verify 16 Quant Algo Methods & normalized weights
  assert.equal(megaA.totalAlgoMethods, 16);
  assert.equal(megaA.algoMethods.length, 16);
  const algoWeightSum = megaA.algoMethods.reduce((acc, a) => acc + a.weightPct, 0);
  assert.ok(Math.abs(algoWeightSum - 100) <= 2.0, `Expected algo weightSum ~100%, got ${algoWeightSum}`);
  assert.ok(megaA.namedPatterns.length >= 24, `Expected >=24 named patterns, got ${megaA.namedPatterns.length}`);

  // 4. Pair & 9X single digit consistency + determinism
  assert.ok(megaA.pair.includes(megaA.singleDigit9X));
  assert.equal(get_big_small(megaA.singleDigit9X, false), megaA.finalSize);
  assert.equal(megaA.finalSize, megaB.finalSize);
  assert.equal(megaA.singleDigit9X, megaB.singleDigit9X);
  assert.deepEqual(megaA.pair, megaB.pair);

  // 5. Named pattern detection checks (Mirror-5 AABAA: [8,7,2,6,9] -> BIG,BIG,SMALL,BIG,BIG)
  const mirrorNums = [8, 7, 2, 6, 9, ...nums.slice(5, 180)];
  const mirrorMega = evaluateMegaQuantum2MEngine({
    period: '20261215100059002',
    numsDesc: mirrorNums,
    currentLevel: 1,
    isK3: false,
  });
  const mirror5Signal = mirrorMega.namedPatterns.find((p) => p.id === 'MIRROR_5');
  assert.equal(mirror5Signal?.detected, true);

  // 6. Active 3x+ Dragon ride invariant
  const dragonNums = [1, 3, 2, 0, ...nums.slice(4, 250)];
  const dragonMega = evaluateMegaQuantum2MEngine({
    period: '20261215100059003',
    numsDesc: dragonNums,
    currentLevel: 2,
    isK3: false,
  });
  assert.equal(dragonMega.isDragonLocked, true);
  assert.equal(dragonMega.finalSize, 'SMALL');

  // 7. Conservative Shield confidence cap invariant
  const shieldMega = evaluateMegaQuantum2MEngine({
    period: '20261215100059004',
    numsDesc: nums.slice(0, 300),
    currentLevel: 2,
    isK3: false,
    conservativeMode: true,
    intensityCap: 78,
  });
  assert.ok(shieldMega.confidencePct <= 78);

  // 8. Full jujutsu_high_winning_predictor + GlobalPredictionCoordinator integration
  const pred = jujutsu_high_winning_predictor(
    '20261215100059005',
    nums.slice(0, 600),
    null,
    1,
    nums[0],
    false,
    periods.slice(0, 600),
    [],
    false,
    0
  );
  assert.ok(pred.megaEngine, 'megaEngine must be attached to jujutsu prediction');
  assert.equal(pred.megaEngine!.totalPatternLattice, 2_097_150);
  assert.equal(pred.megaEngine!.totalCalculations, 2_040_000);

  const coord = new GlobalPredictionCoordinator();
  const g1 = coord.resolveOrGetPrediction({
    mode: '30S',
    drawsDesc: items.slice(0, 600),
    isK3: false,
  });
  const g2 = coord.resolveOrGetPrediction({
    mode: '30S',
    drawsDesc: items.slice(0, 600),
    isK3: false,
  });
  assert.ok(g1.locked.megaEngine);
  assert.equal(g1.locked.megaEngine!.finalSize, g2.locked.megaEngine!.finalSize);
  assert.equal(g1.locked.megaEngine!.singleDigit9X, g2.locked.megaEngine!.singleDigit9X);
});

test('mintEncryptedLicenseKey & verifyEncryptedLicenseKey enforce AES-256-GCM BP1 encryption, device lock, tamper resistance, and burn-list hashing', () => {
  const secret = 'bp-ultra-secret-test-key-2026';
  const wrongSecret = 'different-secret-key';
  const devA = 'DEV-9A4B-7C2E-1F8D-3A11';
  const devB = 'DEV-1111-2222-3333-4444';
  const nowMs = Date.now();

  // 1. Floating BP1 key (locks to first login device on server)
  const floating = mintEncryptedLicenseKey({
    signingSecret: secret,
    tier: 'VIP',
    duration: '6H',
    kid: 'A1B2C3D4',
    nowMs,
  });
  assert.ok(floating.licenseKey.startsWith('BP1.'));
  assert.equal(floating.licenseKey.split('.').length, 4);
  assert.equal(floating.keyId, 'BPK-A1B2C3D4');

  const okFloat = verifyEncryptedLicenseKey(floating.licenseKey, secret);
  assert.equal(okFloat.valid, true);
  assert.equal(okFloat.tier, 'VIP');
  assert.equal(okFloat.duration, '6H');
  assert.equal(okFloat.kid, 'BPK-A1B2C3D4');
  assert.equal(okFloat.expiresAtMs, nowMs + 6 * 3600 * 1000);
  assert.equal(okFloat.deviceBound, false);
  assert.equal(okFloat.hwTag, undefined);

  // 2. Pre-locked BP1 key for specific device
  const locked = mintEncryptedLicenseKey({
    signingSecret: secret,
    tier: 'ADMIN',
    duration: '30D',
    targetDeviceId: devA,
    kid: 'FF00AA11',
    nowMs,
  });
  const checkDevA = verifyEncryptedLicenseKey(locked.licenseKey, secret, devA);
  assert.equal(checkDevA.valid, true);
  assert.equal(checkDevA.deviceBound, true);
  assert.ok(checkDevA.hwTag);
  assert.equal(doesHardwareTagMatch(devA, checkDevA.hwTag!), true);
  assert.equal(doesHardwareTagMatch(devB, checkDevA.hwTag!), false);

  // 3. Wrong secret MUST fail decryption with DECRYPT_FAILED reason
  const wrongSecretRes = verifyEncryptedLicenseKey(floating.licenseKey, wrongSecret);
  assert.equal(wrongSecretRes.valid, false);
  assert.equal(wrongSecretRes.failureReason, 'DECRYPT_FAILED');
  assert.equal(verifyEncryptedLicenseKey(locked.licenseKey, wrongSecret, devA).valid, false);

  // 4. Quoted / line-wrapped BP1 paste artifacts still verify cleanly; truncated tokens return BAD_FORMAT
  const wrappedKey = `"${floating.licenseKey.slice(0, 12)}\n ${floating.licenseKey.slice(12)}"`;
  assert.equal(verifyEncryptedLicenseKey(wrappedKey, secret, devA).valid, true);
  assert.equal(verifyEncryptedLicenseKey('BP1.ONLY_TWO_PARTS', secret).failureReason, 'BAD_FORMAT');

  // 5. Tampered ciphertext or auth tag MUST fail GCM authentication
  const segs = floating.licenseKey.split('.');
  const flippedChar = segs[2][0] === 'A' ? 'B' : 'A';
  const tamperedCipher = `${segs[0]}.${segs[1]}.${flippedChar}${segs[2].slice(1)}.${segs[3]}`;
  assert.equal(verifyEncryptedLicenseKey(tamperedCipher, secret).valid, false);

  const flippedTagChar = segs[3][0] === 'A' ? 'B' : 'A';
  const tamperedTag = `${segs[0]}.${segs[1]}.${segs[2]}.${flippedTagChar}${segs[3].slice(1)}`;
  assert.equal(verifyEncryptedLicenseKey(tamperedTag, secret).valid, false);

  // 6. Case-preserving burn-list SHA-256 hash
  const hash1 = hashLicenseKeyForBurnList(floating.licenseKey);
  const hash2 = hashLicenseKeyForBurnList(floating.licenseKey.replace(/^BP1\./, 'bp1.'));
  assert.equal(hash1.length, 64);
  assert.equal(hash1, hash2);
  assert.notEqual(hash1, hashLicenseKeyForBurnList(locked.licenseKey));
});

test('verifySignedLicenseKey accepts Admin Panel pipe-separated KLP `${body}|${deviceId}` formula', async () => {
  const nodeCrypto = await import('node:crypto');
  const secret = 'test-shared-secret-value-for-unit-test-only-0123456789';
  const devA = 'DEV-26D2-8AB7-826D-D9B1';
  const devB = 'DEV-9999-8888-7777-6666';
  const exp36 = (Math.floor(Date.now() / 1000) + 30 * 86400).toString(36).toUpperCase();

  const timedBody = `KLP-A30D-${exp36}-3FF5`;
  const timedSig = nodeCrypto
    .createHmac('sha256', secret)
    .update(`${timedBody}|${devA}`)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
  const timedKey = `${timedBody}-${timedSig}`;

  const okTimed = verifySignedLicenseKey(timedKey, secret, devA);
  assert.equal(okTimed.valid, true);
  assert.equal(okTimed.tier, 'ADMIN');
  assert.equal(okTimed.duration, '30D');
  assert.equal(okTimed.deviceBound, true);
  assert.equal(verifySignedLicenseKey(timedKey, secret, devB).valid, false);

  const lfBody = 'KLP-ALF-7A1B';
  const lfSig = nodeCrypto
    .createHmac('sha256', secret)
    .update(`${lfBody}|${devA}`)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
  const lfKey = `${lfBody}-${lfSig}`;

  const okLf = verifySignedLicenseKey(lfKey, secret, devA);
  assert.equal(okLf.valid, true);
  assert.equal(okLf.tier, 'ADMIN');
  assert.equal(okLf.duration, 'LIFETIME');
  assert.equal(okLf.deviceBound, true);
  assert.equal(verifySignedLicenseKey(lfKey, secret, devB).valid, false);
});

test('evaluateAdaptivePatternSync detects ZIG-ZAG, DRAGON 3x+ lock, and CHOPPY_WAIT caution deterministically', async () => {
  const { evaluateAdaptivePatternSync } = await import('./adaptivePatternSync');

  // 1. Alternating zig-zag pattern should strongly favor fade (BIG after SMALL)
  const zigzag: Array<'BIG' | 'SMALL'> = Array.from({ length: 48 }, (_, i) =>
    i % 2 === 0 ? 'SMALL' : 'BIG'
  );
  const zz = evaluateAdaptivePatternSync(zigzag, { preserveDragon3: true, consecutiveLosses: 0 });
  assert.equal(zz.side, 'BIG');
  assert.equal(zz.patternLabel, 'ZIG-ZAG');
  assert.ok(zz.driverWinRates.fade >= 90);

  // 2. Active 3x+ Dragon lock rides the active side
  const dragon: Array<'BIG' | 'SMALL'> = ['BIG', 'BIG', 'BIG', 'SMALL', 'BIG', ...zigzag];
  const dr = evaluateAdaptivePatternSync(dragon, { preserveDragon3: true, consecutiveLosses: 0 });
  assert.equal(dr.side, 'BIG');
  assert.equal(dr.dominantDriver, 'DRAGON_LOCK');
  assert.ok(dr.patternLabel.startsWith('DRAGON '));

  // 3. After 2+ consecutive losses, caution wait flag MUST arm
  const caution = evaluateAdaptivePatternSync(zigzag, { preserveDragon3: true, consecutiveLosses: 2 });
  assert.equal(caution.shouldAdviseWait, true);
  assert.equal(caution.signalQuality, 'CHOPPY_WAIT');
});

test('evaluateBuiltInStrategies runs all 11 upgraded strategies, enforces invariants, and meets causal 2-LVL threshold', () => {
  const items = mergeWith500Dataset([], '30S');
  const nums = items.map((it) => Number(it.number));
  const sizes = nums.map((n) => get_big_small(n, false));

  const res = evaluateBuiltInStrategies({
    period: '20261225100050999',
    numsDesc: nums.slice(0, 600),
    sizesDesc: sizes.slice(0, 600),
    currentLevel: 1,
    isK3: false,
  });

  assert.equal(res.strategies.length, 11);
  assert.equal(res.enabledCount, 11);
  assert.ok(['BIG', 'SMALL'].includes(res.consensusSize));
  assert.ok(['A+', 'A', 'B', 'SKIP'].includes(res.entryGrade || ''));
  assert.ok(res.vitaTelemetry && res.vitaTelemetry.streamCount >= 2);
  assert.ok(res.preferredPair.includes(res.preferredSingleDigit9X));
  assert.equal(get_big_small(res.preferredSingleDigit9X, false), res.consensusSize);

  // Adaptive WinGo 3x+ Dragon defense (no blind ride lock) + regime detection
  const dragonSmall = [1, 2, 0, 8, ...nums.slice(0, 300)];
  const dragonSizes = dragonSmall.map((n) => get_big_small(n, false));
  const resDragon = evaluateBuiltInStrategies({
    period: '20261225100051000',
    numsDesc: dragonSmall,
    sizesDesc: dragonSizes,
    currentLevel: 2,
    isK3: false,
  });
  assert.equal(resDragon.detectedRegime, 'DRAGON');
  assert.ok(['BIG', 'SMALL'].includes(resDragon.consensusSize));
  assert.ok(resDragon.preferredPair.includes(resDragon.preferredSingleDigit9X));
  assert.equal(get_big_small(resDragon.preferredSingleDigit9X, false), resDragon.consensusSize);

  // Conservative Shield cap check
  const resShield = evaluateBuiltInStrategies({
    period: '20261225100051001',
    numsDesc: nums.slice(0, 400),
    sizesDesc: sizes.slice(0, 400),
    currentLevel: 2,
    isK3: false,
    conservativeMode: true,
    intensityCap: 78,
  });
  assert.ok(resShield.consensusConfidencePct <= 78);
});

test('vitaStreamEngine deduplicates stream buffer, computes velocity/continuation, 1-Num picker & rolling backtest', async () => {
  const { ingestVitaStream, computeVitaStreakSignal, backtestVitaStream } = await import('./vitaStreamEngine');
  const buf = ingestVitaStream(
    [{ issue: '20261225100001001', num: 8 }],
    [
      { issueNumber: '20261225100001001', number: '8' },
      { issueNumber: '20261225100001003', number: '7' },
      { issueNumber: '20261225100001002', number: '6' },
      { issueNumber: 'invalid', number: '9' },
      { issueNumber: '20261225100001004', number: '12' },
    ]
  );
  assert.deepEqual(buf.map((e) => e.issue), [
    '20261225100001003',
    '20261225100001002',
    '20261225100001001',
  ]);

  const items = mergeWith500Dataset([], '30S').slice(0, 120);
  const nums = items.map((d) => Number(d.number));
  const sig = computeVitaStreakSignal(nums, { isK3: false });
  assert.ok(sig);
  assert.ok(sig!.patternName.startsWith('STR-') || sig!.patternName === 'VITA-FLOW');
  assert.equal(get_big_small(sig!.num, false), sig!.size);
  assert.ok(sig!.tape.length <= 14);

  const bt = backtestVitaStream(nums, false, 24);
  assert.equal(bt.samples, 24);
  assert.ok(bt.sizeAccPct >= 1 && bt.sizeAccPct <= 100);
  assert.ok(bt.numAccPct >= 1 && bt.numAccPct <= 100);
});

test('k3DedicatedEngine decodes 3-dice premium & selects single highest-prob market', async () => {
  const {
    parseK3Dice,
    getK3Size,
    getK3Parity,
    evaluateK3DedicatedEngine,
  } = await import('./k3DedicatedEngine');

  assert.deepEqual(parseK3Dice('653'), [6, 5, 3]);
  assert.equal(parseK3Dice('invalid'), null);
  assert.equal(getK3Size(3), 'SMALL');
  assert.equal(getK3Size(10), 'SMALL');
  assert.equal(getK3Size(11), 'BIG');
  assert.equal(getK3Size(18), 'BIG');
  assert.equal(getK3Parity(10), 'EVEN');
  assert.equal(getK3Parity(11), 'ODD');

  // Strongly EVEN-biased live K3 3-dice stream (mixed Big/Small sums)
  const evenDraws = Array.from({ length: 60 }, (_, idx) => {
    const prem = idx % 2 === 0 ? '644' : '224'; // sums 14 (BIG EVEN) and 8 (SMALL EVEN)
    const sum = idx % 2 === 0 ? 14 : 8;
    return {
      issueNumber: String(202612311000n + BigInt(60 - idx)),
      number: String(sum),
      sum,
      premium: prem,
    };
  });

  const k3EvenRes = evaluateK3DedicatedEngine('202612311061', evenDraws);
  assert.equal(k3EvenRes.market, 'PARITY');
  assert.equal(k3EvenRes.pick, 'EVEN');
  assert.ok(k3EvenRes.confidencePct >= 60);
  assert.ok(k3EvenRes.isLiveFeedOnly);
  assert.ok(k3EvenRes.topSums.length === 4);
  assert.ok(k3EvenRes.topSums.every((s) => s.sum >= 3 && s.sum <= 18));
  assert.ok(k3EvenRes.topSums.every((s) => s.parity === 'EVEN'));

  // Strongly BIG-dragon K3 3-dice stream (mixed Even/Odd sums)
  const bigDraws = Array.from({ length: 60 }, (_, idx) => {
    const prem = idx % 2 === 0 ? '653' : '562'; // sums 14 (BIG EVEN) and 13 (BIG ODD)
    const sum = idx % 2 === 0 ? 14 : 13;
    return {
      issueNumber: String(202612312000n + BigInt(60 - idx)),
      number: String(sum),
      sum,
      premium: prem,
    };
  });

  const k3BigRes = evaluateK3DedicatedEngine('202612312061', bigDraws);
  assert.equal(k3BigRes.market, 'SIZE');
  assert.equal(k3BigRes.pick, 'BIG');
  assert.ok(k3BigRes.confidencePct >= 60);
  assert.ok(k3BigRes.topSums.every((s) => s.size === 'BIG'));

  // Regression: 2 EVEN dice + 1 ODD die (e.g. 4,4,1 = sum 9, 6,2,3 = sum 11) MUST be treated as ODD!
  const twoEvenOneOddDraws = Array.from({ length: 50 }, (_, idx) => {
    const prem = idx % 2 === 0 ? '441' : '623'; // sums 9 (ODD) and 11 (ODD) despite 2/3 even faces
    const sum = idx % 2 === 0 ? 9 : 11;
    return {
      issueNumber: String(202612313000n + BigInt(50 - idx)),
      number: String(sum),
      sum,
      premium: prem,
    };
  });
  const oddTrapRes = evaluateK3DedicatedEngine('202612313051', twoEvenOneOddDraws);
  assert.equal(oddTrapRes.dice.parityFromDiceBias, 'ODD');
  assert.equal(oddTrapRes.parityEval.pick, 'ODD');
  const diceModelOdd = oddTrapRes.parityEval.models.find((m) => m.id === 'k3_dice');
  assert.equal(diceModelOdd?.pick, 'ODD');

  // Regression: 1 EVEN die + 2 ODD dice (e.g. 2,3,5 = sum 10, 4,1,3 = sum 8) MUST be treated as EVEN!
  const oneEvenTwoOddDraws = Array.from({ length: 50 }, (_, idx) => {
    const prem = idx % 2 === 0 ? '235' : '413'; // sums 10 (EVEN) and 8 (EVEN) despite 2/3 odd faces
    const sum = idx % 2 === 0 ? 10 : 8;
    return {
      issueNumber: String(202612314000n + BigInt(50 - idx)),
      number: String(sum),
      sum,
      premium: prem,
    };
  });
  const evenTrapRes = evaluateK3DedicatedEngine('202612314051', oneEvenTwoOddDraws);
  assert.equal(evenTrapRes.dice.parityFromDiceBias, 'EVEN');
  assert.equal(evenTrapRes.parityEval.pick, 'EVEN');
  const diceModelEven = evenTrapRes.parityEval.models.find((m) => m.id === 'k3_dice');
  assert.equal(diceModelEven?.pick, 'EVEN');

  // Anti-repeat: consecutive rounds passing lastPredictedSum MUST rotate to a distinct number on the SAME winning side
  const k3BigFirst = evaluateK3DedicatedEngine('202612312061', bigDraws);
  const k3BigSecond = evaluateK3DedicatedEngine('202612312062', bigDraws, k3BigFirst.topSums[0].sum);
  assert.notEqual(
    k3BigSecond.topSums[0].sum,
    k3BigFirst.topSums[0].sum,
    'Consecutive K3 1-Num pick must not repeat the previous round number'
  );
  assert.ok(k3BigSecond.topSums.every((s) => s.size === k3BigSecond.pick));
});
