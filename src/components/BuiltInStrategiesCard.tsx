import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, ChevronDown } from 'lucide-react';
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
  defaultVisible?: boolean;
}

export const BuiltInStrategiesCard: React.FC<BuiltInStrategiesCardProps> = ({
  config,
  analysis,
  onSaveAndApply,
  compact = false,
  defaultVisible = true,
}) => {
  const visibilityStorageKey = compact
    ? 'bp_builtin_strategies_visible_compact_v1'
    : 'bp_builtin_strategies_visible_full_v1';

  const [draftConfig, setDraftConfig] = useState<BuiltInStrategyConfig>(() =>
    normalizeBuiltInConfig(config)
  );
  const [justApplied, setJustApplied] = useState(false);
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    try {
      if (typeof localStorage === 'undefined') return defaultVisible;
      const saved = localStorage.getItem(visibilityStorageKey);
      if (saved === '0') return false;
      if (saved === '1') return true;
    } catch {
      // Ignore storage access errors
    }
    return defaultVisible;
  });

  useEffect(() => {
    setDraftConfig(normalizeBuiltInConfig(config));
  }, [config]);

  const handleToggleVisibility = () => {
    sfx.click();
    setIsVisible((prev) => {
      const next = !prev;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(visibilityStorageKey, next ? '1' : '0');
        }
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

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
      className={`rounded-2xl hp-panel border border-[#A855F7]/35 p-3.5 sm:p-5 text-[#F5F3FF] shadow-[0_16px_48px_-16px_rgba(147,51,234,0.35)] relative overflow-hidden ${
        isVisible ? 'space-y-3.5' : 'space-y-0'
      }`}
    >
      {/* Background Luminous Radial Sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 w-44 h-44 rounded-full bg-[#9333EA]/15 blur-[60px]"
      />

      {/* Top Header Strip */}
      <div
        className={`relative z-10 flex flex-wrap items-center justify-between gap-2 ${
          isVisible ? 'pb-2.5 border-b border-white/[0.07]' : ''
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 font-display font-bold text-xs tracking-wider uppercase text-[#E9D5FF] shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] shadow-[0_0_8px_#22D3EE]" />
            <span>{BUILTIN_STRATEGY_CATALOG.length} Built-In Strategies</span>
          </div>
          <span className="font-mono-code text-[10px] font-bold text-[#34D399] tabular-nums whitespace-nowrap bg-[#0B0814] px-2 py-0.5 rounded-md border border-[#34D399]/30">
            {enabledDraftCount}/{BUILTIN_STRATEGY_CATALOG.length} ACTIVE
          </span>
          {analysis?.entryGrade && (
            <span
              data-testid="entry-grade-badge"
              className={`font-mono-code text-[10px] font-extrabold px-2 py-0.5 rounded-md border whitespace-nowrap ${
                analysis.entryGrade === 'A+'
                  ? 'bg-[#10B981]/20 border-[#34D399]/60 text-[#6EE7B7]'
                  : analysis.entryGrade === 'A'
                  ? 'bg-[#22D3EE]/15 border-[#22D3EE]/50 text-[#67E8F9]'
                  : analysis.entryGrade === 'SKIP'
                  ? 'bg-[#F59E0B]/15 border-[#F59E0B]/50 text-[#FCD34D]'
                  : 'bg-[#1A1529] border-[#A855F7]/35 text-[#E9D5FF]'
              }`}
            >
              GRADE {analysis.entryGrade}
            </span>
          )}
          {!isVisible && hasUnsavedChanges && (
            <span className="font-mono-code text-[9px] font-bold text-[#FCD34D] bg-[#F59E0B]/15 border border-[#F59E0B]/40 px-1.5 py-0.5 rounded-md whitespace-nowrap">
              UNSAVED
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 font-mono-code text-[10px] tabular-nums">
          {analysis && (
            <span className="px-2 py-0.5 rounded-md bg-[#0B0814] border border-[#10B981]/40 text-[#34D399] font-extrabold whitespace-nowrap">
              {analysis.consensusSize} · {analysis.combinedCausalU2Pct}% 2L WIN
            </span>
          )}
          {isVisible && enabledDraftCount < BUILTIN_STRATEGY_CATALOG.length && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleEnableAll}
              className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#7E22CE] to-[#9333EA] hover:from-[#9333EA] hover:to-[#A855F7] border border-[#C084FC]/60 text-white font-extrabold cursor-pointer whitespace-nowrap"
            >
              ENABLE ALL {BUILTIN_STRATEGY_CATALOG.length}
            </motion.button>
          )}
          <button
            type="button"
            data-testid="toggle-strategies-visibility-btn"
            aria-expanded={isVisible}
            aria-label={isVisible ? 'Hide built-in strategies' : 'Show built-in strategies'}
            onClick={handleToggleVisibility}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1A1529] hover:bg-[#241D3D] border border-[#A855F7]/35 text-[#E9D5FF] font-bold cursor-pointer whitespace-nowrap transition-colors"
          >
            {isVisible ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-[#C084FC]" />
                <span>Hide</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Show</span>
              </>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#A79EC2] transition-transform duration-200 ${
                isVisible ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Collapsible Strategies Body */}
      <AnimatePresence initial={false}>
        {isVisible && (
          <motion.div
            key="builtin-strategies-body"
            data-testid="builtin-strategies-body"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden relative z-10 space-y-3.5"
          >
            {/* Strategy Switch Grid (2-col balanced even in compact mode) */}
            <div
              className={
                compact
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5'
                  : 'grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-0.5'
              }
            >
        {BUILTIN_STRATEGY_CATALOG.map((meta) => {
          const isOn = draftConfig[meta.id];
          const liveVote = analysis?.strategies.find((s) => s.id === meta.id);
          const isChampion = champId === meta.id;

          return (
            <motion.div
              key={meta.id}
              whileHover={{ y: -1 }}
              transition={{ duration: 0.15 }}
              className={`relative flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border transition-all ${
                isChampion && isOn
                  ? 'bg-gradient-to-r from-[#17112E] to-[#101F1D] border-[#10B981]/60 shadow-[0_0_16px_rgba(16,185,129,0.16)]'
                  : isOn
                  ? 'bg-[#0E0B1A] border-[#A855F7]/30'
                  : 'bg-[#0B0814]/60 border-white/[0.06] opacity-65'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display font-bold text-xs text-[#F8F6FF] truncate">
                    {meta.name}
                  </span>
                  {meta.isNew && (
                    <span className="px-1 py-0.5 rounded font-mono-code text-[8px] font-extrabold uppercase bg-[#22D3EE]/20 border border-[#22D3EE]/50 text-[#67E8F9] tracking-wider">
                      NEW
                    </span>
                  )}
                  {isChampion && isOn && (
                    <span className="px-1.5 py-0.5 rounded font-mono-code text-[8px] font-extrabold uppercase bg-[#10B981]/25 border border-[#34D399]/60 text-[#6EE7B7] tracking-wider">
                      ★ TOP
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
                      {liveVote.vote} · {liveVote.trailU2Pct}% 2L
                    </span>
                  )}
                </div>
                {!compact && (
                  <p className="text-[10px] text-[#A79EC2] leading-snug mt-0.5 truncate">
                    {meta.description}
                  </p>
                )}
                {liveVote && (
                  <div className="font-mono-code text-[9px] text-[#A79EC2] tabular-nums mt-1 flex items-center gap-2 min-w-0">
                    <span className="shrink-0">
                      L1 <strong className="text-[#E9D5FF]">{liveVote.trailL1Pct}%</strong>
                    </span>
                    <span className="shrink-0">
                      L2R <strong className="text-[#34D399]">{liveVote.trailL2RescuePct ?? 50}%</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      9X <GameBall3D value={liveVote.preferredDigit} size="xs" />
                    </span>
                    {!compact && (
                      <span className="truncate text-[#C084FC]">{liveVote.signalNote}</span>
                    )}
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
                    ? 'bg-[#10B981] border-[#34D399] shadow-[0_0_10px_rgba(16,185,129,0.4)]'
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

      {/* Live Vita Stream & Streak Telemetry Strip */}
      {analysis?.vitaTelemetry && (
        <div
          data-testid="vita-telemetry-strip"
          className="relative z-10 px-3 py-1.5 rounded-xl bg-[#090B14] border border-[#22D3EE]/30 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px] tabular-nums"
        >
          <span className="flex flex-wrap items-center gap-1.5 text-[#CFFAFE]">
            <span className="px-1.5 py-0.5 rounded bg-[#22D3EE]/20 border border-[#22D3EE]/45 text-[#67E8F9] font-extrabold text-[9px]">
              {analysis.vitaTelemetry.patternName}
            </span>
            <span>
              Vel <strong className={analysis.vitaTelemetry.velocity >= 0 ? 'text-[#34D399]' : 'text-[#FCD34D]'}>{analysis.vitaTelemetry.velocity >= 0 ? '+' : ''}{analysis.vitaTelemetry.velocity.toFixed(2)}</strong>
            </span>
            <span>
              · Cont <strong className="text-[#E9D5FF]">{analysis.vitaTelemetry.contRatePct}%</strong>
            </span>
            <span className="text-[#94A3B8]">
              · {analysis.vitaTelemetry.streamCount}R
            </span>
          </span>
          <span className="flex items-center gap-2 font-bold shrink-0">
            <span className="text-[#22D3EE]">
              SIZE {analysis.vitaTelemetry.sizeAccPct}%
            </span>
            <span className="text-[#FCD34D]">
              1-NUM {analysis.vitaTelemetry.numAccPct}%
            </span>
          </span>
        </div>
      )}

      {/* Live Fusion Telemetry Strip */}
      {analysis && (
        <div className="relative z-10 px-3 py-2 rounded-xl bg-[#090712] border border-[#A855F7]/25 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px] tabular-nums">
          <span className="text-[#A79EC2] flex flex-wrap items-center gap-1.5">
            <span>Consensus:</span>
            <strong className="text-[#F8F6FF]">
              {analysis.consensusSize} ({analysis.alignedCount}/{Math.max(1, analysis.enabledCount)})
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
            L1 {analysis.combinedCausalL1Pct}% · 2L {analysis.combinedCausalU2Pct}% · L2R {analysis.combinedL2RescuePct ?? '--'}%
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
        className={`relative z-10 w-full min-h-[40px] py-2 px-4 rounded-xl font-display font-extrabold text-xs tracking-wider uppercase transition-all cursor-pointer border shadow-lg ${
          justApplied
            ? 'bg-[#059669] border-[#6EE7B7] text-white shadow-[0_0_20px_rgba(16,185,129,0.4)]'
            : hasUnsavedChanges
            ? 'bg-gradient-to-r from-[#10B981] to-[#059669] hover:from-[#059669] hover:to-[#047857] border-[#34D399] text-[#052E16] ring-2 ring-[#34D399]/50 shadow-[0_4px_20px_rgba(16,185,129,0.35)]'
            : 'bg-gradient-to-r from-[#10B981]/90 to-[#059669]/90 hover:from-[#10B981] hover:to-[#059669] border-[#34D399]/70 text-[#052E16]'
        }`}
      >
              {justApplied
                ? '✓ SETTINGS SAVED & APPLIED TO PREDICTOR'
                : hasUnsavedChanges
                ? 'SAVE & APPLY HIGH-WIN SETTINGS (PENDING)'
                : '✓ SAVE & APPLY SETTINGS'}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};
