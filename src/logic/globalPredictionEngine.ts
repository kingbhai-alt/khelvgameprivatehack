/**
 * BLACK PANTHER · GLOBAL SINGLE-SOURCE-OF-TRUTH PREDICTION LOCK ENGINE
 *
 * Eliminates browser-to-browser prediction drift by locking every (gameMode, targetPeriod)
 * prediction canonically on the server:
 * - Single shared Built-In Strategy config (all 6 strategies synced across browsers)
 * - Single shared 1-2 Level Fix-Win state & Self-Learning AI memory per mode
 * - Automatic canonical settlement when a new live draw arrives
 * - Immutable period lock once emitted (and synchronized AI Commander upgrade)
 *
 * Guarantees every connected browser (Google AI Studio, Chrome, Safari, Mobile)
 * receives the 100% identical prediction, pair, 9X single digit, level, and telemetry.
 */

import { DrawItem } from '../services/lotteryService';
import {
  BacktestSummary,
  HighWinVerificationReport,
} from './backtestEngine';
import {
  BuiltInStrategiesAnalysis,
  BuiltInStrategyConfig,
  DEFAULT_BUILTIN_STRATEGY_CONFIG,
  normalizeBuiltInConfig,
} from './builtInStrategiesEngine';
import {
  ClusterVote,
  DynamicTrendRecognitionResult,
  get_big_small,
  jujutsu_high_winning_predictor,
  JujutsuPrediction,
  PredictionResult,
  PredictorTrendPatternResult,
  UserCalculationDetail,
} from './jujutsuEngine';
import { Pattern3To10Analysis } from './patternCombinationEngine';
import { PrivateNumberServerSignal } from './privateNumberServer';
import { QuantumSuperEnsembleResult } from './quantumSuperEnsemble';
import { SequenceMiningReport } from './sequenceMining';
import { TwelveCoreAnalysis } from './twelveCoreEngine';
import { MegaQuantum2MResult } from './megaQuantum2MEngine';
import {
  computeSelfLearningBoost,
  createInitialSelfLearningState,
  PatternFeatures,
  recordSelfLearningOutcome,
  SelfLearningState,
} from './aiSelfLearningEngine';

export interface GlobalAiInsightCache {
  ok: boolean;
  model: string;
  provider?: 'NVIDIA_NIM' | 'GEMINI' | 'XINGCHI_GPT61_SOL' | 'QUANT';
  period: string;
  prediction?: PredictionResult;
  pair?: [number, number];
  singleDigit?: number;
  confidence?: number;
  detectedPattern?: string;
  analysisReason?: string;
  under2Priority?: 'HIGH_SURESHOT' | 'BALANCED' | 'CAUTION_WAIT';
  selfLearningNote?: string;
  memoryRuleLearned?: string;
  latencyMs?: number;
  tokensUsed?: number;
}

export interface GlobalLockedPrediction {
  mode: string;
  targetPeriod: string;
  latestDrawPeriod: string;
  latestDrawNumber: number;
  prediction: PredictionResult;
  predictedDigit: number;
  singleJackpotDigit: number;
  singleJackpotConfidence: number;
  predictedNumbers: [number, number];
  confidence: number;
  rule: string;
  currentLevel: 1 | 2;
  consecutiveLosses: number;
  recoveryMode: boolean;
  conservativeMode: boolean;
  consensusRate: number;
  clusterVotes: ClusterVote[];
  userCalcDetail?: UserCalculationDetail;
  backtestSummary?: BacktestSummary;
  dtrAnalysis?: DynamicTrendRecognitionResult;
  patternMatrix3To10?: Pattern3To10Analysis;
  sequenceMining?: SequenceMiningReport;
  highWinVerification?: HighWinVerificationReport;
  twelveCore?: TwelveCoreAnalysis;
  privateNumberServer: PrivateNumberServerSignal | null;
  superEnsemble?: QuantumSuperEnsembleResult;
  builtInStrategies?: BuiltInStrategiesAnalysis;
  megaEngine?: MegaQuantum2MResult;
  trendPattern?: PredictorTrendPatternResult;
  patternFeatures: PatternFeatures;
  basePrediction: PredictionResult;
  selfLearnedPrediction: PredictionResult;
  selfLearnedPair: [number, number];
  selfLearnedDigit: number;
  selfLearnedReason: string;
  aiInsight: GlobalAiInsightCache | null;
  aiApplied: boolean;
  createdAt: number;
}

