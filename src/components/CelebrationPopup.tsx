import React, { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Crown } from 'lucide-react';
import { HistoryLogRow } from '../services/lotteryService';
import { GameBall3D } from './GameBall3D';
import { sfx } from '../utils/audio';

interface CelebrationPopupProps {
  result: HistoryLogRow | null;
  baseStake?: number;
  isK3?: boolean;
  onClose: () => void;
}

type ParticleShape = 'circle' | 'ribbon' | 'diamond';

interface BurstParticle {
  id: number;
  angle: number;
  distance: number;
  gravityY: number;
  size: number;
  width: number;
  height: number;
  rotate: number;
  delay: number;
  duration: number;
  color: string;
  shape: ParticleShape;
}

interface EmberParticle {
  id: number;
  startX: number;
  startY: number;
  driftX: number;
  fallY: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
}

function seededRand(seed: number, salt: number): number {
  const x = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createBurstParticles(
  count: number,
  palette: string[],
  seed: number,
  isJackpot: boolean
): BurstParticle[] {
  const shapes: ParticleShape[] = isJackpot
    ? ['ribbon', 'diamond', 'circle', 'ribbon']
    : ['circle', 'ribbon', 'diamond'];

  const particles: BurstParticle[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const j1 = seededRand(seed, i + 1);
    const j2 = seededRand(seed, i + 101);
    const j3 = seededRand(seed, i + 211);
    const shape = shapes[i % shapes.length];
    const baseSize = isJackpot ? 5 + j1 * 6 : 4 + j1 * 4.5;

    particles.push({
      id: i,
      angle: t * Math.PI * 2 + (j1 - 0.5) * 0.42,
      distance: (isJackpot ? 132 : 112) + j2 * (isJackpot ? 155 : 105),
      gravityY: isJackpot ? 45 + j3 * 75 : 22 + j3 * 45,
      size: baseSize,
      width: shape === 'ribbon' ? baseSize * 1.9 : baseSize,
      height: shape === 'ribbon' ? baseSize * 0.65 : baseSize,
      rotate: (j2 - 0.5) * (isJackpot ? 720 : 420),
      delay: j3 * (isJackpot ? 0.18 : 0.14),
      duration: (isJackpot ? 1.25 : 0.95) + j1 * 0.55,
      color: palette[i % palette.length],
      shape,
    });
  }
  return particles;
}

function createLossEmbers(count: number, seed: number): EmberParticle[] {
  const palette = ['#FB7185', '#F43F5E', '#9F1239', '#64748B'];
  const embers: EmberParticle[] = [];
  for (let i = 0; i < count; i++) {
    const j1 = seededRand(seed, i + 31);
    const j2 = seededRand(seed, i + 77);
    const j3 = seededRand(seed, i + 149);
    embers.push({
      id: i,
      startX: (j1 - 0.5) * 280,
      startY: -40 - j2 * 90,
      driftX: (j3 - 0.5) * 44,
      fallY: 110 + j2 * 110,
      size: 2.5 + j1 * 3.5,
      delay: j3 * 0.45,
      duration: 1.2 + j2 * 0.85,
      color: palette[i % palette.length],
    });
  }
  return embers;
}

export const CelebrationPopup: React.FC<CelebrationPopupProps> = ({
  result,
  isK3 = false,
  onClose,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const isJackpot = result?.outcome === 'JACKPOT' || Boolean(result?.isSingleHit);
  const isWin = result?.outcome === 'WIN' || isJackpot;
  const dismissMs = isJackpot ? 3900 : isWin ? 3200 : 3000;

  const resultKey = result ? `${result.period}-${result.outcome}-${result.number}` : '';
  const playedSoundKeyRef = useRef<string>('');

  useEffect(() => {
    if (!resultKey) {
      playedSoundKeyRef.current = '';
      return;
    }

    if (playedSoundKeyRef.current !== resultKey) {
      playedSoundKeyRef.current = resultKey;
      if (isJackpot) {
        sfx.jackpot();
      } else if (isWin) {
        sfx.win();
      } else {
        sfx.loss();
      }
    }

    const timer = setTimeout(() => {
      onCloseRef.current();
    }, dismissMs);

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
  }, [resultKey, dismissMs, isJackpot, isWin]);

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
      ? ['#FDE68A', '#FBBF24', '#F59E0B', '#E9D5FF', '#C084FC', '#6EE7B7', '#FFFFFF']
      : ['#6EE7B7', '#34D399', '#10B981', '#C084FC', '#E9D5FF', '#A7F3D0'];
    return createBurstParticles(isJackpot ? 38 : 22, palette, seed, isJackpot);
  }, [result, isWin, isJackpot, seed]);

  const lossEmbers = useMemo(() => {
    if (!result || isWin) return [];
    return createLossEmbers(12, seed);
  }, [result, isWin, seed]);

  const orbitDots = useMemo(() => [0, 60, 120, 180, 240, 300], []);

  const theme = isJackpot
    ? {
        overlayBg: 'bg-[#07030F]/82',
        surface:
          'bg-[linear-gradient(160deg,rgba(48,22,74,0.96)_0%,rgba(22,12,38,0.98)_52%,rgba(12,7,22,0.99)_100%)]',
        border: 'border-[#FCD34D]/55',
        shadow:
          'shadow-[0_38px_110px_-18px_rgba(168,85,247,0.62),0_0_80px_-16px_rgba(251,191,36,0.45),inset_0_1px_0_rgba(254,243,199,0.28)]',
        bloom:
          'bg-[radial-gradient(circle,rgba(251,191,36,0.42)_0%,rgba(192,132,252,0.34)_38%,transparent_72%)]',
        rayColor:
          'conic-gradient(from 0deg, transparent 0deg, rgba(253,230,138,0.16) 14deg, transparent 28deg, transparent 60deg, rgba(192,132,252,0.18) 74deg, transparent 88deg, transparent 120deg, rgba(253,230,138,0.16) 134deg, transparent 148deg, transparent 180deg, rgba(192,132,252,0.18) 194deg, transparent 208deg, transparent 240deg, rgba(253,230,138,0.16) 254deg, transparent 268deg, transparent 300deg, rgba(192,132,252,0.18) 314deg, transparent 328deg, transparent 360deg)',
        ring: 'border-[#FDE68A]/85',
        ring2: 'border-[#D8B4FE]/75',
        ring3: 'border-[#6EE7B7]/60',
        headline: '9× Jackpot',
        headlineClass:
          'bg-gradient-to-r from-[#FEF3C7] via-[#FCD34D] to-[#E9D5FF] bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(251,191,36,0.45)]',
        kicker: 'Exact digit & size locked together',
        statusPill:
          'bg-[#F59E0B]/18 border-[#FCD34D]/50 text-[#FEF08A]',
        statusLabel: 'JACKPOT HIT · 9×',
        accentText: 'text-[#FDE68A]',
        pnlText: 'text-[#FDE68A] drop-shadow-[0_0_22px_rgba(251,191,36,0.48)]',
        bar: 'bg-gradient-to-r from-[#A855F7] via-[#FDE68A] to-[#F59E0B]',
        topSheen: 'via-[#FEF08A]/90',
        emblemBg:
          'bg-gradient-to-br from-[#FBBF24] via-[#F59E0B] to-[#9333EA] border-[#FEF3C7]/90 text-[#1F1004]',
        orbitBorder: 'border-[#FCD34D]/65',
        actionBtn:
          'text-[#FEF3C7] bg-[#F59E0B]/16 hover:bg-[#F59E0B]/24 border-[#FCD34D]/35',
        nextCue: 'Double reward secured · Stay disciplined',
      }
    : isWin
    ? {
        overlayBg: 'bg-[#030A09]/80',
        surface:
          'bg-[linear-gradient(160deg,rgba(12,42,36,0.96)_0%,rgba(10,20,26,0.98)_54%,rgba(8,10,18,0.99)_100%)]',
        border: 'border-[#34D399]/48',
        shadow:
          'shadow-[0_34px_95px_-18px_rgba(16,185,129,0.5),0_0_60px_-22px_rgba(52,211,153,0.34),inset_0_1px_0_rgba(209,250,229,0.22)]',
        bloom:
          'bg-[radial-gradient(circle,rgba(52,211,153,0.42)_0%,rgba(168,85,247,0.16)_48%,transparent_72%)]',
        rayColor:
          'conic-gradient(from 0deg, transparent 0deg, rgba(110,231,183,0.12) 18deg, transparent 36deg, transparent 90deg, rgba(52,211,153,0.11) 108deg, transparent 126deg, transparent 180deg, rgba(110,231,183,0.12) 198deg, transparent 216deg, transparent 270deg, rgba(52,211,153,0.11) 288deg, transparent 306deg, transparent 360deg)',
        ring: 'border-[#6EE7B7]/80',
        ring2: 'border-[#C084FC]/55',
        ring3: 'border-[#34D399]/40',
        headline: 'Win Confirmed',
        headlineClass:
          'bg-gradient-to-r from-[#ECFDF5] via-[#6EE7B7] to-[#D8B4FE] bg-clip-text text-transparent drop-shadow-[0_4px_18px_rgba(16,185,129,0.38)]',
        kicker: 'Precision directional lock verified',
        statusPill:
          'bg-[#10B981]/18 border-[#34D399]/45 text-[#A7F3D0]',
        statusLabel: 'PRECISION HIT',
        accentText: 'text-[#6EE7B7]',
        pnlText: 'text-[#34D399] drop-shadow-[0_0_20px_rgba(16,185,129,0.4)]',
        bar: 'bg-gradient-to-r from-[#059669] via-[#34D399] to-[#A7F3D0]',
        topSheen: 'via-[#6EE7B7]/85',
        emblemBg:
          'bg-gradient-to-br from-[#34D399] to-[#047857] border-[#D1FAE5]/80 text-[#022C22]',
        orbitBorder: 'border-[#6EE7B7]/55',
        actionBtn:
          'text-[#D1FAE5] bg-[#10B981]/15 hover:bg-[#10B981]/24 border-[#34D399]/32',
        nextCue: 'Momentum locked · Next signal ready',
      }
    : {
        overlayBg: 'bg-[#090307]/82',
        surface:
          'bg-[linear-gradient(160deg,rgba(42,14,26,0.96)_0%,rgba(19,10,21,0.98)_56%,rgba(10,7,14,0.99)_100%)]',
        border: 'border-[#FB7185]/42',
        shadow:
          'shadow-[0_32px_92px_-18px_rgba(244,63,94,0.38),0_0_50px_-24px_rgba(225,29,72,0.3),inset_0_1px_0_rgba(255,228,230,0.14)]',
        bloom:
          'bg-[radial-gradient(circle,rgba(244,63,94,0.34)_0%,rgba(136,19,55,0.14)_50%,transparent_72%)]',
        rayColor: '',
        ring: 'border-[#FB7185]/55',
        ring2: 'border-[#FDA4AF]/28',
        ring3: 'border-[#FB7185]/20',
        headline: 'Round Missed',
        headlineClass:
          'bg-gradient-to-r from-[#FFF1F2] via-[#FDA4AF] to-[#FB7185] bg-clip-text text-transparent',
        kicker: 'Engine recalibrating on live sequence drift',
        statusPill:
          'bg-[#F43F5E]/16 border-[#FB7185]/40 text-[#FECDD3]',
        statusLabel: 'ROUND MISSED',
        accentText: 'text-[#FDA4AF]',
        pnlText: 'text-[#FB7185]',
        bar: 'bg-gradient-to-r from-[#9F1239] via-[#F43F5E] to-[#FDA4AF]',
        topSheen: 'via-[#FB7185]/70',
        emblemBg:
          'bg-gradient-to-br from-[#F43F5E] to-[#881337] border-[#FECDD3]/70 text-white',
        orbitBorder: 'border-[#FB7185]/42',
        actionBtn:
          'text-[#FFE4E6] bg-[#F43F5E]/14 hover:bg-[#F43F5E]/22 border-[#FB7185]/28',
        nextCue: 'Stay calm · Next signal recalibrating',
      };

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
          className={`fixed inset-0 z-[780] flex items-center justify-center p-4 backdrop-blur-md cursor-pointer select-none overflow-hidden ${theme.overlayBg}`}
        >
          {/* Brief impact vignette flash on Jackpot / Loss */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: isJackpot ? 0.45 : isWin ? 0.22 : 0.28 }}
              animate={{ opacity: 0 }}
              transition={{ duration: isJackpot ? 0.65 : 0.42, ease: 'easeOut' }}
              className={`pointer-events-none absolute inset-0 ${
                isJackpot
                  ? 'bg-[radial-gradient(circle,rgba(253,230,138,0.38)_0%,rgba(168,85,247,0.22)_50%,transparent_80%)]'
                  : isWin
                  ? 'bg-[radial-gradient(circle,rgba(52,211,153,0.3)_0%,transparent_70%)]'
                  : 'bg-[radial-gradient(circle,transparent_30%,rgba(225,29,72,0.38)_100%)]'
              }`}
            />
          )}

          {/* Volumetric rotating starburst rays (WIN & JACKPOT) */}
          {!prefersReducedMotion && isWin && theme.rayColor && (
            <motion.div
              aria-hidden="true"
              initial={{ scale: 0.55, opacity: 0, rotate: 0 }}
              animate={{ scale: 1.15, opacity: isJackpot ? 0.95 : 0.72, rotate: isJackpot ? 75 : 35 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: isJackpot ? 3.8 : 3.2, ease: 'linear' }}
              style={{ backgroundImage: theme.rayColor }}
              className="pointer-events-none absolute w-[680px] h-[680px] rounded-full blur-[2px] [mask-image:radial-gradient(circle,black_18%,transparent_66%)]"
            />
          )}

          {/* Ambient radial aura bloom */}
          <motion.div
            aria-hidden="true"
            initial={prefersReducedMotion ? { opacity: 0.75 } : { scale: 0.45, opacity: 0 }}
            animate={
              prefersReducedMotion
                ? { opacity: 0.75 }
                : isJackpot
                ? { scale: [0.6, 1.32, 1.14], opacity: [0, 1, 0.88] }
                : { scale: [0.55, 1.2, 1.08], opacity: [0, 0.95, 0.8] }
            }
            exit={{ opacity: 0, scale: 0.88 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-none absolute w-[480px] h-[480px] rounded-full blur-[58px] ${theme.bloom}`}
          />

          {/* Concentric shockwave rings */}
          {!prefersReducedMotion && (
            <>
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.46, opacity: 0.88 }}
                animate={{ scale: isJackpot ? 2.5 : isWin ? 2.05 : 1.75, opacity: 0 }}
                transition={{ duration: isJackpot ? 1.15 : isWin ? 0.98 : 0.72, ease: [0.16, 1, 0.3, 1] }}
                className={`pointer-events-none absolute w-56 h-56 rounded-full border-2 ${theme.ring}`}
              />
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.42, opacity: 0.72 }}
                animate={{ scale: isJackpot ? 3.1 : isWin ? 2.5 : 2.1, opacity: 0 }}
                transition={{ duration: isJackpot ? 1.4 : isWin ? 1.2 : 0.9, delay: 0.11, ease: [0.16, 1, 0.3, 1] }}
                className={`pointer-events-none absolute w-56 h-56 rounded-full border ${theme.ring2}`}
              />
              {isJackpot && (
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.38, opacity: 0.7 }}
                  animate={{ scale: 3.55, opacity: 0 }}
                  transition={{ duration: 1.65, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className={`pointer-events-none absolute w-56 h-56 rounded-full border ${theme.ring3}`}
                />
              )}
            </>
          )}

          {/* Confetti / spark explosion burst (WIN & JACKPOT) */}
          {!prefersReducedMotion && isWin && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {particles.map((p) => {
                const tx = Math.cos(p.angle) * p.distance;
                const ty = Math.sin(p.angle) * p.distance + p.gravityY;
                const shapeClass =
                  p.shape === 'circle'
                    ? 'rounded-full'
                    : p.shape === 'diamond'
                    ? 'rounded-[2px] rotate-45'
                    : 'rounded-[2px]';
                return (
                  <motion.span
                    key={p.id}
                    initial={{ x: 0, y: 0, scale: 0.2, opacity: 0, rotate: 0 }}
                    animate={{
                      x: tx,
                      y: [0, Math.sin(p.angle) * p.distance * 0.75, ty],
                      scale: [0.2, 1.25, 0.85, 0],
                      opacity: [0, 1, 0.95, 0],
                      rotate: p.rotate,
                    }}
                    transition={{
                      duration: p.duration,
                      delay: p.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{
                      width: p.width,
                      height: p.height,
                      backgroundColor: p.color,
                      boxShadow: `0 0 12px ${p.color}`,
                    }}
                    className={`absolute ${shapeClass}`}
                  />
                );
              })}
            </div>
          )}

          {/* Calm descending embers (LOSS only) */}
          {!prefersReducedMotion && !isWin && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {lossEmbers.map((e) => (
                <motion.span
                  key={e.id}
                  initial={{ x: e.startX, y: e.startY, opacity: 0, scale: 0.6 }}
                  animate={{
                    x: e.startX + e.driftX,
                    y: e.startY + e.fallY,
                    opacity: [0, 0.7, 0.4, 0],
                    scale: [0.6, 1, 0.5],
                  }}
                  transition={{
                    duration: e.duration,
                    delay: e.delay,
                    ease: 'easeIn',
                  }}
                  style={{
                    width: e.size,
                    height: e.size,
                    backgroundColor: e.color,
                    boxShadow: `0 0 8px ${e.color}`,
                  }}
                  className="absolute rounded-full"
                />
              ))}
            </div>
          )}

          {/* Hyper-Premium Cinematic Result Card */}
          <motion.div
            data-testid="outcome-celebration-card"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : isJackpot
                ? { opacity: 0, scale: 0.78, y: 28, rotateX: 16 }
                : isWin
                ? { opacity: 0, scale: 0.85, y: 22 }
                : { opacity: 0, scale: 0.94, y: 14 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : isJackpot
                ? { opacity: 1, scale: [0.78, 1.045, 1], y: 0, rotateX: 0 }
                : isWin
                ? { opacity: 1, scale: [0.85, 1.025, 1], y: 0 }
                : { opacity: 1, scale: 1, y: 0, x: [0, -10, 9, -6, 4, -2, 0] }
            }
            exit={{ opacity: 0, scale: 0.93, y: -14, transition: { duration: 0.2, ease: 'easeIn' } }}
            transition={
              isJackpot
                ? { type: 'spring', stiffness: 320, damping: 21, mass: 0.88 }
                : isWin
                ? { type: 'spring', stiffness: 370, damping: 24, mass: 0.82 }
                : { duration: 0.48, ease: [0.16, 1, 0.3, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            style={{ transformPerspective: 900 }}
            className={`relative w-full max-w-[392px] rounded-3xl border overflow-hidden backdrop-blur-2xl text-[#F8F6FF] ${theme.surface} ${theme.border} ${theme.shadow}`}
          >
            {/* Specular top hairline */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent ${theme.topSheen} to-transparent`}
            />

            {/* Diagonal glass sheen sweep */}
            {!prefersReducedMotion && isWin && (
              <motion.div
                aria-hidden="true"
                initial={{ x: '-140%' }}
                animate={{ x: '240%' }}
                transition={{
                  duration: isJackpot ? 1.15 : 1.0,
                  delay: 0.14,
                  repeat: isJackpot ? 1 : 0,
                  repeatDelay: 0.9,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.15] to-transparent -skew-x-12"
              />
            )}

            <div className="relative z-10 px-6 sm:px-7 pt-5 pb-5 text-center">
              {/* Top status strip */}
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono-code tabular-nums">
                <span className="text-[#B4A9CF]">#{periodShort}</span>
                <motion.span
                  initial={prefersReducedMotion ? { opacity: 1 } : { scale: 0.82, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.12, type: 'spring', stiffness: 420, damping: 24 }}
                  className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold tracking-wider uppercase ${theme.statusPill}`}
                >
                  {theme.statusLabel}
                </motion.span>
              </div>

              {/* Hero 3D Ball + Orbit Ring + Crown/Seal */}
              <div className="relative mx-auto mt-5 mb-3.5 w-28 h-28 flex items-center justify-center">
                {/* Floating crown on Jackpot */}
                {isJackpot && (
                  <motion.div
                    aria-hidden="true"
                    initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12, scale: 0.5, rotate: -14 }}
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1, y: 0 }
                        : { opacity: 1, y: [0, -3, 0], scale: 1, rotate: 0 }
                    }
                    transition={{
                      opacity: { delay: 0.16, duration: 0.25 },
                      scale: { delay: 0.16, type: 'spring', stiffness: 420, damping: 18 },
                      rotate: { delay: 0.16, type: 'spring', stiffness: 320, damping: 18 },
                      y: { delay: 0.45, duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
                    }}
                    className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 text-[#FCD34D] drop-shadow-[0_0_14px_rgba(251,191,36,0.85)]"
                  >
                    <Crown className="w-7 h-7 fill-[#FBBF24]/90 stroke-[#FEF3C7]" strokeWidth={1.8} />
                  </motion.div>
                )}

                {/* Pulsing inner halo behind ball */}
                {!prefersReducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    animate={
                      isWin
                        ? { scale: [0.92, 1.18, 0.92], opacity: [0.45, 0.85, 0.45] }
                        : { scale: [0.95, 1.06, 0.95], opacity: [0.3, 0.5, 0.3] }
                    }
                    transition={{ duration: isJackpot ? 1.5 : 2.1, repeat: Infinity, ease: 'easeInOut' }}
                    className={`absolute inset-2 rounded-full blur-md ${
                      isJackpot
                        ? 'bg-[#FBBF24]/45'
                        : isWin
                        ? 'bg-[#34D399]/35'
                        : 'bg-[#F43F5E]/28'
                    }`}
                  />
                )}

                {/* Dashed orbital ring */}
                {!prefersReducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ rotate: 0, scale: 0.72, opacity: 0 }}
                    animate={{ rotate: isJackpot ? 360 : isWin ? 180 : -45, scale: 1, opacity: 1 }}
                    transition={
                      isJackpot
                        ? {
                            scale: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
                            opacity: { duration: 0.35 },
                            rotate: { duration: 6.5, repeat: Infinity, ease: 'linear' },
                          }
                        : { duration: 2.2, ease: [0.16, 1, 0.3, 1] }
                    }
                    className={`absolute inset-0 rounded-full border border-dashed ${theme.orbitBorder}`}
                  >
                    {isJackpot &&
                      orbitDots.map((deg) => (
                        <span
                          key={deg}
                          style={{
                            transform: `rotate(${deg}deg) translateY(-56px)`,
                          }}
                          className="absolute top-1/2 left-1/2 -ml-1 -mt-1 w-2 h-2 rounded-full bg-[#FEF08A] shadow-[0_0_8px_#FBBF24]"
                        />
                      ))}
                  </motion.div>
                )}

                {/* 3D Ball spring entrance */}
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : isJackpot
                      ? { scale: 0.38, rotate: -26 }
                      : isWin
                      ? { scale: 0.48, rotate: -14 }
                      : { scale: 0.72, rotate: 10, opacity: 0.6 }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : isJackpot
                      ? { scale: [0.38, 1.12, 1], rotate: 0 }
                      : isWin
                      ? { scale: [0.48, 1.07, 1], rotate: 0 }
                      : { scale: 1, rotate: 0, opacity: 1 }
                  }
                  transition={
                    isWin
                      ? { type: 'spring', stiffness: 360, damping: 18, delay: 0.04 }
                      : { duration: 0.38, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="relative z-10"
                >
                  <GameBall3D
                    value={Number(result.number) || 0}
                    size="xl"
                    isK3={isK3}
                    jackpotGlow={isJackpot}
                  />
                </motion.div>

                {/* Animated outcome seal */}
                <motion.div
                  initial={prefersReducedMotion ? { scale: 1 } : { scale: 0, opacity: 0, rotate: -40 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 18, delay: 0.18 }}
                  className={`absolute bottom-0.5 right-0.5 z-20 w-9 h-9 rounded-full border-2 flex items-center justify-center shadow-lg ${theme.emblemBg}`}
                >
                  {isJackpot ? (
                    <span className="font-mono-code text-[11px] font-black leading-none tracking-tighter">
                      9×
                    </span>
                  ) : isWin ? (
                    <svg
                      viewBox="0 0 16 16"
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M3.2 8.5L6.5 11.8L12.8 4.8"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.36, delay: 0.24, ease: 'easeOut' }}
                      />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 16 16"
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M4.2 4.2L11.8 11.8"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.22, delay: 0.2, ease: 'easeOut' }}
                      />
                      <motion.path
                        d="M11.8 4.2L4.2 11.8"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.22, delay: 0.3, ease: 'easeOut' }}
                      />
                    </svg>
                  )}
                </motion.div>
              </div>

              {/* Gradient Display Headline */}
              <motion.h2
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className={`font-display text-[32px] leading-tight font-extrabold tracking-tight ${theme.headlineClass}`}
              >
                {theme.headline}
              </motion.h2>

              <p className="mt-1.5 text-[13px] text-[#BFB5DA]">{theme.kicker}</p>

              {/* Single-Hairline Call vs Official Draw Strip (3D Balls Only) */}
              <div className="mt-5 pt-4 pb-1 border-t border-white/[0.09] grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <div className="text-center">
                  <div className="text-[11px] font-medium text-[#9B90B9]">Your Call</div>
                  <div className="mt-1.5 flex items-center justify-center gap-2 font-mono-code text-sm font-bold text-[#F5F3FF] whitespace-nowrap">
                    <span>{result.pred}</span>
                    {result.singleJackpotDigit !== undefined && (
                      <GameBall3D
                        value={Number(result.singleJackpotDigit) || 0}
                        size="xs"
                        isK3={isK3}
                        jackpotGlow={isJackpot}
                      />
                    )}
                  </div>
                </div>

                <div aria-hidden="true" className="w-px h-9 bg-white/[0.11]" />

                <div className="text-center">
                  <div className="text-[11px] font-medium text-[#9B90B9]">Official Draw</div>
                  <div className={`mt-1.5 flex items-center justify-center gap-2 font-mono-code text-sm font-bold whitespace-nowrap ${theme.accentText}`}>
                    <span>{result.result}</span>
                    <GameBall3D
                      value={Number(result.number) || 0}
                      size="xs"
                      isK3={isK3}
                      jackpotGlow={isJackpot}
                    />
                  </div>
                </div>
              </div>

              {/* Next-step discipline cue */}
              <div className="mt-3 text-[11px] font-mono-code text-[#A59AC2] tracking-wide">
                {theme.nextCue}
              </div>

              {/* Clean Dismiss Action */}
              <button
                type="button"
                data-testid="dismiss-outcome-btn"
                onClick={onClose}
                className={`mt-4 w-full min-h-[44px] py-2.5 px-4 rounded-xl text-[13px] font-semibold active:scale-[0.99] border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] ${theme.actionBtn}`}
              >
                Continue
              </button>
            </div>

            {/* Auto-dismiss drain line */}
            <div className="w-full h-[3.5px] bg-white/[0.06] overflow-hidden">
              <motion.div
                key={`bar-${resultKey}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: dismissMs / 1000, ease: 'linear' }}
                className={`h-full w-full origin-left ${theme.bar}`}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
