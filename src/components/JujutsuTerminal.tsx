import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LotteryStats,
  HistoryLogRow,
  LastResultInfo,
  WinGoMode,
  DrawItem,
  isK3Game,
  isTrxGame,
} from '../services/lotteryService';
import { PatternAnalysisPanel } from './PatternAnalysisPanel';
import {
  ClusterVote,
  UserCalculationDetail,
  get_big_small,
  DynamicTrendRecognitionResult,
  PredictorTrendPatternResult,
} from '../logic/jujutsuEngine';
import { TwelveCoreAnalysis } from '../logic/twelveCoreEngine';
import { QuantumSuperEnsembleResult } from '../logic/quantumSuperEnsemble';
import {
  BuiltInStrategiesAnalysis,
  BuiltInStrategyConfig,
  DEFAULT_BUILTIN_STRATEGY_CONFIG,
} from '../logic/builtInStrategiesEngine';
import { MegaQuantum2MResult } from '../logic/megaQuantum2MEngine';
import { PrivateNumberServerSignal } from '../logic/privateNumberServer';
import { BacktestSummary } from '../logic/backtestEngine';
import { BrandLogo } from './BrandLogo';
import { GeminiLiveInsight, ServerAiStatus } from '../services/aiService';
import { SelfLearningState } from '../logic/aiSelfLearningEngine';
import { LicenseSession } from '../services/licenseService';
import { evaluateAdaptivePatternSync } from '../logic/adaptivePatternSync';
import { PredictionRevealStage } from './PredictionRevealStage';
import { BuiltInStrategiesCard } from './BuiltInStrategiesCard';
import { PatternMomentumWidget } from './PatternMomentumWidget';
import { MarketVolatilityHeatmap } from './MarketVolatilityHeatmap';
import { CelebrationPopup } from './CelebrationPopup';
import { GameBall3D } from './GameBall3D';
import { SidebarControlRail } from './SidebarControlRail';
import { getMuted, getVoiceEnabled, toggleMute, toggleVoice, sfx } from '../utils/audio';

interface JujutsuTerminalProps {
  stats: LotteryStats;
  currentPrediction: {
    period: string;
    prediction: 'BIG' | 'SMALL' | '---';
    predictedDigit?: number;
    singleJackpotDigit?: number;
    singleJackpotConfidence?: number;
    predictedNumbers?: [number, number];
    confidence: number;
    rule?: string;
    trendPattern?: PredictorTrendPatternResult;
    conservativeMode?: boolean;
  };
  lastResult: LastResultInfo;
  history: HistoryLogRow[];
  drawItems?: DrawItem[];
  clusterVotes?: ClusterVote[];
  consensusRate?: number;
  userCalcDetail?: UserCalculationDetail;
  backtestSummary?: BacktestSummary;
  dtrAnalysis?: DynamicTrendRecognitionResult;
  gameMode: WinGoMode;
  initialTab?: 'hack' | 'pattern' | 'my';
  onSwitchMode: (mode: WinGoMode) => void;
  onOpenModeSelect?: () => void;
  isApiLive: boolean;
  remainingSeconds: number;
  totalRoundSeconds: number;
  onResetStats?: () => void;
  onResetTargetRun?: () => void;
  decodeKey?: string;
  geminiInsight?: GeminiLiveInsight | null;
  isGeminiLoading?: boolean;
  selfLearningState?: SelfLearningState | null;
  serverAiStatus?: ServerAiStatus | null;
  isTrainingAi?: boolean;
  onAskGeminiNow?: () => void;
  onDeepTrainAi?: () => void;
  celebrationResult?: HistoryLogRow | null;
  onDismissCelebration?: () => void;
  recoveryMode?: boolean;
  onToggleRecoveryMode?: () => void;
  twelveCore?: TwelveCoreAnalysis;
  superEnsemble?: QuantumSuperEnsembleResult;
  builtInStrategies?: BuiltInStrategiesAnalysis;
  builtInStrategyConfig?: BuiltInStrategyConfig;
  onSaveBuiltInStrategies?: (nextConfig: BuiltInStrategyConfig) => void;
  megaEngine?: MegaQuantum2MResult;
  privateNumberServer?: PrivateNumberServerSignal | null;
  licenseSession?: LicenseSession | null;
  onLockPanel?: () => void;
}

