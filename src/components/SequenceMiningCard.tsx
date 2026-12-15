import React, { useMemo, useState } from 'react';
import { SequenceMiningReport } from '../logic/sequenceMining';

interface SequenceMiningCardProps {
  report: SequenceMiningReport;
}

type LengthFilter = 'ALL' | 2 | 3 | 4 | 5;

export const SequenceMiningCard: React.FC<SequenceMiningCardProps> = ({ report }) => {
  const [lengthFilter, setLengthFilter] = useState<LengthFilter>('ALL');

  const filteredSequences = useMemo(() => {
    const base =
      lengthFilter === 'ALL'
        ? report.qualifiedSequences
        : report.qualifiedSequences.filter((s) => s.length === lengthFilter);
    return base.slice(0, 12);
  }, [report.qualifiedSequences, lengthFilter]);

  const filterTabs: Array<{ key: LengthFilter; label: string }> = [
    { key: 'ALL', label: `ALL 2–5 (${report.totalQualifiedPatterns})` },
    { key: 2, label: 'L2' },
    { key: 3, label: 'L3' },
    { key: 4, label: 'L4' },
    { key: 5, label: 'L5' },
  ];

  return (
    <section
      data-testid="sequence-mining-card"
      className="rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-4 sm:p-5 space-y-3.5 text-[#F5F3FF]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-1.5 rounded-lg bg-[#9333EA]/25 border border-[#C084FC]/40 font-mono-code font-bold text-xs text-[#E9D5FF] shrink-0">
            L2–L5
          </span>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm sm:text-base text-[#F5F3FF] truncate">
              Sequence Mining · Consecutive BIG / SMALL Windows
            </h3>
            <p className="font-mono-code text-[10px] text-[#A79EC2] truncate tabular-nums">
              {report.observedTotalPeriods.toLocaleString()} PERIODS · MIN SAMPLES &ge; {report.minSampleCount} ·{' '}
              {report.totalQualifiedPatterns}/{report.totalCatalogCombinations} QUALIFIED
            </p>
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-lg border font-mono-code text-xs font-bold tabular-nums shrink-0 ${
            report.recommendedNext === 'BIG'
              ? 'bg-[#9333EA]/30 border-[#C084FC]/50 text-[#E9D5FF]'
              : 'bg-[#312E81]/45 border-[#818CF8]/50 text-[#E0E7FF]'
          }`}
        >
          MINING CALL: {report.recommendedNext} ({report.consensusHitRatePct}%)
        </span>
      </div>

      {/* Live Trailing Windows (L2 -> L5) */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 font-mono-code text-[10px] text-[#A79EC2] uppercase">
          <span>Active Live Trailing Windows (L2 to L5)</span>
          <span>Hit = Max Next / Samples · Freq = Count / Periods</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono-code tabular-nums">
          {report.liveWindows.map((win) => {
            const isBig = win.predictedNext === 'BIG';
            return (
              <div
                key={win.length}
                data-testid={`sequence-live-l${win.length}`}
                className={`rounded-xl border p-3 space-y-1.5 ${
                  win.qualified
                    ? 'bg-[#10B981]/10 border-[#10B981]/35'
                    : 'bg-[#0D0A16] border-[#A855F7]/20'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] font-bold text-[#C084FC]">L{win.length}</span>
                    <span className="font-bold text-xs text-[#F5F3FF] tracking-wider truncate">
                      {win.patternCode}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                      isBig
                        ? 'bg-[#9333EA]/40 text-[#E9D5FF]'
                        : 'bg-[#312E81]/60 text-[#C7D2FE]'
                    }`}
                  >
                    {win.predictedNext}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] font-bold text-[#F5F3FF]">
                  <span>Hit {win.historicalHitRatePct}%</span>
                  <span className="text-[#34D399]">
                    ({win.mostFrequentNextCount}/{win.samples})
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#A79EC2]">
                  <span>
                    Freq {win.frequencyPct}% ({win.count}/{report.observedTotalPeriods.toLocaleString()})
                  </span>
                  <span className={win.qualified ? 'text-[#34D399] font-bold' : 'text-[#A79EC2]'}>
                    {win.qualified ? `${win.samples} OK` : `<3 (${win.samples})`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Controls + Qualified Table */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono-code text-[10px] uppercase text-[#A79EC2]">
            Top Qualified Patterns (Min Samples &ge; {report.minSampleCount})
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => {
              const active = lengthFilter === tab.key;
              return (
                <button
                  key={String(tab.key)}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLengthFilter(tab.key)}
                  className={`min-h-[28px] px-2.5 py-0.5 rounded-lg border font-mono-code text-[10px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#9333EA] border-[#C084FC] text-white'
                      : 'bg-[#0D0A16] border-[#A855F7]/20 text-[#A79EC2] hover:text-[#F5F3FF]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredSequences.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto scrollbar-thin pr-1 font-mono-code text-[10px] tabular-nums">
            {filteredSequences.map((seq) => {
              const isBig = seq.predictedNext === 'BIG';
              return (
                <div
                  key={`${seq.length}:${seq.patternCode}`}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                    seq.isLiveMatch
                      ? 'bg-[#1A1529] border-[#C084FC]/50'
                      : 'bg-[#0D0A16] border-[#A855F7]/15'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#C084FC] font-bold">L{seq.length}</span>
                      <span className="text-[#F5F3FF] font-bold tracking-wide truncate">
                        {seq.patternReadable}
                      </span>
                      {seq.isLiveMatch && (
                        <span className="text-[9px] font-bold text-[#34D399]">· LIVE</span>
                      )}
                    </div>
                    <div className="text-[#A79EC2] truncate">
                      {seq.nextBigCount}B / {seq.nextSmallCount}S ({seq.samples} smpl) · Freq{' '}
                      {seq.frequencyPct}% ({seq.count})
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[#34D399] font-bold">
                      {seq.historicalHitRatePct}% ({seq.mostFrequentNextCount}/{seq.samples})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        isBig
                          ? 'bg-[#9333EA]/35 text-[#E9D5FF]'
                          : 'bg-[#312E81]/60 text-[#C7D2FE]'
                      }`}
                    >
                      {seq.predictedNext}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-[#0D0A16] border border-[#A855F7]/20 font-mono-code text-[11px] text-[#A79EC2]">
            No consecutive BIG/SMALL sequences meet minSampleCount &ge; {report.minSampleCount} for this window length yet.
          </div>
        )}
      </div>
    </section>
  );
};
