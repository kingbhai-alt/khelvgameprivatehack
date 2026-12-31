import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BacktestSummary } from '../logic/backtestEngine';
import { PredictorTrendPatternResult } from '../logic/jujutsuEngine';
import { PrivateNumberServerSignal } from '../logic/privateNumberServer';
import { QuantumSuperEnsembleResult } from '../logic/quantumSuperEnsemble';
import { AdaptivePatternSignal } from '../logic/adaptivePatternSync';
import { BuiltInStrategiesAnalysis } from '../logic/builtInStrategiesEngine';
import { K3DedicatedAnalysis } from '../logic/k3DedicatedEngine';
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
  k3Analysis?: K3DedicatedAnalysis;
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
  k3Analysis,
}) => {
  const isK3Live = Boolean(isK3 && k3Analysis);
  const k3WinnerEval = isK3Live && k3Analysis
    ? k3Analysis.market === 'SIZE'
      ? k3Analysis.sizeEval
      : k3Analysis.parityEval
    : undefined;
  const k3DiePips: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };

  const displayPick = isK3Live && k3Analysis ? k3Analysis.pick : prediction;
  const displayConf = isK3Live && k3Analysis ? k3Analysis.confidencePct : confidence;
  const isWaitingSync = !isK3Live && prediction === '---';
  const hw = backtestSummary?.highWinVerification;
  const isBig = isK3Live ? displayPick === 'BIG' || displayPick === 'EVEN' : prediction === 'BIG';
  const isCaution = isK3Live && k3Analysis
    ? !k3Analysis.shouldEnter
    : Boolean(adaptivePattern?.shouldAdviseWait || conservativeMode);
  const isHighWinBestPick = isK3Live && k3Analysis
    ? Boolean(
        k3Analysis.shouldEnter &&
          (k3Analysis.entryGrade === 'A+' || k3Analysis.entryGrade === 'A')
      )
    : Boolean(
        !isCaution &&
          builtInStrategies &&
          builtInStrategies.enabledCount > 0 &&
          builtInStrategies.alignedCount / builtInStrategies.enabledCount >= 0.7 &&
          builtInStrategies.consensusSize === prediction
      );
  const hasHighDragonSnapRisk = Boolean(
    adaptivePattern?.dragonSnapRiskPct &&
      adaptivePattern.dragonSnapRiskPct >= 60 &&
      adaptivePattern.dominantDriver === 'DRAGON_LOCK'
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

      {/* Top Row: Period + Best Pick / High-Win Status (zero Level/Amount) */}
      <div className="relative z-10 flex items-center justify-between gap-2 pb-3 mb-3.5 border-b border-white/[0.07]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isWaitingSync
                ? 'bg-[#A855F7]'
                : isCaution
                ? 'bg-[#F59E0B] shadow-[0_0_10px_#F59E0B]'
                : 'bg-[#34D399] shadow-[0_0_10px_#34D399]'
            }`}
          />
          <span className="font-mono-code text-xs font-bold text-[#E9D5FF] tabular-nums truncate">
            {period ? `#${period.slice(-5)}` : 'SYNCING'}
          </span>
          {isHighWinBestPick ? (
            <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-[#10B981]/30 to-[#06B6D4]/30 border border-[#34D399]/60 font-mono-code text-[10px] font-extrabold text-[#6EE7B7] tracking-wider uppercase whitespace-nowrap shadow-[0_0_10px_rgba(16,185,129,0.3)]">
              ★ BEST PICK (
              {isK3Live && k3WinnerEval
                ? `${k3WinnerEval.agreementCount}/${k3WinnerEval.totalModels}`
                : `${builtInStrategies?.alignedCount}/${builtInStrategies?.enabledCount ?? builtInStrategies?.totalCount ?? 11}`}
              )
            </span>
          ) : isK3Live && k3Analysis ? (
            <span
              className={`font-mono-code text-[10px] font-bold uppercase tracking-wider truncate ${
                isCaution ? 'text-[#FCD34D]' : 'text-[#C084FC]'
              }`}
            >
              &middot; {k3Analysis.market === 'SIZE' ? 'BIG / SMALL' : 'EVEN / ODD'} &middot; {k3Analysis.entryGrade}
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
            isWaitingSync
              ? 'bg-[#9333EA]/20 border-[#C084FC]/40 text-[#E9D5FF]'
              : isCaution
              ? 'bg-[#F59E0B]/18 border-[#F59E0B]/50 text-[#FCD34D]'
              : 'bg-[#10B981]/20 border-[#10B981]/50 text-[#6EE7B7] shadow-[0_0_8px_rgba(16,185,129,0.25)]'
          }`}
        >
          {isWaitingSync ? 'SCANNING' : `${displayConf}% CONF`}
        </span>
      </div>

      {/* Main Signal Stage */}
      {isWaitingSync ? (
        <div
          data-testid="prediction-decoding-stage"
          className="relative z-10 rounded-2xl bg-[#09080E]/60 border border-[#A855F7]/20 py-10 px-4 text-center space-y-2"
        >
          <div className="font-display text-lg font-bold tracking-wider text-[#E9D5FF]">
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
                key={`${period}-${displayPick}`}
                initial={{ opacity: 0, scale: 0.94, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className={`rounded-2xl border p-3.5 text-center flex flex-col justify-between min-h-[132px] ${
                  isK3Live && displayPick === 'EVEN'
                    ? 'bg-gradient-to-br from-[#10B981]/30 via-[#065F46]/25 to-[#0D0A16]/80 border-[#34D399]/55'
                    : isK3Live && displayPick === 'ODD'
                    ? 'bg-gradient-to-br from-[#F43F5E]/30 via-[#881337]/25 to-[#0D0A16]/80 border-[#FB7185]/55'
                    : isBig
                    ? 'bg-gradient-to-br from-[#9333EA]/35 via-[#581C87]/25 to-[#0D0A16]/80 border-[#C084FC]/50'
                    : 'bg-gradient-to-br from-[#4338CA]/35 via-[#1E1B4B]/25 to-[#0D0A16]/80 border-[#818CF8]/50'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono-code text-[#E9D5FF]/85">
                  <span>
                    {isK3Live && k3Analysis
                      ? `K3 · ${k3Analysis.market}`
                      : isK3
                      ? 'K3'
                      : isTrx
                      ? 'TRX'
                      : 'CALL'}
                  </span>
                  <span className="tabular-nums opacity-80">
                    {isK3Live && k3Analysis
                      ? k3Analysis.market === 'SIZE'
                        ? k3Analysis.pick === 'BIG'
                          ? '11–18'
                          : '3–10'
                        : k3Analysis.pick === 'EVEN'
                        ? '4,6..18'
                        : '3,5..17'
                      : isK3
                      ? isBig
                        ? '11–18'
                        : '3–10'
                      : isBig
                      ? '5–9'
                      : '0–4'}
                  </span>
                </div>

                <div
                  data-testid={isK3Live ? 'k3-best-pick' : 'prediction-size-value'}
                  className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight my-1 text-white drop-shadow-[0_4px_18px_rgba(168,85,247,0.45)]"
                >
                  {displayPick}
                </div>

                {isK3Live && k3Analysis && k3Analysis.topSums[0] ? (
                  <div
                    data-testid="k3-single-number-pick"
                    className="flex items-center justify-center gap-1.5 text-[10px] font-mono-code text-[#E9D5FF] tabular-nums"
                  >
                    <span className="opacity-75">1-Num</span>
                    <GameBall3D
                      value={k3Analysis.topSums[0].sum}
                      size="xs"
                      isK3
                      jackpotGlow
                    />
                    <span className="text-[#34D399] font-bold">
                      {k3Analysis.topSums[0].probPct}%
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono-code text-[#E9D5FF] tabular-nums">
                    <span className="opacity-75">Pair</span>
                    <GameBall3D value={numPair[0]} size="xs" isK3={isK3} />
                    <GameBall3D value={numPair[1]} size="xs" isK3={isK3} />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Right Hero Tile: 9X 3D Ball (WinGo) or Live 3-Dice Roll (K3) */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${period}-${isK3Live && k3Analysis ? k3Analysis.dice.latestSum : singleDigit}`}
                initial={{ opacity: 0, scale: 0.92, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26, delay: 0.04 }}
                className="relative rounded-2xl bg-[#09080E]/80 border border-[#A855F7]/30 p-3.5 text-center flex flex-col justify-between min-h-[132px] overflow-hidden"
              >
                <div className="flex items-center justify-between text-[10px] font-mono-code">
                  <span className="text-[#C084FC] font-bold">
                    {isK3Live ? '3-DICE' : '9X PICK'}
                  </span>
                  <span className={`font-bold uppercase ${isK3Live && k3Analysis?.dice.patternType === 'TRIPLE' ? 'text-[#FCD34D]' : 'text-[#34D399]'}`}>
                    {isK3Live && k3Analysis ? k3Analysis.dice.patternType : '3D'}
                  </span>
                </div>

                {isK3Live && k3Analysis?.dice.latestDice ? (
                  <div
                    data-testid="prediction-single-digit"
                    className="flex flex-col items-center justify-center gap-1.5 my-0.5"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      {k3Analysis.dice.latestDice.map((d, idx) => {
                        const pips = k3DiePips[d] || k3DiePips[1];
                        return (
                          <div
                            key={idx}
                            aria-label={`Die ${d}`}
                            className={`w-8 h-8 rounded-lg p-1 grid grid-cols-3 grid-rows-3 gap-0.5 border ${
                              k3Analysis.dice.patternType === 'TRIPLE'
                                ? 'bg-gradient-to-br from-[#F59E0B]/30 to-[#78350F]/40 border-[#FCD34D]/60'
                                : 'bg-gradient-to-br from-[#1F1A33] to-[#0D0A16] border-[#C084FC]/40'
                            }`}
                          >
                            {Array.from({ length: 9 }).map((_, pIdx) => (
                              <span
                                key={pIdx}
                                className={`rounded-full w-1 h-1 m-auto ${
                                  pips.includes(pIdx)
                                    ? k3Analysis.dice.patternType === 'TRIPLE'
                                      ? 'bg-[#FDE68A]'
                                      : 'bg-[#F5F3FF]'
                                    : 'bg-transparent'
                                }`}
                              />
                            ))}
                          </div>
                        );
                      })}
                    </div>
                    <div className="font-mono-code text-xs font-extrabold text-[#F5F3FF] tabular-nums">
                      SUM {k3Analysis.dice.latestSum}
                    </div>
                  </div>
                ) : (
                  <div
                    data-testid="prediction-single-digit"
                    className="relative flex items-center justify-center my-0.5"
                  >
                    <motion.div
                      aria-hidden="true"
                      animate={{ scale: [0.92, 1.16, 0.92], opacity: [0.35, 0.72, 0.35] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute w-16 h-16 rounded-full bg-[#A855F7]/35 blur-md"
                    />
                    <GameBall3D value={singleDigit} size="xl" isK3={isK3} jackpotGlow />
                  </div>
                )}

                <div className="text-[10px] font-mono-code text-[#A79EC2] tabular-nums">
                  {isK3Live && k3Analysis
                    ? `H/C ${k3Analysis.dice.hotDie}/${k3Analysis.dice.coldDie} · Gap ${k3Analysis.dice.tripleGap}R`
                    : adaptivePattern
                    ? `Agree ${adaptivePattern.agreementPct}%`
                    : `Signal Live`}
                  {!isK3Live && recoveryMode ? ' · SYNC' : ''}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Honest Caution / Wait Strip when Market is Choppy */}
          <AnimatePresence>
            {isCaution && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div
                  data-testid="caution-wait-strip"
                  className="px-3 py-2 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/35 text-[11px] font-mono-code text-[#FCD34D] flex items-center justify-between gap-2"
                >
                  <span>
                    {isK3Live && k3Analysis
                      ? `Low K3 edge (${k3Analysis.confidencePct}% · Grade ${k3Analysis.entryGrade}) — wait 1 round advised`
                      : builtInStrategies?.waitReason
                      ? builtInStrategies.waitReason
                      : hasHighDragonSnapRisk
                      ? `Dragon Snap Risk: streaks broke ${adaptivePattern?.dragonSnapRiskPct}% (${adaptivePattern?.dragonSnapSamples}R) — wait 1–2 rounds`
                      : conservativeMode
                      ? 'Shield Active: Market choppy — skip next round'
                      : 'Choppy Pattern: Low edge — wait 1–2 rounds advised'}
                  </span>
                  <span className="font-bold shrink-0">WAIT</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Compact Footer Strip on Command Desk */}
          {!showDetailedTelemetry && (
            <div className="pt-1 flex items-center justify-between gap-2 text-[10px] font-mono-code text-[#A79EC2] tabular-nums">
              <span className="truncate">
                {isK3Live && k3Analysis && k3WinnerEval
                  ? `K3 ${k3WinnerEval.agreementCount}/${k3WinnerEval.totalModels} · Beat ${k3Analysis.runnerUpMarket} ${k3Analysis.runnerUpPick} (${k3Analysis.runnerUpProbPct}%)`
                  : `${builtInStrategies?.totalCount ?? 11} Strategies · ${builtInStrategies?.alignedCount ?? 0}/${builtInStrategies?.enabledCount ?? 11} Aligned (${builtInStrategies?.regimeLabel || adaptivePattern?.patternLabel || 'LIVE'})${builtInStrategies?.entryGrade ? ` · ${builtInStrategies.entryGrade}` : ''}`}
              </span>
              {isK3Live && k3WinnerEval ? (
                <span className="font-bold text-[#34D399] shrink-0">
                  2L {k3WinnerEval.causalL2Pct}% · L1 {k3WinnerEval.causalL1Pct}%
                </span>
              ) : (
                <span className="font-bold text-[#34D399] shrink-0">
                  2L {builtInStrategies?.combinedCausalU2Pct ?? '--'}% · L2R {builtInStrategies?.combinedL2RescuePct ?? '--'}%
                </span>
              )}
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
                  <span className="text-[#F5F3FF] font-semibold flex items-center gap-1.5">
                    <span className="text-[#C084FC] font-bold">PRIVATE SERVER ·</span>
                    <span>{privateNumberServer.serverSize} · Pair</span>
                    <GameBall3D value={privateNumberServer.pair[0]} size="xs" isK3={isK3} />
                    <GameBall3D value={privateNumberServer.pair[1]} size="xs" isK3={isK3} />
                    <span className="text-[#C084FC]">· 9X</span>
                    <GameBall3D value={privateNumberServer.singleDigit9X} size="xs" isK3={isK3} jackpotGlow />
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
                      HIT RATE: {superEnsemble.causalU2RatePct}%
                    </span>
                  </div>
                  {superEnsemble.dirichletDigits.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[#A79EC2]">
                      <span className="text-[#C084FC] font-semibold">9X Top-3:</span>
                      {superEnsemble.dirichletDigits.slice(0, 3).map((d) => (
                        <span key={d.digit} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#13101E] border border-[#A855F7]/25 text-[#F5F3FF]">
                          <GameBall3D value={d.digit} size="xs" isK3={isK3} />
                          <span>{d.posteriorPct}%</span>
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
                  <span className="text-[#34D399] font-bold">HIT RATE: {backtestSummary.bestUnder2FixRate}%</span>
                  <span className="text-[#E9D5FF] font-bold">ACCURACY: {backtestSummary.bestLevel1Accuracy}%</span>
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