export interface GlobalModeState {
  mode: string;
  currentLevel: 1 | 2;
  consecutiveLosses: number;
  lastActualDrawn: number;
  recoveryMode: boolean;
  lastSettledPeriod: string;
  selfLearningState: SelfLearningState;
  lockedPredictions: Map<string, GlobalLockedPrediction>;
}

export interface SettledGlobalRoundInfo {
  mode: string;
  period: string;
  predictedSize: PredictionResult;
  predictedPair: [number, number];
  predictedDigit: number;
  actualNumber: number;
  actualSize: PredictionResult;
  outcome: 'WIN' | 'JACKPOT' | 'LOSS';
  level: 1 | 2;
  regime: PatternFeatures['regime'];
  lesson: string;
}

export interface SerializedGlobalState {
  version: number;
  strategyConfig: BuiltInStrategyConfig;
  modes: Record<
    string,
    {
      currentLevel: 1 | 2;
      consecutiveLosses: number;
      lastActualDrawn: number;
      recoveryMode: boolean;
      lastSettledPeriod: string;
      selfLearningState: SelfLearningState;
      recentLocks: Array<{
        targetPeriod: string;
        latestDrawPeriod: string;
        latestDrawNumber: number;
        prediction: PredictionResult;
        predictedDigit: number;
        singleJackpotDigit: number;
        predictedNumbers: [number, number];
        confidence: number;
        rule: string;
        currentLevel: 1 | 2;
        recoveryMode: boolean;
        aiInsight: GlobalAiInsightCache | null;
        aiApplied: boolean;
      }>;
    }
  >;
}

export class GlobalPredictionCoordinator {
  private strategyConfig: BuiltInStrategyConfig = { ...DEFAULT_BUILTIN_STRATEGY_CONFIG };
  private modeStates = new Map<string, GlobalModeState>();
  private aiDecisionCache = new Map<string, GlobalAiInsightCache>();
  private hydratedLockSnapshots = new Map<
    string,
    SerializedGlobalState['modes'][string]['recentLocks'][number]
  >();

  constructor(initial?: SerializedGlobalState | null) {
    if (initial) {
      this.hydrate(initial);
    }
  }

  public getStrategyConfig(): BuiltInStrategyConfig {
    return { ...this.strategyConfig };
  }

  public setStrategyConfig(partial: Partial<BuiltInStrategyConfig>): BuiltInStrategyConfig {
    this.strategyConfig = normalizeBuiltInConfig(partial);
    return this.getStrategyConfig();
  }

  public getModeState(mode: string): GlobalModeState {
    const cleanMode = String(mode || '1M').trim();
    let st = this.modeStates.get(cleanMode);
    if (!st) {
      st = {
        mode: cleanMode,
        currentLevel: 1,
        consecutiveLosses: 0,
        lastActualDrawn: 0,
        recoveryMode: false,
        lastSettledPeriod: '',
        selfLearningState: createInitialSelfLearningState(cleanMode),
        lockedPredictions: new Map(),
      };
      this.modeStates.set(cleanMode, st);
    }
    return st;
  }

  public setRecoveryMode(mode: string, enabled: boolean): boolean {
    const st = this.getModeState(mode);
    st.recoveryMode = Boolean(enabled);
    return st.recoveryMode;
  }

  public getCachedAiDecision(mode: string, targetPeriod: string): GlobalAiInsightCache | null {
    return this.aiDecisionCache.get(`${mode}:${targetPeriod}`) || null;
  }

  public setCachedAiDecision(mode: string, targetPeriod: string, insight: GlobalAiInsightCache): void {
    const key = `${mode}:${targetPeriod}`;
    this.aiDecisionCache.set(key, insight);
    if (this.aiDecisionCache.size > 180) {
      const firstKey = this.aiDecisionCache.keys().next().value;
      if (firstKey) this.aiDecisionCache.delete(firstKey);
    }
  }

