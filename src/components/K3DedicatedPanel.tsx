import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dices, Eye, EyeOff } from 'lucide-react';
import {
  K3DedicatedAnalysis,
  K3MarketEvaluation,
} from '../logic/k3DedicatedEngine';
import { sfx } from '../utils/audio';

interface K3DedicatedPanelProps {
  analysis?: K3DedicatedAnalysis;
  remainingSeconds?: number;
}

function getPickTone(pick: string) {
  if (pick === 'BIG') {
    return {
      text: 'text-[#FDE68A]',
      chip: 'bg-[#F59E0B]/20 border-[#FCD34D]/45 text-[#FDE68A]',
    };
  }
  if (pick === 'SMALL') {
    return {
      text: 'text-[#93C5FD]',
      chip: 'bg-[#3B82F6]/20 border-[#60A5FA]/45 text-[#BFDBFE]',
    };
  }
  if (pick === 'EVEN') {
    return {
      text: 'text-[#6EE7B7]',
      chip: 'bg-[#10B981]/20 border-[#34D399]/45 text-[#6EE7B7]',
    };
  }
  return {
    text: 'text-[#FDA4AF]',
    chip: 'bg-[#F43F5E]/20 border-[#FB7185]/45 text-[#FDA4AF]',
  };
}

function getGradeBadge(grade: string) {
  if (grade === 'A+') return 'bg-[#10B981]/20 border-[#34D399]/60 text-[#6EE7B7]';
  if (grade === 'A') return 'bg-[#22D3EE]/15 border-[#22D3EE]/50 text-[#67E8F9]';
  if (grade === 'SKIP') return 'bg-[#F59E0B]/15 border-[#F59E0B]/50 text-[#FCD34D]';
  return 'bg-[#1A1529] border-[#A855F7]/35 text-[#E9D5FF]';
}