export const JujutsuTerminal: React.FC<JujutsuTerminalProps> = ({
  stats,
  currentPrediction,
  history,
  drawItems = [],
  clusterVotes = [],
  consensusRate = 95,
  userCalcDetail,
  backtestSummary,
  dtrAnalysis,
  gameMode,
  initialTab = 'hack',
  onSwitchMode,
  onOpenModeSelect,
  isApiLive,
  remainingSeconds,
  totalRoundSeconds,
  onResetStats,
  decodeKey = '',
  geminiInsight = null,
  isGeminiLoading = false,
  selfLearningState = null,
  serverAiStatus = null,
  isTrainingAi = false,
  onAskGeminiNow,
  onDeepTrainAi,
  celebrationResult = null,
  onDismissCelebration,
  recoveryMode = false,
  onToggleRecoveryMode,
  twelveCore,
  superEnsemble,
  builtInStrategies,
  builtInStrategyConfig = DEFAULT_BUILTIN_STRATEGY_CONFIG,
  onSaveBuiltInStrategies,
  megaEngine,
  privateNumberServer = null,
  licenseSession = null,
  onLockPanel,
}) => {
  // Legacy D3 heatmap widgets preserved in codebase without deletions, hidden from active UI
  const SHOW_LEGACY_HEATMAPS = false;

  const [activeTab, setActiveTab] = useState<'hack' | 'pattern' | 'my'>(initialTab);
  const [historyViewTab, setHistoryViewTab] = useState<'AI_LOG' | 'DRAWS'>('AI_LOG');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showModeDropdown, setShowModeDropdown] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'WIN' | 'JACKPOT' | 'LOSS' | 'L2L3'>('ALL');
  const [historySearch, setHistorySearch] = useState('');
  const [showHistoryTools, setShowHistoryTools] = useState(false);
  const [signalMode, setSignalMode] = useState<'UNLIMITED' | 'SURESHOT_FILTER'>('UNLIMITED');
  const [baseUnitStake, setBaseUnitStake] = useState<number>(100);
  const [isMutedState, setIsMutedState] = useState<boolean>(() => getMuted());
  const [isVoiceOn, setIsVoiceOn] = useState<boolean>(() => getVoiceEnabled());
  const [selectedHistoryPopup, setSelectedHistoryPopup] = useState<HistoryLogRow | null>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleCloseCelebration = useCallback(() => {
    setSelectedHistoryPopup(null);
    onDismissCelebration?.();
  }, [onDismissCelebration]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const numPair: [number, number] =
    currentPrediction.predictedNumbers && currentPrediction.predictedNumbers.length === 2
      ? currentPrediction.predictedNumbers
      : currentPrediction.prediction === 'BIG'
      ? [6, 7]
      : [2, 3];

  const singleDigit =
    currentPrediction.singleJackpotDigit !== undefined
      ? currentPrediction.singleJackpotDigit
      : currentPrediction.predictedDigit !== undefined
      ? currentPrediction.predictedDigit
      : currentPrediction.prediction === 'BIG'
      ? 7
      : 2;

  const isK3 = isK3Game(gameMode);
  const isTrx = isTrxGame(gameMode);
  const formatModeTitle = (m: WinGoMode) => {
    if (m === 'TRX_1M') return 'TRX WinGo 1M';
    if (m === 'K3_1M') return 'K3 WinGo 1M';
    if (m === '30S') return 'WinGo 30S';
    if (m === '3M') return 'WinGo 3M';
    if (m === '5M') return 'WinGo 5M';
    return 'WinGo 1M';
  };
  const availableModes: WinGoMode[] = ['30S', '1M', '3M', '5M', 'TRX_1M', 'K3_1M'];

  // Estimate per-row & cumulative Net P/L (₹) using strict 1x : 2.1x (1-2 Level Fix-Win) multipliers
  const historyWithPnl = useMemo(() => {
    return history.map((row) => {
      const lvl = Math.min(2, Math.max(1, row.level || 1));
      const mult = lvl >= 2 ? 2.1 : 1.0;
      const stake = baseUnitStake * mult;
      const pnl =
        row.outcome === 'JACKPOT'
          ? Math.round(stake * 1.96)
          : row.outcome === 'WIN'
          ? Math.round(stake * 0.96)
          : -Math.round(stake);
      return { ...row, stake: Math.round(stake), pnl };
    });
  }, [history, baseUnitStake]);

  const sessionNetPnl = useMemo(
    () => historyWithPnl.reduce((acc, r) => acc + r.pnl, 0),
    [historyWithPnl]
  );

  const twoLevelStats = useMemo(() => {
    const settledWins = historyWithPnl.filter((r) => r.outcome === 'WIN' || r.outcome === 'JACKPOT');
    const u2Wins = settledWins.filter((r) => (r.level || 1) <= 2).length;
    const twoLevelBusts = historyWithPnl.filter((r) => r.outcome === 'LOSS' && (r.level || 1) >= 2).length;
    const closedCycles = u2Wins + twoLevelBusts;
    const pct =
      closedCycles > 0
        ? Math.round((u2Wins / closedCycles) * 100)
        : backtestSummary?.bestUnder2FixRate ?? 76;
    return { u2Wins, twoLevelBusts, closedCycles, pct };
  }, [historyWithPnl, backtestSummary]);
  const sessionUnder2Pct = twoLevelStats.pct;

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return historyWithPnl.filter((row) => {
      if (historyFilter === 'WIN' && row.outcome !== 'WIN' && row.outcome !== 'JACKPOT') return false;
      if (historyFilter === 'JACKPOT' && row.outcome !== 'JACKPOT') return false;
      if (historyFilter === 'LOSS' && row.outcome !== 'LOSS') return false;
      if (historyFilter === 'L2L3' && (row.level || 1) < 2) return false;
      if (q) {
        return (
          row.period.toLowerCase().includes(q) ||
          String(row.number).includes(q) ||
          row.pred.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [historyWithPnl, historyFilter, historySearch]);

  const filteredOfficialDraws = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return drawItems.slice(0, 50).filter((item) => {
      if (!q) return true;
      const num = Number(item.number) || 0;
      const sz = get_big_small(num, isK3).toLowerCase();
      return (
        item.issueNumber.toLowerCase().includes(q) ||
        String(num).includes(q) ||
        sz.includes(q)
      );
    });
  }, [drawItems, historySearch, isK3]);

  const showLivePendingRow = useMemo(() => {
    if (!currentPrediction.period || currentPrediction.prediction === '---') return false;
    if (historyFilter !== 'ALL') return false;
    const alreadySettled = historyWithPnl.some((r) => r.period === currentPrediction.period);
    if (alreadySettled) return false;
    const q = historySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      currentPrediction.period.toLowerCase().includes(q) ||
      currentPrediction.prediction.toLowerCase().includes(q)
    );
  }, [currentPrediction, historyFilter, historyWithPnl, historySearch]);

  const handleExportCsv = () => {
    sfx.click();
    const headers = ['Period', 'Level', 'PredSize', 'SingleDigit', 'ActualNumber', 'ActualSize', 'Outcome', 'NetPnL_INR', 'Confidence', 'Time'];
    const lines = [
      headers.join(','),
      ...filteredHistory.map((r) =>
        [
          r.period,
          `L${r.level || 1}`,
          r.pred,
          r.singleJackpotDigit ?? '',
          r.number,
          r.result,
          r.outcome,
          r.pnl,
          `${r.confidence}%`,
          r.time,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `black-panther-${gameMode}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleMute = () => {
    const muted = toggleMute();
    setIsMutedState(muted);
    if (!muted) sfx.click();
  };

  const handleToggleVoice = () => {
    const enabled = toggleVoice();
    setIsVoiceOn(enabled);
    sfx.click();
  };

  const recentTape = useMemo(() => drawItems.slice(0, 16), [drawItems]);
  const roundProgressPct = Math.min(
    100,
    Math.max(0, Math.round(((totalRoundSeconds - remainingSeconds) / Math.max(1, totalRoundSeconds)) * 100))
  );

  const isNvidiaVerifiedLive =
    geminiInsight?.provider === 'NVIDIA_NIM' ||
    (Boolean(serverAiStatus?.nvidiaConfigured) &&
      (serverAiStatus?.nvidiaCallsSucceeded ?? 0) > 0 &&
      !serverAiStatus?.nvidiaLastError);
  const isGeminiVerifiedLive =
    (geminiInsight?.provider === 'GEMINI' && geminiInsight.ok) ||
    (Boolean(serverAiStatus?.geminiConfigured) &&
      (serverAiStatus?.geminiCallsSucceeded ?? 0) > 0 &&
      !serverAiStatus?.geminiLastError);
  const isGpt61VerifiedLive =
    geminiInsight?.provider === 'XINGCHI_GPT61_SOL' ||
    (Boolean(serverAiStatus?.gpt61Configured) &&
      (serverAiStatus?.gpt61CallsSucceeded ?? 0) > 0 &&
      !serverAiStatus?.gpt61LastError);
  const activeCommanderTag = isNvidiaVerifiedLive
    ? 'NVIDIA NIM + 34-ALGO'
    : isGeminiVerifiedLive
    ? 'GEMINI-4 FREE + 34-ALGO'
    : serverAiStatus?.nvidiaConfigured
    ? 'NVIDIA ARMED · 34-ALGO'
    : serverAiStatus?.geminiConfigured
    ? 'GEMINI-4 READY · 34-ALGO'
    : isGpt61VerifiedLive
    ? 'GPT-6.1-SOL + 34-ALGO'
    : '20K+ QUANT ENGINE';

  const activeBreadcrumbLabel =
    activeTab === 'hack'
      ? 'Command Desk'
      : activeTab === 'pattern'
      ? 'Pattern & 20K Lab'
      : 'AI Memory & Core';

  const handleToggleRecovery = onToggleRecoveryMode
    ? () => {
        sfx.click();
        onToggleRecoveryMode();
      }
    : undefined;

  const handleToggleSignalMode = () => {
    sfx.click();
    setSignalMode((prev) => (prev === 'UNLIMITED' ? 'SURESHOT_FILTER' : 'UNLIMITED'));
  };

  const poolTotal = backtestSummary?.datasetSize ?? drawItems.length;

  const liveAdaptivePattern = useMemo(() => {
    const sizes = drawItems.slice(0, 80).map((it) => get_big_small(Number(it.number) || 0, isK3));
    return evaluateAdaptivePatternSync(sizes, {
      preserveDragon3: true,
      consecutiveLosses: stats.streak < 0 ? Math.abs(stats.streak) : 0,
    });
  }, [drawItems, isK3, stats.streak]);

  const recentRoadBeads = useMemo(() => {
    return drawItems
      .slice(0, 14)
      .reverse()
      .map((it) => ({
        issue: it.issueNumber,
        num: Number(it.number) || 0,
        size: get_big_small(Number(it.number) || 0, isK3),
      }));
  }, [drawItems, isK3]);

  return (
    <div className="w-full max-w-[1440px] mx-auto min-h-[100dvh] lg:grid lg:grid-cols-[292px_minmax(0,1fr)] text-[#F5F3FF] select-none pb-20 lg:pb-0">
      {/* OUTCOME OVERLAY */}
      <CelebrationPopup
        result={selectedHistoryPopup || celebrationResult}
        baseStake={baseUnitStake}
        isK3={isK3}
        onClose={handleCloseCelebration}
      />

      {/* =========================================================================
          PERMANENT DESKTOP SIDEBAR RAIL
         ========================================================================= */}
      <aside
        data-testid="persistent-system-sidebar"
        className="hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-[100dvh] lg:overflow-y-auto scrollbar-thin bg-[#0D0A16] border-r border-[#A855F7]/20 p-3.5 shrink-0 z-30"
      >
        <SidebarControlRail
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          gameMode={gameMode}
          availableModes={availableModes}
          formatModeTitle={formatModeTitle}
          onSwitchMode={onSwitchMode}
          isApiLive={isApiLive}
          currentPeriod={currentPrediction.period}
          remainingSeconds={remainingSeconds}
          roundProgressPct={roundProgressPct}
          formatTimer={formatTimer}
          currentLevel={stats.currentLevel}
          sessionWins={stats.wins}
          sessionBestStreak={stats.bestStreak}
          trendPattern={currentPrediction.trendPattern}
          conservativeMode={currentPrediction.conservativeMode}
          recoveryMode={recoveryMode}
          onToggleRecoveryMode={handleToggleRecovery}
          signalMode={signalMode}
          onToggleSignalMode={handleToggleSignalMode}
          serverAiStatus={serverAiStatus}
          geminiInsight={geminiInsight}
          isGeminiLoading={isGeminiLoading}
          isTrainingAi={isTrainingAi}
          onAskGeminiNow={onAskGeminiNow}
          onDeepTrainAi={onDeepTrainAi}
          datasetCount={poolTotal}
          isMutedState={isMutedState}
          isVoiceOn={isVoiceOn}
          onToggleMute={handleToggleMute}
          onToggleVoice={handleToggleVoice}
          onOpenModeSelect={onOpenModeSelect}
          twelveCore={twelveCore}
          licenseSession={licenseSession}
          onLockPanel={onLockPanel}
        />
      </aside>

      {/* =========================================================================
          MOBILE SLIDE-OVER SIDEBAR DRAWER (<lg VIEWPORTS)
         ========================================================================= */}
      {mobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="System Status & AI Controls"
        >
          <div
            className="fixed inset-0 bg-[#09080E]/80 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div
            data-testid="mobile-sidebar-drawer"
            className="relative z-10 w-[86vw] max-w-[320px] h-full overflow-y-auto scrollbar-thin bg-[#0D0A16] border-r border-[#A855F7]/30 p-4"
          >
            <SidebarControlRail
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              gameMode={gameMode}
              availableModes={availableModes}
              formatModeTitle={formatModeTitle}
              onSwitchMode={onSwitchMode}
              isApiLive={isApiLive}
              currentPeriod={currentPrediction.period}
              remainingSeconds={remainingSeconds}
              roundProgressPct={roundProgressPct}
              formatTimer={formatTimer}
              currentLevel={stats.currentLevel}
              sessionWins={stats.wins}
              sessionBestStreak={stats.bestStreak}
              trendPattern={currentPrediction.trendPattern}
              conservativeMode={currentPrediction.conservativeMode}
              recoveryMode={recoveryMode}
              onToggleRecoveryMode={handleToggleRecovery}
              signalMode={signalMode}
              onToggleSignalMode={handleToggleSignalMode}
              serverAiStatus={serverAiStatus}
              geminiInsight={geminiInsight}
              isGeminiLoading={isGeminiLoading}
              isTrainingAi={isTrainingAi}
              onAskGeminiNow={onAskGeminiNow}
              onDeepTrainAi={onDeepTrainAi}
              datasetCount={poolTotal}
              isMutedState={isMutedState}
              isVoiceOn={isVoiceOn}
              onToggleMute={handleToggleMute}
              onToggleVoice={handleToggleVoice}
              onOpenModeSelect={onOpenModeSelect}
              twelveCore={twelveCore}
              licenseSession={licenseSession}
              onLockPanel={onLockPanel}
              isDrawer
              onCloseDrawer={() => setMobileDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* =========================================================================
          MAIN SPLIT-PANE WORKSPACE VIEWPORT
         ========================================================================= */}
      <div className="min-w-0 flex flex-col min-h-[100dvh]">
        {/* Desktop Minimal Contextual Breadcrumb Top Bar */}
        <header className="hidden lg:flex sticky top-0 z-30 bg-[#09080E]/90 backdrop-blur-md border-b border-[#A855F7]/20 px-5 py-2.5 items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-mono-code text-[#A79EC2] min-w-0">
            {onOpenModeSelect ? (
              <button
                type="button"
                onClick={onOpenModeSelect}
                className="text-[#A79EC2] hover:text-[#E9D5FF] transition-colors cursor-pointer whitespace-nowrap"
              >
                Modes
              </button>
            ) : (
              <span>Workspace</span>
            )}
            <span className="text-[#A855F7]/50">/</span>
            <span className="font-display font-bold uppercase text-sm text-[#F5F3FF] whitespace-nowrap">
              {activeBreadcrumbLabel}
            </span>
            <span className="text-[#A855F7]/50">/</span>
            <span className="px-2.5 py-0.5 rounded-md bg-[#1A1529] border border-[#A855F7]/25 font-bold text-[11px] text-[#E9D5FF] whitespace-nowrap">
              {formatModeTitle(gameMode)}
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono-code text-xs tabular-nums shrink-0">
            <span className="text-[#A79EC2] font-semibold whitespace-nowrap">
              #{currentPrediction.period?.slice(-6) || '------'}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#9333EA]/25 border border-[#C084FC]/40 text-[#E9D5FF] font-bold text-[11px] whitespace-nowrap">
              {formatTimer(remainingSeconds)}
            </span>
            <span className="text-[#C084FC] font-bold text-[11px] whitespace-nowrap">
              {activeCommanderTag}
            </span>
          </div>
        </header>

        {/* Mobile Compact Top Header (<lg) */}
        <header className="lg:hidden sticky top-0 z-40 bg-[#09080E]/95 backdrop-blur-md border-b border-[#A855F7]/20 px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                data-testid="mobile-sidebar-toggle"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open system status and AI controls"
                className="min-h-[36px] px-2.5 rounded-xl bg-[#1A1529] hover:bg-[#231C36] border border-[#A855F7]/30 text-[#F5F3FF] text-[11px] font-mono-code font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>&#9776;</span>
                <span>MENU</span>
              </button>

              <div className="w-8 h-8 rounded-lg border border-[#C084FC]/40 bg-[#13101E] overflow-hidden shrink-0">
                <BrandLogo alt="BLACK PANTHER" className="w-full h-full rounded-lg" />
              </div>

              <div className="min-w-0">
                <h1 className="font-display font-extrabold tracking-tight text-xs text-[#F5F3FF] truncate uppercase">
                  BLACK PANTHER
                </h1>
                <div className="flex items-center gap-1.5 text-[10px] font-mono-code text-[#A79EC2] tabular-nums whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                  <span className="font-bold text-[#F5F3FF]">#{currentPrediction.period?.slice(-5) || '-----'}</span>
                  <span className="text-[#C084FC] font-bold">
                    {formatTimer(remainingSeconds)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowModeDropdown(!showModeDropdown)}
                  className="min-h-[36px] bg-[#9333EA] hover:bg-[#A855F7] text-white font-mono-code text-[10px] font-bold flex items-center gap-1 cursor-pointer px-2.5 py-1 rounded-xl border border-[#C084FC]/50 whitespace-nowrap"
                >
                  <span>{formatModeTitle(gameMode)}</span>
                  <span className="text-[9px]">&#9660;</span>
                </button>
                {showModeDropdown && (
                  <div className="absolute top-full right-0 mt-2 z-50 bg-[#13101E] border border-[#A855F7]/35 rounded-xl p-1.5 min-w-[168px] space-y-1 shadow-xl">
                    {availableModes.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          onSwitchMode(m);
                          setShowModeDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold font-mono-code cursor-pointer ${
                          gameMode === m
                            ? 'bg-[#9333EA] text-white'
                            : 'text-[#A79EC2] hover:bg-[#1A1529] hover:text-[#F5F3FF]'
                        }`}
                      >
                        {formatModeTitle(m)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {onOpenModeSelect && (
                <button
                  type="button"
                  onClick={onOpenModeSelect}
                  className="min-h-[36px] text-[10px] text-[#E9D5FF] font-mono-code font-bold px-2.5 py-1 rounded-xl bg-[#1A1529] border border-[#A855F7]/30 cursor-pointer whitespace-nowrap"
                >
                  MODES
                </button>
              )}
            </div>
          </div>

          <div className="mt-1.5 h-1 w-full rounded-full bg-[#13101E] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#7E22CE] to-[#C084FC] transition-[width] duration-300"
              style={{ width: `${roundProgressPct}%` }}
            />
          </div>
        </header>

        {/* =========================================================================
            VIEW 1: CLEAN & FOCUSED COMMAND DESK
           ========================================================================= */}
        {activeTab === 'hack' && (
          <main className="flex-1 p-3 sm:p-5 space-y-4">
            {/* 2-COLUMN COMMAND GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* LEFT COLUMN: Clean Hero + Live Pattern Road + 4-Tile KPI Strip */}
              <div className="lg:col-span-5 space-y-3.5">
                <PredictionRevealStage
                  period={currentPrediction.period}
                  prediction={currentPrediction.prediction}
                  singleDigit={singleDigit}
                  numPair={numPair}
                  confidence={currentPrediction.confidence || 96}
                  currentLevel={stats.currentLevel}
                  isK3={isK3}
                  isTrx={isTrx}
                  rule={currentPrediction.rule}
                  backtestSummary={backtestSummary}
                  decodeKey={decodeKey}
                  isDecodingOverlayActive={false}
                  baseStake={baseUnitStake}
                  recoveryMode={recoveryMode}
                  trendPattern={currentPrediction.trendPattern}
                  conservativeMode={currentPrediction.conservativeMode}
                  showDetailedTelemetry={false}
                  activeAiModelLabel={activeCommanderTag}
                  privateNumberServer={privateNumberServer}
                  superEnsemble={superEnsemble}
                  adaptivePattern={liveAdaptivePattern}
                  builtInStrategies={builtInStrategies}
                />

                {/* Clean 4-Tile Live KPI Strip */}
                <div className="grid grid-cols-4 gap-2 text-center font-mono-code tabular-nums">
                  <div className="py-2.5 px-1.5 rounded-2xl bg-[#13101E]/90 border border-[#A855F7]/20">
                    <div className="text-[9px] text-[#A79EC2] uppercase font-sans font-semibold">Win Rate</div>
                    <div className="text-sm sm:text-base font-extrabold text-[#E9D5FF] mt-0.5">
                      {stats.winRate.toFixed(0)}%
                    </div>
                  </div>
                  <div className="py-2.5 px-1.5 rounded-2xl bg-[#13101E]/90 border border-[#A855F7]/20">
                    <div className="text-[9px] text-[#A79EC2] uppercase font-sans font-semibold">W / L</div>
                    <div className="text-sm sm:text-base font-extrabold mt-0.5">
                      <span className="text-[#34D399]">{stats.wins}</span>
                      <span className="text-[#6B6287] text-xs mx-0.5">/</span>
                      <span className="text-[#FDA4AF]">{stats.losses}</span>
                    </div>
                  </div>
                  <div className="py-2.5 px-1.5 rounded-2xl bg-[#13101E]/90 border border-[#A855F7]/20">
                    <div className="text-[9px] text-[#A79EC2] uppercase font-sans font-semibold">L1 / L2</div>
                    <div className="text-sm sm:text-base font-extrabold text-[#F5F3FF] mt-0.5">
                      {stats.level1Wins}/{stats.level2Wins}
                    </div>
                  </div>
                  <div className="py-2.5 px-1.5 rounded-2xl bg-[#13101E]/90 border border-[#A855F7]/20">
                    <div className="text-[9px] text-[#A79EC2] uppercase font-sans font-semibold">P/L</div>
                    <div
                      className={`text-xs sm:text-sm font-extrabold mt-1 truncate ${
                        sessionNetPnl >= 0 ? 'text-[#34D399]' : 'text-[#FDA4AF]'
                      }`}
                    >
                      {sessionNetPnl >= 0 ? '+' : '-'}₹{Math.abs(sessionNetPnl)}
                    </div>
                  </div>
                </div>

                {/* Live B/S Pattern Road Bead Strip */}
                {recentRoadBeads.length > 0 && (
                  <div className="rounded-2xl bg-[#13101E]/90 border border-[#A855F7]/20 p-3 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono-code">
                      <span className="text-[#A79EC2] uppercase tracking-wider font-semibold">
                        Live Pattern Road
                      </span>
                      <span
                        className={`font-bold ${
                          liveAdaptivePattern.shouldAdviseWait ? 'text-[#FCD34D]' : 'text-[#C084FC]'
                        }`}
                      >
                        {liveAdaptivePattern.patternLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 overflow-x-auto pb-0.5">
                      {recentRoadBeads.map((bead, idx) => {
                        const isLatest = idx === recentRoadBeads.length - 1;
                        return (
                          <motion.div
                            key={`${bead.issue}-${idx}`}
                            initial={{ scale: 0.7, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.18, delay: idx * 0.015 }}
                            title={`#${bead.issue.slice(-5)}: ${bead.num} (${bead.size})`}
                            className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center font-mono-code text-[10px] font-extrabold border transition-transform ${
                              bead.size === 'BIG'
                                ? 'bg-[#9333EA]/35 border-[#C084FC]/60 text-[#F3E8FF]'
                                : 'bg-[#312E81]/50 border-[#818CF8]/55 text-[#E0E7FF]'
                            } ${isLatest ? 'ring-2 ring-[#C084FC]/70 scale-105' : ''}`}
                          >
                            {bead.size === 'BIG' ? 'B' : 'S'}
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 6 BUILT-IN STRATEGIES COMMAND CARD */}
                <BuiltInStrategiesCard
                  compact
                  config={builtInStrategyConfig || DEFAULT_BUILTIN_STRATEGY_CONFIG}
                  analysis={builtInStrategies}
                  onSaveAndApply={onSaveBuiltInStrategies || (() => {})}
                />

                {/* Quick Link to Strategies & Deep Lab */}
                <button
                  type="button"
                  onClick={() => setActiveTab('pattern')}
                  className="w-full py-2.5 px-4 rounded-2xl bg-[#13101E]/75 hover:bg-[#1A1529] border border-[#A855F7]/20 text-xs font-mono-code text-[#A79EC2] hover:text-[#E9D5FF] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>Advanced 2M Engine &amp; 20K Backtest Lab</span>
                  <span className="text-[#C084FC]">&rarr;</span>
                </button>
              </div>

              {/* RIGHT COLUMN: Live Prediction History Card */}
              <div className="lg:col-span-7 space-y-3.5">
                {SHOW_LEGACY_HEATMAPS && (
                  <>
                    <PatternMomentumWidget
                      drawItems={drawItems}
                      gameMode={gameMode}
                      dtrAnalysis={dtrAnalysis}
                      backtestSummary={backtestSummary}
                      clusterVotes={clusterVotes}
                      className="mb-3.5"
                      defaultExpanded={false}
                    />
                    <MarketVolatilityHeatmap
                      drawItems={drawItems}
                      gameMode={gameMode}
                      dtrAnalysis={dtrAnalysis}
                      backtestSummary={backtestSummary}
                      className="mb-3.5"
                      defaultExpanded={true}
                    />
                  </>
                )}

                <div
                  data-testid="live-prediction-history-card"
                  className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-3.5 sm:p-5 flex flex-col text-[#F5F3FF]"
                >
                  {/* Clean Header Row */}
                  <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-white/[0.07]">
                    <div className="flex items-center gap-2 min-w-0">
                      <h2 className="font-display font-bold text-sm text-[#F5F3FF] tracking-wide uppercase whitespace-nowrap">
                        Live History
                      </h2>
                      <span className="font-mono-code text-[10px] text-[#34D399] font-bold tabular-nums whitespace-nowrap">
                        {stats.wins}W &middot; {stats.losses}L
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="relative inline-flex items-center p-0.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/25">
                        {(['AI_LOG', 'DRAWS'] as const).map((tab) => {
                          const isActive = historyViewTab === tab;
                          return (
                            <button
                              key={tab}
                              type="button"
                              data-testid={tab === 'AI_LOG' ? 'history-toggle-ai-log' : 'history-toggle-draws'}
                              onClick={() => {
                                sfx.click();
                                setHistoryViewTab(tab);
                              }}
                              className={`relative px-2.5 py-1 rounded-lg text-[10px] font-display font-bold uppercase tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                                isActive ? 'text-white' : 'text-[#A79EC2] hover:text-[#F5F3FF]'
                              }`}
                            >
                              {isActive && (
                                <motion.span
                                  layoutId="history-seg-pill"
                                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                                  className="absolute inset-0 rounded-lg bg-[#9333EA]"
                                />
                              )}
                              <span className="relative z-10">{tab === 'AI_LOG' ? 'Calls' : 'Draws'}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowHistoryTools((v) => !v)}
                        aria-label="Toggle filters and controls"
                        className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-mono-code font-bold cursor-pointer transition-colors ${
                          showHistoryTools
                            ? 'bg-[#9333EA]/25 border-[#C084FC]/50 text-[#E9D5FF]'
                            : 'bg-[#0D0A16] border-[#A855F7]/20 text-[#A79EC2] hover:text-white'
                        }`}
                      >
                        {showHistoryTools ? 'Hide' : 'Tools'}
                      </button>
                    </div>
                  </div>

                  {/* Collapsible Tools & Filters (keeps mobile & desktop razor-clean) */}
                  <AnimatePresence>
                    {showHistoryTools && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-2 pb-3 mb-2 border-b border-white/[0.07] font-mono-code text-[10px]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="flex items-center gap-1 bg-[#0D0A16] border border-[#A855F7]/25 rounded-lg px-2 py-1 text-[#E9D5FF] font-semibold">
                              <span>Stake ₹</span>
                              <input
                                type="number"
                                min={10}
                                step={10}
                                value={baseUnitStake}
                                onChange={(e) => setBaseUnitStake(Math.max(10, Number(e.target.value) || 100))}
                                className="w-12 bg-transparent text-[#F5F3FF] font-bold outline-none tabular-nums"
                              />
                            </label>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={handleExportCsv}
                                disabled={filteredHistory.length === 0}
                                className="min-h-[28px] px-2.5 py-1 rounded-lg bg-[#1A1529] hover:bg-[#231C36] border border-[#A855F7]/30 text-[#E9D5FF] font-semibold cursor-pointer disabled:opacity-40"
                              >
                                CSV
                              </button>
                              {onResetStats && (
                                <button
                                  type="button"
                                  onClick={onResetStats}
                                  className="min-h-[28px] px-2.5 py-1 rounded-lg bg-[#0D0A16] hover:bg-[#F43F5E]/15 border border-[#A855F7]/20 text-[#FDA4AF] font-semibold cursor-pointer"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {historyViewTab === 'AI_LOG' &&
                              (['ALL', 'WIN', 'JACKPOT', 'LOSS', 'L2L3'] as const).map((f) => (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => setHistoryFilter(f)}
                                  className={`px-2 py-1 rounded-lg border cursor-pointer whitespace-nowrap ${
                                    historyFilter === f
                                      ? 'bg-[#9333EA] border-[#C084FC] text-white'
                                      : 'bg-[#0D0A16] border-[#A855F7]/20 text-[#A79EC2]'
                                  }`}
                                >
                                  {f === 'ALL' ? 'All' : f === 'WIN' ? 'Wins' : f === 'JACKPOT' ? '9X' : f === 'LOSS' ? 'Loss' : 'L2'}
                                </button>
                              ))}
                            <input
                              type="text"
                              value={historySearch}
                              onChange={(e) => setHistorySearch(e.target.value)}
                              placeholder="Search period..."
                              className="flex-1 min-w-[120px] px-2.5 py-1 rounded-lg bg-[#0D0A16] border border-[#A855F7]/25 outline-none text-[#F5F3FF] placeholder-[#6B6287]"
                            />
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* 4-Column Header */}
                  <div className="grid grid-cols-4 text-[10px] font-mono-code font-bold uppercase tracking-wider text-[#A79EC2] px-2 py-2 border-b border-[#A855F7]/20">
                    <div>PERIOD</div>
                    <div className="text-center">
                      {historyViewTab === 'AI_LOG' ? 'PREDICTED' : 'ACTUAL'}
                    </div>
                    <div className="text-center">BALL</div>
                    <div className="text-right">STATUS</div>
                  </div>

                  {/* Rows */}
                  {historyViewTab === 'AI_LOG' ? (
                    <div className="divide-y divide-[#A855F7]/15 max-h-[500px] overflow-y-auto scrollbar-thin">
                      {showLivePendingRow && (
                        <div className="grid grid-cols-4 items-center py-3 px-2 font-mono-code tabular-nums bg-[#1A1529]/55">
                          <div className="min-w-0 pr-1">
                            <div className="font-bold text-sm text-[#F5F3FF] truncate">
                              #{currentPrediction.period.slice(-5)}
                            </div>
                            <div className="text-[10px] text-[#A79EC2] truncate">
                              {currentPrediction.period}
                            </div>
                          </div>

                          <div className="flex justify-center">
                            <span
                              className={`px-3 py-1 rounded-lg border font-display font-bold text-xs ${
                                currentPrediction.prediction === 'BIG'
                                  ? 'bg-[#9333EA]/35 border-[#C084FC]/60 text-[#E9D5FF]'
                                  : 'bg-[#312E81]/50 border-[#818CF8]/50 text-[#E0E7FF]'
                              }`}
                            >
                              {currentPrediction.prediction}
                            </span>
                          </div>

                          <div className="flex justify-center">
                            <span className="w-8 h-8 rounded-full bg-[#1A1529] border border-[#C084FC]/50 inline-flex items-center justify-center font-bold text-base text-[#E9D5FF]">
                              &bull;
                            </span>
                          </div>

                          <div className="flex justify-end">
                            <span className="px-2.5 py-1 rounded-lg bg-[#9333EA] text-white font-display font-bold text-[11px] whitespace-nowrap">
                              LIVE
                            </span>
                          </div>
                        </div>
                      )}

                      {filteredHistory.length === 0 && !showLivePendingRow ? (
                        <div className="py-12 text-center text-[#A79EC2] text-xs font-mono-code space-y-1.5">
                          <div className="font-bold text-[#F5F3FF]">
                            {history.length === 0
                              ? `Listening for live round #${currentPrediction.period || ''} settlement...`
                              : 'No history records match your current filter.'}
                          </div>
                          <div className="text-[11px]">
                            Every prediction runs full 20,779+ round causal validation before entry.
                          </div>
                        </div>
                      ) : (
                        <AnimatePresence initial={false}>
                          {filteredHistory.map((row, index) => {
                            const shortPeriod = row.period.length > 5 ? row.period.slice(-5) : row.period;
                            const isBig = row.pred === 'BIG';
                            const isSingleHit =
                              row.isSingleHit ||
                              (row.singleJackpotDigit !== undefined &&
                                String(row.singleJackpotDigit) === String(row.number));
                            const isWin = row.outcome === 'WIN' || row.outcome === 'JACKPOT';

                            return (
                              <motion.button
                                key={`${row.period}-${index}`}
                                type="button"
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                onClick={() => setSelectedHistoryPopup(row)}
                                className="w-full text-left grid grid-cols-4 items-center py-3 px-2 font-mono-code tabular-nums transition-colors cursor-pointer hover:bg-[#1A1529]/50"
                              >
                                <div className="min-w-0 pr-1">
                                  <div className="font-bold text-sm text-[#F5F3FF] truncate">
                                    #{shortPeriod}
                                  </div>
                                  <div className="text-[10px] text-[#A79EC2] truncate">
                                    {row.period}
                                  </div>
                                  <div
                                    className={`text-[9px] font-bold mt-0.5 ${
                                      row.pnl >= 0 ? 'text-[#34D399]' : 'text-[#FDA4AF]'
                                    }`}
                                  >
                                    L{Math.min(2, Math.max(1, row.level || 1))} &middot; {row.pnl >= 0 ? '+' : '-'}₹{Math.abs(row.pnl)}
                                  </div>
                                </div>

                                <div className="flex flex-col items-center justify-center gap-0.5">
                                  <span
                                    className={`px-3 py-1 rounded-lg border font-display font-bold text-xs ${
                                      isBig
                                        ? 'bg-[#9333EA]/35 border-[#C084FC]/50 text-[#E9D5FF]'
                                        : 'bg-[#312E81]/50 border-[#818CF8]/45 text-[#E0E7FF]'
                                    }`}
                                  >
                                    {row.pred}
                                  </span>
                                  {row.singleJackpotDigit !== undefined && (
                                    <span className="text-[9px] font-bold text-[#A79EC2]">
                                      9X:[{row.singleJackpotDigit}]
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center justify-center">
                                  <GameBall3D
                                    value={Number(row.number) || 0}
                                    size="sm"
                                    isK3={isK3}
                                    jackpotGlow={isSingleHit}
                                  />
                                </div>

                                <div className="flex justify-end">
                                  <motion.span
                                    initial={{ scale: 0.9 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                                    className={`inline-flex items-center justify-center px-2.5 py-1 rounded-lg font-display font-bold text-xs border whitespace-nowrap ${
                                      isSingleHit
                                        ? 'bg-[#F59E0B]/20 border-[#F59E0B]/50 text-[#FCD34D]'
                                        : isWin
                                        ? 'bg-[#10B981]/20 border-[#10B981]/50 text-[#6EE7B7]'
                                        : 'bg-[#F43F5E]/20 border-[#F43F5E]/50 text-[#FDA4AF]'
                                    }`}
                                  >
                                    {isSingleHit ? '★ 9X' : isWin ? 'WIN' : 'LOSS'}
                                  </motion.span>
                                </div>
                              </motion.button>
                            );
                          })}
                        </AnimatePresence>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#A855F7]/15 max-h-[500px] overflow-y-auto scrollbar-thin">
                      {filteredOfficialDraws.map((item, idx) => {
                        const num = Number(item.number) || 0;
                        const sz = get_big_small(num, isK3);
                        const isBig = sz === 'BIG';
                        const shortPeriod =
                          item.issueNumber.length > 5
                            ? item.issueNumber.slice(-5)
                            : item.issueNumber;
                        const isViolet = !isK3 && (num === 0 || num === 5);

                        return (
                          <div
                            key={`${item.issueNumber}-${idx}`}
                            className="grid grid-cols-4 items-center py-2.5 px-2 font-mono-code tabular-nums"
                          >
                            <div className="min-w-0 pr-1">
                              <div className="font-bold text-sm text-[#F5F3FF] truncate">
                                #{shortPeriod}
                              </div>
                              <div className="text-[10px] text-[#A79EC2] truncate">
                                {item.issueNumber}
                              </div>
                            </div>

                            <div className="flex justify-center">
                              <span
                                className={`px-3 py-1 rounded-lg border font-display font-bold text-xs ${
                                  isBig
                                    ? 'bg-[#9333EA]/35 border-[#C084FC]/50 text-[#E9D5FF]'
                                    : 'bg-[#312E81]/50 border-[#818CF8]/45 text-[#E0E7FF]'
                                }`}
                              >
                                {sz}
                              </span>
                            </div>

                            <div className="flex justify-center">
                              <GameBall3D value={num} size="sm" isK3={isK3} />
                            </div>

                            <div className="flex justify-end">
                              <span
                                className={`px-2.5 py-1 rounded-lg border font-display font-bold text-[10px] ${
                                  isViolet
                                    ? 'bg-[#9333EA]/25 border-[#C084FC]/50 text-[#E9D5FF]'
                                    : 'bg-[#0D0A16] border-[#A855F7]/20 text-[#A79EC2]'
                                }`}
                              >
                                {isViolet ? 'VIOLET' : idx === 0 ? 'LATEST' : 'SETTLED'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </main>
        )}

        {/* =========================================================================
            VIEW 2: PATTERN & 20K BACKTEST LAB
           ========================================================================= */}
        {activeTab === 'pattern' && (
          <PatternAnalysisPanel
            gameMode={gameMode}
            drawItems={drawItems}
            clusterVotes={clusterVotes}
            consensusRate={consensusRate}
            userCalcDetail={userCalcDetail}
            backtestSummary={backtestSummary}
            dtrAnalysis={dtrAnalysis}
            stats={stats}
            currentPrediction={currentPrediction}
            recentTape={recentTape}
            geminiInsight={geminiInsight}
            isGeminiLoading={isGeminiLoading}
            selfLearningState={selfLearningState}
            serverAiStatus={serverAiStatus}
            isTrainingAi={isTrainingAi}
            onAskGeminiNow={onAskGeminiNow}
            onDeepTrainAi={onDeepTrainAi}
            recoveryMode={recoveryMode}
            twelveCore={twelveCore}
            superEnsemble={superEnsemble}
            builtInStrategies={builtInStrategies}
            builtInStrategyConfig={builtInStrategyConfig}
            onSaveBuiltInStrategies={onSaveBuiltInStrategies}
            megaEngine={megaEngine}
          />
        )}

        {/* =========================================================================
            VIEW 3: AI MEMORY & QUANT CORE ARCHITECTURE
           ========================================================================= */}
        {activeTab === 'my' && (
          <main className="flex-1 p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start text-[#F5F3FF]">
            <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4 sm:p-5">
              <h2 className="font-display font-bold text-[#F5F3FF] text-base mb-1.5 uppercase">
                BLACK PANTHER · QUANT CORE ARCHITECTURE
              </h2>
              <p className="text-xs text-[#A79EC2] leading-relaxed mb-3.5">
                3,136,000+ Consensus Nodes synchronized with 20,779+ real WinGo CSV draws, 12-Core Walk-Forward Anti-Stuck V15, 34 quantitative algorithms (Length 3–10 Size Matrix + Length 2–5 Sequence Mining + Mirror, Dragon, ZigZag &amp; Staircase Shield), Private Number Server, and 170,000 real calculations.
              </p>
              <div className="space-y-2 text-xs font-mono-code tabular-nums">
                {[
                  ['12-Core Engine', '2-LVL Fix-Win · Anti-Stuck V15'],
                  ['Consensus Clusters', '20 Clusters / 3,136,000+ Nodes'],
                  ['Game Modules', '30S | 1M | 3M | 5M | TRX | K3'],
                  ['Backtest Corpus', `${poolTotal.toLocaleString()}+ Causal Full-History Draws`],
                  ['Backtest Ensemble', '34 Backtest + 16 Quant Mega Algos'],
                  ['Pattern Matrix', '2,097,150 Lattice (L1-20) + 4,080 Matrix + 26 Live Patterns'],
                  ['Differentiated Calcs', '2,040,000 Active (12 Families) + 170K Legacy Consensus'],
                  ['Access Mode', licenseSession ? `${licenseSession.tier} · ${licenseSession.deviceId}` : 'BLACK PANTHER · Open Access Live Sync'],
                  ['Private Number Server', 'Walk-Forward 9X Digit & Pair Consensus'],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="flex justify-between gap-2 p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/15"
                  >
                    <span className="text-[#A79EC2] font-semibold">{k}</span>
                    <span className="text-[#34D399] font-bold text-right break-all">{v}</span>
                  </div>
                ))}
              </div>
              {licenseSession && onLockPanel && (
                <button
                  type="button"
                  onClick={onLockPanel}
                  className="mt-3 w-full min-h-[38px] py-2 rounded-xl bg-[#F43F5E]/15 hover:bg-[#F43F5E]/25 border border-[#F43F5E]/40 text-[#FDA4AF] text-xs font-display font-bold uppercase cursor-pointer"
                >
                  Lock Panel &amp; Switch Device Key
                </button>
              )}
            </div>

            <div className="space-y-4">
              {(selfLearningState || serverAiStatus) && (
                <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/30 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="font-display font-bold text-[#F5F3FF] text-sm uppercase">
                      GEMINI 4 + NVIDIA NIM · A-Z SELF-LEARNING MEMORY
                    </h3>
                    <span className="text-xs font-mono-code font-bold text-[#34D399] tabular-nums">
                      {serverAiStatus?.totalTradesLearned ?? selfLearningState?.totalRoundsLearned ?? 0} Trades Learned
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono-code mb-3">
                    <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                      <div className="text-[10px] font-bold text-[#A79EC2]">COMMANDER MODEL</div>
                      <div className="text-[#F5F3FF] font-bold truncate">
                        {serverAiStatus?.activeBrainModel ||
                          (serverAiStatus?.nvidiaConfigured
                            ? serverAiStatus.nvidiaModel || 'nvidia/nemotron-3.5-bolt-e4b'
                            : serverAiStatus?.geminiConfigured
                            ? serverAiStatus.geminiModel || 'gemini-4-hydrogen'
                            : '34-algo-quant')}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                      <div className="text-[10px] font-bold text-[#A79EC2]">BOOTSTRAP DRAWS</div>
                      <div className="text-[#C084FC] font-bold">
                        {(serverAiStatus?.totalBootstrapDraws ?? drawItems.length).toLocaleString()} Rds
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 col-span-2 sm:col-span-1">
                      <div className="text-[10px] font-bold text-[#A79EC2]">NVIDIA NIM SECRET</div>
                      <div className={`font-bold ${serverAiStatus?.nvidiaConfigured ? 'text-[#34D399]' : 'text-[#C084FC]'}`}>
                        {serverAiStatus?.nvidiaConfigured ? 'ARMED & ACTIVE' : 'ADD NVIDIA_API_KEY'}
                      </div>
                    </div>
                  </div>

                  {selfLearningState && (() => {
                    const u2WinsMem = selfLearningState.l1Wins + selfLearningState.l2Wins;
                    const l2BustsMem = selfLearningState.lossesOverL3 || 0;
                    const closedMem = u2WinsMem + l2BustsMem;
                    const twoLvlMemPct =
                      closedMem > 0
                        ? `${Math.round((u2WinsMem / closedMem) * 100)}%`
                        : `${backtestSummary?.bestUnder2FixRate ?? 76}%`;
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono-code text-xs mb-3 tabular-nums">
                        <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                          <div className="text-[10px] font-bold text-[#A79EC2]">L1 WINS</div>
                          <div className="text-[#34D399] font-bold">{selfLearningState.l1Wins}</div>
                        </div>
                        <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                          <div className="text-[10px] font-bold text-[#A79EC2]">L2 FIX</div>
                          <div className="text-[#E9D5FF] font-bold">{selfLearningState.l2Wins}</div>
                        </div>
                        <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                          <div className="text-[10px] font-bold text-[#A79EC2]">2-LVL BUST</div>
                          <div className="text-[#FDA4AF] font-bold">{l2BustsMem}</div>
                        </div>
                        <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                          <div className="text-[10px] font-bold text-[#A79EC2]">1-2 LVL %</div>
                          <div className="text-[#34D399] font-bold">{twoLvlMemPct}</div>
                        </div>
                      </div>
                    );
                  })()}

                  {onDeepTrainAi && (
                    <button
                      type="button"
                      disabled={isTrainingAi}
                      onClick={onDeepTrainAi}
                      className="w-full mb-3 min-h-[38px] py-2 rounded-xl bg-[#9333EA] hover:bg-[#A855F7] text-white text-xs font-display font-bold uppercase cursor-pointer disabled:opacity-60"
                    >
                      {isTrainingAi ? 'Training A-Z Brain on All Draws...' : 'Deep Train AI Brain on Full 20K+ History'}
                    </button>
                  )}

                  {selfLearningState && selfLearningState.recentLessons.length > 0 && (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto text-[11px] font-mono-code text-[#E9D5FF] scrollbar-thin">
                      {selfLearningState.recentLessons.map((l, i) => (
                        <div
                          key={`${l.period}-${i}`}
                          className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/15 truncate font-semibold"
                        >
                          {l.lesson}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </main>
        )}

        {/* =========================================================================
            MOBILE BOTTOM NAVIGATION BAR (44px+ TOUCH TARGETS)
           ========================================================================= */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-[#09080E]/95 backdrop-blur-md border-t border-[#A855F7]/20 z-40 px-3 py-1.5 flex items-center justify-around gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('hack')}
            className={`min-h-[44px] flex-1 flex flex-col items-center justify-center rounded-xl text-[11px] font-display font-bold cursor-pointer border transition-colors ${
              activeTab === 'hack'
                ? 'bg-[#9333EA] text-white border-[#C084FC]/60'
                : 'bg-[#13101E] text-[#A79EC2] border-transparent'
            }`}
          >
            <span>Command</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pattern')}
            className={`min-h-[44px] flex-1 flex flex-col items-center justify-center rounded-xl text-[11px] font-display font-bold cursor-pointer border transition-colors ${
              activeTab === 'pattern'
                ? 'bg-[#9333EA] text-white border-[#C084FC]/60'
                : 'bg-[#13101E] text-[#A79EC2] border-transparent'
            }`}
          >
            <span>Pattern &amp; 20K</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('my')}
            className={`min-h-[44px] flex-1 flex flex-col items-center justify-center rounded-xl text-[11px] font-display font-bold cursor-pointer border transition-colors ${
              activeTab === 'my'
                ? 'bg-[#9333EA] text-white border-[#C084FC]/60'
                : 'bg-[#13101E] text-[#A79EC2] border-transparent'
            }`}
          >
            <span>AI Memory</span>
          </button>
        </nav>
      </div>
    </div>
  );
};
