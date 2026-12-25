import React, { useMemo, useState } from 'react';
import { Layers, Cpu, Calculator, Activity, ShieldAlert } from 'lucide-react';
import type { MegaQuantum2MResult } from '../logic/megaQuantum2MEngine';
import { GameBall3D } from './GameBall3D';

interface MegaQuantum2MCardProps {
  megaEngine?: MegaQuantum2MResult;
  compact?: boolean;
}

type MegaTabKey = 'LATTICE' | 'ALGOS' | 'CALCS' | 'PATTERNS';

export const MegaQuantum2MCard: React.FC<MegaQuantum2MCardProps> = ({
  megaEngine,
  compact = false,
}) => {
  const [activeTab, setActiveTab] = useState<MegaTabKey>(compact ? 'ALGOS' : 'LATTICE');
  const [onlyActivePatterns, setOnlyActivePatterns] = useState<boolean>(true);

  const visibleMatches = useMemo(() => {
    if (!megaEngine?.patternMatches) return [];
    if (compact) {
      return megaEngine.patternMatches.filter(
        (m) =>
          m.length === megaEngine.dominantPatternLength ||
          (m.samples >= 3 && m.length >= 3 && m.length <= 12)
      ).slice(0, 6);
    }
    return megaEngine.patternMatches;
  }, [megaEngine, compact]);

  const visiblePatterns = useMemo(() => {
    if (!megaEngine?.namedPatterns) return [];
    const base = onlyActivePatterns
      ? megaEngine.namedPatterns.filter((p) => p.detected)
      : megaEngine.namedPatterns;
    return base.length > 0 ? base : megaEngine.namedPatterns.slice(0, 8);
  }, [megaEngine, onlyActivePatterns]);

  if (!megaEngine) return null;

  const isBig = megaEngine.finalSize === 'BIG';
  const sideTextClass = isBig ? 'text-[#34D399]' : 'text-[#FB7185]';

  return (
    <section
      data-testid="mega-quantum-2m-card"
      className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4 sm:p-5 text-[#F5F3FF] space-y-4"
    >
      {/* Clean Header without pill clutter */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#C084FC] shrink-0" />
            <h3 className="font-display font-bold text-sm sm:text-base text-[#F5F3FF] tracking-tight truncate">
              2.09M Pattern Lattice &amp; 2.04M Quant Matrix
            </h3>
          </div>
          <p className="font-mono-code text-[11px] text-[#A79EC2] mt-0.5 tabular-nums">
            {megaEngine.totalPatternLattice.toLocaleString()} Combos (L1–L20) &middot;{' '}
            {megaEngine.totalCalculations.toLocaleString()} Calcs (12 Families) &middot;{' '}
            {megaEngine.totalAlgoMethods} Quant Algos &middot;{' '}
            {megaEngine.activeNamedPatternsCount} Active Patterns
          </p>
        </div>

        <div className="text-right font-mono-code tabular-nums shrink-0">
          <div className="flex items-center justify-end gap-2">
            <span className={`font-display font-extrabold text-lg sm:text-xl ${sideTextClass}`}>
              {megaEngine.finalSize}
            </span>
            <span className="text-sm font-bold text-[#F5F3FF]">
              {megaEngine.confidencePct}%
            </span>
          </div>
          <div className="text-[11px] text-[#A79EC2] flex items-center justify-end gap-1.5 mt-0.5">
            <span>Pair</span>
            <GameBall3D value={megaEngine.pair[0]} size="xs" />
            <GameBall3D value={megaEngine.pair[1]} size="xs" />
            <span>· 9X</span>
            <GameBall3D value={megaEngine.singleDigit9X} size="xs" jackpotGlow />
          </div>
        </div>
      </div>

      {/* Single clean 4-column summary strip separated by subtle hairlines */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-[#A855F7]/15 py-2.5 gap-y-2 font-mono-code tabular-nums">
        <div className="sm:pr-3 sm:border-r border-[#A855F7]/15">
          <div className="text-[10px] text-[#A79EC2] uppercase tracking-wider">Dominant Lattice</div>
          <div className="text-xs sm:text-sm font-bold text-[#F5F3FF] mt-0.5">
            L{megaEngine.dominantPatternLength} ({megaEngine.dominantPatternSamples} hits)
          </div>
        </div>
        <div className="sm:px-3 sm:border-r border-[#A855F7]/15">
          <div className="text-[10px] text-[#A79EC2] uppercase tracking-wider">Algos Aligned</div>
          <div className="text-xs sm:text-sm font-bold text-[#F5F3FF] mt-0.5">
            {megaEngine.alignedAlgosCount}/{megaEngine.totalAlgoMethods} &middot;{' '}
            <span className={sideTextClass}>{megaEngine.finalSize}</span>
          </div>
        </div>
        <div className="sm:px-3 sm:border-r border-[#A855F7]/15">
          <div className="text-[10px] text-[#A79EC2] uppercase tracking-wider">Posterior Split</div>
          <div className="text-xs sm:text-sm font-bold text-[#F5F3FF] mt-0.5">
            <span className="text-[#34D399]">B {megaEngine.bigPosteriorPct}%</span> /{' '}
            <span className="text-[#FB7185]">S {megaEngine.smallPosteriorPct}%</span>
          </div>
        </div>
        <div className="sm:pl-3">
          <div className="text-[10px] text-[#A79EC2] uppercase tracking-wider">Hit / Win Rate</div>
          <div className="text-xs sm:text-sm font-bold text-[#34D399] mt-0.5">
            {megaEngine.causalL1RatePct}% / {megaEngine.causalU2RatePct}%
          </div>
        </div>
      </div>

      {megaEngine.isDragonLocked && (
        <div className="flex items-center gap-2 text-xs font-mono-code text-[#FCD34D] border-b border-[#A855F7]/15 pb-2.5">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>
            Dragon Ride Lock Active: {megaEngine.dragonStreakLength}x {megaEngine.finalSize} streak locked against opposite reversal.
          </span>
        </div>
      )}

      {/* Interactive View Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap gap-1.5 bg-[#09080E] p-1 rounded-xl border border-[#A855F7]/20">
          {(
            [
              { key: 'LATTICE', label: '2.09M Lattice (L1–L20)', icon: Layers },
              { key: 'ALGOS', label: '16 Quant Algos', icon: Cpu },
              { key: 'CALCS', label: '2.04M Calculations', icon: Calculator },
              { key: 'PATTERNS', label: `26 Patterns (${megaEngine.activeNamedPatternsCount})`, icon: Activity },
            ] as const
          ).map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono-code font-semibold transition-colors ${
                  active
                    ? 'bg-[#9333EA]/30 text-[#F5F3FF] border border-[#C084FC]/50'
                    : 'text-[#A79EC2] hover:text-[#F5F3FF] border border-transparent'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'PATTERNS' && (
          <button
            type="button"
            onClick={() => setOnlyActivePatterns((prev) => !prev)}
            className="text-[11px] font-mono-code text-[#C084FC] hover:text-[#E9D5FF] underline underline-offset-4"
          >
            {onlyActivePatterns ? 'Show all 26 detectors' : 'Show active only'}
          </button>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'LATTICE' && (
        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left border-collapse font-mono-code text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#A855F7]/20 text-[10px] text-[#A79EC2] uppercase">
                <th className="py-2 pr-3">Len</th>
                <th className="py-2 pr-3">Space (2^k)</th>
                <th className="py-2 pr-3">Tail Code</th>
                <th className="py-2 pr-3 text-right">Hits</th>
                <th className="py-2 pr-3 text-right">B / S</th>
                <th className="py-2 pr-3 text-right">U2 Fix%</th>
                <th className="py-2 text-right">Call</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#A855F7]/10">
              {visibleMatches.map((m) => {
                const isDom = m.length === megaEngine.dominantPatternLength;
                return (
                  <tr
                    key={m.length}
                    className={isDom ? 'bg-[#9333EA]/12 text-[#F5F3FF]' : 'text-[#D6CCF0]'}
                  >
                    <td className="py-1.5 pr-3 font-bold">
                      L{m.length}
                      {isDom ? ' *' : ''}
                    </td>
                    <td className="py-1.5 pr-3 text-[#A79EC2]">
                      {m.spaceSize.toLocaleString()}
                    </td>
                    <td className="py-1.5 pr-3 tracking-wider text-[11px]">
                      {m.patternCode.length > 10 ? `..${m.patternCode.slice(-10)}` : m.patternCode}
                    </td>
                    <td className="py-1.5 pr-3 text-right">{m.samples}</td>
                    <td className="py-1.5 pr-3 text-right text-[#A79EC2]">
                      {m.nextBig}/{m.nextSmall}
                    </td>
                    <td className="py-1.5 pr-3 text-right text-[#34D399]">
                      {m.u2FixRatePct}%
                    </td>
                    <td
                      className={`py-1.5 text-right font-bold ${
                        m.recommendedSide === 'BIG' ? 'text-[#34D399]' : 'text-[#FB7185]'
                      }`}
                    >
                      {m.recommendedSide}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'ALGOS' && (
        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left border-collapse font-mono-code text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#A855F7]/20 text-[10px] text-[#A79EC2] uppercase">
                <th className="py-2 pr-3">Quant Method</th>
                {!compact && <th className="py-2 pr-3">Category</th>}
                <th className="py-2 pr-3 text-right">Weight</th>
                <th className="py-2 pr-3 text-right">L1%</th>
                <th className="py-2 pr-3 text-right">U2%</th>
                <th className="py-2 text-right">Vote</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#A855F7]/10">
              {(compact ? megaEngine.algoMethods.slice(0, 8) : megaEngine.algoMethods).map((a) => (
                <tr key={a.id} className="text-[#D6CCF0]">
                  <td className="py-1.5 pr-3 font-semibold text-[#F5F3FF]">{a.name}</td>
                  {!compact && (
                    <td className="py-1.5 pr-3 text-[#A79EC2] text-[11px]">{a.category}</td>
                  )}
                  <td className="py-1.5 pr-3 text-right text-[#C084FC]">{a.weightPct}%</td>
                  <td className="py-1.5 pr-3 text-right">{a.trailL1Pct}%</td>
                  <td className="py-1.5 pr-3 text-right text-[#34D399]">{a.trailU2Pct}%</td>
                  <td
                    className={`py-1.5 text-right font-bold ${
                      a.vote === 'BIG' ? 'text-[#34D399]' : 'text-[#FB7185]'
                    }`}
                  >
                    {a.vote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'CALCS' && (
        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left border-collapse font-mono-code text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#A855F7]/20 text-[10px] text-[#A79EC2] uppercase">
                <th className="py-2 pr-3">Calculation Family</th>
                <th className="py-2 pr-3 text-right">Ops</th>
                <th className="py-2 pr-3 text-right">BIG Votes</th>
                <th className="py-2 pr-3 text-right">SMALL Votes</th>
                <th className="py-2 text-right">Bias</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#A855F7]/10">
              {megaEngine.calcFamilies.map((f) => (
                <tr key={f.id} className="text-[#D6CCF0]">
                  <td className="py-1.5 pr-3 font-semibold text-[#F5F3FF]">{f.name}</td>
                  <td className="py-1.5 pr-3 text-right text-[#A79EC2]">
                    {f.opsCount.toLocaleString()}
                  </td>
                  <td className="py-1.5 pr-3 text-right text-[#34D399]">
                    {f.bigVotes.toLocaleString()}
                  </td>
                  <td className="py-1.5 pr-3 text-right text-[#FB7185]">
                    {f.smallVotes.toLocaleString()}
                  </td>
                  <td
                    className={`py-1.5 text-right font-bold ${
                      f.winningVote === 'BIG' ? 'text-[#34D399]' : 'text-[#FB7185]'
                    }`}
                  >
                    {f.winningVote} ({f.confidencePct}%)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'PATTERNS' && (
        <div className="divide-y divide-[#A855F7]/10 max-h-72 overflow-y-auto font-mono-code text-xs tabular-nums">
          {visiblePatterns.map((p) => (
            <div
              key={p.id}
              className="py-2 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#F5F3FF] truncate">{p.name}</span>
                  <span className="text-[10px] text-[#A79EC2]">
                    {p.category} &middot; {p.detected ? 'ACTIVE' : 'IDLE'}
                  </span>
                </div>
                <p className="text-[11px] text-[#A79EC2] truncate mt-0.5">{p.description}</p>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`font-bold ${
                    p.vote === 'BIG' ? 'text-[#34D399]' : 'text-[#FB7185]'
                  }`}
                >
                  {p.vote}
                </span>
                <span className="text-[#A79EC2] ml-2">{p.strengthPct}%</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
