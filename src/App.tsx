import React, { useState, useEffect, useRef } from 'react';
import { JujutsuTerminal } from './components/JujutsuTerminal';
import { KeyGateModal } from './components/KeyGateModal';
import { ModeSelectionModal } from './components/ModeSelectionModal';
import {
  fetchLiveDrawHistory,
  mergeWith500Dataset,
  DrawItem,
  LotteryStats,
  HistoryLogRow,
  LastResultInfo,
  WinGoMode,
  isK3Game,
} from './services/lotteryService';
import {
  jujutsu_high_winning_predictor,
  get_big_small,
  selectBestPairAndSingleDigit,
  PredictionResult,
  ClusterVote,
  UserCalculationDetail,
  DynamicTrendRecognitionResult,
  PredictorTrendPatternResult,
} from './logic/jujutsuEngine';
import { TwelveCoreAnalysis } from './logic/twelveCoreEngine';
import { QuantumSuperEnsembleResult } from './logic/quantumSuperEnsemble';
import {
  BuiltInStrategiesAnalysis,
  BuiltInStrategyConfig,
  loadBuiltInStrategyConfig,
  saveBuiltInStrategyConfig,
} from './logic/builtInStrategiesEngine';
import { MegaQuantum2MResult } from './logic/megaQuantum2MEngine';
import { BacktestSummary } from './logic/backtestEngine';
import {
  K3DedicatedAnalysis,
  K3Market,
  K3Pick,
  evaluateK3DedicatedEngine,
  isK3PickHit,
} from './logic/k3DedicatedEngine';
import {
  clearSession,
  checkSessionHeartbeat,
  LicenseSession,
} from './services/licenseService';
import {
  fetchDatabaseDraws,
  fetchDatabasePredictionLogs,
  syncDrawsToDatabase,
  savePredictionToDatabase,
  saveBacktestReportToDatabase,
  StoredPredictionLog,
} from './services/dbService';
import {
  computeSelfLearningBoost,
  recordSelfLearningOutcome,
  loadSelfLearningState,
  saveSelfLearningState,
  SelfLearningState,
  PatternRegime,
  PatternFeatures,
} from './logic/aiSelfLearningEngine';
import {
  requestGeminiLivePrediction,
  sendSelfLearningFeedbackToServer,
  fetchServerAiStatus,
  triggerDeepAiTraining,
  fetchPrivateNumberServerSignal,
  PrivateNumberServerSignal,
  GeminiLiveInsight,
  GeminiPredictionPayload,
  ServerAiStatus,
} from './services/aiService';
import {
  fetchGlobalPrediction,
  refreshGlobalPrediction,
  fetchGlobalStrategySettings,
  saveGlobalStrategySettings,
} from './services/globalPredictionService';
import { GlobalLockedPrediction } from './logic/globalPredictionEngine';

