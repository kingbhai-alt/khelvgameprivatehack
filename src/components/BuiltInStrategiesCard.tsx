import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BUILTIN_STRATEGY_CATALOG,
  BuiltInStrategiesAnalysis,
  BuiltInStrategyConfig,
  DEFAULT_BUILTIN_STRATEGY_CONFIG,
  normalizeBuiltInConfig,
} from '../logic/builtInStrategiesEngine';
import { sfx } from '../utils/audio';
import { GameBall3D } from './GameBall3D';

interface BuiltInStrategiesCardProps {
  config: BuiltInStrategyConfig;
  analysis?: BuiltInStrategiesAnalysis;
  onSaveAndApply: (nextConfig: BuiltInStrategyConfig) => void;
  compact?: boolean;
}

export const BuiltInStrategiesCard: React.FC<BuiltInStrategiesCardProps> = ({
  config,
  analysis,
  onSaveAndApply,
  compact = false,
}) => {
  const [draftConfig, setDraftConfig] = useState<BuiltInStrategyConfig>(() =>
    normalizeBuiltInConfig(config)
  );
  const [justApplied, setJustApplied] = useState(false);

  useEffect(() => {
    setDraftConfig(normalizeBuiltInConfig(config));
  }, [config]);

  const hasUnsavedChanges = BUILTIN_STRATEGY_CATALOG.some(
    (s) => draftConfig[s.id] !== config[s.id]
  );

  const enabledDraftCount = BUILTIN_STRATEGY_CATALOG.filter((s) => draftConfig[s.id]).length;

  const handleToggle = (id: keyof BuiltInStrategyConfig) => {
    sfx.click();
    setDraftConfig((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleEnableAll = () => {
    sfx.click();
    const allOn = { ...DEFAULT_BUILTIN_STRATEGY_CONFIG };
    setDraftConfig(allOn);
    onSaveAndApply(allOn);
    setJustApplied(true);
    setTimeout(() => setJustApplied(false), 1800);
  };

  const handleSaveAndApply = () => {
    sfx.click();
    onSaveAndApply(normalizeBuiltInConfig(draftConfig));
    setJustApplied(true);
    setTimeout(() => setJustApplied(false), 1800);
  };

  const champId = analysis?.championStrategy?.id;

  return (
    <motion.section
      data-testid="builtin-strategies-card"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl hp-panel border border-[#A855F7]/35 p-3.5 sm:p-5 space-y-3.5 text-[#F5F3FF] shadow-[0_16px_48px_-16px_rgba(147,51,234,0.35)] relative overflow-hidden"
    >
      {/* Background Luminous Radial Sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 w-44 h-44 rounded-full bg-[#9333EA]/15 blur-[60px]"
      />

      {/* Top Header Strip matching ENABLE BUILT-IN STRATEGIES */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.07]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#06B6D4]/25 to-[#9333EA]/25 border border-[#22D3EE]/50 font-display font-bold text-[10px] sm:text-[11px] tracking-wider uppercase text-[#67E8F9] shrink-0 shadow-[0_0_12px_rgba(6,182,212,0.25)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-pulse" />
            <span>6 BUILT-IN STRATEGIES</span>
          </div>
          <span className="font-mono-code text-[11px] font-extrabold text-[#34D399] tabular-nums whitespace-nowrap bg-[#0B0814] px-2 py-0.5 rounded-md border border-[#34D399]/30">
            {enabledDraftCount}/6 ACTIVE
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-mono-code text-[10px] tabular-nums">
          {analysis && (
            <span className="px-2.5 py-1 rounded-lg bg-[#0B0814] border border-[#10B981]/40 text-[#34D399] font-extrabold whitespace-nowrap shadow-[0_0_10px_rgba(16,185,129,0.2)]">
              {analysis.consensusSize} · {analysis.combinedCausalU2Pct}% HIT RATE
            </span>
          )}
          {enabledDraftCount < 6 && (
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handleEnableAll}
              className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#7E22CE] to-[#9333EA] hover:from-[#9333EA] hover:to-[#A855F7] border border-[#C084FC]/60 text-white font-extrabold cursor-pointer whitespace-nowrap shadow-[0_4px_16px_rgba(147,51,234,0.4)]"
            >
              ENABLE ALL 6
            </motion.button>
          )}
        </div>
      </div>

      {/* Strategy Switch List */}
      <div className={compact ? 'space-y-2' : 'grid grid-cols-1 md:grid-cols-2 gap-2.5 relative z-10'}>
        {BUILTIN_STRATEGY_CATALOG.map((meta) => {
          const isOn = draftConfig[meta.id];
          const liveVote = analysis?.strategies.find((s) => s.id === meta.id);
          const isChampion = champId === meta.id;

          return (
            <motion.div
              key={meta.id}
              whileHover={{ y: -1 }}
              transition={{ duration: 0.15 }}
              className={`relative flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-all ${
                isChampion && isOn
                  ? 'bg-gradient-to-r from-[#17112E] to-[#101F1D] border-[#10B981]/60 shadow-[0_0_18px_rgba(16,185,129,0.18)]'
                  : isOn
                  ? 'bg-[#0E0B1A] border-[#A855F7]/30 shadow-[0_4px_16px_rgba(0,0,0,0.4)]'
                  : 'bg-[#0B0814]/60 border-white/[0.06] opacity-65'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display font-bold text-xs sm:text-[13px] text-[#F8F6FF]">
                    {meta.name}
                  </span>
                  {isChampion && isOn && (
                    <span className="px-1.5 py-0.2 rounded font-mono-code text-[9px] font-extrabold uppercase bg-[#10B981]/25 border border-[#34D399]/60 text-[#6EE7B7] tracking-wider">
                      ★ TOP WINNER
                    </span>
                  )}
                  {liveVote && (
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono-code text-[9px] font-bold ${
                        liveVote.vote === 'BIG'
                          ? 'bg-[#9333EA]/35 border border-[#C084FC]/35 text-[#E9D5FF]'
                          : 'bg-[#312E81]/60 border border-[#818CF8]/35 text-[#C7D2FE]'
                      }`}
                    >
                      {liveVote.vote} · {liveVote.trailU2Pct}% WIN
                    </span>
                  )}
                </div>
                {!compact && (
                  <p className="text-[10px] text-[#A79EC2] leading-snug mt-0.5 truncate">
                    {meta.description}
                  </p>
                )}
                {liveVote && (
                  <div className="font-mono-code text-[9px] text-[#A79EC2] tabular-nums mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>
                      HIT: <strong className="text-[#E9D5FF]">{liveVote.trailL1Pct}%</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      9X: <GameBall3D value={liveVote.preferredDigit} size="xs" />
                    </span>
                    <span className="truncate text-[#C084FC]">{liveVote.signalNote}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isOn}
                aria-label={`Toggle ${meta.name}`}
                data-testid={`strategy-toggle-${meta.id}`}
                onClick={() => handleToggle(meta.id)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  isOn
                    ? 'bg-[#10B981] border-[#34D399] shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                    : 'bg-[#1A1529] border-[#A855F7]/30'
                }`}
              >
                <motion.span
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md ${
                    isOn ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Live Fusion Telemetry Strip */}
      {analysis && (
        <div className="relative z-10 px-3.5 py-2.5 rounded-xl bg-[#090712] border border-[#A855F7]/30 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px] tabular-nums shadow-inner">
          <span className="text-[#A79EC2] flex flex-wrap items-center gap-1.5">
            <span>High-Win Consensus:</span>
            <strong className="text-[#F8F6FF]">
              {analysis.consensusSize} ({analysis.alignedCount}/{Math.max(1, analysis.enabledCount)} Aligned)
            </strong>
            <span className="inline-flex items-center gap-1">
              · Pair <GameBall3D value={analysis.preferredPair[0]} size="xs" />
              <GameBall3D value={analysis.preferredPair[1]} size="xs" />
            </span>
            <span className="inline-flex items-center gap-1">
              · 9X <GameBall3D value={analysis.preferredSingleDigit9X} size="xs" jackpotGlow />
            </span>
          </span>
          <span className="text-[#C084FC] font-extrabold bg-[#16102B] px-2 py-0.5 rounded border border-[#C084FC]/30">
            Hit {analysis.combinedCausalL1Pct}% · Win Rate {analysis.combinedCausalU2Pct}%
          </span>
        </div>
      )}

      {/* SAVE & APPLY SETTINGS Action Button */}
      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        type="button"
        data-testid="save-apply-strategies-btn"
        onClick={handleSaveAndApply}
        className={`relative z-10 w-full min-h-[42px] py-2 px-4 rounded-xl font-display font-extrabold text-xs tracking-wider uppercase transition-all cursor-pointer border shadow-lg ${
          justApplied
            ? 'bg-[#059669] border-[#6EE7B7] text-white shadow-[0_0_20px_rgba(16,185,129,0.4)]'
            : hasUnsavedChanges
            ? 'bg-gradient-to-r from-[#10B981] to-[#059669] hover:from-[#059669] hover:to-[#047857] border-[#34D399] text-[#052E16] shadow-[0_4px_20px_rgba(16,185,129,0.35)] animate-pulse'
            : 'bg-gradient-to-r from-[#10B981]/90 to-[#059669]/90 hover:from-[#10B981] hover:to-[#059669] border-[#34D399]/70 text-[#052E16]'
        }`}
      >
        {justApplied
          ? '✓ SETTINGS SAVED & APPLIED TO PREDICTOR'
          : hasUnsavedChanges
          ? '⚡ SAVE & APPLY HIGH-WIN SETTINGS (PENDING)'
          : '✓ SAVE & APPLY SETTINGS'}
      </motion.button>
    </motion.section>
  );
};
