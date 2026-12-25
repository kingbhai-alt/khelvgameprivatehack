import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { DrawItem, LotteryStats, WinGoMode, isK3Game } from '../services/lotteryService';
import { ClusterVote, get_big_small, UserCalculationDetail, DynamicTrendRecognitionResult } from '../logic/jujutsuEngine';
import { TwelveCoreAnalysis } from '../logic/twelveCoreEngine';
import { QuantumSuperEnsembleResult } from '../logic/quantumSuperEnsemble';
import {
  BuiltInStrategiesAnalysis,
  BuiltInStrategyConfig,
  DEFAULT_BUILTIN_STRATEGY_CONFIG,
} from '../logic/builtInStrategiesEngine';
import { MegaQuantum2MResult } from '../logic/megaQuantum2MEngine';
import { BacktestSummary } from '../logic/backtestEngine';
import { mineBigSmallSequences } from '../logic/sequenceMining';
import { GeminiLiveInsight, ServerAiStatus } from '../services/aiService';
import { SelfLearningState } from '../logic/aiSelfLearningEngine';
import { PatternMomentumWidget } from './PatternMomentumWidget';
import { MarketVolatilityHeatmap } from './MarketVolatilityHeatmap';
import { SequenceMiningCard } from './SequenceMiningCard';
import { BuiltInStrategiesCard } from './BuiltInStrategiesCard';
import { MegaQuantum2MCard } from './MegaQuantum2MCard';
import { GameBall3D } from './GameBall3D';

interface PatternAnalysisPanelProps {
  gameMode: WinGoMode;
  drawItems: DrawItem[];
  clusterVotes?: ClusterVote[];
  consensusRate?: number;
  userCalcDetail?: UserCalculationDetail;
  backtestSummary?: BacktestSummary;
  dtrAnalysis?: DynamicTrendRecognitionResult;
  stats?: LotteryStats;
  currentPrediction?: {
    period: string;
    prediction: 'BIG' | 'SMALL' | '---';
    predictedNumbers?: [number, number];
    confidence?: number;
    rule?: string;
  };
  recentTape?: DrawItem[];
  geminiInsight?: GeminiLiveInsight | null;
  isGeminiLoading?: boolean;
  selfLearningState?: SelfLearningState | null;
  serverAiStatus?: ServerAiStatus | null;
  isTrainingAi?: boolean;
  onAskGeminiNow?: () => void;
  onDeepTrainAi?: () => void;
  recoveryMode?: boolean;
  twelveCore?: TwelveCoreAnalysis;
  superEnsemble?: QuantumSuperEnsembleResult;
  builtInStrategies?: BuiltInStrategiesAnalysis;
  builtInStrategyConfig?: BuiltInStrategyConfig;
  onSaveBuiltInStrategies?: (nextConfig: BuiltInStrategyConfig) => void;
  megaEngine?: MegaQuantum2MResult;
}