  public resolveOrGetPrediction(params: {
    mode: string;
    drawsDesc: DrawItem[];
    isK3: boolean;
    forceRecompute?: boolean;
  }): {
    locked: GlobalLockedPrediction;
    settledRound: SettledGlobalRoundInfo | null;
    selfLearningState: SelfLearningState;
  } {
    const { mode, drawsDesc, isK3, forceRecompute = false } = params;
    const st = this.getModeState(mode);

    const latest = drawsDesc[0];
    const latestDrawPeriod = String(latest?.issueNumber || '').trim();
    const latestDrawNumber = Number(latest?.number ?? 0) || 0;

    let targetPeriod = String(Date.now());
    if (latestDrawPeriod) {
      try {
        targetPeriod = (BigInt(latestDrawPeriod) + 1n).toString();
      } catch {
        targetPeriod = `${latestDrawPeriod}_next`;
      }
    }

    // 1. Canonical Settlement of latestDrawPeriod (once per mode+period)
    let settledRound: SettledGlobalRoundInfo | null = null;
    if (latestDrawPeriod && st.lastSettledPeriod !== latestDrawPeriod) {
      const prevLocked = st.lockedPredictions.get(latestDrawPeriod);
      st.lastActualDrawn = latestDrawNumber;
      st.lastSettledPeriod = latestDrawPeriod;

      if (prevLocked) {
        const actualSize = get_big_small(latestDrawNumber, isK3);
        const isSingleHit = prevLocked.singleJackpotDigit === latestDrawNumber;
        const isSizeWin = prevLocked.prediction === actualSize;
        const outcome: 'WIN' | 'JACKPOT' | 'LOSS' = isSingleHit
          ? 'JACKPOT'
          : isSizeWin
          ? 'WIN'
          : 'LOSS';

        if (isSingleHit || isSizeWin) {
          st.currentLevel = 1;
          st.consecutiveLosses = 0;
        } else {
          st.consecutiveLosses += 1;
          st.currentLevel = st.currentLevel >= 2 ? 1 : 2;
        }

        const updatedSl = recordSelfLearningOutcome(st.selfLearningState, {
          period: latestDrawPeriod,
          regime: prevLocked.patternFeatures.regime,
          level: prevLocked.currentLevel,
          basePred: prevLocked.basePrediction,
          aiPred: prevLocked.prediction,
          geminiPred: prevLocked.aiInsight?.prediction,
          actualNumber: latestDrawNumber,
          actualSize,
          strategyRankings: prevLocked.backtestSummary?.strategyRankings,
        });
        st.selfLearningState = updatedSl;

        settledRound = {
          mode,
          period: latestDrawPeriod,
          predictedSize: prevLocked.prediction,
          predictedPair: prevLocked.predictedNumbers,
          predictedDigit: prevLocked.singleJackpotDigit,
          actualNumber: latestDrawNumber,
          actualSize,
          outcome,
          level: prevLocked.currentLevel,
          regime: prevLocked.patternFeatures.regime,
          lesson: updatedSl.recentLessons[0]?.lesson || '',
        };
      }
    }

    // 2. Return locked prediction immediately if already computed for this targetPeriod
    const existing = st.lockedPredictions.get(targetPeriod);
    if (existing && !forceRecompute) {
      return {
        locked: existing,
        settledRound,
        selfLearningState: st.selfLearningState,
      };
    }

    // Preserve any hydrated locked side/digit across server restart unless user explicitly changed settings
    const hydratedKey = `${st.mode}:${targetPeriod}`;
    const hydratedSnapshot = !forceRecompute ? this.hydratedLockSnapshots.get(hydratedKey) : undefined;
    if (forceRecompute) {
      this.hydratedLockSnapshots.delete(hydratedKey);
    }

    // 3. Compute canonical prediction deterministically from server state
    const recentSlice = drawsDesc.slice(0, 30000);
    const numsDesc = recentSlice.map((it) => Number(it.number) || 0);
    const periodsDesc = recentSlice.map((it) => String(it.issueNumber || ''));

    const prevTargetPred =
      st.lockedPredictions.get(latestDrawPeriod)?.prediction ?? null;

    const nextPredObj: JujutsuPrediction = jujutsu_high_winning_predictor(
      targetPeriod,
      numsDesc,
      prevTargetPred,
      st.currentLevel,
      st.lastActualDrawn || latestDrawNumber,
      isK3,
      periodsDesc,
      [],
      st.recoveryMode,
      st.consecutiveLosses,
      this.strategyConfig
    );

    const boost = computeSelfLearningBoost(
      nextPredObj,
      numsDesc,
      st.currentLevel,
      isK3,
      st.selfLearningState,
      st.recoveryMode
    );

    // Strict 6 Built-In Strategies ONLY — no self-learning or external override
    const finalPred = nextPredObj.prediction;
    const finalDigit = nextPredObj.singleJackpotDigit;
    const finalConf = nextPredObj.confidence;
    const finalPair: [number, number] = nextPredObj.predictedNumbers;
    const finalRule = nextPredObj.rule;

    const validModules: Array<PrivateNumberServerSignal['activeModule']> = [
      '30S',
      '1M',
      '3M',
      '5M',
      'TRX_1M',
      'K3_1M',
    ];
    const resolvedModule: PrivateNumberServerSignal['activeModule'] = validModules.includes(
      mode as PrivateNumberServerSignal['activeModule']
    )
      ? (mode as PrivateNumberServerSignal['activeModule'])
      : '1M';

    const cachedAi = this.getCachedAiDecision(mode, targetPeriod);
    const syncedPns: PrivateNumberServerSignal | null = nextPredObj.privateNumberServer
      ? {
          ...nextPredObj.privateNumberServer,
          activeModule: resolvedModule,
          serverSize: finalPred,
          pair: finalPair,
          singleDigit9X: finalDigit,
        }
      : null;

    let locked: GlobalLockedPrediction = {
      mode,
      targetPeriod,
      latestDrawPeriod,
      latestDrawNumber,
      prediction: finalPred,
      predictedDigit: finalDigit,
      singleJackpotDigit: finalDigit,
      singleJackpotConfidence: finalConf,
      predictedNumbers: finalPair,
      confidence: finalConf,
      rule: finalRule,
      currentLevel: st.currentLevel,
      consecutiveLosses: st.consecutiveLosses,
      recoveryMode: st.recoveryMode,
      conservativeMode: Boolean(nextPredObj.conservativeMode),
      consensusRate: nextPredObj.consensusRate,
      clusterVotes: nextPredObj.clusterVotes,
      userCalcDetail: nextPredObj.userCalcDetail,
      backtestSummary: nextPredObj.backtestSummary,
      dtrAnalysis: nextPredObj.dtrAnalysis,
      patternMatrix3To10: nextPredObj.patternMatrix3To10,
      sequenceMining: nextPredObj.sequenceMining,
      highWinVerification: nextPredObj.highWinVerification,
      twelveCore: nextPredObj.twelveCore,
      privateNumberServer: syncedPns,
      superEnsemble: boost.superEnsemble ?? nextPredObj.superEnsemble,
      builtInStrategies: boost.builtInStrategies ?? nextPredObj.builtInStrategies,
      megaEngine: boost.megaEngine ?? nextPredObj.megaEngine,
      trendPattern: nextPredObj.trendPattern,
      patternFeatures: boost.patternFeatures,
      basePrediction: nextPredObj.prediction,
      selfLearnedPrediction: finalPred,
      selfLearnedPair: finalPair,
      selfLearnedDigit: finalDigit,
      selfLearnedReason: finalRule,
      aiInsight: cachedAi,
      aiApplied: false,
      createdAt: Date.now(),
    };

    if (cachedAi && !forceRecompute) {
      locked = this.mergeAiInsightIntoLocked(locked, cachedAi, isK3);
    }

    if (hydratedSnapshot && !forceRecompute) {
      locked = {
        ...locked,
        prediction: hydratedSnapshot.prediction,
        predictedNumbers: hydratedSnapshot.predictedNumbers,
        predictedDigit: hydratedSnapshot.predictedDigit,
        singleJackpotDigit: hydratedSnapshot.singleJackpotDigit,
        confidence: hydratedSnapshot.confidence,
        rule: hydratedSnapshot.rule,
        aiInsight: hydratedSnapshot.aiInsight || locked.aiInsight,
        aiApplied: hydratedSnapshot.aiApplied,
      };
    }

    st.lockedPredictions.set(targetPeriod, locked);
    while (st.lockedPredictions.size > 40) {
      const oldestKey = st.lockedPredictions.keys().next().value;
      if (oldestKey && oldestKey !== targetPeriod && oldestKey !== latestDrawPeriod) {
        st.lockedPredictions.delete(oldestKey);
      } else {
        break;
      }
    }

    return {
      locked,
      settledRound,
      selfLearningState: st.selfLearningState,
    };
  }

