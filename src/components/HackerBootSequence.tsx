import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

interface HackerBootSequenceProps {
  durationMs?: number;
  onComplete: () => void;
}

const BOOT_STAGES = [
  'BLACK PANTHER CORE INITIALIZING',
  'INDEXING 20,779+ CSV DRAWS & 34 STRATEGIES',
  'CALIBRATING HIGH-WIN GATE & 12-CORE U2 ENGINE',
  'COMMAND DESK READY',
];

export const HackerBootSequence: React.FC<HackerBootSequenceProps> = ({
  durationMs = 2400,
  onComplete,
}) => {
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [progress, setProgress] = useState(0);
  const [remainingSec, setRemainingSec] = useState(durationMs / 1000);

  const handleEnterNow = () => {
    if (!completedRef.current) {
      completedRef.current = true;
      onCompleteRef.current();
    }
  };

  useEffect(() => {
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      const rem = Math.max(0, (durationMs - elapsed) / 1000);
      setProgress(pct);
      setRemainingSec(rem);

      if (elapsed >= durationMs) {
        handleEnterNow();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [durationMs]);

  const stageIdx = Math.min(
    BOOT_STAGES.length - 1,
    Math.floor((progress / 100) * BOOT_STAGES.length)
  );

  return (
    <div
      data-testid="hacker-boot-sequence"
      className="fixed inset-0 z-[1200] bp-canvas text-[#F5F3FF] flex items-center justify-center p-4 sm:p-6 overflow-y-auto select-none"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md flex flex-col gap-4"
      >
        <div className="rounded-2xl bg-[#13101E] border border-[#A855F7]/30 p-5 flex items-center gap-4">
          <BrandLogo
            alt="BLACK PANTHER"
            className="w-14 h-14 rounded-2xl border border-[#C084FC]/40 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#F5F3FF] leading-tight">
              BLACK PANTHER
            </h1>
            <p className="text-xs font-medium text-[#C084FC] mt-0.5">
              20,779+ Round Causal Backtest Intelligence
            </p>
          </div>
        </div>

        <div className="w-full rounded-2xl bg-[#13101E] border border-[#A855F7]/25 p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2 text-xs font-mono-code tabular-nums">
            <span className="text-[#E9D5FF] font-semibold truncate">
              {BOOT_STAGES[stageIdx]}
            </span>
            <span
              data-testid="boot-countdown"
              className="text-[#C084FC] font-bold shrink-0"
            >
              {Math.round(progress)}%
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-[#09080E] border border-[#A855F7]/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7E22CE] via-[#9333EA] to-[#C084FC] transition-[width] duration-75"
              style={{ width: `${Math.max(4, progress)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono-code text-[#A79EC2] tabular-nums">
            <span>20,779+ CSV · 34 ALGOS · 12 CORES</span>
            <span>READY IN {remainingSec.toFixed(1)}S</span>
          </div>
        </div>

        <button
          type="button"
          data-testid="enter-system-btn"
          onClick={handleEnterNow}
          className="w-full min-h-[48px] py-3 px-6 rounded-xl bg-[#9333EA] hover:bg-[#A855F7] text-white font-display font-bold text-sm tracking-wide cursor-pointer transition-colors whitespace-nowrap"
        >
          Launch BLACK PANTHER &rarr;
        </button>
      </motion.div>
    </div>
  );
};
