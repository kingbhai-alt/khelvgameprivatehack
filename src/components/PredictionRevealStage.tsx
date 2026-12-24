import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BacktestSummary } from '../logic/backtestEngine';
import { PredictorTrendPatternResult } from '../logic/jujutsuEngine';
import { PrivateNumberServerSignal } from '../logic/privateNumberServer';
import { QuantumSuperEnsembleResult } from '../logic/quantumSuperEnsemble';
import { AdaptivePatternSignal } from '../logic/adaptivePatternSync';
import { BuiltInStrategiesAnalysis } from '../logic/builtInStrategiesEngine';
import { GameBall3D } from './GameBall3D';

interface PredictionRevealStageProps {
  period: string;
  prediction: 'BIG' | 'SMALL' | '---';
  singleDigit: number;
  numPair: [number, number];
  confidence: number;
  currentLevel: number;
  isK3: boolean;
  isTrx: boolean;
  rule?: string;
  backtestSummary?: BacktestSummary;
  decodeKey: string;
  isDecodingOverlayActive?: boolean;
  baseStake?: number;
  recoveryMode?: boolean;
  trendPattern?: PredictorTrendPatternResult;
  conservativeMode?: boolean;
  showDetailedTelemetry?: boolean;
  activeAiModelLabel?: string;
  privateNumberServer?: PrivateNumberServerSignal | null;
  superEnsemble?: QuantumSuperEnsembleResult;
  adaptivePattern?: AdaptivePatternSignal | null;
  builtInStrategies?: BuiltInStrategiesAnalysis;
}