export default function App() {
  const idTokenRef = useRef<string | null>(null);

  // 🔐 Strict Encrypted Key Gate: Zero access to BLACK PANTHER without a verified, device-locked key
  const [licenseSession, setLicenseSession] = useState<LicenseSession | null>(null);
  const [gateError, setGateError] = useState<string>('');
  const [showModeLaunch, setShowModeLaunch] = useState<boolean>(false);
  const [selectedMode, setSelectedMode] = useState<WinGoMode>('30S');
  const [initialWorkspaceTab, setInitialWorkspaceTab] = useState<'hack' | 'pattern' | 'my'>('hack');

  // 📊 3. Live Statistics: Starts strictly at 0 on start/restart
  const [stats, setStats] = useState<LotteryStats>({
    wins: 0,
    jackpots: 0,
    losses: 0,
    winRate: 0,
    streak: 0,
    bestStreak: 0,
    level1Wins: 0,
    level2Wins: 0,
    level3Wins: 0,
    level4Wins: 0,
    level5Wins: 0,
    currentLevel: 1,
    targetWins: 0,
    targetRunsCompleted: 0,
    singleJackpotHits: 0,
  });

  // 500+ game draw items for D3 Pattern Analysis & Backtesting
  const [drawItems, setDrawItems] = useState<DrawItem[]>([]);
  const [clusterVotes, setClusterVotes] = useState<ClusterVote[]>([]);
  const [consensusRate, setConsensusRate] = useState<number>(95);
  const [userCalcDetail, setUserCalcDetail] = useState<UserCalculationDetail | undefined>(undefined);
  const [backtestSummary, setBacktestSummary] = useState<BacktestSummary | undefined>(undefined);
  const [dtrAnalysis, setDtrAnalysis] = useState<DynamicTrendRecognitionResult | undefined>(undefined);
  const [twelveCore, setTwelveCore] = useState<TwelveCoreAnalysis | undefined>(undefined);
  const [superEnsemble, setSuperEnsemble] = useState<QuantumSuperEnsembleResult | undefined>(undefined);
  const [builtInStrategyConfig, setBuiltInStrategyConfig] = useState<BuiltInStrategyConfig>(() =>
    loadBuiltInStrategyConfig()
  );
  const builtInStrategyConfigRef = useRef<BuiltInStrategyConfig>(builtInStrategyConfig);
  const [builtInStrategies, setBuiltInStrategies] = useState<BuiltInStrategiesAnalysis | undefined>(
    undefined
  );
  const [megaEngine, setMegaEngine] = useState<MegaQuantum2MResult | undefined>(undefined);
  const [privateNumberServer, setPrivateNumberServer] = useState<PrivateNumberServerSignal | null>(null);
  const [k3Analysis, setK3Analysis] = useState<K3DedicatedAnalysis | undefined>(undefined);
  const [previousWasLoss, setPreviousWasLoss] = useState<boolean>(false);
  const [recoveryMode, setRecoveryMode] = useState<boolean>(false);
  const recoveryModeRef = useRef<boolean>(false);
  const latestDrawItemsRef = useRef<DrawItem[]>([]);
  const cachedDbPredictionsRef = useRef<StoredPredictionLog[]>([]);

  const [currentPrediction, setCurrentPrediction] = useState<{
    period: string;
    prediction: PredictionResult | '---';
    predictedDigit?: number;
    singleJackpotDigit?: number;
    singleJackpotConfidence?: number;
    predictedNumbers?: [number, number];
    confidence: number;
    rule?: string;
    trendPattern?: PredictorTrendPatternResult;
    conservativeMode?: boolean;
  }>({
    period: '',
    prediction: '---',
    predictedNumbers: [6, 7],
    predictedDigit: 6,
    singleJackpotDigit: 6,
    singleJackpotConfidence: 96,
    confidence: 0,
  });

  const [lastResult, setLastResult] = useState<LastResultInfo>({
    number: '',
    size: '---',
    digit: '-',
    outcome: '---',
    period: '',
  });

  // 📜 4. Clean History: Starts empty on start/restart, loads only selected mode
  const [history, setHistory] = useState<HistoryLogRow[]>([]);

  // Round Timer & Prediction Decode Trigger state (Unlimited Wins — zero 10-win cap)
  const [remainingSeconds, setRemainingSeconds] = useState<number>(60);
  const [totalRoundSeconds, setTotalRoundSeconds] = useState<number>(60);
  const [isApiLive, setIsApiLive] = useState<boolean>(true);
  const [predictionDecodeKey, setPredictionDecodeKey] = useState<string>('');
  const [celebrationResult, setCelebrationResult] = useState<HistoryLogRow | null>(null);

  // Tracking refs
  const lastProcessedIssueRef = useRef<string>('');
  const processedIssuesRef = useRef<Set<string>>(new Set());
  const lastPredictedIssueRef = useRef<string>('');
  const currentLossLevelRef = useRef<number>(1);
  const consecutiveLossesRef = useRef<number>(0);
  const lastActualDrawnRef = useRef<number>(0);
  const predictionHistoryMap = useRef<
    Map<
      string,
      {
        pred: PredictionResult;
        predDigit: number;
        singleJackpotDigit: number;
        predNumbers: [number, number];
        conf: number;
        rule: string;
        lossLevel: number;
        k3Pick?: K3Pick;
        k3Market?: K3Market;
      }
    >
  >(new Map());
  // 🧠 Live Self-Learning, GPT-6.1-SOL & Gemini 4 Hydrogen AI State
  const [selfLearningState, setSelfLearningState] = useState<SelfLearningState | null>(null);
  const selfLearningStateRef = useRef<SelfLearningState | null>(null);
  const [serverAiStatus, setServerAiStatus] = useState<ServerAiStatus | null>(null);
  const serverAiStatusRef = useRef<ServerAiStatus | null>(null);
  const [isTrainingAi, setIsTrainingAi] = useState<boolean>(false);
  const [geminiInsight, setGeminiInsight] = useState<GeminiLiveInsight | null>(null);
  const [isGeminiLoading, setIsGeminiLoading] = useState<boolean>(false);

  const geminiCooldownUntilRef = useRef<number>(0);
  const roundsSinceGeminiRef = useRef<number>(99);
  const lastGeminiRegimeRef = useRef<string>('');
  const lastGeminiPayloadRef = useRef<{
    payload: GeminiPredictionPayload;
    finalInitialConf: number;
    finalInitialPair: [number, number];
  } | null>(null);

  const geminiPredByPeriodRef = useRef<Map<string, PredictionResult>>(new Map());
  const aiModelUsedByPeriodRef = useRef<Map<string, string>>(new Map());
  const memoryRuleLearnedByPeriodRef = useRef<Map<string, string>>(new Map());
  const basePredByPeriodRef = useRef<
    Map<
      string,
      {
        basePred: PredictionResult;
        regime: PatternRegime;
        strategyRankings?: BacktestSummary['strategyRankings'];
      }
    >
  >(new Map());

  const lastActivePredictionRef = useRef<{
    period: string;
    pred: PredictionResult;
    predDigit: number;
    singleJackpotDigit: number;
    predNumbers: [number, number];
    conf: number;
    rule: string;
    lossLevel: number;
    k3Pick?: K3Pick;
    k3Market?: K3Market;
  } | null>(null);

  // Auto delete history and session on back / close / reload
  useEffect(() => {
    const handleUnload = () => {
      clearSession();
      setHistory([]);
      try {
        sessionStorage.clear();
        localStorage.removeItem('jujutsu_license_session');
      } catch {}
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('popstate', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('popstate', handleUnload);
    };
  }, []);

  // 1-second strict expiry enforcement + 15-second server heartbeat verification
  const handleLockPanel = (reason?: string) => {
    clearSession();
    setLicenseSession(null);
    setShowModeLaunch(false);
    setHistory([]);
    setCelebrationResult(null);
    setPredictionDecodeKey('');
    lastProcessedIssueRef.current = '';
    processedIssuesRef.current.clear();
    lastPredictedIssueRef.current = '';
    predictionHistoryMap.current.clear();
    if (reason) {
      setGateError(reason);
    } else {
      setGateError('');
    }
  };

  useEffect(() => {
    if (!licenseSession) return;

    const expiryTimer = setInterval(() => {
      if (Date.now() >= licenseSession.expiresAt) {
        handleLockPanel(
          'KEY EXPIRED PERMANENTLY: Your license time has ended. This key is now burned and cannot be used again.'
        );
      }
    }, 1000);

    const heartbeatTimer = setInterval(() => {
      checkSessionHeartbeat(licenseSession).then((res) => {
        if (!res.active) {
          const msg =
            res.reason === 'DEVICE_MISMATCH'
              ? 'DEVICE LOCK VIOLATION: Hardware mismatch detected. Session terminated.'
              : res.reason === 'KEY_PERMANENTLY_EXPIRED' || res.reason === 'KEY_EXPIRED'
              ? 'KEY EXPIRED PERMANENTLY: This license key is no longer valid and can never be reused.'
              : 'SESSION LOCKED: License verification failed or was revoked.';
          handleLockPanel(msg);
        }
      });
    }, 15_000);

    return () => {
      clearInterval(expiryTimer);
      clearInterval(heartbeatTimer);
    };
  }, [licenseSession]);

  const handleKeyUnlocked = (session: LicenseSession) => {
    setGateError('');
    setLicenseSession(session);
    setShowModeLaunch(true);
    lastProcessedIssueRef.current = '';
    processedIssuesRef.current.clear();
    lastPredictedIssueRef.current = '';
    predictionHistoryMap.current.clear();
    const loadedAi = loadSelfLearningState(selectedMode);
    selfLearningStateRef.current = loadedAi;
    setSelfLearningState(loadedAi);
  };

  // When user switches mode, clear history and fetch ONLY that mode's live data
  const handleSwitchMode = (mode: WinGoMode, targetTab?: 'hack' | 'pattern' | 'my') => {
    if (targetTab) {
      setInitialWorkspaceTab(targetTab);
    }
    setShowModeLaunch(false);
    currentLossLevelRef.current = 1;
    consecutiveLossesRef.current = 0;
    setPredictionDecodeKey('');
    setCelebrationResult(null);
    setSelectedMode(mode);
    setHistory([]);
    lastProcessedIssueRef.current = '';
    processedIssuesRef.current.clear();
    lastPredictedIssueRef.current = '';
    predictionHistoryMap.current.clear();
    const loadedAi = loadSelfLearningState(mode);
    selfLearningStateRef.current = loadedAi;
    setSelfLearningState(loadedAi);
    setGeminiInsight(null);
    setPrivateNumberServer(null);
    setSuperEnsemble(undefined);
    setBuiltInStrategies(undefined);
    setIsGeminiLoading(false);
    roundsSinceGeminiRef.current = 99;
    lastGeminiRegimeRef.current = '';
    lastGeminiPayloadRef.current = null;
    fetchGlobalStrategySettings().then((stratRes) => {
      if (stratRes?.ok && stratRes.config) {
        builtInStrategyConfigRef.current = stratRes.config;
        setBuiltInStrategyConfig(stratRes.config);
        saveBuiltInStrategyConfig(stratRes.config);
      }
    });
    fetchServerAiStatus(mode).then((st) => {
      if (st) {
        serverAiStatusRef.current = st;
        setServerAiStatus(st);
        if (
          st.gpt61Configured &&
          lastGeminiPayloadRef.current &&
          lastPredictedIssueRef.current === lastGeminiPayloadRef.current.payload.targetPeriod &&
          !aiModelUsedByPeriodRef.current.has(lastPredictedIssueRef.current)
        ) {
          const { payload, finalInitialConf, finalInitialPair } = lastGeminiPayloadRef.current;
          runGeminiQuery(payload, finalInitialConf, finalInitialPair);
        }
      }
    });
    setStats({
      wins: 0,
      jackpots: 0,
      losses: 0,
      winRate: 0,
      streak: 0,
      bestStreak: 0,
      level1Wins: 0,
      level2Wins: 0,
      level3Wins: 0,
      level4Wins: 0,
      level5Wins: 0,
      currentLevel: 1,
      targetWins: 0,
      targetRunsCompleted: 0,
      singleJackpotHits: 0,
    });
  };

  const applyGlobalLockedToUi = (
    locked: GlobalLockedPrediction,
    options?: {
      strategyConfig?: BuiltInStrategyConfig;
      selfLearning?: SelfLearningState;
      triggerDecode?: boolean;
    }
  ) => {
    if (options?.strategyConfig) {
      builtInStrategyConfigRef.current = options.strategyConfig;
      setBuiltInStrategyConfig(options.strategyConfig);
      saveBuiltInStrategyConfig(options.strategyConfig);
    }

    if (options?.selfLearning) {
      selfLearningStateRef.current = options.selfLearning;
      saveSelfLearningState(locked.mode, options.selfLearning);
      setSelfLearningState(options.selfLearning);
    }

    currentLossLevelRef.current = locked.currentLevel;
    consecutiveLossesRef.current = locked.consecutiveLosses;
    recoveryModeRef.current = locked.recoveryMode;
    setRecoveryMode(locked.recoveryMode);
    if (locked.latestDrawNumber >= 0) {
      lastActualDrawnRef.current = locked.latestDrawNumber;
    }

    setStats((prev) =>
      prev.currentLevel === locked.currentLevel
        ? prev
        : { ...prev, currentLevel: locked.currentLevel }
    );

    if (locked.userCalcDetail) setUserCalcDetail(locked.userCalcDetail);
    if (Array.isArray(locked.clusterVotes)) setClusterVotes(locked.clusterVotes);
    setConsensusRate(locked.consensusRate);
    if (locked.dtrAnalysis) setDtrAnalysis(locked.dtrAnalysis);
    if (locked.twelveCore) setTwelveCore(locked.twelveCore);
    if (locked.backtestSummary) setBacktestSummary(locked.backtestSummary);
    if (locked.superEnsemble) setSuperEnsemble(locked.superEnsemble);
    if (locked.builtInStrategies) setBuiltInStrategies(locked.builtInStrategies);
    if (locked.megaEngine) setMegaEngine(locked.megaEngine);
    if (locked.privateNumberServer) {
      setPrivateNumberServer(locked.privateNumberServer);
    }

    basePredByPeriodRef.current.set(locked.targetPeriod, {
      basePred: locked.basePrediction,
      regime: locked.patternFeatures.regime,
      strategyRankings: locked.backtestSummary?.strategyRankings,
    });

    if (locked.aiInsight && locked.aiInsight.ok) {
      const cachedInsight: GeminiLiveInsight = {
        ...locked.aiInsight,
        period: locked.targetPeriod,
      };
      setGeminiInsight(cachedInsight);
      if (locked.aiInsight.prediction) {
        geminiPredByPeriodRef.current.set(locked.targetPeriod, locked.aiInsight.prediction);
      }
      if (locked.aiInsight.model) {
        aiModelUsedByPeriodRef.current.set(locked.targetPeriod, locked.aiInsight.model);
      }
      if (locked.aiInsight.memoryRuleLearned) {
        memoryRuleLearnedByPeriodRef.current.set(
          locked.targetPeriod,
          locked.aiInsight.memoryRuleLearned
        );
      }
    }

    const predRecord = {
      pred: locked.prediction,
      predDigit: locked.predictedDigit,
      singleJackpotDigit: locked.singleJackpotDigit,
      predNumbers: locked.predictedNumbers,
      conf: locked.confidence,
      rule: locked.rule,
      lossLevel: locked.currentLevel,
      period: locked.targetPeriod,
    };

    lastActivePredictionRef.current = predRecord;
    predictionHistoryMap.current.set(locked.targetPeriod, predRecord);
    lastPredictedIssueRef.current = locked.targetPeriod;

    setCurrentPrediction({
      period: locked.targetPeriod,
      prediction: locked.prediction,
      predictedDigit: locked.predictedDigit,
      singleJackpotDigit: locked.singleJackpotDigit,
      singleJackpotConfidence: locked.singleJackpotConfidence ?? locked.confidence,
      predictedNumbers: locked.predictedNumbers,
      confidence: locked.confidence,
      rule: locked.rule,
      trendPattern: locked.trendPattern,
      conservativeMode: locked.conservativeMode,
    });

    if (options?.triggerDecode) {
      setPredictionDecodeKey(`${locked.mode}-${locked.targetPeriod}`);
    }
  };

  const handleDeepTrainAiBrain = async () => {
    if (!selectedMode || isTrainingAi) return;
    setIsTrainingAi(true);
    try {
      const status = await triggerDeepAiTraining(selectedMode, latestDrawItemsRef.current);
      if (status) {
        serverAiStatusRef.current = status;
        setServerAiStatus(status);
      }
    } finally {
      setIsTrainingAi(false);
    }
  };

  const handleResetStats = () => {
    currentLossLevelRef.current = 1;
    consecutiveLossesRef.current = 0;
    setStats({
      wins: 0,
      jackpots: 0,
      losses: 0,
      winRate: 0,
      streak: 0,
      bestStreak: 0,
      level1Wins: 0,
      level2Wins: 0,
      level3Wins: 0,
      level4Wins: 0,
      level5Wins: 0,
      currentLevel: 1,
      targetWins: 0,
      targetRunsCompleted: 0,
      singleJackpotHits: 0,
    });
    processedIssuesRef.current.clear();
    setHistory([]);
    setCelebrationResult(null);
  };

  const handleResetTargetRun = () => {
    setStats((prev) => ({
      ...prev,
      targetWins: 0,
      targetRunsCompleted: (prev.targetRunsCompleted || 0) + 1,
    }));
  };

  const handleToggleRecoveryMode = () => {
    const nextRecovery = !recoveryModeRef.current;
    recoveryModeRef.current = nextRecovery;
    setRecoveryMode(nextRecovery);

    if (!selectedMode || latestDrawItemsRef.current.length === 0) return;
    const isK3 = isK3Game(selectedMode);
    const items = latestDrawItemsRef.current;
    const recentSlice = items.slice(0, 30000);
    const recentNumbers = recentSlice.map((it) => Number(it.number));
    const recentPeriods = recentSlice.map((it) => it.issueNumber);
    const targetPeriod =
      lastPredictedIssueRef.current || currentPrediction.period || String(Date.now());

    const nextPredObj = jujutsu_high_winning_predictor(
      targetPeriod,
      recentNumbers,
      currentPrediction.prediction !== '---' ? currentPrediction.prediction : null,
      currentLossLevelRef.current,
      lastActualDrawnRef.current,
      isK3,
      recentPeriods,
      cachedDbPredictionsRef.current,
      nextRecovery,
      consecutiveLossesRef.current,
      builtInStrategyConfigRef.current
    );

    setUserCalcDetail(nextPredObj.userCalcDetail);
    setClusterVotes(nextPredObj.clusterVotes);
    setConsensusRate(nextPredObj.consensusRate);
    setDtrAnalysis(nextPredObj.dtrAnalysis);
    setTwelveCore(nextPredObj.twelveCore);
    if (nextPredObj.backtestSummary) {
      setBacktestSummary(nextPredObj.backtestSummary);
    }

    const curAiState =
      selfLearningStateRef.current || loadSelfLearningState(selectedMode);
    const boost = computeSelfLearningBoost(
      nextPredObj,
      recentNumbers,
      currentLossLevelRef.current,
      isK3,
      curAiState,
      nextRecovery
    );
    setSuperEnsemble(boost.superEnsemble ?? nextPredObj.superEnsemble);
    setBuiltInStrategies(boost.builtInStrategies ?? nextPredObj.builtInStrategies);
    setMegaEngine(boost.megaEngine ?? nextPredObj.megaEngine);

    // Strict 6 Built-In Strategies ONLY — no self-learning or external engine overrides
    const finalPred = nextPredObj.prediction;
    const finalDigit = nextPredObj.singleJackpotDigit;
    const finalConf = nextPredObj.confidence;
    const finalPair: [number, number] = nextPredObj.predictedNumbers;
    const finalRule = nextPredObj.rule;

    const updatedRecord = {
      pred: finalPred,
      predDigit: finalDigit,
      singleJackpotDigit: finalDigit,
      predNumbers: finalPair,
      conf: finalConf,
      rule: finalRule,
      lossLevel: currentLossLevelRef.current,
      period: targetPeriod,
    };

    lastActivePredictionRef.current = updatedRecord;
    predictionHistoryMap.current.set(targetPeriod, updatedRecord);
    setCurrentPrediction({
      period: targetPeriod,
      prediction: finalPred,
      predictedDigit: finalDigit,
      singleJackpotDigit: finalDigit,
      singleJackpotConfidence: finalConf,
      predictedNumbers: finalPair,
      confidence: finalConf,
      rule: finalRule,
      trendPattern: nextPredObj.trendPattern,
      conservativeMode: nextPredObj.conservativeMode,
    });

    refreshGlobalPrediction(selectedMode, nextRecovery).then((globalResp) => {
      if (globalResp?.ok && globalResp.prediction) {
        applyGlobalLockedToUi(globalResp.prediction, {
          strategyConfig: globalResp.strategyConfig,
          selfLearning: globalResp.selfLearningState,
        });
      }
    });
  };

  const handleSaveBuiltInStrategies = (nextConfig: BuiltInStrategyConfig) => {
    builtInStrategyConfigRef.current = nextConfig;
    setBuiltInStrategyConfig(nextConfig);
    saveBuiltInStrategyConfig(nextConfig);

    if (!selectedMode || latestDrawItemsRef.current.length === 0) return;
    const isK3 = isK3Game(selectedMode);
    const items = latestDrawItemsRef.current;
    const recentSlice = items.slice(0, 30000);
    const recentNumbers = recentSlice.map((it) => Number(it.number));
    const recentPeriods = recentSlice.map((it) => it.issueNumber);
    const targetPeriod =
      lastPredictedIssueRef.current || currentPrediction.period || String(Date.now());

    const nextPredObj = jujutsu_high_winning_predictor(
      targetPeriod,
      recentNumbers,
      currentPrediction.prediction !== '---' ? currentPrediction.prediction : null,
      currentLossLevelRef.current,
      lastActualDrawnRef.current,
      isK3,
      recentPeriods,
      cachedDbPredictionsRef.current,
      recoveryModeRef.current,
      consecutiveLossesRef.current,
      nextConfig
    );

    setUserCalcDetail(nextPredObj.userCalcDetail);
    setClusterVotes(nextPredObj.clusterVotes);
    setConsensusRate(nextPredObj.consensusRate);
    setDtrAnalysis(nextPredObj.dtrAnalysis);
    setTwelveCore(nextPredObj.twelveCore);
    if (nextPredObj.backtestSummary) {
      setBacktestSummary(nextPredObj.backtestSummary);
    }

    const curAiState =
      selfLearningStateRef.current || loadSelfLearningState(selectedMode);
    const boost = computeSelfLearningBoost(
      nextPredObj,
      recentNumbers,
      currentLossLevelRef.current,
      isK3,
      curAiState,
      recoveryModeRef.current
    );
    setSuperEnsemble(boost.superEnsemble ?? nextPredObj.superEnsemble);
    setBuiltInStrategies(boost.builtInStrategies ?? nextPredObj.builtInStrategies);
    setMegaEngine(boost.megaEngine ?? nextPredObj.megaEngine);

    // Strict 6 Built-In Strategies ONLY — no self-learning or external engine overrides
    const finalPred = nextPredObj.prediction;
    const finalDigit = nextPredObj.singleJackpotDigit;
    const finalConf = nextPredObj.confidence;
    const finalPair: [number, number] = nextPredObj.predictedNumbers;
    const finalRule = nextPredObj.rule;

    const updatedRecord = {
      pred: finalPred,
      predDigit: finalDigit,
      singleJackpotDigit: finalDigit,
      predNumbers: finalPair,
      conf: finalConf,
      rule: finalRule,
      lossLevel: currentLossLevelRef.current,
      period: targetPeriod,
    };

    lastActivePredictionRef.current = updatedRecord;
    predictionHistoryMap.current.set(targetPeriod, updatedRecord);
    setCurrentPrediction({
      period: targetPeriod,
      prediction: finalPred,
      predictedDigit: finalDigit,
      singleJackpotDigit: finalDigit,
      singleJackpotConfidence: finalConf,
      predictedNumbers: finalPair,
      confidence: finalConf,
      rule: finalRule,
      trendPattern: nextPredObj.trendPattern,
      conservativeMode: nextPredObj.conservativeMode,
    });

    saveGlobalStrategySettings(nextConfig, selectedMode).then((globalResp) => {
      if (globalResp?.ok && globalResp.prediction) {
        applyGlobalLockedToUi(globalResp.prediction, {
          strategyConfig: globalResp.config,
          selfLearning: globalResp.selfLearningState || undefined,
        });
      }
    });
  };

  // Sync remaining seconds with real wall clock according to mode
  useEffect(() => {
    if (!selectedMode) return;

    const roundInterval =
      selectedMode === '30S'
        ? 30
        : selectedMode === '3M'
        ? 180
        : selectedMode === '5M'
        ? 300
        : 60;

    setTotalRoundSeconds(roundInterval);

    const updateTimer = () => {
      const now = new Date();
      const currentSeconds = Math.floor(now.getTime() / 1000);
      const secInRound = currentSeconds % roundInterval;
      const left = roundInterval - secInRound;
      setRemainingSeconds(left === 0 ? roundInterval : left);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [selectedMode]);

  // Main Prediction & Draw Fetching Loop (Active ONLY after encrypted key unlock & mode selection)
  useEffect(() => {
    if (!licenseSession || showModeLaunch || !selectedMode) return;

    let isMounted = true;
    let pollTimeout: any = null;
    let dbDrawsLoadedOnce = false;
    let cachedDbDraws: DrawItem[] = [];
    let cachedDbPredictions: StoredPredictionLog[] = [];

    const processLotteryRound = async () => {
      try {
        // Only call /api/db/* routes when a Firebase ID token is present (license session tokens are for /api/license/*)
        const token = idTokenRef.current;

        if (!dbDrawsLoadedOnce && token) {
          dbDrawsLoadedOnce = true;
          const [dbDraws, dbPredLogs] = await Promise.all([
            fetchDatabaseDraws(token, selectedMode, 5000),
            fetchDatabasePredictionLogs(token, selectedMode, 250),
          ]);
          cachedDbDraws = dbDraws;
          cachedDbPredictions = dbPredLogs;
        }

        const [liveItems, globalRes] = await Promise.all([
          fetchLiveDrawHistory(selectedMode),
          fetchGlobalPrediction(selectedMode),
        ]);
        if (!isMounted || !liveItems || liveItems.length === 0) return;

        const newestLiveIssue = liveItems[0]?.issueNumber;
        const globalPred = globalRes?.ok && globalRes.prediction ? globalRes.prediction : null;

        if (
          lastProcessedIssueRef.current &&
          newestLiveIssue === lastProcessedIssueRef.current &&
          latestDrawItemsRef.current.length > 0 &&
          lastPredictedIssueRef.current
        ) {
          setIsApiLive(true);
          if (
            !isK3Game(selectedMode) &&
            globalPred &&
            globalPred.targetPeriod === lastPredictedIssueRef.current &&
            (globalPred.prediction !== lastActivePredictionRef.current?.pred ||
              globalPred.singleJackpotDigit !== lastActivePredictionRef.current?.singleJackpotDigit ||
              globalPred.confidence !== lastActivePredictionRef.current?.conf ||
              globalPred.rule !== lastActivePredictionRef.current?.rule ||
              globalPred.currentLevel !== currentLossLevelRef.current ||
              globalPred.recoveryMode !== recoveryModeRef.current)
          ) {
            applyGlobalLockedToUi(globalPred, {
              strategyConfig: globalRes?.strategyConfig,
              selfLearning: globalRes?.selfLearningState,
            });
          }
          return;
        }

        // Auto-save live draws into database when authenticated
        if (token) {
          syncDrawsToDatabase(token, selectedMode, liveItems).catch(() => {});
        }

        // Use canonical server-synced draw list directly when global lock is active so every browser uses identical draws
        const items =
          !globalPred && cachedDbDraws.length > 0
            ? mergeWith500Dataset([...liveItems, ...cachedDbDraws], selectedMode)
            : liveItems;
        const latest = items[0];
        const latestIssue = String(latest?.issueNumber || '').trim();
        const toIssueBig = (s: string): bigint => {
          try {
            return BigInt(String(s || '').replace(/\D/g, '') || '0');
          } catch {
            return 0n;
          }
        };
        const latestBig = toIssueBig(latestIssue);
        const lastProcessedBig = toIssueBig(lastProcessedIssueRef.current);

        // Reject stale/fallback polls (e.g. old Dec-12 seed list during a transient network hiccup)
        if (lastProcessedIssueRef.current && latestBig > 0n && latestBig < lastProcessedBig) {
          return;
        }

        cachedDbDraws = items;
        latestDrawItemsRef.current = items;
        cachedDbPredictionsRef.current = cachedDbPredictions;

        setIsApiLive(true);
        setDrawItems(items);

        // If this is first load for this mode: start strictly with ZERO past data
        if (!lastProcessedIssueRef.current && items.length > 0 && latestIssue) {
          lastProcessedIssueRef.current = latestIssue;
          processedIssuesRef.current.clear();
          processedIssuesRef.current.add(latestIssue);

          // Strictly start clean with 0 history rows and 0 stats (while syncing live global L1/L2 level)
          setHistory([]);
          setStats({
            wins: 0,
            jackpots: 0,
            losses: 0,
            winRate: 0,
            streak: 0,
            bestStreak: 0,
            level1Wins: 0,
            level2Wins: 0,
            level3Wins: 0,
            level4Wins: 0,
            level5Wins: 0,
            currentLevel: globalPred?.currentLevel ?? 1,
            targetWins: 0,
            targetRunsCompleted: 0,
            singleJackpotHits: 0,
          });

          const isK3 = isK3Game(selectedMode);
          const confirmedInfo: LastResultInfo = {
            number: String(latest.number),
            size: get_big_small(latest.number, isK3),
            digit: String(latest.number),
            outcome: '---',
            period: latestIssue,
          };
          setLastResult(confirmedInfo);
        } else if (
          latestIssue &&
          latestBig > lastProcessedBig &&
          !processedIssuesRef.current.has(latestIssue)
        ) {
          // A strictly newer, unseen live draw result has arrived!
          // (Rejects stale/fallback Dec-12 seed periods and prevents duplicate settlement.)
          lastProcessedIssueRef.current = latestIssue;
          processedIssuesRef.current.add(latestIssue);

          const isK3 = isK3Game(selectedMode);
          const num = Number(latest.number);
          const actualSize = get_big_small(num, isK3);
          const cleanIssue = latestIssue.trim();

          // Match strictly by exact issueNumber or active on-screen prediction for that period
          const savedPredData =
            predictionHistoryMap.current.get(cleanIssue) ||
            predictionHistoryMap.current.get(latestIssue) ||
            (lastActivePredictionRef.current &&
            (lastActivePredictionRef.current.period === cleanIssue ||
              lastActivePredictionRef.current.period === latestIssue)
              ? lastActivePredictionRef.current
              : undefined);

          let outcome: 'WIN' | 'LOSS' | 'JACKPOT' = 'WIN';
          let predForThisRound: PredictionResult = actualSize;
          let predDigitForThisRound = num;
          let predNumbersForThisRound: [number, number] = actualSize === 'BIG' ? (isK3 ? [12, 13] : [6, 7]) : (isK3 ? [7, 8] : [2, 3]);
          let confForThisRound = 92;
          let ruleForThisRound = '100K+ Consensus Cluster';

          let levelAtPred: 1 | 2 | 3 | 4 | 5 = 1;
          let isSingleHit = false;

          if (savedPredData) {
            predForThisRound = savedPredData.pred;
            predDigitForThisRound = savedPredData.predDigit;
            predNumbersForThisRound = savedPredData.predNumbers;
            confForThisRound = savedPredData.conf;
            ruleForThisRound = savedPredData.rule;
            levelAtPred = (Math.min(2, Math.max(1, savedPredData.lossLevel || 1)) as 1 | 2);
            isSingleHit = savedPredData.singleJackpotDigit === num;

            lastActualDrawnRef.current = num;

            const isSizeWin =
              isK3 && savedPredData.k3Pick
                ? isK3PickHit(savedPredData.k3Pick, num)
                : predForThisRound === actualSize;

            if (isSingleHit) {
              outcome = 'JACKPOT';
              currentLossLevelRef.current = 1;
              consecutiveLossesRef.current = 0;
              setPreviousWasLoss(false);
            } else if (isSizeWin) {
              outcome = 'WIN';
              currentLossLevelRef.current = 1;
              consecutiveLossesRef.current = 0;
              setPreviousWasLoss(false);
            } else {
              // 100% TRUTHFUL: Strict 1-2 Level Fix-Win cycle (L1 miss -> L2 Fix-Win; L2 miss -> Reset to L1)
              outcome = 'LOSS';
              consecutiveLossesRef.current += 1;
              currentLossLevelRef.current = currentLossLevelRef.current >= 2 ? 1 : 2;
              setPreviousWasLoss(true);
            }

            setStats((prev) => {
              const isWon = outcome === 'WIN' || outcome === 'JACKPOT';
              const newWins = isWon ? prev.wins + 1 : prev.wins;
              const newJackpots = outcome === 'JACKPOT' ? prev.jackpots + 1 : prev.jackpots;
              const newLosses = outcome === 'LOSS' ? prev.losses + 1 : prev.losses;
              const total = newWins + newLosses;
              const winRate = total > 0 ? (newWins / total) * 100 : 100;
              const newStreak =
                outcome !== 'LOSS'
                  ? prev.streak >= 0
                    ? prev.streak + 1
                    : 1
                  : prev.streak <= 0
                  ? prev.streak - 1
                  : -1;
              const bestStreak = Math.max(prev.bestStreak, newStreak);

              let newL1 = prev.level1Wins || 0;
              let newL2 = prev.level2Wins || 0;
              let newL3 = prev.level3Wins || 0;
              let newL4 = prev.level4Wins || 0;
              let newL5 = prev.level5Wins || 0;
              if (isWon) {
                if (levelAtPred === 1) newL1++;
                else if (levelAtPred === 2) newL2++;
                else if (levelAtPred === 3) newL3++;
                else if (levelAtPred === 4) newL4++;
                else newL5++;
              }

              // Unlimited Continuous Wins Tracking (zero cap / zero lockout)
              let newTargetWins = prev.targetWins || 0;
              let newRunsCompleted = prev.targetRunsCompleted || 0;
              if (isWon) {
                newTargetWins++;
                if (newTargetWins % 10 === 0) {
                  newRunsCompleted++;
                }
              }

              return {
                wins: newWins,
                jackpots: newJackpots,
                losses: newLosses,
                winRate,
                streak: newStreak,
                bestStreak,
                level1Wins: newL1,
                level2Wins: newL2,
                level3Wins: newL3,
                level4Wins: newL4,
                level5Wins: newL5,
                currentLevel: (Math.min(2, Math.max(1, currentLossLevelRef.current)) as 1 | 2),
                targetWins: newTargetWins,
                targetRunsCompleted: newRunsCompleted,
                singleJackpotHits: (prev.singleJackpotHits || 0) + (isSingleHit ? 1 : 0),
              };
            });
          }

          const confirmedInfo: LastResultInfo = {
            number: String(num),
            size: actualSize,
            digit: String(num),
            outcome: outcome === 'JACKPOT' ? 'WIN' : outcome,
            period: latestIssue,
            level: levelAtPred,
          };
          setLastResult(confirmedInfo);

          // Append to live history
          const logRow: HistoryLogRow = {
            period: latestIssue,
            number: String(num),
            result: actualSize,
            pred: predForThisRound,
            predDigit: predDigitForThisRound,
            singleJackpotDigit: savedPredData?.singleJackpotDigit,
            isSingleHit,
            predNumbers: predNumbersForThisRound,
            outcome,
            time: new Date().toLocaleTimeString('en-GB', { hour12: false }),
            confidence: confForThisRound,
            rule: ruleForThisRound,
            level: levelAtPred,
            ...(isK3 && savedPredData?.k3Pick
              ? { k3Pick: savedPredData.k3Pick, k3Market: savedPredData.k3Market }
              : {}),
          };

          // Only append real settled predictions (never fabricate ghost WIN rows for unpredicted seed periods)
          if (savedPredData) {
            setHistory((prev) => {
              if (prev.some((r) => r.period === latestIssue)) return prev;
              const next = [logRow, ...prev];
              next.sort((a, b) => {
                const ba = toIssueBig(a.period);
                const bb = toIssueBig(b.period);
                return bb > ba ? 1 : bb < ba ? -1 : 0;
              });
              return next;
            });
            setCelebrationResult(logRow);
          }

          // Update local DB prediction cache & auto-save resolved outcome into Cloud SQL database
          if (savedPredData) {
            const resolvedEntry: StoredPredictionLog = {
              period: latestIssue,
              predictedSize: predForThisRound,
              predictedDigit: savedPredData.singleJackpotDigit,
              actualNumber: num,
              actualSize,
              outcome,
              level: levelAtPred,
              winningStrategy: ruleForThisRound,
              backtestAccuracy: confForThisRound,
            };
            cachedDbPredictions = [
              resolvedEntry,
              ...cachedDbPredictions.filter((p) => p.period !== latestIssue),
            ].slice(0, 250);

            if (token) {
              savePredictionToDatabase(token, {
                gameMode: selectedMode,
                period: latestIssue,
                predictedSize: predForThisRound,
                predictedDigit: savedPredData.singleJackpotDigit,
                actualNumber: num,
                actualSize,
                outcome,
                level: levelAtPred,
                winningStrategy: ruleForThisRound,
                backtestAccuracy: confForThisRound,
              }).catch(() => {});
            }

            // Record Self-Learning AI outcome & sync feedback to server
            const baseMeta =
              basePredByPeriodRef.current.get(cleanIssue) ||
              basePredByPeriodRef.current.get(latestIssue);
            const geminiPredUsed =
              geminiPredByPeriodRef.current.get(cleanIssue) ||
              geminiPredByPeriodRef.current.get(latestIssue);
            const curAiState =
              selfLearningStateRef.current || loadSelfLearningState(selectedMode);
            const updatedAiState = recordSelfLearningOutcome(curAiState, {
              period: latestIssue,
              regime: baseMeta?.regime || 'CHOPPY_MIXED',
              level: levelAtPred,
              basePred: baseMeta?.basePred || predForThisRound,
              aiPred: predForThisRound,
              geminiPred: geminiPredUsed,
              actualNumber: num,
              actualSize,
              strategyRankings: baseMeta?.strategyRankings,
            });
            selfLearningStateRef.current = updatedAiState;
            saveSelfLearningState(selectedMode, updatedAiState);
            if (isMounted) setSelfLearningState(updatedAiState);

            const latestLesson = updatedAiState.recentLessons[0]?.lesson || '';
            const modelUsedForRound =
              aiModelUsedByPeriodRef.current.get(cleanIssue) ||
              aiModelUsedByPeriodRef.current.get(latestIssue) ||
              serverAiStatusRef.current?.activeBrainModel ||
              (serverAiStatusRef.current?.activeProvider === 'NVIDIA_NIM' &&
              serverAiStatusRef.current?.nvidiaConfigured
                ? serverAiStatusRef.current.nvidiaModel || 'google/gemma-3-12b-it'
                : serverAiStatusRef.current?.geminiConfigured
                ? serverAiStatusRef.current.geminiModel || 'gemini-4-hydrogen'
                : '34-Algo-Quant');
            const learnedRuleForRound =
              memoryRuleLearnedByPeriodRef.current.get(cleanIssue) ||
              memoryRuleLearnedByPeriodRef.current.get(latestIssue);

            sendSelfLearningFeedbackToServer({
              gameMode: selectedMode,
              period: latestIssue,
              regime: baseMeta?.regime || 'CHOPPY_MIXED',
              level: levelAtPred,
              basePred: baseMeta?.basePred || predForThisRound,
              aiPred: predForThisRound,
              predictedPair: predNumbersForThisRound,
              predictedDigit: savedPredData.singleJackpotDigit,
              geminiPred: geminiPredUsed,
              modelUsed: modelUsedForRound,
              confidence: confForThisRound,
              actualNumber: num,
              actualSize,
              outcome,
              lesson: latestLesson,
              memoryRuleLearned: learnedRuleForRound,
            })
              .then((updatedServerStatus) => {
                if (updatedServerStatus && isMounted) {
                  serverAiStatusRef.current = updatedServerStatus;
                  setServerAiStatus(updatedServerStatus);
                }
              })
              .catch(() => {});
          }
        }

        // Calculate next prediction continuously (Global Single-Source-of-Truth Lock with local fallback)
        let nextIssueNum: string;
        try {
          const currentBig = BigInt(latestIssue.replace(/\D/g, '') || '0');
          nextIssueNum = (currentBig + 1n).toString();
        } catch {
          nextIssueNum = String(Date.now());
        }

        if (globalPred && globalPred.targetPeriod) {
          nextIssueNum = globalPred.targetPeriod;
        }

        const nextIssueBig = toIssueBig(nextIssueNum);
        const lastPredBig = toIssueBig(lastPredictedIssueRef.current);
        if (nextIssueNum && (!lastPredictedIssueRef.current || nextIssueBig > lastPredBig)) {
          const isK3 = isK3Game(selectedMode);

          // Dedicated K3 Dual-Market Engine (independent from 11-strategy WinGo engine)
          if (isK3) {
            const prevK3Sum = lastActivePredictionRef.current?.singleJackpotDigit;
            const nextK3 = evaluateK3DedicatedEngine(nextIssueNum, items, prevK3Sum);
            setK3Analysis(nextK3);
            lastPredictedIssueRef.current = nextIssueNum;
            const k3Pair: [number, number] =
              nextK3.topSums.length >= 2
                ? [nextK3.topSums[0].sum, nextK3.topSums[1].sum]
                : nextK3.sizePickEquivalent === 'BIG'
                ? [12, 14]
                : [7, 9];
            const k3Digit = nextK3.topSums[0]?.sum ?? k3Pair[0];
            const k3Rec = {
              pred: nextK3.sizePickEquivalent,
              predDigit: k3Digit,
              singleJackpotDigit: k3Digit,
              predNumbers: k3Pair,
              conf: nextK3.confidencePct,
              rule: nextK3.summary,
              lossLevel: currentLossLevelRef.current,
              period: nextIssueNum,
              k3Pick: nextK3.pick,
              k3Market: nextK3.market,
            };
            lastActivePredictionRef.current = k3Rec;
            predictionHistoryMap.current.set(nextIssueNum, k3Rec);
            setCurrentPrediction({
              period: nextIssueNum,
              prediction: nextK3.sizePickEquivalent,
              predictedDigit: k3Digit,
              singleJackpotDigit: k3Digit,
              singleJackpotConfidence: nextK3.confidencePct,
              predictedNumbers: k3Pair,
              confidence: nextK3.confidencePct,
              rule: nextK3.summary,
            });
            setPredictionDecodeKey(`${selectedMode}-${nextIssueNum}`);
            return;
          }

          const recentSlice = items.slice(0, 30000);
          const recentNumbers = recentSlice.map((it) => Number(it.number));
          const recentPeriods = recentSlice.map((it) => it.issueNumber);

          let finalInitialPred: PredictionResult;
          let finalInitialDigit: number;
          let finalInitialConf: number;
          let finalInitialPair: [number, number];
          let finalInitialRule: string;
          let curAiState: SelfLearningState;
          let activePatternFeatures: PatternFeatures;
          let activeBasePred: PredictionResult;
          let activeTrendPatternName: string;
          let activeConservativeMode: boolean;
          let activeBacktestSummary: BacktestSummary | undefined;
          let activeUserCalcDetail: UserCalculationDetail | undefined;
          let activeDtrAnalysis: DynamicTrendRecognitionResult | undefined;
          let activeTwelveCore: TwelveCoreAnalysis | undefined;
            let activeSuperEnsemble: QuantumSuperEnsembleResult | undefined;
            let activeBuiltInStrategies: BuiltInStrategiesAnalysis | undefined;
            let activeMegaEngine: MegaQuantum2MResult | undefined;
            let activeSelfLearnedReason: string;

            if (globalPred && globalPred.targetPeriod === nextIssueNum) {
              applyGlobalLockedToUi(globalPred, {
                strategyConfig: globalRes?.strategyConfig,
                selfLearning: globalRes?.selfLearningState,
                triggerDecode: true,
              });
              curAiState =
                globalRes?.selfLearningState ||
                selfLearningStateRef.current ||
                loadSelfLearningState(selectedMode);
              finalInitialPred = globalPred.selfLearnedPrediction || globalPred.prediction;
              finalInitialDigit = globalPred.selfLearnedDigit ?? globalPred.singleJackpotDigit;
              finalInitialConf = globalPred.confidence;
              finalInitialPair = globalPred.selfLearnedPair || globalPred.predictedNumbers;
              finalInitialRule = globalPred.rule;
              activePatternFeatures = globalPred.patternFeatures;
              activeBasePred = globalPred.basePrediction;
              activeTrendPatternName = globalPred.trendPattern?.pattern || 'NEUTRAL';
              activeConservativeMode = globalPred.conservativeMode;
              activeBacktestSummary = globalPred.backtestSummary;
              activeUserCalcDetail = globalPred.userCalcDetail;
              activeDtrAnalysis = globalPred.dtrAnalysis;
              activeTwelveCore = globalPred.twelveCore;
              activeSuperEnsemble = globalPred.superEnsemble;
              activeBuiltInStrategies = globalPred.builtInStrategies;
              activeMegaEngine = globalPred.megaEngine;
              activeSelfLearnedReason = globalPred.selfLearnedReason;
          } else {
            lastPredictedIssueRef.current = nextIssueNum;
            const nextPredObj = jujutsu_high_winning_predictor(
              nextIssueNum,
              recentNumbers,
              currentPrediction.prediction !== '---' ? currentPrediction.prediction : null,
              currentLossLevelRef.current,
              lastActualDrawnRef.current,
              isK3,
              recentPeriods,
              cachedDbPredictions,
              recoveryModeRef.current,
              consecutiveLossesRef.current,
              builtInStrategyConfigRef.current
            );

            setUserCalcDetail(nextPredObj.userCalcDetail);
            setClusterVotes(nextPredObj.clusterVotes);
            setConsensusRate(nextPredObj.consensusRate);
            setDtrAnalysis(nextPredObj.dtrAnalysis);
            setTwelveCore(nextPredObj.twelveCore);
            if (nextPredObj.backtestSummary) {
              setBacktestSummary(nextPredObj.backtestSummary);
            }

            curAiState =
              selfLearningStateRef.current || loadSelfLearningState(selectedMode);
            if (!selfLearningStateRef.current) {
              selfLearningStateRef.current = curAiState;
              if (isMounted) setSelfLearningState(curAiState);
            }

            const boost = computeSelfLearningBoost(
              nextPredObj,
              recentNumbers,
              currentLossLevelRef.current,
              isK3,
              curAiState,
              recoveryModeRef.current
            );
            activeSuperEnsemble = boost.superEnsemble ?? nextPredObj.superEnsemble;
            activeBuiltInStrategies =
              boost.builtInStrategies ?? nextPredObj.builtInStrategies;
            activeMegaEngine = boost.megaEngine ?? nextPredObj.megaEngine;
            setSuperEnsemble(activeSuperEnsemble);
            setBuiltInStrategies(activeBuiltInStrategies);
            setMegaEngine(activeMegaEngine);

            basePredByPeriodRef.current.set(nextIssueNum, {
              basePred: nextPredObj.prediction,
              regime: boost.patternFeatures.regime,
              strategyRankings: nextPredObj.backtestSummary?.strategyRankings,
            });

            // Strict 6 Built-In Strategies ONLY — no self-learning or external engine overrides
            finalInitialPred = nextPredObj.prediction;
            finalInitialDigit = nextPredObj.singleJackpotDigit;
            finalInitialConf = nextPredObj.confidence;
            finalInitialPair = nextPredObj.predictedNumbers;
            finalInitialRule = nextPredObj.rule;
            activePatternFeatures = boost.patternFeatures;
            activeBasePred = nextPredObj.prediction;
            activeTrendPatternName = nextPredObj.trendPattern?.pattern || 'NEUTRAL';
            activeConservativeMode = Boolean(nextPredObj.conservativeMode);
            activeBacktestSummary = nextPredObj.backtestSummary;
            activeUserCalcDetail = nextPredObj.userCalcDetail;
            activeDtrAnalysis = nextPredObj.dtrAnalysis;
            activeTwelveCore = nextPredObj.twelveCore;
            activeSelfLearnedReason = boost.boostReason;

            setPrivateNumberServer(
              nextPredObj.privateNumberServer
                ? {
                    ...nextPredObj.privateNumberServer,
                    activeModule: selectedMode,
                    serverSize: finalInitialPred,
                    pair: finalInitialPair,
                    singleDigit9X: finalInitialDigit,
                  }
                : null
            );
            fetchPrivateNumberServerSignal(selectedMode, nextIssueNum, finalInitialPred).then((srvSignal) => {
              if (isMounted && srvSignal && srvSignal.period === nextIssueNum) {
                setPrivateNumberServer(srvSignal);
              }
            });

            const predRecord = {
              pred: finalInitialPred,
              predDigit: finalInitialDigit,
              singleJackpotDigit: finalInitialDigit,
              predNumbers: finalInitialPair,
              conf: finalInitialConf,
              rule: finalInitialRule,
              lossLevel: currentLossLevelRef.current,
              period: nextIssueNum,
            };

            lastActivePredictionRef.current = predRecord;
            predictionHistoryMap.current.set(nextIssueNum, predRecord);

            setCurrentPrediction({
              period: nextIssueNum,
              prediction: finalInitialPred,
              predictedDigit: finalInitialDigit,
              singleJackpotDigit: finalInitialDigit,
              singleJackpotConfidence: finalInitialConf,
              predictedNumbers: finalInitialPair,
              confidence: finalInitialConf,
              rule: finalInitialRule,
              trendPattern: nextPredObj.trendPattern,
              conservativeMode: nextPredObj.conservativeMode,
            });
            setPredictionDecodeKey(`${selectedMode}-${nextIssueNum}`);
          }

          if (token && activeBacktestSummary) {
            saveBacktestReportToDatabase(token, {
              gameMode: selectedMode,
              datasetSize: activeBacktestSummary.datasetSize,
              bestStrategy: activeBacktestSummary.bestStrategyName,
              level1Accuracy: activeBacktestSummary.bestLevel1Accuracy,
              under3FixRate: activeBacktestSummary.bestUnder3FixRate,
              totalSimulatedRounds: activeBacktestSummary.totalSimulatedRounds,
              maxLossStreak: activeBacktestSummary.maxLossStreak,
            }).catch(() => {});
          }

          if (token) {
            savePredictionToDatabase(token, {
              gameMode: selectedMode,
              period: nextIssueNum,
              predictedSize: finalInitialPred,
              predictedDigit: finalInitialDigit,
              outcome: 'PENDING',
              level: currentLossLevelRef.current,
              winningStrategy: activeBacktestSummary?.bestStrategyName || finalInitialRule,
              backtestAccuracy: activeBacktestSummary?.bestUnder2FixRate || finalInitialConf,
            }).catch(() => {});
          }

          // Query Live Commander AI (server caches per mode+period so every browser receives the identical AI decision)
          const aiCycles = curAiState.cyclesTotal || 0;
          const aiU2Wins = curAiState.l1Wins + curAiState.l2Wins;
          const aiU3Wins = aiU2Wins + curAiState.l3Wins;
          const geminiPayload: GeminiPredictionPayload = {
            gameMode: selectedMode,
            targetPeriod: nextIssueNum,
            currentLevel: currentLossLevelRef.current,
            isK3,
            patternFeatures: activePatternFeatures,
            recent80Numbers: recentNumbers.slice(0, 80),
            recent80Sizes: recentNumbers.slice(0, 80).map((n) => get_big_small(n, isK3)),
            basePrediction: activeBasePred,
            selfLearnedPrediction: finalInitialPred,
            selfLearnedPair: finalInitialPair,
            selfLearnedDigit: finalInitialDigit,
            selfLearnedReason: activeSelfLearnedReason,
            conservativeMode: activeConservativeMode,
            recoveryMode: recoveryModeRef.current,
            trendPattern: activeTrendPatternName,
            patternMatrixSummary: activeBacktestSummary?.patternMatrix3To10
              ? {
                  totalCatalogTransitions:
                    activeBacktestSummary.patternMatrix3To10.totalCatalogTransitions,
                  dominantLength: activeBacktestSummary.patternMatrix3To10.dominantLength,
                  archetypeTag: activeBacktestSummary.patternMatrix3To10.archetypeTag,
                  recommendedSize: activeBacktestSummary.patternMatrix3To10.recommendedSize,
                  recoveryShiftSize:
                    activeBacktestSummary.patternMatrix3To10.recoveryShiftSize,
                  estimatedU2FixRate:
                    activeBacktestSummary.patternMatrix3To10.estimatedU2FixRate,
                  estimatedU3FixRate:
                    activeBacktestSummary.patternMatrix3To10.estimatedU3FixRate,
                }
              : undefined,
            dtrSummary: activeDtrAnalysis
              ? {
                  patternType: activeDtrAnalysis.patternType,
                  winProbabilityThreshold: activeDtrAnalysis.winProbabilityThreshold,
                  trendBias: activeDtrAnalysis.trendBias || undefined,
                  under2RecoveryArmed: activeDtrAnalysis.under2RecoveryArmed,
                  quantumDriftSummary: activeDtrAnalysis.quantumDrift?.summary,
                }
              : undefined,
            twelveCoreSummary: activeTwelveCore
              ? {
                  bigVotes: activeTwelveCore.bigVotes,
                  smallVotes: activeTwelveCore.smallVotes,
                  consensusDirection: activeTwelveCore.consensusDirection,
                  twoLevelFixRatePct: activeTwelveCore.twoLevelFixRatePct,
                  l2FixDirection: activeTwelveCore.l2FixDirection,
                  bestZeroBustCoreName: activeTwelveCore.bestZeroBustCoreName,
                  antiStuckReason: activeTwelveCore.antiStuckReason,
                  topCores: activeTwelveCore.cores.map((c) => ({
                    name: c.name,
                    vote: c.vote,
                    strengthPct: c.strengthPct,
                    subLabel: c.subLabel,
                    busts: c.busts,
                    u2WinRatePct: c.u2WinRatePct,
                  })),
                }
              : undefined,
            superEnsembleSummary: activeSuperEnsemble
              ? {
                  finalSize: activeSuperEnsemble.finalSize,
                  pair: activeSuperEnsemble.pair,
                  singleDigit9X: activeSuperEnsemble.singleDigit9X,
                  confidencePct: activeSuperEnsemble.confidencePct,
                  grade: activeSuperEnsemble.grade,
                  entryBadge: activeSuperEnsemble.entryBadge,
                  alignedPillars: activeSuperEnsemble.alignedPillars,
                  totalPillars: activeSuperEnsemble.totalPillars,
                  bigPosteriorPct: activeSuperEnsemble.bigPosteriorPct,
                  smallPosteriorPct: activeSuperEnsemble.smallPosteriorPct,
                  causalL1RatePct: activeSuperEnsemble.causalL1RatePct,
                  causalU2RatePct: activeSuperEnsemble.causalU2RatePct,
                  kellyEdgePct: activeSuperEnsemble.kellyEdgePct,
                  entropyScore: activeSuperEnsemble.entropyScore,
                  pillars: activeSuperEnsemble.pillars,
                  powerSummary: activeSuperEnsemble.powerSummary,
                  dirichletTop3: activeSuperEnsemble.dirichletDigits.slice(0, 3),
                }
              : undefined,
            builtInStrategiesSummary: activeBuiltInStrategies
              ? {
                  enabledCount: activeBuiltInStrategies.enabledCount,
                  totalCount: activeBuiltInStrategies.totalCount,
                  consensusSize: activeBuiltInStrategies.consensusSize,
                  consensusConfidencePct: activeBuiltInStrategies.consensusConfidencePct,
                  alignedCount: activeBuiltInStrategies.alignedCount,
                  combinedCausalL1Pct: activeBuiltInStrategies.combinedCausalL1Pct,
                  combinedCausalU2Pct: activeBuiltInStrategies.combinedCausalU2Pct,
                  preferredPair: activeBuiltInStrategies.preferredPair,
                  preferredSingleDigit9X: activeBuiltInStrategies.preferredSingleDigit9X,
                  strategies: activeBuiltInStrategies.strategies,
                  summaryLabel: activeBuiltInStrategies.summaryLabel,
                }
              : undefined,
            megaEngineSummary: activeMegaEngine
              ? {
                  totalPatternLattice: activeMegaEngine.totalPatternLattice,
                  totalCalculations: activeMegaEngine.totalCalculations,
                  totalAlgoMethods: activeMegaEngine.totalAlgoMethods,
                  activeNamedPatternsCount: activeMegaEngine.activeNamedPatternsCount,
                  finalSize: activeMegaEngine.finalSize,
                  pair: activeMegaEngine.pair,
                  singleDigit9X: activeMegaEngine.singleDigit9X,
                  confidencePct: activeMegaEngine.confidencePct,
                  bigPosteriorPct: activeMegaEngine.bigPosteriorPct,
                  smallPosteriorPct: activeMegaEngine.smallPosteriorPct,
                  causalL1RatePct: activeMegaEngine.causalL1RatePct,
                  causalU2RatePct: activeMegaEngine.causalU2RatePct,
                  dominantPatternLength: activeMegaEngine.dominantPatternLength,
                  dominantPatternCode: activeMegaEngine.dominantPatternCode,
                  dominantPatternSamples: activeMegaEngine.dominantPatternSamples,
                  alignedAlgosCount: activeMegaEngine.alignedAlgosCount,
                  summaryLabel: activeMegaEngine.summaryLabel,
                  activeNamedPatterns: activeMegaEngine.namedPatterns
                    .filter((p) => p.detected)
                    .map((p) => `${p.name}->${p.vote}(${p.strengthPct}%)`),
                }
              : undefined,
            userCalcDetail: activeUserCalcDetail,
            backtestSummary: activeBacktestSummary
              ? {
                  datasetSize: activeBacktestSummary.datasetSize,
                  bestStrategyName: activeBacktestSummary.bestStrategyName,
                  bestLevel1Accuracy: activeBacktestSummary.bestLevel1Accuracy,
                  bestUnder3FixRate: activeBacktestSummary.bestUnder3FixRate,
                  ensembleUnder3FixRate: activeBacktestSummary.ensembleUnder3FixRate,
                  entrySignal: activeBacktestSummary.entrySignal,
                  entryReason: activeBacktestSummary.entryReason,
                  digitProbabilities: activeBacktestSummary.digitProbabilities,
                  topStrategies: activeBacktestSummary.strategyRankings.slice(0, 12),
                }
              : undefined,
            selfLearningSummary: {
              totalRoundsLearned: curAiState.totalRoundsLearned,
              geminiWins: curAiState.geminiWins,
              geminiTotal: curAiState.geminiTotal,
              under2WinRate: aiCycles > 0 ? Math.round((aiU2Wins / aiCycles) * 100) : 0,
              under3WinRate: aiCycles > 0 ? Math.round((aiU3Wins / aiCycles) * 100) : 0,
              bigAccEMA: curAiState.bigAccEMA,
              smallAccEMA: curAiState.smallAccEMA,
              recentLessons: curAiState.recentLessons.slice(0, 8),
            },
          };

          lastGeminiPayloadRef.current = {
            payload: geminiPayload,
            finalInitialConf,
            finalInitialPair,
          };

          const alreadyLockedByGlobalAi = Boolean(globalPred?.aiApplied && globalPred?.aiInsight?.ok);
          const nowMs = Date.now();
          const inCooldown = nowMs < geminiCooldownUntilRef.current;
          const statusLoaded = serverAiStatusRef.current !== null;
          const hasNvidiaCommander = Boolean(
            serverAiStatusRef.current?.nvidiaConfigured &&
              serverAiStatusRef.current?.activeProvider === 'NVIDIA_NIM'
          );
          const hasGeminiCommander = Boolean(serverAiStatusRef.current?.geminiConfigured);
          const hasGpt61Commander = Boolean(serverAiStatusRef.current?.gpt61Configured);
          const regimeChanged =
            !lastGeminiRegimeRef.current ||
            activePatternFeatures.regime !== lastGeminiRegimeRef.current;
          const shouldCallAi =
            !alreadyLockedByGlobalAi &&
            (!statusLoaded ||
              hasNvidiaCommander ||
              hasGpt61Commander ||
              (!inCooldown &&
                (hasGeminiCommander ||
                  currentLossLevelRef.current >= 2 ||
                  regimeChanged ||
                  roundsSinceGeminiRef.current >= 2)));

          if (alreadyLockedByGlobalAi) {
            roundsSinceGeminiRef.current = 0;
          } else if (!shouldCallAi) {
            if (!inCooldown) {
              roundsSinceGeminiRef.current += 1;
            }
          } else {
            roundsSinceGeminiRef.current = 0;
            runGeminiQuery(geminiPayload, finalInitialConf, finalInitialPair);
          }
        }
      } catch (err) {
        console.error('Lottery processing error:', err);
      } finally {
        if (isMounted) {
          pollTimeout = setTimeout(processLotteryRound, 2000);
        }
      }
    };

    processLotteryRound();

    return () => {
      isMounted = false;
      if (pollTimeout) clearTimeout(pollTimeout);
    };
  }, [selectedMode, licenseSession?.keyId, showModeLaunch]);

  const runGeminiQuery = (
    payload: GeminiPredictionPayload,
    fallbackConf: number,
    fallbackPair: [number, number]
  ) => {
    setIsGeminiLoading(true);
    requestGeminiLivePrediction(payload)
      .then((insight) => {
        setIsGeminiLoading(false);
        setGeminiInsight(insight);

        fetchServerAiStatus(payload.gameMode).then((st) => {
          if (st) {
            serverAiStatusRef.current = st;
            setServerAiStatus(st);
          }
        });

        if (!insight.ok) {
          if (
            insight.errorCode === 'QUOTA_COOLDOWN' ||
            insight.errorCode === 'RESOURCE_EXHAUSTED' ||
            insight.errorCode === 'GEMINI_HIGH_DEMAND'
          ) {
            const waitSec = Math.min(Math.max(insight.retryAfterSec ?? 900, 60), 1800);
            geminiCooldownUntilRef.current = Date.now() + waitSec * 1000;
          }
          return;
        }

        lastGeminiRegimeRef.current = payload.patternFeatures.regime;

        if (
          insight.prediction &&
          lastPredictedIssueRef.current === payload.targetPeriod
        ) {
          const lockedFromServer = insight.globalLockedPrediction as
            | GlobalLockedPrediction
            | null
            | undefined;
          if (lockedFromServer && lockedFromServer.targetPeriod === payload.targetPeriod) {
            applyGlobalLockedToUi(lockedFromServer);
            return;
          }

          const isDragon3 = payload.patternFeatures.streakLength >= 3;
          const dragonLockedSide = payload.patternFeatures.streakSide;
          const fusedSize: PredictionResult = isDragon3
            ? dragonLockedSide
            : insight.prediction;

          geminiPredByPeriodRef.current.set(payload.targetPeriod, fusedSize);
          aiModelUsedByPeriodRef.current.set(
            payload.targetPeriod,
            insight.model ||
              (insight.provider === 'NVIDIA_NIM'
                ? 'google/gemma-3-12b-it'
                : insight.provider === 'XINGCHI_GPT61_SOL'
                ? 'gpt-6.1-sol'
                : 'gemini-4-hydrogen')
          );
          if (insight.memoryRuleLearned) {
            memoryRuleLearnedByPeriodRef.current.set(payload.targetPeriod, insight.memoryRuleLearned);
          }

          const lvlNow = currentLossLevelRef.current;
          const isNvidiaCommander = insight.provider === 'NVIDIA_NIM';
          const isGeminiCommander = insight.provider === 'GEMINI';
          const isGpt61Commander = insight.provider === 'XINGCHI_GPT61_SOL';
          const aiAgreed = fusedSize === payload.selfLearnedPrediction;
          const quantConsensusWeak =
            fallbackConf < 91 &&
            payload.backtestSummary?.entrySignal !== 'SURESHOT_LOCK';
          // STRICTLY 6 BUILT-IN STRATEGIES ONLY — external AI never overrides live prediction
          const shouldAdoptAi = false;

          if (shouldAdoptAi) {
            const fusedConf = Math.max(fallbackConf, insight.confidence ?? fallbackConf);
            const fallbackSelected =
              fusedSize === payload.selfLearnedPrediction
                ? {
                    pair: fallbackPair,
                    singleDigit: fallbackPair.includes(payload.selfLearnedDigit)
                      ? payload.selfLearnedDigit
                      : fallbackPair[0],
                  }
                : selectBestPairAndSingleDigit(
                    fusedSize,
                    payload.patternFeatures.last20Numbers || [],
                    payload.backtestSummary?.digitProbabilities,
                    payload.isK3
                  );

            const validAiPair =
              Array.isArray(insight.pair) &&
              insight.pair.length === 2 &&
              insight.pair[0] !== insight.pair[1] &&
              get_big_small(insight.pair[0], payload.isK3) === fusedSize &&
              get_big_small(insight.pair[1], payload.isK3) === fusedSize
                ? ([Math.min(insight.pair[0], insight.pair[1]), Math.max(insight.pair[0], insight.pair[1])] as [number, number])
                : null;

            const fusedPair: [number, number] = validAiPair || fallbackSelected.pair;
            const candidateDigit = insight.singleDigit ?? fallbackSelected.singleDigit;
            const fusedDigit = fusedPair.includes(candidateDigit)
              ? candidateDigit
              : fallbackSelected.singleDigit;
            const modelTag = isNvidiaCommander
              ? 'NVIDIA-NIM'
              : isGpt61Commander
              ? 'GPT-6.1-SOL'
              : insight.model?.includes('flash-lite')
              ? 'Gemini-Lite'
              : 'Gemini-4';
            const fusedRule = `${modelTag} + A-Z Brain (${
              insight.detectedPattern || payload.patternFeatures.regime
            })${isDragon3 ? ` · Dragon ${payload.patternFeatures.streakLength}x Lock` : ''}`;

            const updatedRecord = {
              pred: fusedSize,
              predDigit: fusedDigit,
              singleJackpotDigit: fusedDigit,
              predNumbers: fusedPair,
              conf: fusedConf,
              rule: fusedRule,
              lossLevel: lvlNow,
              period: payload.targetPeriod,
            };

            lastActivePredictionRef.current = updatedRecord;
            predictionHistoryMap.current.set(payload.targetPeriod, updatedRecord);

            setCurrentPrediction((prev) =>
              prev.period === payload.targetPeriod
                ? {
                    ...prev,
                    prediction: fusedSize,
                    predictedDigit: fusedDigit,
                    singleJackpotDigit: fusedDigit,
                    singleJackpotConfidence: fusedConf,
                    predictedNumbers: fusedPair,
                    confidence: fusedConf,
                    rule: fusedRule,
                  }
                : prev
            );

            fetchPrivateNumberServerSignal(
              payload.gameMode,
              payload.targetPeriod,
              fusedSize
            ).then((srvSignal) => {
              if (srvSignal && lastPredictedIssueRef.current === payload.targetPeriod) {
                setPrivateNumberServer(srvSignal);
              }
            });
          }
        }
      })
      .catch(() => {
        setIsGeminiLoading(false);
      });
  };

  const handleAskGeminiNow = () => {
    if (isGeminiLoading || !lastGeminiPayloadRef.current) return;
    geminiCooldownUntilRef.current = 0;
    const { payload, finalInitialConf, finalInitialPair } = lastGeminiPayloadRef.current;
    runGeminiQuery(payload, finalInitialConf, finalInitialPair);
  };

  return (
    <div className="relative w-full min-h-[100dvh] overflow-x-clip bp-canvas text-[#F5F3FF] select-none">
      {/* 🔐 STRICT ENCRYPTED KEY GATE: App cannot open without a valid, device-locked key */}
      {!licenseSession ? (
        <KeyGateModal onUnlocked={handleKeyUnlocked} initialError={gateError} />
      ) : showModeLaunch ? (
        <ModeSelectionModal
          licenseSession={licenseSession}
          currentMode={selectedMode}
          onSelectMode={(mode, targetTab) => handleSwitchMode(mode, targetTab)}
          onLockPanel={() => handleLockPanel()}
        />
      ) : (
        <div className="relative z-10 w-full min-h-[100dvh] flex flex-col">
          <JujutsuTerminal
            stats={stats}
            currentPrediction={currentPrediction}
            lastResult={lastResult}
            history={history}
            drawItems={drawItems}
            clusterVotes={clusterVotes}
            consensusRate={consensusRate}
            userCalcDetail={userCalcDetail}
            backtestSummary={backtestSummary}
            dtrAnalysis={dtrAnalysis}
            twelveCore={twelveCore}
            superEnsemble={superEnsemble}
            builtInStrategies={builtInStrategies}
            builtInStrategyConfig={builtInStrategyConfig}
            onSaveBuiltInStrategies={handleSaveBuiltInStrategies}
            megaEngine={megaEngine}
            privateNumberServer={privateNumberServer}
            gameMode={selectedMode}
            initialTab={initialWorkspaceTab}
            onSwitchMode={handleSwitchMode}
            isApiLive={isApiLive}
            remainingSeconds={remainingSeconds}
            totalRoundSeconds={totalRoundSeconds}
            onResetStats={handleResetStats}
            onResetTargetRun={handleResetTargetRun}
            decodeKey={predictionDecodeKey}
            geminiInsight={geminiInsight}
            isGeminiLoading={isGeminiLoading}
            selfLearningState={selfLearningState}
            serverAiStatus={serverAiStatus}
            isTrainingAi={isTrainingAi}
            onAskGeminiNow={handleAskGeminiNow}
            onDeepTrainAi={handleDeepTrainAiBrain}
            celebrationResult={celebrationResult}
            onDismissCelebration={() => setCelebrationResult(null)}
            recoveryMode={recoveryMode}
            onToggleRecoveryMode={handleToggleRecoveryMode}
            licenseSession={licenseSession}
            onLockPanel={() => handleLockPanel()}
            onOpenModeSelect={() => setShowModeLaunch(true)}
            k3Analysis={k3Analysis}
          />
        </div>
      )}
    </div>
  );
}
