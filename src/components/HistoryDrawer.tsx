import React, { useState } from 'react';
import { HistoryLogRow } from '../services/lotteryService';
import { sfx } from '../utils/audio';

interface HistoryDrawerProps {
  history: HistoryLogRow[];
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  onResetStats?: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  history,
  isOpen,
  onClose,
  onOpen,
  onResetStats,
}) => {
  const [filter, setFilter] = useState<'ALL' | 'WIN' | 'JACKPOT' | 'LOSS'>('ALL');

  const winsCount = history.filter((r) => r.outcome === 'WIN' || r.outcome === 'JACKPOT').length;
  const jackpotCount = history.filter((r) => r.outcome === 'JACKPOT').length;
  const lossCount = history.filter((r) => r.outcome === 'LOSS').length;
  const total = winsCount + lossCount;
  const winRate = total > 0 ? ((winsCount / total) * 100).toFixed(1) : '100.0';

  const l1Wins = history.filter((r) => (r.outcome === 'WIN' || r.outcome === 'JACKPOT') && (r.level === 1 || !r.level)).length;
  const l2Wins = history.filter((r) => (r.outcome === 'WIN' || r.outcome === 'JACKPOT') && r.level === 2).length;
  const l3Wins = history.filter((r) => (r.outcome === 'WIN' || r.outcome === 'JACKPOT') && r.level === 3).length;

  const filteredHistory = history.filter((r) => {
    if (filter === 'WIN') return r.outcome === 'WIN' || r.outcome === 'JACKPOT';
    if (filter === 'JACKPOT') return r.outcome === 'JACKPOT';
    if (filter === 'LOSS') return r.outcome === 'LOSS';
    return true;
  });

  return (
    <>
      <button
        onClick={() => {
          sfx.click();
          onOpen();
        }}
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[660] flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-xl bg-[#13101E]/95 hover:bg-[#1A1529] border border-[#A855F7]/40 shadow-[0_10px_35px_rgba(88,28,135,0.4)] active:scale-95 transition-all text-xs font-bold text-[#F5F3FF] cursor-pointer"
      >
        <span className="tracking-wide">BLACK PANTHER History</span>
        <span className="px-2 py-0.5 rounded-full bg-[#10B981] text-[#09080E] font-mono-code font-bold text-[10px]">
          {winsCount}W / {lossCount}L
        </span>
      </button>

      <div
        className={`fixed inset-x-0 bottom-0 z-[680] h-[70vh] max-h-[70vh] flex flex-col rounded-t-3xl backdrop-blur-2xl bg-[#09080E]/98 border-t border-[#A855F7]/40 shadow-[0_-25px_70px_rgba(0,0,0,0.9)] transition-transform duration-500 ease-out ${
          isOpen ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        }`}
      >
        <div className="p-3.5 pb-2 border-b border-[#A855F7]/20 relative bg-[#13101E]/80">
          <div className="w-12 h-1 rounded-full bg-[#A855F7]/40 mx-auto mb-2.5" />

          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm sm:text-base font-bold text-[#F5F3FF] flex items-center gap-2 tracking-wider">
              <span>BLACK PANTHER History</span>
            </h3>

            <div className="flex items-center gap-2">
              {onResetStats && (
                <button
                  onClick={() => {
                    sfx.click();
                    onResetStats();
                  }}
                  className="px-2 py-1 rounded-lg bg-[#1A1529] hover:bg-[#231C36] text-[#E9D5FF] text-[10px] font-mono-code font-bold border border-[#A855F7]/25 cursor-pointer transition-colors"
                >
                  Reset
                </button>
              )}
              <button
                onClick={() => {
                  sfx.click();
                  onClose();
                }}
                className="w-7 h-7 rounded-xl bg-[#1A1529] hover:bg-[#231C36] text-[#E9D5FF] flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
              >
                &times;
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5 mb-2 font-mono-code text-center tabular-nums">
            <div className="p-1.5 rounded-xl bg-[#13101E] border border-[#10B981]/35">
              <div className="text-[9px] text-[#A79EC2] uppercase">Total Wins</div>
              <div className="text-xs font-bold text-[#34D399] flex items-center justify-center gap-1">
                <span>{winsCount}</span>
                <span className="text-[9px] text-[#6EE7B7] font-normal">({winRate}%)</span>
              </div>
            </div>
            <div className="p-1.5 rounded-xl bg-[#13101E] border border-[#F43F5E]/35">
              <div className="text-[9px] text-[#A79EC2] uppercase">Losses</div>
              <div className="text-xs font-bold text-[#FDA4AF]">{lossCount}</div>
            </div>
            <div className="p-1.5 rounded-xl bg-[#13101E] border border-[#C084FC]/35">
              <div className="text-[9px] text-[#A79EC2] uppercase">Jackpots</div>
              <div className="text-xs font-bold text-[#E9D5FF]">{jackpotCount}</div>
            </div>
            <div className="p-1.5 rounded-xl bg-[#13101E] border border-[#A855F7]/30">
              <div className="text-[9px] text-[#A79EC2] uppercase">Under 3 Fix</div>
              <div className="text-[10px] font-bold text-[#C084FC]">
                L1:{l1Wins} | L2:{l2Wins} | L3:{l3Wins}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[10px] font-mono-code font-bold">
            {(['ALL', 'WIN', 'JACKPOT', 'LOSS'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  filter === f
                    ? 'bg-[#9333EA] text-white border border-[#C084FC]'
                    : 'bg-[#13101E] text-[#A79EC2] hover:text-[#F5F3FF]'
                }`}
              >
                {f === 'ALL'
                  ? `ALL (${history.length})`
                  : f === 'WIN'
                  ? `WINS (${winsCount})`
                  : f === 'JACKPOT'
                  ? `JACKPOTS (${jackpotCount})`
                  : `LOSSES (${lossCount})`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filteredHistory.length === 0 ? (
            <div className="text-center py-14 text-[#A79EC2] text-xs font-mono-code">
              No matching records for filter &ldquo;{filter}&rdquo;
            </div>
          ) : (
            filteredHistory.map((row, index) => {
              const isJackpot = row.outcome === 'JACKPOT';
              const isWin = row.outcome === 'WIN';
              return (
                <div
                  key={index}
                  className={`flex items-center gap-3 p-2.5 rounded-2xl border transition-all ${
                    isJackpot
                      ? 'border-[#C084FC]/50 bg-[#9333EA]/20'
                      : isWin
                      ? 'border-[#10B981]/35 bg-[#10B981]/10'
                      : 'border-[#F43F5E]/35 bg-[#F43F5E]/10'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                      isJackpot
                        ? 'bg-[#9333EA] text-white'
                        : isWin
                        ? 'bg-[#059669] text-white'
                        : 'bg-[#BE123C] text-white'
                    }`}
                  >
                    {isJackpot ? '9X' : isWin ? 'WIN' : 'FIX'}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#F5F3FF]">{row.pred}</span>
                      {row.singleJackpotDigit !== undefined && (
                        <span className="text-[10px] text-[#C084FC] font-mono-code font-bold">
                          9X [{row.singleJackpotDigit}]
                        </span>
                      )}
                      <span className="text-[10px] text-[#A79EC2] font-mono-code">
                        ({row.confidence}%)
                      </span>
                      {row.level && (
                        <span className="text-[9px] text-[#E9D5FF] font-mono-code">
                          L{row.level}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono-code text-[#C084FC] font-bold">
                      #{row.period}
                    </div>
                    <div className="text-[10px] text-[#A79EC2] flex items-center gap-2 mt-0.5 font-mono-code">
                      <span>Drawn: {row.result} ({row.number})</span>
                      <span>&middot;</span>
                      <span>{row.time}</span>
                    </div>
                  </div>

                  <div
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider uppercase border whitespace-nowrap ${
                      isJackpot
                        ? 'bg-[#9333EA]/30 text-[#E9D5FF] border-[#C084FC]/50'
                        : isWin
                        ? 'bg-[#10B981]/20 text-[#34D399] border-[#10B981]/40'
                        : 'bg-[#F43F5E]/20 text-[#FDA4AF] border-[#F43F5E]/40'
                    }`}
                  >
                    {row.outcome}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
};
