import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { WinGoMode } from '../services/lotteryService';
import { GeminiLiveInsight, ServerAiStatus } from '../services/aiService';
import { PredictorTrendPatternResult } from '../logic/jujutsuEngine';
import { TwelveCoreAnalysis } from '../logic/twelveCoreEngine';
import { formatRemainingTime, LicenseSession } from '../services/licenseService';
import { BrandLogo } from './BrandLogo';

interface SidebarControlRailProps {
  activeTab: 'hack' | 'pattern' | 'my';
  onSelectTab: (tab: 'hack' | 'pattern' | 'my') => void;
  gameMode: WinGoMode;
  availableModes: WinGoMode[];
  formatModeTitle: (m: WinGoMode) => string;
  onSwitchMode: (mode: WinGoMode) => void;
  isApiLive: boolean;
  currentPeriod: string;
  remainingSeconds: number;
  roundProgressPct: number;
  formatTimer: (sec: number) => string;
  currentLevel: number;
  sessionWins: number;
  sessionBestStreak: number;
  trendPattern?: PredictorTrendPatternResult;
  conservativeMode?: boolean;
  recoveryMode: boolean;
  onToggleRecoveryMode?: () => void;
  signalMode: 'UNLIMITED' | 'SURESHOT_FILTER';
  onToggleSignalMode: () => void;
  serverAiStatus: ServerAiStatus | null;
  geminiInsight: GeminiLiveInsight | null;
  isGeminiLoading: boolean;
  isTrainingAi: boolean;
  onAskGeminiNow?: () => void;
  onDeepTrainAi?: () => void;
  datasetCount: number;
  isMutedState: boolean;
  isVoiceOn: boolean;
  onToggleMute: () => void;
  onToggleVoice: () => void;
  onOpenModeSelect?: () => void;
  twelveCore?: TwelveCoreAnalysis;
  licenseSession?: LicenseSession | null;
  onLockPanel?: () => void;
  isDrawer?: boolean;
  onCloseDrawer?: () => void;
}