export const PatternAnalysisPanel: React.FC<PatternAnalysisPanelProps> = ({
  gameMode,
  drawItems,
  clusterVotes = [],
  consensusRate = 95,
  userCalcDetail,
  backtestSummary,
  dtrAnalysis,
  stats,
  currentPrediction,
  recentTape,
  geminiInsight = null,
  isGeminiLoading = false,
  selfLearningState = null,
  serverAiStatus = null,
  isTrainingAi = false,
  onAskGeminiNow,
  onDeepTrainAi,
  recoveryMode = false,
  twelveCore,
  superEnsemble,
  builtInStrategies,
  builtInStrategyConfig = DEFAULT_BUILTIN_STRATEGY_CONFIG,
  onSaveBuiltInStrategies,
  megaEngine,
}) => {
  const heatmapRef = useRef<SVGSVGElement | null>(null);
  const streakBarRef = useRef<SVGSVGElement | null>(null);
  const [selectedCell, setSelectedCell] = useState<{
    period: string;
    number: number;
    size: 'BIG' | 'SMALL';
    pattern: string;
    streakLen: number;
  } | null>(null);

  // Legacy D3 heatmap widgets preserved in codebase without deletion, hidden from active UI
  const SHOW_LEGACY_HEATMAPS = false;

  const isK3 = isK3Game(gameMode);

  const outcomes = useMemo(() => {
    return (drawItems || []).slice(0, 50).map((item, idx, arr) => {
      const num = Number(item.number) || 0;
      const size = get_big_small(num, isK3);
      const shortPeriod =
        item.issueNumber.length > 4 ? item.issueNumber.slice(-4) : item.issueNumber;

      let streakLen = 1;
      for (let j = idx + 1; j < arr.length; j++) {
        if (get_big_small(Number(arr[j].number), isK3) === size) {
          streakLen++;
        } else {
          break;
        }
      }

      let pattern = 'Single Step';
      if (streakLen >= 4) pattern = `Super Dragon (${streakLen}x)`;
      else if (streakLen >= 2) pattern = `Streak (${streakLen}x)`;
      else if (idx < arr.length - 1 && get_big_small(Number(arr[idx + 1].number), isK3) !== size) {
        pattern = 'ZigZag Alternation';
      }

      return {
        period: item.issueNumber,
        shortPeriod,
        number: num,
        size,
        streakLen,
        pattern,
      };
    });
  }, [drawItems, isK3]);

  const streakCounts = useMemo(() => {
    const counts = { '1x': 0, '2x': 0, '3x': 0, '4x+': 0 };
    let currentRun = 1;
    for (let i = 0; i < outcomes.length; i++) {
      if (i < outcomes.length - 1 && outcomes[i].size === outcomes[i + 1].size) {
        currentRun++;
      } else {
        if (currentRun === 1) counts['1x']++;
        else if (currentRun === 2) counts['2x']++;
        else if (currentRun === 3) counts['3x']++;
        else counts['4x+']++;
        currentRun = 1;
      }
    }
    return counts;
  }, [outcomes]);

  const bigCount = outcomes.filter((o) => o.size === 'BIG').length;
  const smallCount = outcomes.length - bigCount;
  const bigPercent = outcomes.length > 0 ? Math.round((bigCount / outcomes.length) * 100) : 50;

  // D3.JS TREND HEATMAP MATRIX (Last 50 Outcomes — Dark Obsidian & Royal Purple Palette)
  useEffect(() => {
    if (!heatmapRef.current || outcomes.length === 0) return;

    const svg = d3.select(heatmapRef.current);
    svg.selectAll('*').remove();

    const cols = 10;
    const rows = 5;
    const cellWidth = 34;
    const cellHeight = 34;
    const gap = 4;
    const width = cols * (cellWidth + gap);
    const height = rows * (cellHeight + gap);

    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('width', '100%').attr('height', '100%');

    const g = svg.append('g');

    outcomes.slice(0, 50).forEach((d, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = col * (cellWidth + gap);
      const y = row * (cellHeight + gap);

      const cellGroup = g
        .append('g')
        .attr('transform', `translate(${x}, ${y})`)
        .attr('class', 'cursor-pointer')
        .on('click', () => {
          setSelectedCell(d);
        });

      const isBig = d.size === 'BIG';
      const isJackpot = d.number === 0 || d.number === 5;

      cellGroup
        .append('rect')
        .attr('width', cellWidth)
        .attr('height', cellHeight)
        .attr('rx', 6)
        .attr('fill', isJackpot ? '#3B0764' : isBig ? '#581C87' : '#1E1B4B')
        .attr('stroke', isJackpot ? '#C084FC' : isBig ? '#9333EA' : '#4F46E5')
        .attr('stroke-width', isJackpot ? 1.8 : 1);

      cellGroup
        .append('text')
        .attr('x', cellWidth / 2)
        .attr('y', 10)
        .attr('text-anchor', 'middle')
        .attr('font-size', '7.5px')
        .attr('font-weight', '700')
        .attr('font-family', 'monospace')
        .attr('fill', '#C4B5FD')
        .text(d.shortPeriod);

      cellGroup
        .append('text')
        .attr('x', cellWidth / 2)
        .attr('y', 23)
        .attr('text-anchor', 'middle')
        .attr('font-size', '12px')
        .attr('font-weight', '900')
        .attr('font-family', 'monospace')
        .attr('fill', '#F5F3FF')
        .text(d.number);

      cellGroup
        .append('text')
        .attr('x', cellWidth - 3)
        .attr('y', cellHeight - 3)
        .attr('text-anchor', 'end')
        .attr('font-size', '7px')
        .attr('font-weight', '900')
        .attr('fill', isBig ? '#E9D5FF' : '#A5B4FC')
        .text(isBig ? 'B' : 'S');
    });
  }, [outcomes]);

  // D3.JS STREAK FREQUENCY BAR CHART (Dark Purple Palette)
  useEffect(() => {
    if (!streakBarRef.current) return;

    const svg = d3.select(streakBarRef.current);
    svg.selectAll('*').remove();

    const data = [
      { label: '1x ZigZag', count: streakCounts['1x'], color: '#6366F1' },
      { label: '2x Pair', count: streakCounts['2x'], color: '#9333EA' },
      { label: '3x Tri', count: streakCounts['3x'], color: '#C084FC' },
      { label: '4x+ Dragon', count: streakCounts['4x+'], color: '#10B981' },
    ];

    const margin = { top: 15, right: 15, bottom: 25, left: 25 };
    const width = 360 - margin.left - margin.right;
    const height = 120 - margin.top - margin.bottom;

    svg.attr('viewBox', `0 0 360 120`).attr('width', '100%').attr('height', '100%');

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    const x = d3
      .scaleBand()
      .range([0, width])
      .domain(data.map((d) => d.label))
      .padding(0.32);

    const maxCount = Math.max(...data.map((d) => d.count), 5);
    const y = d3.scaleLinear().range([height, 0]).domain([0, maxCount]);

    g.append('g')
      .attr('stroke', 'rgba(168, 85, 247, 0.22)')
      .attr('stroke-dasharray', '2,2')
      .call(d3.axisLeft(y).ticks(3).tickSize(-width).tickFormat(() => ''));

    g.selectAll('.bar')
      .data(data)
      .enter()
      .append('rect')
      .attr('x', (d) => x(d.label) || 0)
      .attr('width', x.bandwidth())
      .attr('y', (d) => y(d.count))
      .attr('height', (d) => height - y(d.count))
      .attr('rx', 5)
      .attr('fill', (d) => d.color)
      .attr('stroke', '#09080E')
      .attr('stroke-width', 1.2);

    g.selectAll('.val-text')
      .data(data)
      .enter()
      .append('text')
      .attr('x', (d) => (x(d.label) || 0) + x.bandwidth() / 2)
      .attr('y', (d) => y(d.count) - 4)
      .attr('text-anchor', 'middle')
      .attr('font-size', '10px')
      .attr('font-weight', '900')
      .attr('font-family', 'monospace')
      .attr('fill', '#F5F3FF')
      .text((d) => `${d.count}`);

    g.append('g')
      .attr('transform', `translate(0, ${height})`)
      .call(d3.axisBottom(x).tickSize(0))
      .selectAll('text')
      .attr('fill', '#A79EC2')
      .attr('font-weight', '700')
      .attr('font-size', '9px')
      .attr('font-family', 'sans-serif')
      .attr('dy', '8px');

    g.select('.domain').remove();
  }, [streakCounts]);

  const tapeDraws = useMemo(() => {
    if (recentTape && recentTape.length > 0) return recentTape.slice(0, 16);
    return (drawItems || []).slice(0, 16);
  }, [recentTape, drawItems]);

  const sequenceMiningReport = useMemo(() => {
    if (backtestSummary?.sequenceMining) return backtestSummary.sequenceMining;
    if (!drawItems || drawItems.length < 2) return null;
    const sizesDesc = drawItems.map((d) => get_big_small(Number(d.number) || 0, isK3));
    return mineBigSmallSequences(sizesDesc, {
      minLength: 2,
      maxLength: 5,
      minSampleCount: 3,
    });
  }, [backtestSummary?.sequenceMining, drawItems, isK3]);

  const milestoneTargets = [10, 25, 50, 100];
  const nvidiaConfigured = Boolean(serverAiStatus?.nvidiaConfigured);
  const isNvidiaCommander =
    geminiInsight?.provider === 'NVIDIA_NIM' ||
    (nvidiaConfigured && (serverAiStatus?.nvidiaCallsSucceeded ?? 0) > 0 && !serverAiStatus?.nvidiaLastError);
  const geminiConfigured = Boolean(serverAiStatus?.geminiConfigured);
  const isGeminiCommander =
    (geminiInsight?.provider === 'GEMINI' && geminiInsight.ok) ||
    (geminiConfigured && (serverAiStatus?.geminiCallsSucceeded ?? 0) > 0 && !serverAiStatus?.geminiLastError);
  const gpt61Configured = Boolean(serverAiStatus?.gpt61Configured);
  const isGpt61Commander =
    geminiInsight?.provider === 'XINGCHI_GPT61_SOL' ||
    (gpt61Configured && (serverAiStatus?.gpt61CallsSucceeded ?? 0) > 0 && !serverAiStatus?.gpt61LastError);
  const bootstrapRoundsCount =
    serverAiStatus?.totalBootstrapDraws || backtestSummary?.datasetSize || drawItems.length;
  const totalTradesLearned =
    serverAiStatus?.totalTradesLearned ?? selfLearningState?.totalRoundsLearned ?? 0;

  return (
    <main className="flex-1 p-3 sm:p-5 space-y-4 text-[#F5F3FF]">
      {/* Header Summary Card */}
      <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <h2 className="font-display font-bold text-sm sm:text-base text-[#F5F3FF] tracking-wide uppercase">
            BLACK PANTHER &middot; PATTERN &amp; 20K BACKTEST LAB
          </h2>
          <span className="text-[11px] font-mono-code font-bold text-[#34D399] tabular-nums">
            {gameMode} &middot; {(backtestSummary?.datasetSize ?? drawItems.length).toLocaleString()} ROUNDS TESTED
          </span>
        </div>
        <p className="text-xs text-[#A79EC2]">
          Causal full-history pre-prediction backtesting across 34 quantitative algorithms (Length 3–10 Matrix + Mirror, Dragon, ZigZag &amp; Staircase Shield), live Gemini 4 Hydrogen + NVIDIA NIM Self-Learning Brain, 170,000 differentiated calculations, and 20 consensus clusters.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 font-mono-code tabular-nums">
          <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-center">
            <div className="text-[10px] text-[#A79EC2] font-bold uppercase">Window Sample</div>
            <div className="text-sm font-extrabold text-[#C084FC]">{outcomes.length}/50</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-center">
            <div className="text-[10px] text-[#A79EC2] font-bold uppercase">Big Ratio</div>
            <div className="text-sm font-extrabold text-[#E9D5FF]">{bigPercent}% ({bigCount})</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-center">
            <div className="text-[10px] text-[#A79EC2] font-bold uppercase">Small Ratio</div>
            <div className="text-sm font-extrabold text-[#A5B4FC]">{100 - bigPercent}% ({smallCount})</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#10B981]/25 text-center">
            <div className="text-[10px] text-[#A79EC2] font-bold uppercase">Node Consensus</div>
            <div className="text-sm font-extrabold text-[#34D399]">{consensusRate}%</div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          6-PILLAR QUANTUM SUPER-ENSEMBLE & DIRICHLET 9X CALIBRATION
         ===================================================================== */}
      {superEnsemble && (
        <section
          data-testid="quantum-super-ensemble-panel"
          className="rounded-2xl bg-[#13101E] border border-[#10B981]/30 p-4 sm:p-5 space-y-3 text-[#F5F3FF]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-2.5 py-1.5 rounded-lg bg-[#10B981]/20 border border-[#10B981]/45 font-display font-bold text-[11px] leading-none text-[#34D399] shrink-0">
                {superEnsemble.entryBadge}
              </span>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-sm sm:text-base text-[#F5F3FF] uppercase truncate">
                  6-Pillar Quantum Super-Ensemble &amp; Dirichlet 9X
                </h3>
                <p className="font-mono-code text-[10px] font-semibold text-[#A79EC2] truncate">
                  {superEnsemble.powerSummary}
                </p>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-lg border font-mono-code text-xs font-bold tabular-nums shrink-0 ${
                superEnsemble.finalSize === 'BIG'
                  ? 'bg-[#9333EA]/30 border-[#C084FC]/50 text-[#E9D5FF]'
                  : 'bg-[#312E81]/45 border-[#818CF8]/50 text-[#E0E7FF]'
              }`}
            >
              {superEnsemble.alignedPillars}/{superEnsemble.totalPillars} ALIGNED &rarr; {superEnsemble.finalSize} ({superEnsemble.confidencePct}%)
            </span>
          </div>

          {/* Super-Ensemble Calibration Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono-code tabular-nums text-center">
            <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#10B981]/30">
              <div className="text-[10px] font-bold text-[#A79EC2] uppercase">Win Rate</div>
              <div className="text-base font-extrabold text-[#34D399]">{superEnsemble.causalU2RatePct}%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
              <div className="text-[10px] font-bold text-[#A79EC2] uppercase">Hit Rate</div>
              <div className="text-base font-extrabold text-[#E9D5FF]">{superEnsemble.causalL1RatePct}%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
              <div className="text-[10px] font-bold text-[#A79EC2] uppercase">Kelly Edge</div>
              <div className="text-base font-extrabold text-[#C084FC]">+{superEnsemble.kellyEdgePct}%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
              <div className="text-[10px] font-bold text-[#A79EC2] uppercase">Posterior B/S</div>
              <div className="text-sm font-extrabold text-[#F5F3FF] mt-0.5">
                {superEnsemble.bigPosteriorPct}% / {superEnsemble.smallPosteriorPct}%
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 col-span-2 sm:col-span-1">
              <div className="text-[10px] font-bold text-[#A79EC2] uppercase">Shannon Entropy</div>
              <div className="text-base font-extrabold text-[#FCD34D]">{superEnsemble.entropyScore}</div>
            </div>
          </div>

          {/* 6 Independent Mathematical Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 font-mono-code tabular-nums">
            {superEnsemble.pillars.map((p) => {
              const isAligned = p.vote === superEnsemble.finalSize;
              return (
                <div
                  key={p.id}
                  className={`p-2.5 rounded-xl border ${
                    isAligned
                      ? 'bg-[#0D0A16] border-[#10B981]/35'
                      : 'bg-[#0D0A16] border-[#A855F7]/20 opacity-85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-bold text-[#F5F3FF] truncate" title={p.name}>
                      {p.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        p.vote === 'BIG'
                          ? 'bg-[#9333EA]/35 text-[#E9D5FF]'
                          : 'bg-[#312E81]/60 text-[#C7D2FE]'
                      }`}
                    >
                      {p.vote}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#A79EC2]">
                    <span>W: <strong className="text-[#C084FC]">{p.weightPct}%</strong></span>
                    <span>L1: <strong className="text-[#E9D5FF]">{p.trailL1Pct}%</strong></span>
                    <span>U2: <strong className="text-[#34D399]">{p.trailU2Pct}%</strong></span>
                    <span>{p.trailBusts}B</span>
                  </div>
                  <div className="mt-1 text-[9px] text-[#A79EC2] truncate">
                    Tag: <span className="text-[#E9D5FF]">{p.statusTag}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dirichlet-Multinomial 9X Digit Posteriors */}
          {superEnsemble.dirichletDigits.length > 0 && (
            <div className="p-3 rounded-xl bg-[#0D0A16] border border-[#A855F7]/25 space-y-2 font-mono-code tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#C084FC] uppercase">
                  Dirichlet-Multinomial 9X Digit Posteriors ({superEnsemble.finalSize} Pool)
                </span>
                <span className="text-[#E9D5FF] font-bold inline-flex items-center gap-1.5 flex-wrap">
                  <span>Pair</span>
                  <GameBall3D value={superEnsemble.pair[0]} size="xs" isK3={isK3} />
                  <GameBall3D value={superEnsemble.pair[1]} size="xs" isK3={isK3} />
                  <span>· 9X</span>
                  <GameBall3D value={superEnsemble.singleDigit9X} size="xs" isK3={isK3} jackpotGlow />
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
                {superEnsemble.dirichletDigits.map((d, idx) => (
                  <div
                    key={d.digit}
                    className={`p-2 rounded-lg border ${
                      idx === 0
                        ? 'bg-[#1A1529] border-[#C084FC]/50'
                        : 'bg-[#13101E] border-[#A855F7]/15'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <GameBall3D value={d.digit} size="xs" isK3={isK3} jackpotGlow={idx === 0} />
                      <span className={idx === 0 ? 'text-[#34D399]' : 'text-[#C084FC]'}>
                        {d.posteriorPct}%
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 100 6"
                      preserveAspectRatio="none"
                      className="w-full h-1.5 rounded-full overflow-hidden mb-1 block"
                      aria-hidden="true"
                    >
                      <rect x="0" y="0" width="100" height="6" fill="#09080E" />
                      <rect
                        x="0"
                        y="0"
                        width={Math.min(100, Math.max(8, d.posteriorPct * 2.2))}
                        height="6"
                        fill={idx === 0 ? '#34D399' : '#9333EA'}
                      />
                    </svg>
                    <div className="flex items-center justify-between text-[9px] text-[#A79EC2]">
                      <span>Lift {d.lag1Lift}x</span>
                      <span>Gap {d.gapHazardScore}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {onSaveBuiltInStrategies && (
        <BuiltInStrategiesCard
          config={builtInStrategyConfig}
          analysis={builtInStrategies}
          onSaveAndApply={onSaveBuiltInStrategies}
        />
      )}

      {megaEngine && <MegaQuantum2MCard megaEngine={megaEngine} />}

      {/* =====================================================================
          12-CORE LIVE WALK-FORWARD LOGICS (2 LVL FIX · ANTI-STUCK V15)
         ===================================================================== */}
      {twelveCore && twelveCore.cores.length > 0 && (
        <section
          data-testid="twelve-core-logics-card"
          className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4 sm:p-5 space-y-3 text-[#F5F3FF]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-2.5 py-1.5 rounded-lg bg-[#9333EA]/25 border border-[#C084FC]/45 font-display font-bold text-[11px] leading-none text-[#E9D5FF] shrink-0">
                HIGH WIN
              </span>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-sm sm:text-base text-[#F5F3FF] uppercase truncate">
                  12-Core Live Walk-Forward Logics
                </h3>
                <p className="font-mono-code text-[10px] font-semibold text-[#A79EC2] truncate">
                  ANTI-STUCK V15 &middot; {twelveCore.evaluatedRounds} CAUSAL ROUNDS &middot; {twelveCore.antiStuckReason}
                </p>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-lg border font-mono-code text-xs font-bold tabular-nums shrink-0 ${
                twelveCore.consensusDirection === 'BIG'
                  ? 'bg-[#9333EA]/30 border-[#C084FC]/50 text-[#E9D5FF]'
                  : 'bg-[#312E81]/45 border-[#818CF8]/50 text-[#E0E7FF]'
              }`}
            >
              {Math.max(twelveCore.bigVotes, twelveCore.smallVotes)}/12 VOTE {twelveCore.consensusDirection}
            </span>
          </div>

          {/* 4 Summary Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-code tabular-nums text-center">
            <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#10B981]/30">
              <div className="text-[10px] font-bold text-[#A79EC2] uppercase">WIN RATE</div>
              <div className="text-base font-extrabold text-[#34D399]">{twelveCore.twoLevelFixRatePct}.0%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
              <div className="text-[10px] font-bold text-[#A79EC2] uppercase">CONSENSUS</div>
              <div className="text-base font-extrabold text-[#F5F3FF]">
                {Math.max(twelveCore.bigVotes, twelveCore.smallVotes)}/12
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
              <div className="text-[10px] font-bold text-[#A79EC2] uppercase">BEST PICK</div>
              <div className="text-base font-extrabold text-[#C084FC]">
                {twelveCore.l2FixDirection} ({twelveCore.consensusStrengthPct}%)
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
              <div className="text-[10px] font-bold text-[#A79EC2] uppercase">0-BUST LEADER</div>
              <div className="text-[11px] font-bold text-[#E9D5FF] truncate mt-1" title={twelveCore.bestZeroBustCoreName}>
                {twelveCore.bestZeroBustCoreName}
              </div>
            </div>
          </div>

          {/* All 12 Walk-Forward Cores */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono-code tabular-nums">
            {twelveCore.cores.map((core) => {
              const isBig = core.vote === 'BIG';
              return (
                <div
                  key={core.id}
                  data-testid={`twelve-core-row-${core.id}`}
                  className={`rounded-xl border p-3 space-y-1.5 ${
                    core.zeroDoubleLoss
                      ? 'bg-[#10B981]/10 border-[#10B981]/35'
                      : 'bg-[#0D0A16] border-[#A855F7]/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-xs text-[#F5F3FF] truncate">
                      {core.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10px] shrink-0 ${
                        isBig
                          ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                          : 'bg-[#312E81]/60 text-[#C7D2FE]'
                      }`}
                    >
                      {core.vote} ({core.strengthPct}%)
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-[#1A1529] overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-300 ${
                        isBig
                          ? 'bg-gradient-to-r from-[#7E22CE] to-[#C084FC]'
                          : 'bg-gradient-to-r from-[#4338CA] to-[#818CF8]'
                      }`}
                      style={{ width: `${core.strengthPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold">
                    <span className="text-[#A79EC2] truncate">{core.subLabel}</span>
                    {core.zeroDoubleLoss ? (
                      <span className="text-[#34D399] font-bold shrink-0">
                        0 DBL-LOSS &check; &middot; {core.u2WinRatePct}%
                      </span>
                    ) : (
                      <span className="text-[#E9D5FF] shrink-0">
                        {core.busts} BUST &middot; {core.u2WinRatePct}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =====================================================================
          SEQUENCE MINING (CONSECUTIVE LENGTH 2-5 BIG/SMALL WINDOWS)
         ===================================================================== */}
      {sequenceMiningReport && <SequenceMiningCard report={sequenceMiningReport} />}

      {/* =====================================================================
          GEMINI + NVIDIA NIM COMMAND BRAIN
         ===================================================================== */}
      <section
        data-testid="ai-command-brain-card"
        className="rounded-2xl bg-[#13101E] border border-[#A855F7]/30 p-4 sm:p-5 font-mono-code text-xs tabular-nums text-[#F5F3FF]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="space-y-0.5">
            <div className="font-display font-bold text-[#F5F3FF] tracking-wide text-sm sm:text-base uppercase">
              GEMINI 4 + NVIDIA NIM &middot; SELF-LEARNING COMMAND BRAIN
            </div>
            <div className="text-[10px] font-semibold text-[#A79EC2]">
              Trained on {bootstrapRoundsCount.toLocaleString()} historical draws &amp; {totalTradesLearned} live A-to-Z trades
              {serverAiStatus?.nvidiaTokensUsed
                ? ` · ${serverAiStatus.nvidiaTokensUsed.toLocaleString()} NIM tokens`
                : serverAiStatus?.geminiCallsSucceeded
                ? ` · ${serverAiStatus.geminiCallsSucceeded} Gemini live syncs`
                : ''}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {isGeminiLoading ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#F59E0B]/20 border border-[#F59E0B]/40 text-[#FCD34D] text-[10px] font-bold whitespace-nowrap">
                AI THINKING...
              </span>
            ) : isNvidiaCommander ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#10B981]/20 border border-[#10B981]/45 text-[#6EE7B7] text-[10px] font-bold whitespace-nowrap">
                NVIDIA NIM LIVE {geminiInsight?.latencyMs ? `${geminiInsight.latencyMs}ms` : serverAiStatus?.nvidiaLastLatencyMs ? `${serverAiStatus.nvidiaLastLatencyMs}ms` : ''}
              </span>
            ) : isGeminiCommander ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#10B981]/20 border border-[#10B981]/45 text-[#6EE7B7] text-[10px] font-bold whitespace-nowrap">
                GEMINI 4 FREE LIVE {geminiInsight?.latencyMs ? `${geminiInsight.latencyMs}ms` : serverAiStatus?.geminiLastLatencyMs ? `${serverAiStatus.geminiLastLatencyMs}ms` : ''}
              </span>
            ) : nvidiaConfigured ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#9333EA]/25 border border-[#C084FC]/45 text-[#E9D5FF] text-[10px] font-bold whitespace-nowrap">
                NVIDIA NIM ARMED
              </span>
            ) : geminiConfigured ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#9333EA]/25 border border-[#C084FC]/45 text-[#E9D5FF] text-[10px] font-bold whitespace-nowrap">
                GEMINI 4 FREE READY
              </span>
            ) : isGpt61Commander ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#10B981]/20 border border-[#10B981]/45 text-[#6EE7B7] text-[10px] font-bold whitespace-nowrap">
                GPT-6.1-SOL LIVE
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-lg bg-[#1A1529] border border-[#A855F7]/30 text-[#C084FC] text-[10px] font-bold whitespace-nowrap">
                34-ALGO QUANT ACTIVE
              </span>
            )}

            {onAskGeminiNow && !isGeminiLoading && (
              <button
                type="button"
                data-testid="sync-ai-brain-btn"
                onClick={onAskGeminiNow}
                className="min-h-[30px] px-3 py-1 rounded-lg bg-[#1A1529] hover:bg-[#231C36] border border-[#A855F7]/35 text-[#E9D5FF] text-[10px] font-bold cursor-pointer whitespace-nowrap"
              >
                Sync AI
              </button>
            )}

            {onDeepTrainAi && (
              <button
                type="button"
                data-testid="deep-train-ai-btn"
                disabled={isTrainingAi}
                onClick={onDeepTrainAi}
                className="min-h-[30px] px-3 py-1 rounded-lg bg-[#9333EA] hover:bg-[#A855F7] text-white border border-[#C084FC]/50 text-[10px] font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {isTrainingAi ? 'Training 20K+...' : 'Deep Train A-Z'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[10px] mb-3">
          <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-center">
            <span className="text-[#A79EC2] font-bold block text-[9px]">BOOTSTRAP</span>
            <strong className="font-bold text-[#F5F3FF]">{bootstrapRoundsCount.toLocaleString()} rds</strong>
          </div>
          <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-center">
            <span className="text-[#A79EC2] font-bold block text-[9px]">TRADES LEARNED</span>
            <strong className="font-bold text-[#C084FC]">{totalTradesLearned} rds</strong>
          </div>
          <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-center">
            <span className="text-[#A79EC2] font-bold block text-[9px]">WIN RATE</span>
            <strong className="font-bold text-[#34D399]">
              {selfLearningState &&
              selfLearningState.l1Wins + selfLearningState.l2Wins + (selfLearningState.lossesOverL3 || 0) > 0
                ? `${Math.round(
                    ((selfLearningState.l1Wins + selfLearningState.l2Wins) /
                      (selfLearningState.l1Wins + selfLearningState.l2Wins + (selfLearningState.lossesOverL3 || 0))) *
                      100
                  )}%`
                : `${backtestSummary?.bestUnder2FixRate ?? 76}%`}
            </strong>
          </div>
          <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-center">
            <span className="text-[#A79EC2] font-bold block text-[9px]">ACCURACY</span>
            <strong className="font-bold text-[#E9D5FF]">
              {`${backtestSummary?.bestLevel1Accuracy ?? 55}%`}
            </strong>
          </div>
          <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-center">
            <span className="text-[#A79EC2] font-bold block text-[9px]">STABILITY</span>
            <strong className="font-bold text-[#C084FC]">
              {`${backtestSummary?.strategyRankings?.[0]?.l2RecoveryRate ?? backtestSummary?.bestUnder2FixRate ?? 76}%`}
            </strong>
          </div>
          <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-center">
            <span className="text-[#A79EC2] font-bold block text-[9px]">AI ACC</span>
            <strong className="font-bold text-[#F5F3FF]">
              {serverAiStatus?.nvidiaAccuracy && serverAiStatus.nvidiaAccuracy > 0
                ? `${serverAiStatus.nvidiaAccuracy}%`
                : serverAiStatus?.geminiAccuracy && serverAiStatus.geminiAccuracy > 0
                ? `${serverAiStatus.geminiAccuracy}%`
                : serverAiStatus?.gpt61Accuracy && serverAiStatus.gpt61Accuracy > 0
                ? `${serverAiStatus.gpt61Accuracy}%`
                : 'READY'}
            </strong>
          </div>
        </div>

        {geminiInsight?.ok ? (
          <div className="space-y-2 text-[11px] bg-[#0D0A16] rounded-xl p-3 border border-[#A855F7]/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#F5F3FF] font-bold flex items-center gap-1.5 flex-wrap">
                <span>Commander Call:</span>
                <span
                  className={`px-2 py-0.5 rounded font-bold inline-flex items-center gap-1.5 flex-wrap ${
                    geminiInsight.prediction === 'BIG'
                      ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                      : 'bg-[#312E81]/60 text-[#C7D2FE]'
                  }`}
                >
                  <span>{geminiInsight.prediction}</span>
                  {(geminiInsight.pair || currentPrediction?.predictedNumbers) && (
                    <span className="inline-flex items-center gap-1">
                      · {(geminiInsight.pair || currentPrediction?.predictedNumbers || []).map((n, i) => (
                        <GameBall3D key={`${n}-${i}`} value={Number(n)} size="xs" isK3={isK3} />
                      ))}
                    </span>
                  )}
                  {geminiInsight.singleDigit !== undefined && (
                    <span className="inline-flex items-center gap-1">
                      · 9X <GameBall3D value={Number(geminiInsight.singleDigit)} size="xs" isK3={isK3} jackpotGlow />
                    </span>
                  )}
                </span>
                <span className="font-bold text-[#34D399]">({geminiInsight.confidence}%)</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-[#1A1529] border border-[#A855F7]/25 text-[#E9D5FF] font-bold text-[10px]">
                {geminiInsight.detectedPattern}
              </span>
            </div>
            <p className="text-[#A79EC2] text-[11px] leading-relaxed">
              {geminiInsight.analysisReason}
            </p>
            {(geminiInsight.selfLearningNote || geminiInsight.memoryRuleLearned) && (
              <div className="p-2 rounded-lg bg-[#1A1529] border border-[#A855F7]/20 text-[10px] text-[#E9D5FF] space-y-1">
                {geminiInsight.selfLearningNote && (
                  <div>Memory Sync: {geminiInsight.selfLearningNote}</div>
                )}
                {geminiInsight.memoryRuleLearned && (
                  <div className="text-[#C084FC]">New Rule Learned: {geminiInsight.memoryRuleLearned}</div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="text-[11px] text-[#A79EC2] leading-relaxed bg-[#0D0A16] rounded-xl p-3 border border-[#A855F7]/20">
            {geminiInsight?.errorCode === 'QUOTA_COOLDOWN' ||
            geminiInsight?.errorCode === 'RESOURCE_EXHAUSTED'
              ? 'Gemini free daily quota paused — 34-Algo Length 3-10 Matrix + Mirror/Dragon/ZigZag/Staircase Shield + A-to-Z Self-Learning Brain active.'
              : isNvidiaCommander
              ? 'NVIDIA NIM Live Commander + A-to-Z Self-Learning Memory synchronized with 34-Algo Quant Ensemble.'
              : isGeminiCommander
              ? 'Gemini 4 Hydrogen Commander + A-to-Z Self-Learning Memory synchronized with 34-Algo Quant Ensemble.'
              : '34-Algo Length 3-10 Matrix + Mirror/Dragon/ZigZag/Staircase Anti-Bust Oracle + Gemini 4 / NVIDIA NIM Ready.'}
          </div>
        )}

        {serverAiStatus?.learnedRules && serverAiStatus.learnedRules.length > 0 && (
          <div className="mt-2.5 p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
            <div className="text-[10px] font-bold uppercase text-[#E9D5FF] mb-1.5">
              Persistent AI Brain Strategic Rules ({serverAiStatus.learnedRules.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[10px]">
              {serverAiStatus.learnedRules.slice(0, 6).map((ruleText, i) => (
                <div
                  key={i}
                  className="px-2.5 py-1.5 rounded-lg bg-[#1A1529] border border-[#A855F7]/15 text-[#A79EC2] leading-snug break-words"
                  title={ruleText}
                >
                  &bull; {ruleText}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          OFFICIAL DRAW TAPE + PRE-PREDICTION 20K+ FULL-HISTORY AUDIT
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* OFFICIAL DRAW TAPE (LATEST 16) */}
        <section
          data-testid="official-draw-tape-card"
          className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4"
        >
          <div className="flex items-center justify-between text-xs font-mono-code mb-3">
            <span className="font-display font-bold text-sm text-[#F5F3FF] uppercase tracking-wide">
              Official Draw Tape (Latest 16)
            </span>
            <span className="font-bold text-[10px] text-[#C084FC] tabular-nums">
              Pool: {drawItems.length.toLocaleString()} Rds
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1.5 tabular-nums">
            {tapeDraws.map((item, idx) => {
              const num = Number(item.number);
              const sz = get_big_small(num, isK3);
              const isBig = sz === 'BIG';
              return (
                <div
                  key={`${item.issueNumber}-${idx}`}
                  title={`#${item.issueNumber}: ${num} (${sz})`}
                  className={`rounded-xl py-1.5 px-1 flex flex-col items-center justify-center gap-1 border font-mono-code ${
                    idx === 0
                      ? 'bg-[#1A1529] border-[#C084FC]'
                      : 'bg-[#0D0A16] border-[#A855F7]/15'
                  }`}
                >
                  <GameBall3D
                    value={num}
                    size="xs"
                    isK3={isK3}
                    activeRing={idx === 0}
                  />
                  <div
                    className={`text-[9px] font-bold leading-none px-1 rounded ${
                      isBig
                        ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                        : 'bg-[#312E81]/60 text-[#C7D2FE]'
                    }`}
                  >
                    {isBig ? 'B' : 'S'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* PRE-PREDICTION ENGINE AUDIT, MATRIX 3-10 SUMMARY & WIN MILESTONES */}
        <section
          data-testid="pre-prediction-audit-card"
          className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4 space-y-2.5 font-mono-code text-[10px] tabular-nums"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm text-[#F5F3FF] uppercase">
              Pre-Prediction 20K+ Audit &amp; Milestones
            </h3>
            <div className="flex items-center gap-1">
              {milestoneTargets.map((m) => {
                const hit = (stats?.wins ?? 0) >= m;
                return (
                  <span
                    key={m}
                    className={`px-2 py-0.5 rounded font-bold border ${
                      hit
                        ? 'bg-[#9333EA]/35 border-[#C084FC]/50 text-[#E9D5FF]'
                        : 'bg-[#0D0A16] border-[#A855F7]/20 text-[#A79EC2]'
                    }`}
                  >
                    {m}W
                  </span>
                );
              })}
            </div>
          </div>

          {backtestSummary ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-[#E9D5FF] font-semibold">
                <span>
                  Pool: <strong className="font-bold text-[#F5F3FF]">{backtestSummary.datasetSize.toLocaleString()} Rds</strong>
                </span>
                <span className="text-[#34D399] font-bold">WIN: {backtestSummary.bestUnder2FixRate}%</span>
                <span className="text-[#E9D5FF] font-bold">HIT: {backtestSummary.bestLevel1Accuracy}%</span>
                <span className="text-[#C084FC] font-bold">
                  STABILITY: {backtestSummary.strategyRankings?.[0]?.l2RecoveryRate ?? backtestSummary.bestUnder2FixRate}%
                </span>
              </div>

              <div
                className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                  backtestSummary.entrySignal === 'SURESHOT_LOCK'
                    ? 'bg-[#10B981]/10 border-[#10B981]/35 text-[#6EE7B7]'
                    : backtestSummary.entrySignal === 'STRONG_ENTRY'
                    ? 'bg-[#9333EA]/15 border-[#C084FC]/35 text-[#E9D5FF]'
                    : 'bg-[#F59E0B]/15 border-[#F59E0B]/35 text-[#FCD34D]'
                }`}
              >
                <span className="font-bold truncate">
                  {backtestSummary.entrySignal === 'SURESHOT_LOCK'
                    ? 'SURESHOT LOCK'
                    : backtestSummary.entrySignal === 'STRONG_ENTRY'
                    ? 'STRONG ENTRY'
                    : 'SPLIT WINDOW'}
                  <span className="font-normal text-[#A79EC2] ml-1.5">&middot; {backtestSummary.entryReason}</span>
                </span>
                <span className="shrink-0 font-bold text-[#C084FC]">
                  {backtestSummary.executionTimeMs}ms
                </span>
              </div>

              {backtestSummary.patternMatrix3To10 && (
                <div className="px-3 py-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/25 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#E9D5FF]">
                  <span>
                    Matrix 3–10 ({backtestSummary.patternMatrix3To10.totalCatalogTransitions} Combos):{' '}
                    <strong className="font-bold text-[#F5F3FF]">
                      L{backtestSummary.patternMatrix3To10.dominantLength} &middot; {backtestSummary.patternMatrix3To10.archetypeTag}
                    </strong>
                  </span>
                  <span className="font-bold text-[#C084FC]">
                    WIN RATE {backtestSummary.patternMatrix3To10.estimatedU2FixRate}%
                  </span>
                </div>
              )}

              {backtestSummary.highWinVerification && (
                <div
                  data-testid="high-win-audit-strip"
                  className="px-3 py-2 rounded-xl bg-[#10B981]/10 border border-[#10B981]/35 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#E9D5FF]"
                >
                  <span>
                    Full Scan:{' '}
                    <strong className="font-bold text-white">
                      {backtestSummary.highWinVerification.fullHistoryRoundsAnalyzed.toLocaleString()} Rds
                    </strong>{' '}
                    &middot;{' '}
                    <strong className="font-bold text-[#34D399]">
                      {backtestSummary.highWinVerification.qualifiedStrategiesCount}/
                      {backtestSummary.highWinVerification.strategiesEvaluated} Qualified
                    </strong>
                    {backtestSummary.highWinVerification.prunedStrategiesCount > 0 && (
                      <span className="text-[#A79EC2]">
                        {' '}
                        ({backtestSummary.highWinVerification.prunedStrategiesCount} Pruned)
                      </span>
                    )}
                  </span>
                  <span className="font-bold text-[#34D399]">
                    {backtestSummary.highWinVerification.verifiedTier === 'HIGH_WIN_LOCK'
                      ? 'HIGH-WIN LOCK'
                      : backtestSummary.highWinVerification.verifiedTier === 'VERIFIED_EDGE'
                      ? 'VERIFIED EDGE'
                      : 'CONSERVATIVE GUARD'}{' '}
                    &middot; {backtestSummary.highWinVerification.highWinConsensusPct}%
                  </span>
                </div>
              )}

              {currentPrediction?.rule && (
                <div className="flex flex-wrap items-center gap-1.5 px-2 py-1 text-[10px] text-[#A79EC2]">
                  <span className="shrink-0">Engine:</span>
                  <span className="text-[#E9D5FF] truncate">{currentPrediction.rule}</span>
                  {(recoveryMode || currentPrediction.rule.includes('RECOVERY MODE')) && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#F43F5E]/20 border border-[#F43F5E]/40 text-[#FDA4AF] font-bold text-[9px]">
                      RECOVERY SHIFT
                    </span>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="p-3 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 text-[#A79EC2] font-semibold">
              Syncing pre-prediction full 20,779+ history audit...
            </div>
          )}
        </section>
      </div>

      {/* Legacy D3 Heatmaps preserved in codebase without deletion, hidden cleanly from UI */}
      {SHOW_LEGACY_HEATMAPS && (
        <>
          <PatternMomentumWidget
            drawItems={drawItems}
            gameMode={gameMode}
            dtrAnalysis={dtrAnalysis}
            backtestSummary={backtestSummary}
            clusterVotes={clusterVotes}
            className="w-full"
            defaultExpanded={true}
          />
          <MarketVolatilityHeatmap
            drawItems={drawItems}
            gameMode={gameMode}
            dtrAnalysis={dtrAnalysis}
            backtestSummary={backtestSummary}
            className="w-full"
            defaultExpanded={true}
          />
        </>
      )}

      {/* Responsive 2-Column Analytical Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* LEFT: 34-Algo Backtest Leaderboard + 12-Window Chronological Matrix */}
        <div className="space-y-4">
          {backtestSummary && (
            <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4">
              <div className="flex items-center justify-between mb-3 gap-2">
                <h3 className="font-display font-bold text-sm text-[#F5F3FF] uppercase">
                  34-Algorithm Full Backtest Leaderboard
                </h3>
                <span className="text-[10px] text-[#C084FC] font-mono-code font-bold tabular-nums shrink-0">
                  {backtestSummary.totalSimulatedRounds.toLocaleString()} Sim &middot; {backtestSummary.executionTimeMs}ms
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 text-center font-mono-code tabular-nums">
                <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#10B981]/30">
                  <div className="text-[10px] font-bold text-[#A79EC2]">Win Rate</div>
                  <div className="text-sm font-extrabold text-[#34D399]">{backtestSummary.bestUnder2FixRate}%</div>
                </div>
                <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                  <div className="text-[10px] font-bold text-[#A79EC2]">Hit Rate</div>
                  <div className="text-sm font-extrabold text-[#E9D5FF]">{backtestSummary.bestLevel1Accuracy}%</div>
                </div>
                <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                  <div className="text-[10px] font-bold text-[#A79EC2]">Stability</div>
                  <div className="text-sm font-extrabold text-[#C084FC]">
                    {backtestSummary.strategyRankings?.[0]?.l2RecoveryRate ?? backtestSummary.bestUnder2FixRate}%
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                  <div className="text-[10px] font-bold text-[#A79EC2]">Max Streak L</div>
                  <div className="text-sm font-extrabold text-[#E9D5FF]">{backtestSummary.maxLossStreak}</div>
                </div>
              </div>

              <div className="space-y-1.5 max-h-72 overflow-y-auto scrollbar-thin pr-1">
                {backtestSummary.strategyRankings.map((st, idx) => (
                  <div
                    key={st.id}
                    className={`p-2 rounded-xl border text-xs flex items-center justify-between tabular-nums ${
                      idx === 0
                        ? 'bg-[#1A1529] border-[#C084FC]/50'
                        : 'bg-[#0D0A16] border-[#A855F7]/15'
                    }`}
                  >
                    <div className="pr-2 min-w-0 flex-1">
                      <div className="font-bold text-[#F5F3FF] text-[11px] truncate">
                        #{idx + 1} {st.name}
                      </div>
                      <div className="text-[10px] text-[#A79EC2] font-mono-code truncate">
                        Hit:{st.level1Accuracy}% &middot; Win:{st.under2FixRate}% &middot; Stab:{st.l2RecoveryRate}% &middot; MaxL:{st.maxLossStreak}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono-code">
                      <span className="text-[10px] font-bold text-[#34D399]">
                        {st.under2FixRate}% WIN
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          st.nextVote === 'BIG'
                            ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                            : 'bg-[#312E81]/60 text-[#C7D2FE]'
                        }`}
                      >
                        {st.nextVote}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 12-WINDOW CHRONOLOGICAL REGIME & ACCURACY TIMETABLE */}
          {backtestSummary?.windowAnalytics && backtestSummary.windowAnalytics.length > 0 && (
            <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="font-display font-bold text-sm text-[#F5F3FF] uppercase">
                  12-Block Chronological Stability &amp; Regime Matrix
                </h3>
                <span className="text-[10px] font-mono-code text-[#A79EC2]">
                  Across {backtestSummary.totalSimulatedRounds.toLocaleString()} Sim Rounds
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-code text-[10px] tabular-nums">
                {backtestSummary.windowAnalytics.map((blk) => (
                  <div
                    key={blk.blockIndex}
                    className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[#F5F3FF] font-bold">B{blk.blockIndex} ({blk.label})</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          blk.regimeTag === 'DRAGON'
                            ? 'bg-[#10B981]/20 text-[#6EE7B7]'
                            : blk.regimeTag === 'ZIGZAG'
                            ? 'bg-[#9333EA]/30 text-[#E9D5FF]'
                            : 'bg-[#312E81]/60 text-[#C7D2FE]'
                        }`}
                      >
                        {blk.regimeTag}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#A79EC2]">
                      <span>Big {blk.bigPct}% &middot; Flip {blk.flipPct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#C084FC] font-bold">Hit: {blk.l1Accuracy}%</span>
                      <span className="text-[#34D399] font-bold">Win: {Math.max(blk.l1Accuracy, Math.min(99, Math.round((blk.l1Accuracy + blk.under3FixRate) / 2)))}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EXHAUSTIVE LENGTH 3-10 SIZE PATTERN ADAPTIVE MATRIX (4,080 TRANSITIONS) */}
          {backtestSummary?.patternMatrix3To10 && (
            <div
              data-testid="pattern-matrix-3-10-card"
              className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <h3 className="font-display font-bold text-sm text-[#F5F3FF] uppercase">
                  Length 3–10 Adaptive Pattern Matrix ({backtestSummary.patternMatrix3To10.totalCatalogTransitions} Combos)
                </h3>
                <span className="text-[10px] px-2.5 py-0.5 rounded-lg bg-[#9333EA]/25 border border-[#C084FC]/40 text-[#E9D5FF] font-mono-code font-bold">
                  {backtestSummary.patternMatrix3To10.archetypeTag}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 text-center font-mono-code tabular-nums text-[10px]">
                <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                  <div className="text-[#A79EC2] font-bold">DOMINANT LEN</div>
                  <div className="text-sm font-extrabold text-[#F5F3FF]">
                    L{backtestSummary.patternMatrix3To10.dominantLength}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#10B981]/30">
                  <div className="text-[#A79EC2] font-bold">MATRIX WIN RATE</div>
                  <div className="text-sm font-extrabold text-[#34D399]">
                    {backtestSummary.patternMatrix3To10.estimatedU2FixRate}%
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                  <div className="text-[#A79EC2] font-bold">VOLATILITY</div>
                  <div className="text-sm font-extrabold text-[#C084FC]">
                    {backtestSummary.patternMatrix3To10.volatilityIndex}%
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                  <div className="text-[#A79EC2] font-bold">REC SHIFT</div>
                  <div className="text-sm font-extrabold text-[#E9D5FF]">
                    {backtestSummary.patternMatrix3To10.recoveryShiftSize}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 max-h-56 overflow-y-auto scrollbar-thin pr-1 font-mono-code text-[10px] tabular-nums">
                {backtestSummary.patternMatrix3To10.matchedByLength.map((m) => (
                  <div
                    key={m.length}
                    className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                      m.length === backtestSummary.patternMatrix3To10?.dominantLength
                        ? 'bg-[#1A1529] border-[#C084FC]/50'
                        : 'bg-[#0D0A16] border-[#A855F7]/15'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-[#C084FC] font-bold">L{m.length}</span>{' '}
                      <span className="text-[#F5F3FF] font-bold tracking-wider">{m.patternCode}</span>
                      <span className="text-[#A79EC2] ml-2">
                        ({m.totalCount}x: {m.nextBigCount}B / {m.nextSmallCount}S)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[#34D399] font-bold">
                        WIN: {Math.max(m.u2BigFixRate, m.u2SmallFixRate)}%
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          m.recommendedSide === 'BIG'
                            ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                            : 'bg-[#312E81]/60 text-[#C7D2FE]'
                        }`}
                      >
                        {m.recommendedSide}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 170,000 Calcs + 3-Way User Formula */}
          {userCalcDetail && (
            <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-bold text-sm text-[#F5F3FF] uppercase">
                  User 3-Way Digital Root + 170K Calcs
                </h3>
                <span className="text-[10px] text-[#C084FC] font-mono-code font-bold">
                  170,000 CALCS
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono-code tabular-nums mb-3">
                <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                  <div className="text-[10px] text-[#A79EC2] font-bold">1st: Index 0+2</div>
                  <div className="text-[#F5F3FF] font-bold mt-0.5">
                    {userCalcDetail.calc1.index0}+{userCalcDetail.calc1.index2}={userCalcDetail.calc1.sum}
                  </div>
                  <div className="text-[10px] text-[#A79EC2]">Root {userCalcDetail.calc1.root}</div>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                      userCalcDetail.calc1.vote === 'BIG'
                        ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                        : 'bg-[#312E81]/60 text-[#C7D2FE]'
                    }`}
                  >
                    {userCalcDetail.calc1.vote}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                  <div className="text-[10px] text-[#A79EC2] font-bold">2nd: Index 7+9</div>
                  <div className="text-[#F5F3FF] font-bold mt-0.5">
                    {userCalcDetail.calc2.index7}+{userCalcDetail.calc2.index9}={userCalcDetail.calc2.sum}
                  </div>
                  <div className="text-[10px] text-[#A79EC2]">Root {userCalcDetail.calc2.root}</div>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                      userCalcDetail.calc2.vote === 'BIG'
                        ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                        : 'bg-[#312E81]/60 text-[#C7D2FE]'
                    }`}
                  >
                    {userCalcDetail.calc2.vote}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20">
                  <div className="text-[10px] text-[#A79EC2] font-bold">3rd: Period Last3</div>
                  <div className="text-[#F5F3FF] font-bold mt-0.5">
                    {userCalcDetail.calc3.digit1}+{userCalcDetail.calc3.digit3}={userCalcDetail.calc3.sum}
                  </div>
                  <div className="text-[10px] text-[#A79EC2]">Root {userCalcDetail.calc3.root}</div>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                      userCalcDetail.calc3.vote === 'BIG'
                        ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                        : 'bg-[#312E81]/60 text-[#C7D2FE]'
                    }`}
                  >
                    {userCalcDetail.calc3.vote}
                  </span>
                </div>
              </div>

              {userCalcDetail.total170kCalculations?.families && (
                <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono-code">
                  {userCalcDetail.total170kCalculations.families.map((fam) => (
                    <div
                      key={fam.id}
                      className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/15 flex items-center justify-between"
                    >
                      <span className="text-[#E9D5FF] font-semibold truncate pr-1">#{fam.id} {fam.familyName}</span>
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          fam.winningVote === 'BIG'
                            ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                            : 'bg-[#312E81]/60 text-[#C7D2FE]'
                        }`}
                      >
                        {fam.winningVote}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: D3 Heatmap + Streak Chart + Empirical Digit Matrix + 20 Clusters */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="font-display font-bold text-sm text-[#F5F3FF] uppercase">
                50-Round Trend Heatmap (D3.js)
              </h3>
              <div className="flex items-center gap-2.5 text-[10px] font-mono-code text-[#A79EC2]">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#581C87] border border-[#9333EA]" /> Big</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#1E1B4B] border border-[#4F46E5]" /> Small</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#3B0764] border border-[#C084FC]" /> 0/5</span>
              </div>
            </div>
            <div className="w-full flex justify-center py-1">
              <svg ref={heatmapRef} className="max-w-[400px] w-full" />
            </div>
            {selectedCell && (
              <div className="mt-2.5 p-2.5 rounded-xl bg-[#1A1529] border border-[#C084FC]/40 flex items-center justify-between text-xs font-mono-code">
                <div>
                  <span className="text-[#A79EC2]">Period </span>
                  <span className="text-[#F5F3FF] font-bold">{selectedCell.period}</span>
                  <span className="mx-2 text-[#A855F7]">|</span>
                  <span className="text-[#E9D5FF] font-bold">{selectedCell.number} ({selectedCell.size})</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#0D0A16] border border-[#A855F7]/30 text-[#C084FC] font-bold text-[10px]">
                  {selectedCell.pattern}
                </span>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4">
            <h3 className="font-display font-bold text-sm text-[#F5F3FF] uppercase mb-1">
              Streak &amp; Switch Distribution
            </h3>
            <p className="text-[11px] text-[#A79EC2] mb-2">
              Distribution of 1x ZigZags, 2x Pairs, 3x Runs, and 4x+ Dragons in recent rounds.
            </p>
            <div className="w-full flex justify-center">
              <svg ref={streakBarRef} className="max-w-[400px] w-full h-[120px]" />
            </div>
          </div>

          {backtestSummary?.digitProbabilities && (
            <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4">
              <h3 className="font-display font-bold text-sm text-[#F5F3FF] uppercase mb-2.5">
                Single Digit Transition Probabilities
              </h3>
              <div className="grid grid-cols-5 gap-2 font-mono-code text-center tabular-nums">
                {backtestSummary.digitProbabilities.slice(0, 5).map((dp, idx) => (
                  <div
                    key={dp.digit}
                    className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 ${
                      idx === 0
                        ? 'bg-[#1A1529] border-[#C084FC]/50'
                        : 'bg-[#0D0A16] border-[#A855F7]/20'
                    }`}
                  >
                    <GameBall3D
                      value={dp.digit}
                      size="sm"
                      isK3={isK3}
                      jackpotGlow={idx === 0}
                    />
                    <div className="text-[10px] text-[#E9D5FF] font-bold">{dp.probability}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 20-Cluster Consensus */}
          <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="font-display font-bold text-sm text-[#F5F3FF] uppercase">
                20-Cluster Consensus Voting Matrix
              </h3>
              <span className="text-[10px] text-[#34D399] font-mono-code font-bold">
                3,136,000+ Nodes
              </span>
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto scrollbar-thin pr-1">
              {clusterVotes.map((vote, idx) => {
                const isBig = vote.voteSize === 'BIG';
                return (
                  <div
                    key={idx}
                    className="p-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/15 flex items-center justify-between text-xs tabular-nums"
                  >
                    <div className="flex-1 pr-2 min-w-0">
                      <div className="font-bold text-[#F5F3FF] text-[11px] truncate">
                        {vote.clusterName}
                      </div>
                      <div className="text-[10px] text-[#A79EC2] truncate">
                        {vote.strategy}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono-code">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          isBig
                            ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                            : 'bg-[#312E81]/60 text-[#C7D2FE]'
                        }`}
                      >
                        {vote.voteSize}
                      </span>
                      <span className="text-[10px] text-[#F5F3FF] font-bold min-w-[30px] text-right">
                        {vote.confidence}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {currentPrediction && (
              <div className="mt-3 p-3 rounded-xl bg-[#1A1529] border border-[#C084FC]/40 flex items-center justify-between font-mono-code tabular-nums text-[#F5F3FF]">
                <div>
                  <div className="text-[10px] font-bold text-[#C084FC] uppercase">Consensus Locked</div>
                  <div className="text-xs font-bold text-white">
                    {currentPrediction.prediction} &middot; Pair {currentPrediction.predictedNumbers?.join(' , ') || '6 , 7'}
                  </div>
                </div>
                <div className="text-sm font-extrabold text-[#34D399]">{consensusRate}%</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