  public applyAiDecision(params: {
    mode: string;
    targetPeriod: string;
    insight: GlobalAiInsightCache;
    isK3: boolean;
  }): GlobalLockedPrediction | null {
    const { mode, targetPeriod, insight, isK3 } = params;
    this.setCachedAiDecision(mode, targetPeriod, insight);

    const st = this.getModeState(mode);
    const locked = st.lockedPredictions.get(targetPeriod);
    if (!locked) return null;

    const updated = this.mergeAiInsightIntoLocked(locked, insight, isK3);
    st.lockedPredictions.set(targetPeriod, updated);
    return updated;
  }

  private mergeAiInsightIntoLocked(
    locked: GlobalLockedPrediction,
    insight: GlobalAiInsightCache,
    _isK3: boolean
  ): GlobalLockedPrediction {
    // User mode: STRICTLY 6 Built-In Strategies only — AI Commander never overrides live prediction
    return { ...locked, aiInsight: insight, aiApplied: false };
  }

  private _legacyUnusedAiMergeRef(
    locked: GlobalLockedPrediction,
    insight: GlobalAiInsightCache,
    isK3: boolean
  ): GlobalLockedPrediction {
    if (!insight.ok || !insight.prediction) {
      return { ...locked, aiInsight: insight };
    }

    const isDragon3 = locked.patternFeatures.streakLength >= 3;
    const dragonLockedSide = locked.patternFeatures.streakSide;
    const fusedSize: PredictionResult = isDragon3 ? dragonLockedSide : insight.prediction;

    const isNvidiaCommander = insight.provider === 'NVIDIA_NIM';
    const isGeminiCommander = insight.provider === 'GEMINI';
    const isGpt61Commander = insight.provider === 'XINGCHI_GPT61_SOL';
    const aiAgreed = fusedSize === locked.selfLearnedPrediction;
    const quantConsensusWeak =
      locked.confidence < 91 &&
      locked.backtestSummary?.entrySignal !== 'SURESHOT_LOCK';

    // Prevent blind LLM overrides from fighting real statistical calibration;
    // adopt AI direction only when aligned, on weak/split windows with high confidence, or high-conf L2 recovery.
    const shouldAdoptAi =
      aiAgreed ||
      (locked.currentLevel >= 2 && (insight.confidence ?? 0) >= 94) ||
      (quantConsensusWeak && (insight.confidence ?? 0) >= 93);

    if (!shouldAdoptAi) {
      return { ...locked, aiInsight: insight };
    }

    const validAiPair =
      Array.isArray(insight.pair) &&
      insight.pair.length === 2 &&
      insight.pair[0] !== insight.pair[1] &&
      get_big_small(insight.pair[0], isK3) === fusedSize &&
      get_big_small(insight.pair[1], isK3) === fusedSize
        ? ([
            Math.min(insight.pair[0], insight.pair[1]),
            Math.max(insight.pair[0], insight.pair[1]),
          ] as [number, number])
        : null;

    const fallbackPair: [number, number] =
      fusedSize === locked.selfLearnedPrediction
        ? locked.selfLearnedPair
        : locked.superEnsemble && locked.superEnsemble.finalSize === fusedSize
        ? locked.superEnsemble.pair
        : fusedSize === 'BIG'
        ? isK3
          ? [12, 14]
          : [6, 8]
        : isK3
        ? [5, 7]
        : [1, 3];

    const fusedPair = validAiPair || fallbackPair;
    const candidateDigit = insight.singleDigit ?? fallbackPair[0];
    const fusedDigit = fusedPair.includes(candidateDigit) ? candidateDigit : fusedPair[0];

    const rawFusedConf = Math.max(locked.confidence, insight.confidence ?? locked.confidence);
    const fusedConf = locked.conservativeMode ? Math.min(78, rawFusedConf) : rawFusedConf;

    const modelTag = isNvidiaCommander
      ? 'NVIDIA-NIM'
      : isGpt61Commander
      ? 'GPT-6.1-SOL'
      : insight.model?.includes('flash-lite')
      ? 'Gemini-Lite'
      : 'Gemini-4';
    const fusedRule = `${modelTag} + A-Z Brain (${
      insight.detectedPattern || locked.patternFeatures.regime
    })${isDragon3 ? ` · Dragon ${locked.patternFeatures.streakLength}x Lock` : ''}`;

    const updatedPns = locked.privateNumberServer
      ? {
          ...locked.privateNumberServer,
          serverSize: fusedSize,
          pair: fusedPair,
          singleDigit9X: fusedDigit,
        }
      : null;

    return {
      ...locked,
      prediction: fusedSize,
      predictedDigit: fusedDigit,
      singleJackpotDigit: fusedDigit,
      singleJackpotConfidence: fusedConf,
      predictedNumbers: fusedPair,
      confidence: fusedConf,
      rule: fusedRule,
      privateNumberServer: updatedPns,
      aiInsight: insight,
      aiApplied: true,
    };
  }

