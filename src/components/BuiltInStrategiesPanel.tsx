import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BUILT_IN_STRATEGY_IDS,
  BUILT_IN_STRATEGY_META,
  BuiltInEnsembleReport,
  BuiltInStrategyId,
  BuiltInStrategySettings,
} from '../logic/builtInStrategyEnsemble';

interface BuiltInStrategiesPanelProps {
  settings: BuiltInStrategySettings;
  report?: BuiltInEnsembleReport | null;
  onSaveSettings: (next: BuiltInStrategySettings) => void;
  compact?: boolean;
  onOpenFullTab?: () => void;
}

export const BuiltInStrategiesPanel: React.FC<BuiltInStrategiesPanelProps> = ({
  settings,
  report,
  onSaveSettings,
  compact = false,
  onOpenFullTab,
}) => {
  const [draft, setDraft] = useState<BuiltInStrategySettings>(settings);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const isDirty =
    draft.autoEnsembleEnabled !== settings.autoEnsembleEnabled ||
    BUILT_IN_STRATEGY_IDS.some((id) => draft.enabled[id] !== settings.enabled[id]);

  const enabledCount = BUILT_IN_STRATEGY_IDS.filter((id) => draft.enabled[id]).length;

  const handleToggleStrategy = (id: BuiltInStrategyId) => {
    setDraft((prev) => ({
      ...prev,
      enabled: {
        ...prev.enabled,
        [id]: !prev.enabled[id],
      },
    }));
  };

  const handleToggleAutoEnsemble = () => {
    setDraft((prev) => ({
      ...prev,
      autoEnsembleEnabled: !prev.autoEnsembleEnabled,
    }));
  };

  const handleEnableAll = () => {
    setDraft({
      autoEnsembleEnabled: true,
      enabled: {
        patternMaster: true,
        frequencyAnalyzer: true,
        hybridIntelligence: true,
        repeatTrade: true,
        upDownTrend: true,
        mathCalculator: true,
      },
    });
  };

  const handleSave = () => {
    onSaveSettings(draft);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1800);
  };

  // Compact Desk Card (Command Desk)
  if (compact) {
    const champion = report?.strategies.find((s) => s.id === report.championId);
    const activeCount = report?.activeStrategyCount ?? enabledCount;

    return (
      <section
        data-testid="compact-ensemble-card"
        className="hp-panel rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold text-[#F8F6FF] tracking-tight truncate">
              Built-In Strategies &amp; Ensemble
            </h3>
            <p className="text-[11px] font-mono-code text-[#9C92B8] tabular-nums truncate mt-0.5">
              {settings.autoEnsembleEnabled ? 'Auto ON' : 'Manual'} · {activeCount}/6 Active
              {report ? ` · ${report.qualifiedStrategyCount} Top` : ''}
            </p>
          </div>
          {onOpenFullTab && (
            <button
              type="button"
              data-testid="open-strategies-tab-btn"
              onClick={onOpenFullTab}
              className="px-3 py-1.5 rounded-lg bg-[#1A152C] hover:bg-[#241D3D] border border-[#C084FC]/25 text-xs font-display font-semibold text-[#E9D5FF] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              Configure
            </button>
          )}
        </div>

        {/* Champion Highlight Row */}
        {report && (
          <div className="rounded-xl bg-[#0B0814] border border-[#10B981]/25 p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-mono-code text-[#34D399] font-semibold tracking-wider uppercase">
                Champion Pick · {champion?.methodTag || 'High-Win'}
              </div>
              <div className="font-display text-base font-bold text-[#F8F6FF] truncate mt-0.5">
                {report.championName}
              </div>
              <div className="text-[10px] font-mono-code text-[#9C92B8] truncate tabular-nums">
                {report.championReason}
              </div>
            </div>
            <div className="text-right shrink-0 font-mono-code tabular-nums">
              <div
                className={`text-sm font-extrabold ${
                  report.ensemblePrediction === 'BIG' ? 'text-[#C084FC]' : 'text-[#818CF8]'
                }`}
              >
                {report.ensemblePrediction}
              </div>
              <div className="text-xs font-bold text-[#34D399]">
                {report.championU2FixRatePct}% 1-2L
              </div>
              <div className="text-[10px] text-[#9C92B8]">
                L1 {report.championL1AccuracyPct}%
              </div>
            </div>
          </div>
        )}

        {/* Ensemble Weight Bar */}
        {report && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono-code tabular-nums">
              <span className="text-[#C084FC] font-semibold">
                BIG {report.ensembleBigWeightPct}% ({report.bigVotes})
              </span>
              <span className="text-[#9C92B8]">
                {report.evaluatedRounds.toLocaleString()} causal rounds
              </span>
              <span className="text-[#818CF8] font-semibold">
                SMALL {report.ensembleSmallWeightPct}% ({report.smallVotes})
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#090710] overflow-hidden flex">
              <motion.div
                className="h-full bg-gradient-to-r from-[#7E22CE] to-[#C084FC]"
                initial={false}
                animate={{ width: `${report.ensembleBigWeightPct}%` }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.div
                className="h-full bg-gradient-to-r from-[#4F46E5] to-[#818CF8]"
                initial={false}
                animate={{ width: `${report.ensembleSmallWeightPct}%` }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        )}

        {/* Mini 6-Strategy Status Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 font-mono-code text-[10px] tabular-nums">
          {BUILT_IN_STRATEGY_IDS.map((id) => {
            const st = report?.strategies.find((s) => s.id === id);
            const isChamp = st?.status === 'CHAMPION';
            const isEnabled = settings.enabled[id];
            return (
              <div
                key={id}
                className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 transition-colors ${
                  isChamp
                    ? 'bg-[#10B981]/12 border-[#10B981]/40 text-[#ECFDF5]'
                    : isEnabled
                    ? 'bg-[#0C0916] border-[#A855F7]/15 text-[#D8D0EC]'
                    : 'bg-[#08060F] border-white/5 text-[#645B7F]'
                }`}
              >
                <span className="truncate font-semibold">{BUILT_IN_STRATEGY_META[id].name.split(' ')[0]}</span>
                <span
                  className={`font-bold shrink-0 ${
                    !isEnabled
                      ? 'text-[#645B7F]'
                      : st?.status === 'PRUNED'
                      ? 'text-[#FDA4AF]'
                      : isChamp
                      ? 'text-[#34D399]'
                      : st?.vote === 'BIG'
                      ? 'text-[#C084FC]'
                      : 'text-[#818CF8]'
                  }`}
                >
                  {!isEnabled ? 'OFF' : st ? `${Math.round(st.under2FixRatePct)}%` : 'ON'}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // Full Hyper-Premium Strategies & Ensemble Studio View
  return (
    <main
      data-testid="builtin-strategies-view"
      className="flex-1 p-4 sm:p-6 space-y-5 text-[#F8F6FF]"
    >
      {/* Top Hero Strip */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="hp-panel rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-mono-code uppercase tracking-widest text-[#34D399] font-semibold">
            Enable Built-In Strategies · Auto-Ensemble Best-Pick
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            High-Win Strategy Ensemble Engine
          </h2>
          <p className="text-sm text-[#A69BC4] leading-relaxed">
            Every enabled strategy is causally walk-forward backtested against live history for 1–2 Level Fix-Win accuracy, L2 recovery strength, and zero-bust stability. When Auto-Ensemble is ON, losing models are pruned and only the top proven winner drives the signal.
          </p>
        </div>

        {/* Auto-Ensemble Master Switch Card */}
        <div className="lg:w-[340px] shrink-0 rounded-2xl bg-[#0B0814] border border-[#C084FC]/25 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-display font-bold text-sm text-white">
                Auto-Ensemble Model
              </div>
              <div className="text-[11px] font-mono-code text-[#9C92B8]">
                {draft.autoEnsembleEnabled
                  ? 'All active · Picks #1 high-win'
                  : 'Manual equal-strategy mode'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              data-testid="toggle-auto-ensemble"
              aria-checked={draft.autoEnsembleEnabled}
              aria-label="Toggle Auto-Ensemble Best-Pick Model"
              onClick={handleToggleAutoEnsemble}
              className={`relative w-14 h-8 rounded-full transition-colors duration-200 cursor-pointer border shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] ${
                draft.autoEnsembleEnabled
                  ? 'bg-gradient-to-r from-[#059669] to-[#10B981] border-[#6EE7B7]/60'
                  : 'bg-[#1D1830] border-[#A855F7]/25'
              }`}
            >
              <motion.span
                layout
                transition={{ type: 'spring', stiffness: 520, damping: 30 }}
                className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow-md ${
                  draft.autoEnsembleEnabled ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>

          {report && (
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-mono-code tabular-nums">
              <span className="text-[#9C92B8]">Champion</span>
              <span className="text-[#34D399] font-bold">
                {report.championName} · {report.championU2FixRatePct}%
              </span>
            </div>
          )}
        </div>
      </motion.section>

      {/* Live Consensus & Metrics Bar */}
      {report && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono-code tabular-nums">
          <div className="hp-panel rounded-xl p-4">
            <div className="text-[11px] text-[#9C92B8]">Ensemble Call</div>
            <div className="font-display text-2xl font-extrabold text-white mt-1 flex items-baseline gap-2">
              <span className={report.ensemblePrediction === 'BIG' ? 'text-[#C084FC]' : 'text-[#818CF8]'}>
                {report.ensemblePrediction}
              </span>
              <span className="text-sm font-mono-code text-[#34D399]">
                {report.ensembleConfidencePct}%
              </span>
            </div>
            <div className="text-[11px] text-[#9C92B8] mt-1">
              {report.dragonLockActive ? `Dragon ${report.dragonLength}x Lock` : `${report.bigVotes}B / ${report.smallVotes}S Votes`}
            </div>
          </div>

          <div className="hp-panel rounded-xl p-4">
            <div className="text-[11px] text-[#9C92B8]">Champion 1–2 LVL</div>
            <div className="font-display text-2xl font-extrabold text-[#34D399] mt-1">
              {report.championU2FixRatePct}%
            </div>
            <div className="text-[11px] text-[#D8D0EC] truncate mt-1">
              {report.championName}
            </div>
          </div>

          <div className="hp-panel rounded-xl p-4">
            <div className="text-[11px] text-[#9C92B8]">Qualified / Active</div>
            <div className="font-display text-2xl font-extrabold text-white mt-1">
              {report.qualifiedStrategyCount} / {report.activeStrategyCount}
            </div>
            <div className="text-[11px] text-[#9C92B8] mt-1">
              {report.prunedStrategyCount > 0 ? `${report.prunedStrategyCount} cold pruned` : 'All healthy'}
            </div>
          </div>

          <div className="hp-panel rounded-xl p-4">
            <div className="text-[11px] text-[#9C92B8]">Causal Window</div>
            <div className="font-display text-2xl font-extrabold text-[#E9D5FF] mt-1">
              {report.evaluatedRounds.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#9C92B8] mt-1">
              Walk-forward rounds
            </div>
          </div>
        </section>
      )}

      {/* 6 Built-In Strategy Interactive Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {BUILT_IN_STRATEGY_IDS.map((id, idx) => {
          const meta = BUILT_IN_STRATEGY_META[id];
          const isOn = draft.enabled[id];
          const live = report?.strategies.find((s) => s.id === id);
          const isChampion = live?.status === 'CHAMPION';
          const isPruned = live?.status === 'PRUNED';

          return (
            <motion.article
              key={id}
              data-testid={`strategy-card-${id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-all duration-200 ${
                isChampion && isOn
                  ? 'bg-gradient-to-br from-[#0F1B1A] via-[#121020] to-[#120E20] border-[#10B981]/50 shadow-[0_14px_40px_-14px_rgba(16,185,129,0.28)]'
                  : isOn
                  ? 'bg-[#110E1C]/90 border-[#C084FC]/22 hover:border-[#C084FC]/45'
                  : 'bg-[#0B0913]/80 border-white/8 opacity-75'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-mono-code uppercase tracking-wider">
                      <span
                        className={`whitespace-nowrap ${
                          isChampion && isOn
                            ? 'text-[#34D399] font-bold'
                            : isPruned && isOn
                            ? 'text-[#FDA4AF] font-semibold'
                            : 'text-[#C084FC]'
                        }`}
                      >
                        {!isOn
                          ? 'Disabled'
                          : isChampion
                          ? 'Champion Pick'
                          : isPruned
                          ? 'Pruned (Cold)'
                          : meta.shortTag}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-1 truncate">
                      {meta.name}
                    </h3>
                  </div>

                  {/* Animated Tactile Toggle Switch */}
                  <button
                    type="button"
                    role="switch"
                    data-testid={`strategy-toggle-${id}`}
                    aria-checked={isOn}
                    aria-label={`Toggle ${meta.name}`}
                    onClick={() => handleToggleStrategy(id)}
                    className={`relative w-13 h-7 rounded-full transition-colors duration-200 cursor-pointer border shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] ${
                      isOn
                        ? 'bg-gradient-to-r from-[#059669] to-[#10B981] border-[#6EE7B7]/60'
                        : 'bg-[#1D1830] border-white/15'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                      className={`absolute top-0.5 w-5.5 h-5.5 rounded-full bg-white shadow ${
                        isOn ? 'left-[26px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-xs text-[#A69BC4] leading-relaxed">
                  {meta.description}
                </p>
              </div>

              {/* Live Causal Metrics Row */}
              <div className="space-y-2.5 pt-3 border-t border-white/10 font-mono-code tabular-nums">
                {live ? (
                  <>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="rounded-lg bg-[#090711] py-1.5 px-1">
                        <div className="text-[9px] text-[#9C92B8]">1-2L</div>
                        <div className="text-xs font-bold text-[#34D399]">
                          {live.under2FixRatePct}%
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#090711] py-1.5 px-1">
                        <div className="text-[9px] text-[#9C92B8]">L1</div>
                        <div className="text-xs font-bold text-[#F8F6FF]">
                          {live.level1AccuracyPct}%
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#090711] py-1.5 px-1">
                        <div className="text-[9px] text-[#9C92B8]">L2REC</div>
                        <div className="text-xs font-bold text-[#C084FC]">
                          {live.l2RecoveryRatePct}%
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#090711] py-1.5 px-1">
                        <div className="text-[9px] text-[#9C92B8]">R30</div>
                        <div className="text-xs font-bold text-[#E9D5FF]">
                          {live.recent30AccuracyPct}%
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] gap-2">
                      <span className="text-[#9C92B8] truncate" title={live.reason}>
                        {live.reason}
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          live.vote === 'BIG' ? 'text-[#C084FC]' : 'text-[#818CF8]'
                        }`}
                      >
                        {live.vote} ({live.weightPct}% w)
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-[#9C92B8]">
                    Evaluating live historical rounds...
                  </div>
                )}
              </div>
            </motion.article>
          );
        })}
      </section>

      {/* Bottom Save & Apply Settings Action Bar */}
      <div className="hp-panel rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-xs font-mono-code text-[#A69BC4] tabular-nums">
          {enabledCount === 0
            ? 'At least 1 strategy recommended (falls back to all 6 automatically)'
            : `${enabledCount}/6 Built-In Strategies selected · Auto-Ensemble ${draft.autoEnsembleEnabled ? 'ON' : 'OFF'}`}
          {isDirty && <span className="text-[#FCD34D] font-semibold ml-2">· Unsaved changes</span>}
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            data-testid="enable-all-strategies-btn"
            onClick={handleEnableAll}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1A152C] hover:bg-[#241D3D] border border-[#C084FC]/25 text-xs font-display font-semibold text-[#E9D5FF] transition-all cursor-pointer whitespace-nowrap"
          >
            Enable All 6
          </button>

          <button
            type="button"
            data-testid="save-apply-strategies-btn"
            onClick={handleSave}
            className="flex-1 sm:flex-none min-h-[42px] px-6 py-2 rounded-xl bg-gradient-to-r from-[#059669] to-[#10B981] hover:from-[#10B981] hover:to-[#34D399] text-[#051B14] font-display font-extrabold text-xs uppercase tracking-wide shadow-[0_10px_28px_-8px_rgba(16,185,129,0.55)] transition-all cursor-pointer whitespace-nowrap"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={savedFlash ? 'saved' : 'save'}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="inline-block"
              >
                {savedFlash ? 'Saved & Applied' : 'Save & Apply Settings'}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>
    </main>
  );
};
