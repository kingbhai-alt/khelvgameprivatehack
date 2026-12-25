import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { WinGoMode } from '../services/lotteryService';
import { formatRemainingTime, LicenseSession } from '../services/licenseService';
import { BrandLogo } from './BrandLogo';

interface ModeSelectionModalProps {
  licenseSession?: LicenseSession | null;
  currentMode?: WinGoMode;
  onSelectMode: (mode: WinGoMode, targetTab?: 'hack' | 'pattern' | 'my') => void;
  onLockPanel?: () => void;
}

const WINGO_MODES: { id: WinGoMode; name: string; badge: string }[] = [
  { id: '30S', name: 'WinGo 30S', badge: '30s' },
  { id: '1M', name: 'WinGo 1M', badge: '1m' },
  { id: '3M', name: 'WinGo 3M', badge: '3m' },
  { id: '5M', name: 'WinGo 5M', badge: '5m' },
  { id: 'TRX_1M', name: 'TRX WinGo 1M', badge: 'TRX' },
  { id: 'K3_1M', name: 'K3 WinGo 1M', badge: 'K3' },
];

export const ModeSelectionModal: React.FC<ModeSelectionModalProps> = ({
  licenseSession = null,
  currentMode,
  onSelectMode,
  onLockPanel,
}) => {
  const [remainingText, setRemainingText] = useState(() =>
    licenseSession ? formatRemainingTime(licenseSession.expiresAt) : ''
  );

  useEffect(() => {
    if (!licenseSession) return;
    setRemainingText(formatRemainingTime(licenseSession.expiresAt));
    const timer = setInterval(() => {
      setRemainingText(formatRemainingTime(licenseSession.expiresAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [licenseSession]);

  return (
    <div
      data-testid="mode-selection-modal"
      className="relative min-h-[100dvh] w-full bp-canvas text-[#F5F3FF] flex items-center justify-center p-4 sm:p-6 overflow-hidden"
    >
      {/* Subtle Ambient Violet Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-18%] left-1/2 -translate-x-1/2 w-[520px] h-[360px] rounded-full bg-[#9333EA]/18 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-20%] right-[-8%] w-[360px] h-[300px] rounded-full bg-[#6D28D9]/14 blur-[110px]"
      />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[400px] rounded-3xl bg-[#0D0A16]/90 backdrop-blur-xl border border-[#A855F7]/25 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.9),0_0_40px_-16px_rgba(147,51,234,0.35)] p-5 sm:p-6"
      >
        {/* Minimal Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <BrandLogo
            alt="BLACK PANTHER"
            className="w-12 h-12 rounded-2xl border border-[#C084FC]/45 shadow-[0_0_24px_-6px_rgba(192,132,252,0.55)] mb-3"
          />
          <h1 className="font-display text-xl font-extrabold tracking-wide text-[#F5F3FF]">
            BLACK PANTHER
          </h1>
          <p className="mt-1 text-xs font-mono-code uppercase tracking-[0.18em] text-[#A79EC2]">
            Select WinGo Mode
          </p>
        </div>

        {/* Clean WinGo Mode List Only */}
        <div className="space-y-2.5" role="list" aria-label="WinGo mode list">
          {WINGO_MODES.map((mode, idx) => {
            const isActive = currentMode === mode.id;
            return (
              <motion.button
                key={mode.id}
                type="button"
                role="listitem"
                data-testid={`mode-card-${mode.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  delay: 0.03 * idx,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onSelectMode(mode.id, 'hack')}
                className={`group w-full min-h-[54px] px-4 py-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#7E22CE]/35 via-[#9333EA]/25 to-[#13101E] border-[#C084FC]/60 shadow-[0_0_24px_-12px_rgba(168,85,247,0.85)]'
                    : 'bg-[#13101E]/85 hover:bg-[#1A1529] border-[#A855F7]/20 hover:border-[#C084FC]/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#C084FC] shadow-[0_0_8px_#C084FC]'
                        : 'bg-[#6D28D9] group-hover:bg-[#C084FC]'
                    }`}
                  />
                  <span className="font-display text-[15px] font-semibold tracking-tight text-[#F5F3FF] group-hover:text-white truncate">
                    {mode.name}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono-code text-[11px] font-medium text-[#A79EC2] group-hover:text-[#E9D5FF] tabular-nums">
                    {mode.badge}
                  </span>
                  <span className="text-sm text-[#A79EC2] group-hover:text-[#E9D5FF] group-hover:translate-x-0.5 transition-transform">
                    &rarr;
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Minimal Session Footer */}
        {licenseSession && onLockPanel && (
          <div className="mt-5 pt-4 border-t border-[#A855F7]/15 flex items-center justify-between gap-2 text-[11px] font-mono-code">
            <span className="text-[#A79EC2] truncate tabular-nums">
              {licenseSession.keyId === 'MASTER-KEY' ? 'MASTER KEY · UNLIMITED' : `${licenseSession.tier} · ${remainingText}`}
            </span>
            <button
              type="button"
              data-testid="lock-panel-mode-btn"
              onClick={onLockPanel}
              className="text-[#E9D5FF] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Lock Panel
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
