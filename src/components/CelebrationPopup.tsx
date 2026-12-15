import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HistoryLogRow } from '../services/lotteryService';
import { GameBall3D } from './GameBall3D';

interface CelebrationPopupProps {
  result: HistoryLogRow | null;
  baseStake?: number;
  isK3?: boolean;
  onClose: () => void;
}

const AUTO_DISMISS_MS = 2800;

export const CelebrationPopup: React.FC<CelebrationPopupProps> = ({
  result,
  baseStake = 100,
  isK3 = false,
  onClose,
}) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const resultKey = result ? `${result.period}-${result.outcome}-${result.number}` : '';

  useEffect(() => {
    if (!resultKey) return;
    const timer = setTimeout(() => {
      onCloseRef.current();
    }, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [resultKey]);

  const isJackpot = result?.outcome === 'JACKPOT' || Boolean(result?.isSingleHit);
  const isWin = result?.outcome === 'WIN' || isJackpot;
  const lvl = Math.min(2, Math.max(1, result?.level || 1));
  const mult = lvl >= 2 ? 2.1 : 1.0;
  const stake = Math.round(baseStake * mult);
  const estPnl = result
    ? isJackpot
      ? Math.round(stake * 1.96)
      : isWin
      ? Math.round(stake * 0.96)
      : -stake
    : 0;

  return (
    <AnimatePresence>
      {result && (
        <motion.div
          key={`outcome-${result.period}-${result.outcome}`}
          data-testid="outcome-celebration-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          onClick={onClose}
          className="fixed inset-0 z-[780] flex items-center justify-center p-4 bg-[#09080E]/82 backdrop-blur-sm cursor-pointer select-none overflow-hidden"
        >
          {/* Outcome Shockwave */}
          <motion.div
            initial={{ scale: 0.55, opacity: 0.75 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute w-56 h-56 rounded-full border-2 pointer-events-none ${
              isJackpot
                ? 'border-[#C084FC]'
                : isWin
                ? 'border-[#34D399]'
                : 'border-[#FB7185]'
            }`}
          />

          {/* Win Particles */}
          {isWin && (
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {Array.from({ length: isJackpot ? 28 : 18 }).map((_, i) => (
                <i
                  key={i}
                  className={`absolute rounded-sm ${
                    isJackpot
                      ? i % 2 === 0
                        ? 'w-2.5 h-4 bg-[#C084FC]'
                        : 'w-2 h-3.5 bg-[#34D399]'
                      : i % 2 === 0
                      ? 'w-2 h-3.5 bg-[#34D399]'
                      : 'w-2 h-3 bg-[#A855F7]'
                  }`}
                  style={{
                    left: `${(i * (isJackpot ? 3.5 : 5.2) + 2).toFixed(1)}%`,
                    top: '-6%',
                    animation: `particleFall 3s cubic-bezier(0.2, 0.7, 0.2, 1) both`,
                    animationDelay: `${((i % 7) * 0.1).toFixed(2)}s`,
                    ['--drift' as any]: `${((i % 2 === 0 ? 1 : -1) * 32).toFixed(0)}px`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Outcome Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm p-6 sm:p-7 rounded-2xl text-center bg-[#13101E] border border-[#C084FC]/40 shadow-[0_24px_60px_rgba(88,28,135,0.45)] text-[#F5F3FF]"
          >
            <motion.div
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.05 }}
              className={`w-16 h-16 mx-auto -mt-12 mb-4 rounded-2xl flex items-center justify-center font-display text-2xl font-extrabold border ${
                isJackpot
                  ? 'bg-[#9333EA] border-[#E9D5FF] text-white'
                  : isWin
                  ? 'bg-[#059669] border-[#6EE7B7] text-white'
                  : 'bg-[#BE123C] border-[#FDA4AF] text-white'
              }`}
            >
              {isJackpot ? '9X' : isWin ? `L${lvl}` : lvl >= 2 ? 'RST' : 'L2'}
            </motion.div>

            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#F5F3FF]">
              {isJackpot
                ? '9X JACKPOT HIT'
                : isWin
                ? lvl === 1
                  ? '1-2 LVL FIX WIN (L1)'
                  : '1-2 LVL FIX WIN (L2)'
                : lvl >= 2
                ? '2-LVL CYCLE RESET -> L1'
                : 'ARMING L2 FIX-WIN'}
            </h2>

            <p className="mt-1.5 text-xs font-mono-code text-[#A79EC2] tabular-nums">
              Period <span className="font-bold text-[#F5F3FF]">#{result.period.slice(-6)}</span> &middot;{' '}
              <span className={estPnl >= 0 ? 'font-bold text-[#34D399]' : 'font-bold text-[#FDA4AF]'}>
                {estPnl >= 0 ? '+' : '-'}₹{Math.abs(estPnl)}
              </span>
            </p>

            <div className="grid grid-cols-2 gap-2.5 my-4 font-mono-code tabular-nums">
              <div className="bg-[#0D0A16] p-3 rounded-xl border border-[#A855F7]/20">
                <div className="text-[10px] text-[#A79EC2] uppercase tracking-wider mb-1.5">
                  Predicted
                </div>
                <span
                  className={`inline-block px-3 py-1 rounded-lg text-xs font-bold ${
                    result.pred === 'BIG'
                      ? 'bg-[#9333EA]/35 text-[#E9D5FF]'
                      : 'bg-[#312E81]/60 text-[#C7D2FE]'
                  }`}
                >
                  {result.pred}
                  {result.singleJackpotDigit !== undefined ? ` [${result.singleJackpotDigit}]` : ''}
                </span>
              </div>

              <div className="bg-[#0D0A16] p-3 rounded-xl border border-[#A855F7]/20 flex flex-col items-center justify-center">
                <div className="text-[10px] text-[#A79EC2] uppercase tracking-wider mb-1">
                  Official Draw
                </div>
                <div className="flex items-center justify-center gap-2">
                  <GameBall3D
                    value={Number(result.number) || 0}
                    size="md"
                    isK3={isK3}
                    jackpotGlow={isJackpot}
                  />
                  <span className="text-sm font-bold text-[#F5F3FF]">{result.result}</span>
                </div>
              </div>
            </div>

            <div
              className={`text-xs font-mono-code font-bold tracking-wider uppercase ${
                isJackpot ? 'text-[#C084FC]' : isWin ? 'text-[#34D399]' : 'text-[#FDA4AF]'
              }`}
            >
              {isJackpot
                ? '9X SINGLE DIGIT + SIZE LOCK'
                : isWin
                ? `LEVEL ${lvl} · 1-2 LVL FIX CONFIRMED`
                : lvl >= 2
                ? 'STRICT RESET TO LEVEL 1 (1X)'
                : 'ARMING 2.1X LEVEL 2 FIX-WIN'}
            </div>

            <div className="mt-4 w-full h-1.5 rounded-full bg-[#09080E] overflow-hidden">
              <motion.div
                key={`bar-${resultKey}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: AUTO_DISMISS_MS / 1000, ease: 'linear' }}
                className={`h-full w-full origin-left ${
                  isJackpot ? 'bg-[#A855F7]' : isWin ? 'bg-[#10B981]' : 'bg-[#F43F5E]'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full min-h-[42px] py-2.5 rounded-xl text-xs font-display font-bold uppercase tracking-wider text-[#E9D5FF] bg-[#1A1529] hover:bg-[#231C36] border border-[#A855F7]/30 cursor-pointer"
            >
              Auto-Closing · Tap to Dismiss
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
