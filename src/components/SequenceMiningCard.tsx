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
      className="rounded-[24px] bg-white border-2 border-[#111318] shadow-[4px_4px_0px_#111318] p-4 space-y-3 text-[#111318]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="px-2.5 py-1.5 rounded-xl bg-[#D8B4FE] border-2 border-[#111318] shadow-[2px_2px_0px_#111318] font-display font-black text-[11px] leading-none text-[#111318] shrink-0">
            L2–L5
          </span>
          <div className="min-w-0">
            <h3 className="font-display font-black text-sm sm:text-base text-[#111318] uppercase truncate">
              Sequence Mining · Consecutive BIG/SMALL Windows
            </h3>
            <p className="font-mono text-[10px] font-bold text-[#64748B] truncate">
              {report.observedTotalPeriods} OBSERVED PERIODS · MIN SAMPLES ≥ {report.minSampleCount} ·{' '}
              {report.totalQualifiedPatterns}/{report.totalCatalogCombinations} QUALIFIED
            </p>
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-full border-2 border-[#111318] shadow-[2px_2px_0px_#111318] font-mono text-xs font-black tabular-nums shrink-0 ${
            report.recommendedNext === 'BIG' ? 'bg-[#F8CE3B]' : 'bg-[#38BDF8]'
          }`}
        >
          MINING CALL: {report.recommendedNext} ({report.consensusHitRatePct}%)
        </span>
      </div>

      {/* Live Current Trailing Windows (Length 2..5) */}
      <div>
        <div className="flex items-center justify-between mb-1.5 font-mono text-[10px] font-black text-[#475569] uppercase">
          <span>Active Live Trailing Windows (L2 → L5)</span>
          <span>Hit = Max Next / Samples · Freq = Count / Periods</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 font-mono tabular-nums">
          {report.liveWindows.map((win) => {
            const isBig = win.predictedNext === 'BIG';
            return (
              <div
                key={win.length}
                data-testid={`sequence-live-l${win.length}`}
                className={`rounded-2xl border-2 border-[#111318] p-2.5 space-y-1.5 ${
                  win.qualified ? 'bg-[#DCFCE7]/50' : 'bg-[#FAF8F2]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-1.5 py-0.5 rounded bg-white border border-[#111318] text-[10px] font-black text-[#111318]">
                      L{win.length}
                    </span>
                    <span className="font-black text-xs text-[#111318] tracking-wider truncate">
                      {win.patternCode}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full border border-[#111318] text-[10px] font-black shrink-0 ${
                      isBig ? 'bg-[#F8CE3B]' : 'bg-[#38BDF8]'
                    }`}
                  >
                    {win.predictedNext}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] font-black text-[#111318]">
                  <span>Hit {win.historicalHitRatePct}%</span>
                  <span className="text-[#15803D]">
                    ({win.mostFrequentNextCount}/{win.samples})
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] font-bold text-[#475569]">
                  <span>
                    Freq {win.frequencyPct}% ({win.count}/{report.observedTotalPeriods})
                  </span>
                  <span
                    className={`font-black ${
                      win.qualified ? 'text-[#15803D]' : 'text-[#64748B]'
                    }`}
                  >
                    {win.qualified ? `${win.samples}✓` : `<3 (${win.samples})`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Pills + Qualified Mined Sequences Table */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-[10px] font-black uppercase text-[#475569]">
            Top Qualified Patterns (Min Samples ≥ {report.minSampleCount})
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
                  className={`min-h-[28px] px-2.5 py-0.5 rounded-full border-2 border-[#111318] font-mono text-[10px] font-black cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#F8CE3B] text-[#111318] shadow-[2px_2px_0px_#111318]'
                      : 'bg-[#FAF8F2] text-[#111318] hover:bg-[#FEF3C7]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredSequences.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto scrollbar-thin pr-1 font-mono text-[10px] tabular-nums">
            {filteredSequences.map((seq) => {
              const isBig = seq.predictedNext === 'BIG';
              return (
                <div
                  key={`${seq.length}:${seq.patternCode}`}
                  className={`p-2 rounded-xl border-2 border-[#111318] flex items-center justify-between gap-2 ${
                    seq.isLiveMatch ? 'bg-[#FEF3C7]' : 'bg-[#FAF8F2]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#0369A1] font-black">L{seq.length}</span>
                      <span className="text-[#111318] font-black tracking-wide truncate">
                        {seq.patternReadable}
                      </span>
                      {seq.isLiveMatch && (
                        <span className="px-1.5 py-0.2 rounded-full bg-[#4ADE80] border border-[#111318] text-[9px] font-black text-[#111318]">
                          LIVE
                        </span>
                      )}
                    </div>
                    <div className="text-[#475569] font-bold truncate">
                      {seq.nextBigCount}B / {seq.nextSmallCount}S ({seq.samples} smpl) · Freq{' '}
                      {seq.frequencyPct}% ({seq.count})
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[#15803D] font-black">
                      {seq.historicalHitRatePct}% ({seq.mostFrequentNextCount}/{seq.samples})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-black border border-[#111318] text-[#111318] ${
                        isBig ? 'bg-[#F8CE3B]' : 'bg-[#38BDF8]'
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
          <div className="p-3 rounded-xl bg-[#FAF8F2] border-2 border-[#111318] font-mono text-[11px] font-bold text-[#64748B]">
            No consecutive BIG/SMALL sequences meet minSampleCount ≥ {report.minSampleCount} for this window length yet.
          </div>
        )}
      </div>
    </section>
  );
};
