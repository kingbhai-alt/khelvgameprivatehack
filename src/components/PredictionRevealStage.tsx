import React from 'react';
import { BacktestSummary } from '../logic/backtestEngine';
import { PredictorTrendPatternResult } from '../logic/jujutsuEngine';
import { PrivateNumberServerSignal } from '../logic/privateNumberServer';
import { QuantumSuperEnsembleResult } from '../logic/quantumSuperEnsemble';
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
}

export const PredictionRevealStage: React.FC<PredictionRevealStageProps> = ({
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
  activeAiModelLabel,
  privateNumberServer = null,
  superEnsemble,
}) => {
  const isWaitingSync = prediction === '---';
  const displayLevel = currentLevel >= 2 ? 2 : 1;
  const mult = displayLevel === 2 ? 2.1 : 1.0;
  const recommendedStake = Math.round(baseStake * mult);
  const hw = backtestSummary?.highWinVerification;

  return (
    <div
      data-testid="prediction-hero-card"
      className="relative rounded-2xl bg-[#13101E] border border-[#A855F7]/30 p-4 sm:p-5 overflow-hidden text-[#F5F3FF]"
    >
      {/* Header Row */}
      <div className="space-y-2 pb-3 mb-3.5 border-b border-[#A855F7]/20">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm sm:text-base font-bold tracking-wide text-[#F5F3FF] uppercase whitespace-nowrap">
            {isWaitingSync ? 'SYNCING LIVE STREAM' : 'HIGH-WIN SIGNAL CALL'}
          </h2>

          <span
            className={`px-2.5 py-0.5 rounded-md font-mono-code text-[11px] font-bold border whitespace-nowrap shrink-0 ${
              displayLevel === 2
                ? 'bg-[#9333EA]/30 border-[#C084FC]/60 text-[#E9D5FF]'
                : 'bg-[#10B981]/20 border-[#10B981]/45 text-[#6EE7B7]'
            }`}
          >
            {displayLevel === 2 ? 'L2 FIX-WIN' : 'L1 · 1-2 LVL'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono-code text-[#A79EC2]">
          <span className="text-[#C084FC] font-semibold whitespace-nowrap">
            {activeAiModelLabel || (isK3 ? 'K3 LIVE' : isTrx ? 'TRX LIVE' : 'BLACK PANTHER CORE')}
          </span>
          {(recoveryMode || backtestSummary?.recoveryModeActive || rule?.includes('RECOVERY MODE')) && (
            <span data-testid="prediction-recovery-badge" className="text-[#FDA4AF] font-semibold whitespace-nowrap">
              · RECOVERY SHIFT
            </span>
          )}
          {(conservativeMode || rule?.includes('CONSERVATIVE SHIELD')) && (
            <span data-testid="prediction-conservative-badge" className="text-[#FCD34D] font-semibold whitespace-nowrap">
              · CONSERVATIVE SHIELD
            </span>
          )}
          {trendPattern && trendPattern.pattern !== 'NEUTRAL' && (
            <span className="text-[#E9D5FF] whitespace-nowrap">· {trendPattern.pattern}</span>
          )}
          {hw && (
            <span
              data-testid="high-win-verified-badge"
              className={`font-bold whitespace-nowrap ${
                hw.verifiedTier === 'HIGH_WIN_LOCK'
                  ? 'text-[#34D399]'
                  : hw.verifiedTier === 'VERIFIED_EDGE'
                  ? 'text-[#C084FC]'
                  : 'text-[#FCD34D]'
              }`}
            >
              · HIGH-WIN {hw.highWinConsensusPct}%
            </span>
          )}
        </div>
      </div>

      {/* Signal Display */}
      {isWaitingSync ? (
        <div
          data-testid="prediction-decoding-stage"
          className="rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 p-4 text-center space-y-3"
        >
          <div className="text-xs font-mono-code text-[#C084FC] font-semibold tracking-wider uppercase">
            Running 20,779+ Round Causal Pre-Backtest...
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#13101E] border border-[#A855F7]/20 p-3">
              <div className="text-[10px] font-mono-code text-[#A79EC2]">TARGET SIZE</div>
              <div className="font-display text-2xl font-bold text-[#F5F3FF] tracking-widest mt-1">
                ---
              </div>
            </div>
            <div className="rounded-xl bg-[#13101E] border border-[#A855F7]/20 p-3">
              <div className="text-[10px] font-mono-code text-[#C084FC]">9X SINGLE DIGIT</div>
              <div className="font-mono-code text-2xl font-bold tracking-widest mt-1 text-[#E9D5FF]">
                [-]
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div data-testid="prediction-revealed-stage" className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {/* Panel 1: BIG (Royal Purple) / SMALL (Deep Indigo Violet) */}
            <div
              className={`rounded-xl border p-3.5 text-center flex flex-col justify-between min-h-[132px] ${
                prediction === 'BIG'
                  ? 'bg-gradient-to-br from-[#7E22CE]/35 via-[#581C87]/25 to-[#13101E] border-[#C084FC]/50'
                  : 'bg-gradient-to-br from-[#312E81]/45 via-[#1E1B4B]/35 to-[#13101E] border-[#818CF8]/45'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono-code text-[#E9D5FF]">
                <span>{isK3 ? 'K3 SUM' : isTrx ? 'TRX SIZE' : 'PRED SIZE'}</span>
                <span className="text-[#C084FC] tabular-nums">
                  {isK3
                    ? prediction === 'BIG'
                      ? '11–18'
                      : '3–10'
                    : prediction === 'BIG'
                    ? '5,6,7,8,9'
                    : '0,1,2,3,4'}
                </span>
              </div>

              <div
                data-testid="prediction-size-value"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight my-1.5 text-white"
              >
                {prediction}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-mono-code text-[#E9D5FF] tabular-nums">
                <span>Conf {confidence}%</span>
                <span className="inline-flex items-center gap-1">
                  <span className="text-[#A79EC2]">Pair</span>
                  <GameBall3D value={numPair[0]} size="xs" isK3={isK3} />
                  <GameBall3D value={numPair[1]} size="xs" isK3={isK3} />
                </span>
              </div>
            </div>

            {/* Panel 2: SINGLE JACKPOT DIGIT (9X) */}
            <div className="relative rounded-xl bg-[#0D0A16] border border-[#A855F7]/30 p-3.5 text-center flex flex-col justify-between min-h-[132px]">
              <div className="flex items-center justify-between text-[10px] font-mono-code">
                <span className="text-[#C084FC] font-bold uppercase">SINGLE JACKPOT</span>
                <span className="text-[#E9D5FF] font-bold">9X</span>
              </div>

              <div
                data-testid="prediction-single-digit"
                className="flex items-center justify-center gap-2.5 my-1"
              >
                <GameBall3D value={singleDigit} size="xl" isK3={isK3} jackpotGlow />
                <span className="font-mono-code text-xl sm:text-2xl font-extrabold text-[#E9D5FF] tabular-nums">
                  [{singleDigit}]
                </span>
              </div>

              <div className="text-[10px] font-mono-code text-[#A79EC2] tabular-nums">
                L{displayLevel} Stake ({mult}x): <strong className="text-[#34D399]">₹{recommendedStake}</strong>
              </div>
            </div>
          </div>

          {/* Private Number Server Consensus */}
          {privateNumberServer && (
            <div
              data-testid="private-number-server-card"
              className="px-3 py-2 rounded-xl bg-[#1A1529] border border-[#A855F7]/25 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px] tabular-nums"
            >
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="text-[#C084FC] font-bold shrink-0">PRIVATE SERVER ·</span>
                <span className="text-[#F5F3FF] font-semibold whitespace-nowrap">
                  {privateNumberServer.serverSize} · Pair [{privateNumberServer.pair[0]},{privateNumberServer.pair[1]}] · 9X [{privateNumberServer.singleDigit9X}]
                </span>
              </div>
              <span className="text-[#E9D5FF] font-bold shrink-0 whitespace-nowrap">
                {privateNumberServer.sizeConfidencePct}% / {privateNumberServer.digitConfidencePct}% 9X
              </span>
            </div>
          )}

          {/* 6-Pillar Quantum Super-Ensemble & Dirichlet 9X Strip */}
          {superEnsemble && (
            <div
              data-testid="super-ensemble-power-card"
              className="px-3 py-2 rounded-xl bg-[#0D0A16] border border-[#10B981]/30 space-y-1.5 font-mono-code text-[10px] tabular-nums"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span
                    className={`px-1.5 py-0.5 rounded font-bold border ${
                      superEnsemble.grade === 'S+' || superEnsemble.grade === 'S'
                        ? 'bg-[#10B981]/20 border-[#10B981]/50 text-[#34D399]'
                        : 'bg-[#9333EA]/25 border-[#C084FC]/45 text-[#E9D5FF]'
                    }`}
                  >
                    {superEnsemble.entryBadge}
                  </span>
                  <span className="text-[#F5F3FF] font-bold">
                    {superEnsemble.alignedPillars}/{superEnsemble.totalPillars} PILLARS &rarr; {superEnsemble.finalSize}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[#34D399] font-bold">
                    1-2 LVL: {superEnsemble.causalU2RatePct}%
                  </span>
                  <span className="text-[#C084FC] font-bold">
                    Edge +{superEnsemble.kellyEdgePct}%
                  </span>
                </div>
              </div>

              {superEnsemble.dirichletDigits.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-[#A79EC2]">
                  <span className="text-[#C084FC] font-semibold">Dirichlet 9X Top-3:</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {superEnsemble.dirichletDigits.slice(0, 3).map((d, i) => (
                      <span
                        key={d.digit}
                        className={`px-1.5 py-0.5 rounded border ${
                          i === 0
                            ? 'bg-[#9333EA]/25 border-[#C084FC]/50 text-[#F5F3FF] font-bold'
                            : 'bg-[#13101E] border-[#A855F7]/20 text-[#E9D5FF]'
                        }`}
                      >
                        [{d.digit}] {d.posteriorPct}%
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Pre-Prediction 20K+ Full-History Backtest & High-Win Verification Bar */}
          {backtestSummary && !showDetailedTelemetry && (
            <div className="px-3 py-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/25 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px] tabular-nums">
              <span className="text-[#A79EC2]">
                Backtested{' '}
                <strong className="text-[#F5F3FF]">
                  {backtestSummary.datasetSize.toLocaleString()} Rds
                </strong>
                {hw ? ` · ${hw.qualifiedStrategiesCount}/${hw.strategiesEvaluated} Qualified` : ''}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-[#34D399] font-bold">
                  1-2 LVL {backtestSummary.bestUnder2FixRate}%
                </span>
                <span className="text-[#C084FC] font-bold">
                  {backtestSummary.entrySignal === 'SURESHOT_LOCK'
                    ? 'HIGH-WIN LOCK'
                    : backtestSummary.entrySignal === 'STRONG_ENTRY'
                    ? 'STRONG EDGE'
                    : 'SPLIT GUARD'}
                </span>
              </div>
            </div>
          )}

          {backtestSummary && showDetailedTelemetry && (
            <div className="space-y-2 font-mono-code text-[10px] tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/25 text-[#A79EC2]">
                <span>
                  Pool: <strong className="text-[#F5F3FF]">{backtestSummary.datasetSize.toLocaleString()} Rds</strong>
                </span>
                <span className="text-[#34D399] font-bold">1-2 LVL: {backtestSummary.bestUnder2FixRate}%</span>
                <span className="text-[#E9D5FF] font-bold">L1: {backtestSummary.bestLevel1Accuracy}%</span>
                <span className="text-[#C084FC] font-bold">
                  L2 REC: {backtestSummary.strategyRankings[0]?.l2RecoveryRate ?? backtestSummary.bestUnder2FixRate}%
                </span>
              </div>

              <div className="px-3 py-2 rounded-xl bg-[#1A1529] border border-[#A855F7]/25 flex items-center justify-between gap-2 text-[#E9D5FF]">
                <span className="font-semibold truncate">
                  {backtestSummary.entrySignal === 'SURESHOT_LOCK'
                    ? 'SURESHOT LOCK'
                    : backtestSummary.entrySignal === 'STRONG_ENTRY'
                    ? 'STRONG ENTRY'
                    : 'SPLIT WINDOW'}
                  <span className="text-[#A79EC2] font-normal ml-1.5">· {backtestSummary.entryReason}</span>
                </span>
                <span className="shrink-0 font-bold text-[#C084FC]">
                  {backtestSummary.executionTimeMs}ms
                </span>
              </div>

              {hw && (
                <div
                  data-testid="high-win-audit-strip"
                  className="px-3 py-2 rounded-xl bg-[#0D0A16] border border-[#10B981]/30 flex flex-wrap items-center justify-between gap-2 text-[10px]"
                >
                  <span className="text-[#A79EC2]">
                    Full Scan:{' '}
                    <strong className="text-[#F5F3FF]">
                      {hw.fullHistoryRoundsAnalyzed.toLocaleString()} Rds
                    </strong>{' '}
                    ·{' '}
                    <strong className="text-[#34D399]">
                      {hw.qualifiedStrategiesCount}/{hw.strategiesEvaluated} Qualified
                    </strong>
                    {hw.prunedStrategiesCount > 0 ? ` (${hw.prunedStrategiesCount} Pruned)` : ''}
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
    </div>
  );
};