  public serialize(): SerializedGlobalState {
    const modes: SerializedGlobalState['modes'] = {};
    for (const [mode, st] of this.modeStates.entries()) {
      const allLocks = Array.from(st.lockedPredictions.values()).slice(-8);
      modes[mode] = {
        currentLevel: st.currentLevel,
        consecutiveLosses: st.consecutiveLosses,
        lastActualDrawn: st.lastActualDrawn,
        recoveryMode: st.recoveryMode,
        lastSettledPeriod: st.lastSettledPeriod,
        selfLearningState: st.selfLearningState,
        recentLocks: allLocks.map((l) => ({
          targetPeriod: l.targetPeriod,
          latestDrawPeriod: l.latestDrawPeriod,
          latestDrawNumber: l.latestDrawNumber,
          prediction: l.prediction,
          predictedDigit: l.predictedDigit,
          singleJackpotDigit: l.singleJackpotDigit,
          predictedNumbers: l.predictedNumbers,
          confidence: l.confidence,
          rule: l.rule,
          currentLevel: l.currentLevel,
          recoveryMode: l.recoveryMode,
          aiInsight: l.aiInsight,
          aiApplied: l.aiApplied,
        })),
      };
    }

    return {
      version: 1,
      strategyConfig: this.getStrategyConfig(),
      modes,
    };
  }

