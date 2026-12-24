import React, { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { HistoryLogRow } from '../services/lotteryService';
import { GameBall3D } from './GameBall3D';

interface CelebrationPopupProps {
  result: HistoryLogRow | null;
  baseStake?: number;
  isK3?: boolean;
  onClose: () => void;
}

const AUTO_DISMISS_MS = 2900;

interface BurstParticle {
  id: number;
  angle: number;
  distance: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
}

function createBurstParticles(count: number, palette: string[], seed: number): BurstParticle[] {
  const particles: BurstParticle[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const jitter = Math.sin(seed * 12.9898 + i * 78.233) * 0.5 + 0.5;
    particles.push({
      id: i,
      angle: t * Math.PI * 2 + (jitter - 0.5) * 0.35,
      distance: 108 + jitter * 96,
      size: 3 + (jitter * 4.5),
      delay: jitter * 0.14,
      duration: 0.9 + jitter * 0.45,
      color: palette[i % palette.length],
    });
  }
  return particles;
}

export const CelebrationPopup: React.FC<CelebrationPopupProps> = ({
  result,
  baseStake = 100,
  isK3 = false,
  onClose,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const resultKey = result ? `${result.period}-${result.outcome}-${result.number}` : '';

  useEffect(() => {
    if (!resultKey) return;
    const timer = setTimeout(() => {
      onCloseRef.current();
    }, AUTO_DISMISS_MS);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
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

  const seed = useMemo(() => {
    if (!resultKey) return 1;
    let h = 0;
    for (let i = 0; i < resultKey.length; i++) {
      h = (h * 31 + resultKey.charCodeAt(i)) % 997;
    }
    return h || 1;
  }, [resultKey]);

  const particles = useMemo(() => {
    if (!result || !isWin) return [];
    const palette = isJackpot
      ? ['#E9D5FF', '#C084FC', '#FDE68A', '#F59E0B', '#6EE7B7']
      : ['#6EE7B7', '#34D399', '#C084FC', '#E9D5FF'];
    return createBurstParticles(isJackpot ? 24 : 14, palette, seed);
  }, [result, isWin, isJackpot, seed]);

  const theme = isJackpot
    ? {
        surface:
          'bg-[linear-gradient(165deg,rgba(32,18,56,0.96)_0%,rgba(14,10,25,0.98)_58%,rgba(10,7,18,0.99)_100%)]',
        border: 'border-[#D8B4FE]/40',
        shadow:
          'shadow-[0_32px_90px_-18px_rgba(168,85,247,0.52),0_0_60px_-20px_rgba(251,191,36,0.32),inset_0_1px_0_rgba(255,255,255,0.16)]',
        bloom: 'bg-[radial-gradient(circle,rgba(192,132,252,0.42)_0%,rgba(245,158,11,0.18)_45%,transparent_72%)]',
        ring: 'border-[#E9D5FF]/70',
        ring2: 'border-[#FCD34D]/60',
        headline: '9× Jackpot',
        kicker: 'Single digit & size locked',
        accentText: 'text-[#FDE68A]',
        pnlText: 'text-[#FDE68A]',
        bar: 'bg-gradient-to-r from-[#A855F7] via-[#E9D5FF] to-[#FBBF24]',
        topSheen: 'via-[#FDE68A]/70',
        emblemBg: 'bg-gradient-to-br from-[#A855F7] to-[#6D28D9] border-[#FDE68A]/75 text-white',
      }
    : isWin
    ? {
        surface:
          'bg-[linear-gradient(165deg,rgba(12,30,28,0.96)_0%,rgba(11,16,24,0.98)_58%,rgba(8,9,16,0.99)_100%)]',
        border: 'border-[#34D399]/38',
        shadow:
          'shadow-[0_32px_90px_-18px_rgba(16,185,129,0.42),inset_0_1px_0_rgba(236,253,245,0.14)]',
        bloom: 'bg-[radial-gradient(circle,rgba(52,211,153,0.38)_0%,rgba(168,85,247,0.14)_50%,transparent_72%)]',
        ring: 'border-[#6EE7B7]/65',
        ring2: 'border-[#A855F7]/45',
        headline: lvl === 2 ? 'L2 Fix-Win' : 'Win Confirmed',
        kicker: lvl === 2 ? 'Recovered in 2-level cycle' : 'First-level precision hit',
        accentText: 'text-[#6EE7B7]',
        pnlText: 'text-[#34D399]',
        bar: 'bg-gradient-to-r from-[#059669] via-[#34D399] to-[#A7F3D0]',
        topSheen: 'via-[#6EE7B7]/70',
        emblemBg: 'bg-gradient-to-br from-[#10B981] to-[#047857] border-[#A7F3D0]/70 text-white',
      }
    : {
        surface:
          'bg-[linear-gradient(165deg,rgba(34,14,24,0.96)_0%,rgba(15,10,20,0.98)_58%,rgba(9,7,14,0.99)_100%)]',
        border: 'border-[#FB7185]/35',
        shadow:
          'shadow-[0_32px_90px_-18px_rgba(244,63,94,0.32),inset_0_1px_0_rgba(255,228,230,0.1)]',
        bloom: 'bg-[radial-gradient(circle,rgba(244,63,94,0.28)_0%,rgba(136,19,55,0.1)_52%,transparent_72%)]',
        ring: 'border-[#FB7185]/45',
        ring2: 'border-[#FDA4AF]/25',
        headline: lvl >= 2 ? 'Cycle Reset' : 'Round Missed',
        kicker: lvl >= 2 ? 'Resetting next call to Level 1 (1×)' : 'Arming Level 2 recovery (2.1×)',
        accentText: 'text-[#FDA4AF]',
        pnlText: 'text-[#FB7185]',
        bar: 'bg-gradient-to-r from-[#9F1239] via-[#F43F5E] to-[#FDA4AF]',
        topSheen: 'via-[#FB7185]/55',
        emblemBg: 'bg-gradient-to-br from-[#E11D48] to-[#881337] border-[#FECDD3]/60 text-white',
      };

  const formattedPnl = `${estPnl >= 0 ? '+' : '−'}₹${Math.abs(estPnl).toLocaleString('en-IN')}`;
  const periodShort = result ? result.period.slice(-6) : '';

  return (
    <AnimatePresence>
      {result && (
        <motion.div
          key={`outcome-${result.period}-${result.outcome}-${result.number}`}
          data-testid="outcome-celebration-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={theme.headline}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2, ease: 'easeOut' } }}
          onClick={onClose}
          className="fixed inset-0 z-[780] flex items-center justify-center p-4 bg-[#040308]/78 backdrop-blur-md cursor-pointer select-none overflow-hidden"
        >
          {/* Ambient radial aura bloom */}
          <motion.div
            aria-hidden="true"
            initial={prefersReducedMotion ? { opacity: 0.7 } : { scale: 0.5, opacity: 0 }}
            animate={prefersReducedMotion ? { opacity: 0.7 } : { scale: 1.15, opacity: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-none absolute w-[420px] h-[420px] rounded-full blur-[54px] ${theme.bloom}`}
          />

          {/* Dual concentric shockwave rings */}
          {!prefersReducedMotion && (
            <>
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.52, opacity: 0.75 }}
                animate={{ scale: isJackpot ? 2.15 : 1.85, opacity: 0 }}
                transition={{ duration: isWin ? 1.05 : 0.75, ease: [0.16, 1, 0.3, 1] }}
                className={`pointer-events-none absolute w-56 h-56 rounded-full border ${theme.ring}`}
              />
              {isWin && (
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.45, opacity: 0.65 }}
                  animate={{ scale: isJackpot ? 2.6 : 2.15, opacity: 0 }}
                  transition={{ duration: 1.25, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className={`pointer-events-none absolute w-56 h-56 rounded-full border ${theme.ring2}`}
                />
              )}
            </>
          )}

          {/* Precision radial spark burst (WIN & JACKPOT only) */}
          {!prefersReducedMotion && isWin && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {particles.map((p) => {
                const tx = Math.cos(p.angle) * p.distance;
                const ty = Math.sin(p.angle) * p.distance;
                return (
                  <motion.span
                    key={p.id}
                    initial={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
                    animate={{
                      x: tx,
                      y: ty,
                      scale: [0.2, 1.25, 0],
                      opacity: [0, 1, 0],
                    }}
                    transition={{
                      duration: p.duration,
                      delay: p.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{
                      width: p.size,
                      height: p.size,
                      backgroundColor: p.color,
                      boxShadow: `0 0 10px ${p.color}`,
                    }}
                    className="absolute rounded-full"
                  />
                );
              })}
            </div>
          )}

          {/* Single-Surface Hyper-Premium Result Stage */}
          <motion.div
            data-testid="outcome-celebration-card"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : isWin
                ? { opacity: 0, scale: 0.88, y: 18 }
                : { opacity: 0, scale: 0.94, y: 12 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : isWin
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 1, scale: 1, y: 0, x: [0, -6, 5, -3, 1, 0] }
            }
            exit={{ opacity: 0, scale: 0.95, y: -10, transition: { duration: 0.18, ease: 'easeIn' } }}
            transition={
              isWin
                ? { type: 'spring', stiffness: 360, damping: 24, mass: 0.85 }
                : { duration: 0.42, ease: [0.16, 1, 0.3, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-[380px] rounded-3xl border overflow-hidden backdrop-blur-2xl text-[#F8F6FF] ${theme.surface} ${theme.border} ${theme.shadow}`}
          >
            {/* Specular hairline highlight */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent ${theme.topSheen} to-transparent`}
            />

            {/* Diagonal glass sheen sweep on Win/Jackpot */}
            {!prefersReducedMotion && isWin && (
              <motion.div
                aria-hidden="true"
                initial={{ x: '-120%' }}
                animate={{ x: '220%' }}
                transition={{ duration: 1.05, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.11] to-transparent -skew-x-12"
              />
            )}

            <div className="relative z-10 px-6 sm:px-7 pt-6 pb-5 text-center">
              {/* Quiet unboxed metadata line */}
              <div className="flex items-center justify-center gap-2 text-[12px] font-mono-code text-[#A89EC4] tabular-nums">
                <span>Period #{periodShort}</span>
                <span aria-hidden="true">·</span>
                <span className={theme.accentText}>Level {lvl}</span>
              </div>

              {/* Hero Ball + Outcome Crest */}
              <div className="relative mx-auto mt-5 mb-4 w-24 h-24 flex items-center justify-center">
                {!prefersReducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ rotate: 0, scale: 0.8, opacity: 0 }}
                    animate={{ rotate: isJackpot ? 180 : 90, scale: 1, opacity: 1 }}
                    transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
                    className={`absolute inset-0 rounded-full border border-dashed ${
                      isJackpot
                        ? 'border-[#FCD34D]/55'
                        : isWin
                        ? 'border-[#6EE7B7]/45'
                        : 'border-[#FB7185]/35'
                    }`}
                  />
                )}

                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1 } : { scale: 0.55, rotate: isWin ? -12 : 0 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 19, delay: 0.04 }}
                  className="relative"
                >
                  <GameBall3D
                    value={Number(result.number) || 0}
                    size="xl"
                    isK3={isK3}
                    jackpotGlow={isJackpot}
                  />
                </motion.div>

                {/* Crisp circular status seal */}
                <motion.div
                  initial={prefersReducedMotion ? { scale: 1 } : { scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 20, delay: 0.16 }}
                  className={`absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full border-2 flex items-center justify-center shadow-lg ${theme.emblemBg}`}
                >
                  {isJackpot ? (
                    <span className="font-mono-code text-[10px] font-black leading-none">9×</span>
                  ) : isWin ? (
                    <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <motion.path
                        d="M3.5 8.5L6.5 11.5L12.5 5"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.34, delay: 0.22, ease: 'easeOut' }}
                      />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                      <path d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5" />
                    </svg>
                  )}
                </motion.div>
              </div>

              {/* Display Headline */}
              <motion.h2
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-[30px] leading-tight font-extrabold tracking-tight text-white"
              >
                {theme.headline}
              </motion.h2>

              {/* Estimated P/L Amount */}
              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className={`mt-1 font-mono-code text-2xl font-bold tabular-nums tracking-tight ${theme.pnlText}`}
              >
                {formattedPnl}
              </motion.div>

              <p className="mt-1.5 text-[13px] text-[#B8AED4]">{theme.kicker}</p>

              {/* Clean Single-Hairline Comparison Strip (Zero Nested Boxes) */}
              <div className="mt-6 pt-4 pb-1 border-t border-white/[0.08] grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <div className="text-center">
                  <div className="text-[11px] font-medium text-[#958BB2]">Your Call</div>
                  <div className="mt-1 font-mono-code text-sm font-bold text-[#F5F3FF] tabular-nums whitespace-nowrap">
                    {result.pred}
                    {result.singleJackpotDigit !== undefined ? ` · ${result.singleJackpotDigit}` : ''}
                  </div>
                </div>

                <div aria-hidden="true" className="w-px h-8 bg-white/[0.1]" />

                <div className="text-center">
                  <div className="text-[11px] font-medium text-[#958BB2]">Official Draw</div>
                  <div className={`mt-1 font-mono-code text-sm font-bold tabular-nums whitespace-nowrap ${theme.accentText}`}>
                    {result.result} · {result.number}
                  </div>
                </div>
              </div>

              {/* Clean Dismiss Action */}
              <button
                type="button"
                data-testid="dismiss-outcome-btn"
                onClick={onClose}
                className="mt-5 w-full min-h-[44px] py-2.5 px-4 rounded-xl text-[13px] font-medium text-[#E9D5FF] bg-white/[0.06] hover:bg-white/[0.11] active:scale-[0.99] border border-white/[0.09] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]"
              >
                Continue
              </button>
            </div>

            {/* Whisper-thin auto-close progress line */}
            <div className="w-full h-[3px] bg-white/[0.06] overflow-hidden">
              <motion.div
                key={`bar-${resultKey}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: AUTO_DISMISS_MS / 1000, ease: 'linear' }}
                className={`h-full w-full origin-left ${theme.bar}`}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