const MarketCard: React.FC<{ evalData: K3MarketEvaluation; isWinner: boolean }> = ({
  evalData,
  isWinner,
}) => {
  const tone = getPickTone(evalData.pick);
  return (
    <div
      data-testid={`k3-market-${evalData.market.toLowerCase()}`}
      className={`rounded-xl p-3 border space-y-2 transition-all ${
        isWinner
          ? 'bg-[#121826]/90 border-[#34D399]/50 shadow-[0_0_20px_-10px_rgba(16,185,129,0.45)]'
          : 'bg-[#0B0814]/85 border-[#A855F7]/20 opacity-90'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-display font-bold text-[11px] tracking-wide uppercase text-[#E9D5FF] truncate">
            {evalData.market === 'SIZE' ? 'SIZE (3–10 / 11–18)' : 'PARITY (EVEN / ODD)'}
          </span>
          {isWinner && (
            <span className="px-1.5 py-0.5 rounded bg-[#10B981]/20 border border-[#34D399]/50 font-mono-code text-[9px] font-extrabold text-[#6EE7B7] shrink-0">
              ★ TOP
            </span>
          )}
        </div>
        <span className={`px-2 py-0.5 rounded-md border font-mono-code text-[10px] font-extrabold tabular-nums shrink-0 ${tone.chip}`}>
          {evalData.pick} · {evalData.pickProbPct}%
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 font-mono-code text-[10px] text-[#A79EC2] tabular-nums">
        <span className="truncate">{evalData.regimeLabel}</span>
        <span>
          Agree <strong className="text-[#E9D5FF]">{evalData.agreementCount}/{evalData.totalModels}</strong>
        </span>
        <span className="shrink-0">
          L1 <strong className="text-[#E9D5FF]">{evalData.causalL1Pct}%</strong> · 2L{' '}
          <strong className="text-[#34D399]">{evalData.causalL2Pct}%</strong>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {evalData.models.map((m) => (
          <div
            key={`${evalData.market}-${m.id}`}
            className="rounded-lg bg-[#090710]/90 border border-white/[0.06] px-2.5 py-1.5 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-display font-semibold text-[#F5F3FF] truncate">
                {m.name}
              </div>
              <div className="text-[9px] font-mono-code text-[#6B6287] tabular-nums">
                WT {m.weightPct}%
              </div>
            </div>
            <div className="text-right font-mono-code text-[10px] tabular-nums shrink-0">
              <div className={`font-extrabold ${getPickTone(m.pick).text}`}>{m.pick}</div>
              <div className="text-[#A79EC2]">{m.probPct}%</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const K3DedicatedPanel: React.FC<K3DedicatedPanelProps> = ({
  analysis,
}) => {
  const storageKey = 'bp_k3_models_visible_v1';
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    try {
      if (typeof localStorage === 'undefined') return true;
      const saved = localStorage.getItem(storageKey);
      if (saved === '0') return false;
      if (saved === '1') return true;
    } catch {
      // Ignore storage access errors
    }
    return true;
  });

  const handleToggleVisibility = () => {
    sfx.click();
    setIsVisible((prev) => {
      const next = !prev;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(storageKey, next ? '1' : '0');
        }
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  if (!analysis) {
    return (
      <section
        data-testid="k3-dedicated-panel"
        className="rounded-2xl hp-panel border border-[#A855F7]/30 p-5 text-center space-y-2 text-[#F5F3FF]"
      >
        <Dices className="w-6 h-6 text-[#C084FC] mx-auto animate-pulse" />
        <div className="font-display font-bold text-xs uppercase tracking-wider text-[#E9D5FF]">
          Initializing K3 Dual-Market Models...
        </div>
        <div className="font-mono-code text-[10px] text-[#A79EC2]">
          Connecting to live K3 1M feed (sum 3–18 &amp; 3-dice premium)
        </div>
      </section>
    );
  }

  const dice = analysis.dice;
  const winnerEval = analysis.market === 'SIZE' ? analysis.sizeEval : analysis.parityEval;

  return (
    <motion.section
      data-testid="k3-dedicated-panel"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={`rounded-2xl hp-panel border border-[#A855F7]/35 p-3.5 sm:p-5 text-[#F5F3FF] shadow-[0_16px_48px_-16px_rgba(147,51,234,0.35)] relative overflow-hidden ${
        isVisible ? 'space-y-3.5' : 'space-y-0'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 w-44 h-44 rounded-full bg-[#9333EA]/15 blur-[60px]"
      />

      {/* Header matching BuiltInStrategiesCard */}
      <div
        className={`relative z-10 flex flex-wrap items-center justify-between gap-2 ${
          isVisible ? 'pb-2.5 border-b border-white/[0.07]' : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 font-display font-bold text-xs tracking-wider uppercase text-[#E9D5FF] shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] shadow-[0_0_8px_#22D3EE]" />
            <span>K3 Dual-Market Models</span>
          </div>
          <span className="font-mono-code text-[10px] font-bold text-[#34D399] tabular-nums whitespace-nowrap bg-[#0B0814] px-2 py-0.5 rounded-md border border-[#34D399]/30">
            12/12 ACTIVE
          </span>
          <span
            data-testid="entry-grade-badge"
            className={`font-mono-code text-[10px] font-extrabold px-2 py-0.5 rounded-md border whitespace-nowrap ${getGradeBadge(analysis.entryGrade)}`}
          >
            GRADE {analysis.entryGrade}
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-mono-code text-[10px] tabular-nums">
          <span className="px-2 py-0.5 rounded-md bg-[#0B0814] border border-[#10B981]/40 text-[#34D399] font-extrabold whitespace-nowrap">
            {analysis.pick} · {winnerEval.causalL2Pct}% 2L WIN
          </span>
          <button
            type="button"
            data-testid="toggle-k3-models-visibility-btn"
            aria-expanded={isVisible}
            aria-label={isVisible ? 'Hide K3 models' : 'Show K3 models'}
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
          </button>
        </div>
      </div>

      {/* Collapsible Body */}
      <AnimatePresence initial={false}>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 overflow-hidden space-y-3"
          >
            {/* Compact 3-Dice & Regime Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0B0814]/85 border border-[#A855F7]/20 px-3 py-2 font-mono-code text-[10px] text-[#A79EC2] tabular-nums">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  {analysis.isLiveFeedOnly ? 'LIVE 3-DICE' : 'MIXED K3'} ·{' '}
                  <strong className="text-[#E9D5FF]">{analysis.sampleCount}R</strong>
                </span>
                <span>
                  Mean 12/40:{' '}
                  <strong className="text-[#E9D5FF]">
                    {dice.meanSum12}/{dice.meanSum40}
                  </strong>
                </span>
                <span>
                  Shift: <strong className="text-[#C084FC]">{analysis.regimeShiftScore}%</strong>
                </span>
              </div>
              {analysis.topSums[0] && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] uppercase tracking-wider">1-Num Trade:</span>
                  <span className="px-2 py-0.5 rounded bg-[#1A1529] border border-[#34D399]/35 text-[#6EE7B7] font-extrabold">
                    #{analysis.topSums[0].sum}{' '}
                    <span className="text-[#A79EC2] font-normal">
                      ({analysis.pick} · {analysis.topSums[0].probPct}%)
                    </span>
                  </span>
                </div>
              )}
            </div>

            {/* Dual-Market 6-Model Competition Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
              <MarketCard evalData={analysis.sizeEval} isWinner={analysis.market === 'SIZE'} />
              <MarketCard evalData={analysis.parityEval} isWinner={analysis.market === 'PARITY'} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};