export const PredictionRevealStage: React.FC<PredictionRevealStageProps> = ({
  period,
  prediction,
  singleDigit,
  numPair,
  confidence,
  currentLevel,
  isK3,
  isTrx,
  rule,
  backtestSummary,
  baseStake = 100,
  recoveryMode = false,
  trendPattern,
  conservativeMode = false,
  showDetailedTelemetry = true,
  privateNumberServer = null,
  superEnsemble,
  adaptivePattern = null,
  builtInStrategies,
}) => {
  const isWaitingSync = prediction === '---';
  const displayLevel = currentLevel >= 2 ? 2 : 1;
  const mult = displayLevel === 2 ? 2.1 : 1.0;
  const recommendedStake = Math.round(baseStake * mult);
  const hw = backtestSummary?.highWinVerification;
  const isBig = prediction === 'BIG';
  const isCaution = Boolean(adaptivePattern?.shouldAdviseWait || conservativeMode);
  const isHighWinBestPick = Boolean(
    builtInStrategies &&
      builtInStrategies.alignedCount >= 4 &&
      builtInStrategies.consensusSize === prediction
  );

  return (
    <motion.div
      data-testid="prediction-hero-card"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={`relative rounded-3xl border p-4 sm:p-5 overflow-hidden text-[#F5F3FF] shadow-[0_20px_60px_-24px_rgba(0,0,0,0.85)] ${
        isWaitingSync
          ? 'bg-[#100D1B] border-[#A855F7]/25'
          : isBig
          ? 'bg-gradient-to-br from-[#1C1030] via-[#130E22] to-[#0D0A16] border-[#C084FC]/40 shadow-[0_0_30px_rgba(168,85,247,0.2)]'
          : 'bg-gradient-to-br from-[#121636] via-[#110F24] to-[#0D0A16] border-[#818CF8]/40 shadow-[0_0_30px_rgba(99,102,241,0.2)]'
      }`}
    >
      {/* Subtle Ambient Corner Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-16 -right-16 w-52 h-52 rounded-full blur-[70px] opacity-40 transition-colors duration-500 ${
          isBig ? 'bg-[#A855F7]' : 'bg-[#6366F1]'
        }`}
      />

      {/* Top Row: Period + Level + Best Pick / High-Win Status */}
      <div className="relative z-10 flex items-center justify-between gap-2 pb-3 mb-3.5 border-b border-white/[0.07]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isWaitingSync
                ? 'bg-[#A855F7] animate-pulse'
                : isCaution
                ? 'bg-[#F59E0B] shadow-[0_0_10px_#F59E0B]'
                : 'bg-[#34D399] shadow-[0_0_10px_#34D399] animate-pulse'
            }`}
          />
          <span className="font-mono-code text-xs font-bold text-[#E9D5FF] tabular-nums truncate">
            {period ? `#${period.slice(-5)}` : 'SYNCING'}
          </span>
          {isHighWinBestPick ? (
            <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-[#10B981]/30 to-[#06B6D4]/30 border border-[#34D399]/60 font-mono-code text-[10px] font-extrabold text-[#6EE7B7] tracking-wider uppercase whitespace-nowrap shadow-[0_0_10px_rgba(16,185,129,0.3)]">
              ★ BEST PICK HIGH WIN ({builtInStrategies?.alignedCount}/6)
            </span>
          ) : adaptivePattern ? (
            <span
              className={`font-mono-code text-[10px] font-bold uppercase tracking-wider truncate ${
                isCaution ? 'text-[#FCD34D]' : 'text-[#C084FC]'
              }`}
            >
              &middot; {adaptivePattern.patternLabel}
            </span>
          ) : null}
        </div>

        <span
          className={`px-2.5 py-0.5 rounded-lg font-mono-code text-[10px] font-bold border whitespace-nowrap shrink-0 ${
            displayLevel === 2
              ? 'bg-[#9333EA]/30 border-[#C084FC]/55 text-[#F3E8FF] shadow-[0_0_8px_rgba(168,85,247,0.3)]'
              : 'bg-[#10B981]/20 border-[#10B981]/50 text-[#6EE7B7] shadow-[0_0_8px_rgba(16,185,129,0.25)]'
          }`}
        >
          {displayLevel === 2 ? 'L2 FIX-WIN' : 'LEVEL 1'}
        </span>
      </div>

      {/* Main Signal Stage */}
      {isWaitingSync ? (
        <div
          data-testid="prediction-decoding-stage"
          className="relative z-10 rounded-2xl bg-[#09080E]/60 border border-[#A855F7]/20 py-10 px-4 text-center space-y-2"
        >
          <div className="font-display text-lg font-bold tracking-wider text-[#E9D5FF] animate-pulse">
            SYNCING LIVE DRAW...
          </div>
          <div className="text-[11px] font-mono-code text-[#A79EC2]">
            Calibrating adaptive pattern engine
          </div>
        </div>
      ) : (
        <div data-testid="prediction-revealed-stage" className="relative z-10 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {/* BIG / SMALL Call */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${period}-${prediction}`}
                initial={{ opacity: 0, scale: 0.94, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className={`rounded-2xl border p-3.5 text-center flex flex-col justify-between min-h-[126px] ${
                  isBig
                    ? 'bg-gradient-to-br from-[#9333EA]/35 via-[#581C87]/25 to-[#0D0A16]/80 border-[#C084FC]/50'
                    : 'bg-gradient-to-br from-[#4338CA]/35 via-[#1E1B4B]/25 to-[#0D0A16]/80 border-[#818CF8]/50'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono-code text-[#E9D5FF]/85">
                  <span>{isK3 ? 'K3' : isTrx ? 'TRX' : 'CALL'}</span>
                  <span className="tabular-nums opacity-80">
                    {isK3 ? (isBig ? '11–18' : '3–10') : isBig ? '5–9' : '0–4'}
                  </span>
                </div>

                <div
                  data-testid="prediction-size-value"
                  className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight my-1 text-white drop-shadow-[0_4px_18px_rgba(168,85,247,0.45)]"
                >
                  {prediction}
                </div>

                <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono-code text-[#E9D5FF] tabular-nums">
                  <span className="opacity-75">Pair</span>
                  <GameBall3D value={numPair[0]} size="xs" isK3={isK3} />
                  <GameBall3D value={numPair[1]} size="xs" isK3={isK3} />
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Single Jackpot 9X Digit */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${period}-${singleDigit}`}
                initial={{ opacity: 0, scale: 0.94, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28, delay: 0.04 }}
                className="rounded-2xl bg-[#09080E]/75 border border-[#A855F7]/25 p-3.5 text-center flex flex-col justify-between min-h-[126px]"
              >
                <div className="flex items-center justify-between text-[10px] font-mono-code">
                  <span className="text-[#C084FC] font-bold">9X DIGIT</span>
                  <span className="text-[#34D399] font-bold tabular-nums">
                    ₹{recommendedStake}
                  </span>
                </div>

                <div
                  data-testid="prediction-single-digit"
                  className="flex items-center justify-center gap-2 my-0.5"
                >
                  <GameBall3D value={singleDigit} size="xl" isK3={isK3} jackpotGlow />
                  <span className="font-mono-code text-xl sm:text-2xl font-extrabold text-[#F5F3FF] tabular-nums">
                    {singleDigit}
                  </span>
                </div>

                <div className="text-[10px] font-mono-code text-[#A79EC2] tabular-nums">
                  {adaptivePattern
                    ? `Agree ${adaptivePattern.agreementPct}%`
                    : `Conf ${confidence}%`}
                  {recoveryMode ? ' · REC' : ''}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Honest Caution / Wait Strip when Market is Choppy or After 2+ Losses */}
          <AnimatePresence>
            {isCaution && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="px-3 py-2 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/35 text-[11px] font-mono-code text-[#FCD34D] flex items-center justify-between gap-2">
                  <span>
                    {conservativeMode
                      ? 'Shield Active: Market choppy — skip or bet minimum'
                      : 'Choppy Pattern: Low edge — wait 1–2 rounds advised'}
                  </span>
                  <span className="font-bold shrink-0">WAIT</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Compact Footer Strip on Command Desk (zero noise) */}
          {!showDetailedTelemetry && (
            <div className="pt-1 flex items-center justify-between gap-2 text-[10px] font-mono-code text-[#A79EC2] tabular-nums">
              <span className="truncate">
                {adaptivePattern
                  ? `Driver: ${adaptivePattern.dominantDriver.replace(/_/g, ' ')}`
                  : trendPattern?.pattern || 'LIVE ADAPTIVE'}
              </span>
              <span className="font-bold text-[#34D399] shrink-0">
                1-2 LVL {backtestSummary?.bestUnder2FixRate ?? '--'}%
              </span>
            </div>
          )}

          {/* Full Diagnostic Telemetry — ONLY shown inside Pattern & 20K Lab tab */}
          {showDetailedTelemetry && (
            <div className="space-y-2 pt-1 font-mono-code text-[10px] tabular-nums">
              {privateNumberServer && (
                <div
                  data-testid="private-number-server-card"
                  className="px-3 py-2 rounded-xl bg-[#1A1529] border border-[#A855F7]/25 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="text-[#F5F3FF] font-semibold">
                    <span className="text-[#C084FC] font-bold">PRIVATE SERVER · </span>
                    {privateNumberServer.serverSize} · [{privateNumberServer.pair[0]},{privateNumberServer.pair[1]}] · 9X [{privateNumberServer.singleDigit9X}]
                  </span>
                  <span className="text-[#E9D5FF] font-bold">
                    {privateNumberServer.sizeConfidencePct}% / {privateNumberServer.digitConfidencePct}% 9X
                  </span>
                </div>
              )}

              {superEnsemble && (
                <div
                  data-testid="super-ensemble-power-card"
                  className="px-3 py-2 rounded-xl bg-[#0D0A16] border border-[#10B981]/30 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[#F5F3FF] font-bold">
                      {superEnsemble.entryBadge} · {superEnsemble.alignedPillars}/{superEnsemble.totalPillars} Pillars &rarr; {superEnsemble.finalSize}
                    </span>
                    <span className="text-[#34D399] font-bold">
                      1-2 LVL: {superEnsemble.causalU2RatePct}%
                    </span>
                  </div>
                  {superEnsemble.dirichletDigits.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[#A79EC2]">
                      <span className="text-[#C084FC] font-semibold">9X Top-3:</span>
                      {superEnsemble.dirichletDigits.slice(0, 3).map((d) => (
                        <span key={d.digit} className="px-1.5 py-0.5 rounded bg-[#13101E] border border-[#A855F7]/25 text-[#F5F3FF]">
                          [{d.digit}] {d.posteriorPct}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {backtestSummary && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/25 text-[#A79EC2]">
                  <span>
                    Pool: <strong className="text-[#F5F3FF]">{backtestSummary.datasetSize.toLocaleString()} Rds</strong>
                  </span>
                  <span className="text-[#34D399] font-bold">1-2 LVL: {backtestSummary.bestUnder2FixRate}%</span>
                  <span className="text-[#E9D5FF] font-bold">L1: {backtestSummary.bestLevel1Accuracy}%</span>
                </div>
              )}

              {hw && (
                <div
                  data-testid="high-win-audit-strip"
                  className="px-3 py-2 rounded-xl bg-[#0D0A16] border border-[#10B981]/30 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="text-[#A79EC2]">
                    Scan <strong className="text-[#F5F3FF]">{hw.fullHistoryRoundsAnalyzed.toLocaleString()} Rds</strong> ·{' '}
                    <strong className="text-[#34D399]">{hw.qualifiedStrategiesCount}/{hw.strategiesEvaluated} Qualified</strong>
                  </span>
                  <span className="font-bold text-[#34D399]">
                    {hw.verifiedTier.replace(/_/g, ' ')} · {hw.highWinConsensusPct}%
                  </span>
                </div>
              )}

              {rule && (
                <div className="px-2 py-1 text-[10px] text-[#A79EC2] truncate">
                  Engine: <span className="text-[#E9D5FF]">{rule}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};