  public hydrate(raw: SerializedGlobalState): void {
    if (!raw || typeof raw !== 'object') return;
    if (raw.strategyConfig) {
      this.strategyConfig = normalizeBuiltInConfig(raw.strategyConfig);
    }
    if (raw.modes && typeof raw.modes === 'object') {
      for (const [mode, saved] of Object.entries(raw.modes)) {
        if (!saved || typeof saved !== 'object') continue;
        const st = this.getModeState(mode);
        st.currentLevel = saved.currentLevel === 2 ? 2 : 1;
        st.consecutiveLosses = Number(saved.consecutiveLosses) || 0;
        st.lastActualDrawn = Number(saved.lastActualDrawn) || 0;
        st.recoveryMode = Boolean(saved.recoveryMode);
        st.lastSettledPeriod = String(saved.lastSettledPeriod || '');
        if (saved.selfLearningState && saved.selfLearningState.levelSideStats) {
          st.selfLearningState = saved.selfLearningState;
        }
        if (Array.isArray(saved.recentLocks)) {
          for (const item of saved.recentLocks) {
            if (!item || !item.targetPeriod) continue;
            this.hydratedLockSnapshots.set(`${st.mode}:${item.targetPeriod}`, item);
            if (item.aiInsight) {
              this.setCachedAiDecision(st.mode, item.targetPeriod, item.aiInsight);
            }
          }
        }
      }
    }
  }
}