export const SidebarControlRail: React.FC<SidebarControlRailProps> = ({
  activeTab,
  onSelectTab,
  gameMode,
  availableModes,
  formatModeTitle,
  onSwitchMode,
  isApiLive,
  currentPeriod,
  remainingSeconds,
  roundProgressPct,
  formatTimer,
  currentLevel,
  sessionWins,
  sessionBestStreak,
  trendPattern,
  conservativeMode = false,
  recoveryMode,
  onToggleRecoveryMode,
  signalMode,
  onToggleSignalMode,
  serverAiStatus,
  geminiInsight,
  isGeminiLoading,
  isTrainingAi,
  onAskGeminiNow,
  onDeepTrainAi,
  datasetCount,
  isMutedState,
  isVoiceOn,
  onToggleMute,
  onToggleVoice,
  onOpenModeSelect,
  twelveCore,
  licenseSession = null,
  onLockPanel,
  isDrawer = false,
  onCloseDrawer,
}) => {
  const getSessionExpiryMs = (sess: LicenseSession | null): number | null => {
    if (!sess) return null;
    const raw =
      typeof sess.expiresAt === 'number'
        ? sess.expiresAt
        : (sess as unknown as { expiresAtMs?: number }).expiresAtMs;
    return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
  };

  const [showModeList, setShowModeList] = useState(false);
  const [remainingText, setRemainingText] = useState(() => {
    const exp = getSessionExpiryMs(licenseSession);
    return exp !== null ? formatRemainingTime(exp) : 'OPEN ACCESS';
  });

  useEffect(() => {
    const exp = getSessionExpiryMs(licenseSession);
    if (exp === null) {
      setRemainingText(licenseSession ? licenseSession.duration || 'ACTIVE' : 'OPEN ACCESS');
      return;
    }
    setRemainingText(formatRemainingTime(exp));
    const timer = setInterval(() => {
      setRemainingText(formatRemainingTime(exp));
    }, 1000);
    return () => clearInterval(timer);
  }, [licenseSession]);

  const nvidiaConfigured = Boolean(serverAiStatus?.nvidiaConfigured);
  const nvidiaAttempts = serverAiStatus?.nvidiaCallsAttempted ?? 0;
  const nvidiaSucceeded = serverAiStatus?.nvidiaCallsSucceeded ?? 0;
  const nvidiaTokens = serverAiStatus?.nvidiaTokensUsed ?? 0;
  const nvidiaError = serverAiStatus?.nvidiaLastError;

  const geminiConfigured = Boolean(serverAiStatus?.geminiConfigured);
  const geminiAttempts = serverAiStatus?.geminiCallsAttempted ?? 0;
  const geminiSucceeded = serverAiStatus?.geminiCallsSucceeded ?? 0;
  const geminiError = serverAiStatus?.geminiLastError;

  const gpt61Configured = Boolean(serverAiStatus?.gpt61Configured);
  const gpt61Succeeded = serverAiStatus?.gpt61CallsSucceeded ?? 0;
  const gpt61Error = serverAiStatus?.gpt61LastError;

  const isNvidiaVerifiedLive =
    geminiInsight?.provider === 'NVIDIA_NIM' ||
    (nvidiaConfigured && nvidiaSucceeded > 0 && !nvidiaError);
  const isGeminiVerifiedLive =
    (geminiInsight?.provider === 'GEMINI' && geminiInsight.ok) ||
    (geminiConfigured && geminiSucceeded > 0 && !geminiError);
  const isGpt61VerifiedLive =
    geminiInsight?.provider === 'XINGCHI_GPT61_SOL' ||
    (gpt61Configured && gpt61Succeeded > 0 && !gpt61Error);

  const aiStatusText = isGeminiLoading
    ? 'AI SYNCING...'
    : isNvidiaVerifiedLive
    ? `NVIDIA LIVE${
        geminiInsight?.latencyMs
          ? ` · ${geminiInsight.latencyMs}ms`
          : serverAiStatus?.nvidiaLastLatencyMs
          ? ` · ${serverAiStatus.nvidiaLastLatencyMs}ms`
          : ''
      }`
    : isGeminiVerifiedLive
    ? `GEMINI 4${
        geminiInsight?.latencyMs
          ? ` · ${geminiInsight.latencyMs}ms`
          : serverAiStatus?.geminiLastLatencyMs
          ? ` · ${serverAiStatus.geminiLastLatencyMs}ms`
          : ''
      }`
    : nvidiaConfigured && !nvidiaError
    ? 'NVIDIA ARMED'
    : geminiConfigured
    ? 'GEMINI 4 READY'
    : isGpt61VerifiedLive
    ? 'GPT-6.1 LIVE'
    : '34-ALGO CORE';

  const activeCallsLabel = nvidiaConfigured ? 'NVIDIA CALLS' : 'GEMINI CALLS';
  const activeCallsText = nvidiaConfigured
    ? `${nvidiaSucceeded}/${nvidiaAttempts} OK`
    : `${geminiSucceeded}/${geminiAttempts} OK`;
  const activeRightLabel = nvidiaConfigured ? 'TOKENS' : 'ENGINE';
  const activeRightValue = nvidiaConfigured
    ? nvidiaTokens > 0
      ? `${nvidiaTokens.toLocaleString()} tok`
      : 'NIM READY'
    : geminiConfigured
    ? 'GEMINI-4'
    : '34-ALGO CORE';

  const bootstrapCount = serverAiStatus?.totalBootstrapDraws || datasetCount;
  const tradesLearned = serverAiStatus?.totalTradesLearned ?? 0;

  return (
    <div className="flex flex-col gap-3 text-[#F5F3FF]">
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#A855F7]/20">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo
            alt="BLACK PANTHER"
            className="w-9 h-9 rounded-xl border border-[#C084FC]/40 shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display font-extrabold text-sm tracking-tight text-[#F5F3FF] truncate">
              BLACK PANTHER
            </div>
            <div className="text-[10px] font-mono-code text-[#A79EC2] whitespace-nowrap">
              <span className={isApiLive ? 'text-[#34D399]' : 'text-[#C084FC]'}>
                {isApiLive ? 'LIVE SYNC' : 'BUFFER'}
              </span>
              {' · '}
              <span>{String(gameMode).startsWith('K3') ? 'K3 DUAL-MARKET' : '11 STRATEGIES'}</span>
            </div>
          </div>
        </div>
        {isDrawer && onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close sidebar drawer"
            className="w-8 h-8 rounded-lg bg-[#1A1529] border border-[#A855F7]/30 text-[#F5F3FF] font-bold text-sm flex items-center justify-center cursor-pointer"
          >
            &times;
          </button>
        )}
      </div>

      {/* Single Focused Workspace Navigation */}
      <nav aria-label={isDrawer ? 'Mobile workspace sections' : 'Primary workspace sections'} className="space-y-1">
        <div className="text-[10px] font-mono-code uppercase tracking-wider text-[#9C92B8] px-1 mb-1.5">
          Workspace
        </div>
        <button
          type="button"
          data-testid={isDrawer ? 'drawer-tab-command' : 'tab-command-desk'}
          onClick={() => {
            onSelectTab('hack');
            onCloseDrawer?.();
          }}
          className="relative w-full text-left px-3 py-2.5 rounded-xl font-display font-semibold text-xs flex items-center justify-between text-white cursor-pointer whitespace-nowrap"
        >
          <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#7E22CE] via-[#9333EA] to-[#6D28D9] border border-[#C084FC]/50 shadow-[0_8px_24px_-10px_rgba(147,51,234,0.75)]" />
          <span className="relative z-10">
            {String(gameMode).startsWith('K3') ? 'K3 Dual-Market Desk' : '11-Strategy Desk'}
          </span>
          <span className="relative z-10 font-mono-code text-[10px] opacity-85">ON</span>
        </button>
      </nav>

      {/* Active Stream Switcher */}
      <div className="relative">
        <div className="text-[10px] font-mono-code uppercase tracking-wider text-[#A79EC2] px-1 mb-1">
          Active Module
        </div>
        <button
          type="button"
          data-testid={isDrawer ? 'drawer-mode-switcher-btn' : 'mode-switcher-btn'}
          onClick={() => setShowModeList(!showModeList)}
          className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-[#1A1529] hover:bg-[#231C36] border border-[#A855F7]/30 font-mono-code text-xs font-semibold text-[#F5F3FF] flex items-center justify-between cursor-pointer whitespace-nowrap"
        >
          <span>{formatModeTitle(gameMode)}</span>
          <span className="text-[10px] text-[#C084FC]">{showModeList ? '▲' : '▼'}</span>
        </button>

        {showModeList && (
          <div className="mt-1.5 bg-[#13101E] border border-[#A855F7]/30 rounded-xl p-1 space-y-1">
            {availableModes.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  onSwitchMode(m);
                  setShowModeList(false);
                  onCloseDrawer?.();
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono-code font-semibold cursor-pointer ${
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

      {/* Round & 12-Core Telemetry */}
      <section className="rounded-xl bg-[#13101E] border border-[#A855F7]/20 p-3 space-y-2 font-mono-code text-[11px] tabular-nums">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase text-[#A79EC2]">Round Timer</span>
          <span className="text-[#E9D5FF] font-bold">{formatTimer(remainingSeconds)}</span>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#A79EC2]">Period</span>
          <span className="font-bold text-[#F5F3FF]">#{currentPeriod?.slice(-6) || '------'}</span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#09080E] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#7E22CE] to-[#C084FC] transition-[width] duration-300"
            style={{ width: `${roundProgressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-0.5 text-[10px]">
          <div className="p-2 rounded-lg bg-[#0D0A16] border border-[#A855F7]/15">
            <div className="text-[#A79EC2] text-[9px]">WINS</div>
            <div className="font-bold text-[#34D399]">
              {sessionWins} <span className="text-[#A79EC2] font-normal">· S{sessionBestStreak}</span>
            </div>
          </div>
          <div className="p-2 rounded-lg bg-[#0D0A16] border border-[#A855F7]/15">
            <div className="text-[#A79EC2] text-[9px]">PATTERN</div>
            <div className="font-bold text-[#F5F3FF] truncate">
              {trendPattern?.pattern || 'LIVE'}
            </div>
          </div>
        </div>

        {conservativeMode && (
          <div className="px-2.5 py-1 rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/40 text-[10px] font-semibold text-[#FCD34D]">
            CONSERVATIVE SHIELD ARMED
          </div>
        )}
      </section>

      {/* Pure Engine Badge */}
      <section className="rounded-xl bg-[#13101E] border border-[#10B981]/25 p-3 space-y-1.5 font-mono-code text-[10px]">
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-display font-bold text-xs uppercase text-[#F5F3FF]">
            Engine Mode
          </span>
          <span className="text-[#34D399] font-bold whitespace-nowrap">
            {String(gameMode).startsWith('K3') ? 'K3 ONLY' : '11 ONLY'}
          </span>
        </div>
        <p className="text-[10px] text-[#A79EC2] leading-snug">
          {String(gameMode).startsWith('K3')
            ? 'Dedicated K3 3-Dice Engine competing BIG/SMALL (3–10 / 11–18) vs EVEN/ODD causally.'
            : 'Powered exclusively by 11 Built-In Strategies with Vita Stream & Streak, 2-LVL Fix Lock, Dragon Snap Sniper, Mirror Motif EB & Entry Gate.'}
        </p>
      </section>

      {/* Audio + Website Return Footer */}
      <div className="space-y-1.5 font-mono-code text-[10px]">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[30px] px-2 py-1 rounded-lg bg-[#13101E] hover:bg-[#1A1529] border border-[#A855F7]/20 text-[#A79EC2] hover:text-[#F5F3FF] cursor-pointer"
          >
            {isMutedState ? 'SFX OFF' : 'SFX ON'}
          </button>
          <button
            type="button"
            onClick={onToggleVoice}
            className="min-h-[30px] px-2 py-1 rounded-lg bg-[#13101E] hover:bg-[#1A1529] border border-[#A855F7]/20 text-[#A79EC2] hover:text-[#F5F3FF] cursor-pointer"
          >
            {isVoiceOn ? 'VOICE ON' : 'VOICE OFF'}
          </button>
        </div>

        <div className="p-2.5 rounded-xl bg-[#13101E] border border-[#A855F7]/20 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[#A79EC2] truncate">
              {licenseSession
                ? licenseSession.keyId === 'MASTER-KEY'
                  ? 'MASTER · UNLIMITED'
                  : `${licenseSession.tier} · ${remainingText}`
                : 'BLACK PANTHER HUB'}
            </span>
            {onOpenModeSelect && (
              <button
                type="button"
                onClick={() => {
                  onOpenModeSelect();
                  onCloseDrawer?.();
                }}
                className="px-2.5 py-1 rounded-lg bg-[#1A1529] hover:bg-[#231C36] border border-[#A855F7]/35 font-semibold text-[10px] text-[#E9D5FF] cursor-pointer shrink-0 whitespace-nowrap"
              >
                Modes
              </button>
            )}
          </div>
          {licenseSession && onLockPanel && (
            <div className="flex items-center justify-between gap-1.5 text-[9px] text-[#A79EC2]">
              <span className="truncate">
                {licenseSession.keyId === 'MASTER-KEY' ? 'Master Key Active' : `ID: ${licenseSession.deviceId}`}
              </span>
              <button
                type="button"
                data-testid={isDrawer ? 'drawer-lock-key-btn' : 'sidebar-lock-key-btn'}
                onClick={() => {
                  onCloseDrawer?.();
                  onLockPanel();
                }}
                className="px-2 py-0.5 rounded bg-[#F43F5E]/20 border border-[#F43F5E]/40 text-[#FDA4AF] cursor-pointer shrink-0"
              >
                Lock Panel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
