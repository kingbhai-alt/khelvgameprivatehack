import React, { useEffect, useState } from 'react';
import {
  BUILTIN_STRATEGY_CATALOG,
  BuiltInStrategiesAnalysis,
  BuiltInStrategyConfig,
  DEFAULT_BUILTIN_STRATEGY_CONFIG,
  normalizeBuiltInConfig,
} from '../logic/builtInStrategiesEngine';
import { sfx } from '../utils/audio';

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

  return (
    <section
      data-testid="builtin-strategies-card"
      className="rounded-2xl bg-[#13101E] border border-[#A855F7]/30 p-3.5 sm:p-4 space-y-3 text-[#F5F3FF]"
    >
      {/* Top Header Strip matching ENABLE BUILT-IN STRATEGIES */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-[#06B6D4]/20 border border-[#22D3EE]/50 font-display font-bold text-[10px] sm:text-[11px] tracking-wider uppercase text-[#67E8F9] shrink-0">
            ENABLE BUILT-IN STRATEGIES
          </span>
          <span className="font-mono-code text-[10px] font-bold text-[#34D399] tabular-nums whitespace-nowrap">
            {enabledDraftCount}/6 ON
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-mono-code text-[10px] tabular-nums">
          {analysis && (
            <span className="px-2 py-0.5 rounded-md bg-[#0D0A16] border border-[#10B981]/35 text-[#34D399] font-bold whitespace-nowrap">
              {analysis.consensusSize} · {analysis.combinedCausalU2Pct}% U2
            </span>
          )}
          {enabledDraftCount < 6 && (
            <button
              type="button"
              onClick={handleEnableAll}
              className="px-2 py-0.5 rounded-md bg-[#9333EA]/25 hover:bg-[#9333EA]/40 border border-[#C084FC]/45 text-[#E9D5FF] font-bold cursor-pointer whitespace-nowrap"
            >
              ALL 6
            </button>
          )}
        </div>
      </div>

      {/* Strategy Switch List */}
      <div className={compact ? 'space-y-1.5' : 'grid grid-cols-1 md:grid-cols-2 gap-2'}>
        {BUILTIN_STRATEGY_CATALOG.map((meta) => {
          const isOn = draftConfig[meta.id];
          const liveVote = analysis?.strategies.find((s) => s.id === meta.id);
          return (
            <div
              key={meta.id}
              className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border transition-colors ${
                isOn
                  ? 'bg-[#0D0A16] border-[#10B981]/35'
                  : 'bg-[#0D0A16]/60 border-[#A855F7]/15 opacity-70'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display font-bold text-xs sm:text-[13px] text-[#F5F3FF]">
                    {meta.name}
                  </span>
                  {liveVote && (
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono-code text-[9px] font-bold ${
                        liveVote.vote === 'BIG'
                          ? 'bg-[#9333EA]/35 text-[#E9D5FF]'
                          : 'bg-[#312E81]/60 text-[#C7D2FE]'
                      }`}
                    >
                      {liveVote.vote} · {liveVote.trailU2Pct}% U2
                    </span>
                  )}
                </div>
                {!compact && (
                  <p className="text-[10px] text-[#A79EC2] leading-snug mt-0.5 truncate">
                    {meta.description}
                  </p>
                )}
                {liveVote && (
                  <div className="font-mono-code text-[9px] text-[#A79EC2] tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span>L1: <strong className="text-[#E9D5FF]">{liveVote.trailL1Pct}%</strong></span>
                    <span>9X: <strong className="text-[#34D399]">[{liveVote.preferredDigit}]</strong></span>
                    <span className="truncate">{liveVote.signalNote}</span>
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
                    ? 'bg-[#10B981] border-[#34D399]'
                    : 'bg-[#1A1529] border-[#A855F7]/30'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isOn ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      {/* Live Fusion Telemetry Strip */}
      {analysis && (
        <div className="px-3 py-2 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px] tabular-nums">
          <span className="text-[#A79EC2]">
            Fusion Call:{' '}
            <strong className="text-[#F5F3FF]">
              {analysis.consensusSize} ({analysis.alignedCount}/{Math.max(1, analysis.enabledCount)})
            </strong>{' '}
            · Pair <strong className="text-[#E9D5FF]">[{analysis.preferredPair[0]},{analysis.preferredPair[1]}]</strong>{' '}
            · 9X <strong className="text-[#34D399]">[{analysis.preferredSingleDigit9X}]</strong>
          </span>
          <span className="text-[#C084FC] font-bold">
            Causal L1 {analysis.combinedCausalL1Pct}% · 1-2 LVL {analysis.combinedCausalU2Pct}%
          </span>
        </div>
      )}

      {/* SAVE & APPLY SETTINGS Action Button */}
      <button
        type="button"
        data-testid="save-apply-strategies-btn"
        onClick={handleSaveAndApply}
        className={`w-full min-h-[38px] py-2 px-4 rounded-xl font-display font-extrabold text-xs tracking-wider uppercase transition-all cursor-pointer border ${
          justApplied
            ? 'bg-[#059669] border-[#6EE7B7] text-white'
            : hasUnsavedChanges
            ? 'bg-[#10B981] hover:bg-[#059669] border-[#34D399] text-[#052E16]'
            : 'bg-[#10B981]/90 hover:bg-[#10B981] border-[#34D399]/70 text-[#052E16]'
        }`}
      >
        {justApplied
          ? 'SETTINGS SAVED & APPLIED'
          : hasUnsavedChanges
          ? 'SAVE & APPLY SETTINGS (PENDING)'
          : 'SAVE & APPLY SETTINGS'}
      </button>
    </section>
  );
};
