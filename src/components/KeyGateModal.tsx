import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';
import { verifyLicenseKey, LicenseSession } from '../services/licenseService';
import { sfx } from '../utils/audio';

interface KeyGateModalProps {
  onUnlocked: (session: LicenseSession) => void;
  initialError?: string;
}

export const KeyGateModal: React.FC<KeyGateModalProps> = ({
  onUnlocked,
  initialError,
}) => {
  const [masterKey, setMasterKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [statusStep, setStatusStep] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>(initialError || '');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialError) {
      setErrorMsg(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = masterKey.trim();
    if (!clean) {
      setErrorMsg('Please enter the Master Key.');
      inputRef.current?.focus();
      sfx.error();
      return;
    }

    setErrorMsg('');
    setIsLoading(true);
    setStatusStep('Verifying Master Key...');
    sfx.click();

    const result = await verifyLicenseKey(clean);

    if (result.valid && result.session) {
      setStatusStep('Master Key Accepted · Unlocking Panel...');
      sfx.win();
      setTimeout(() => {
        onUnlocked(result.session!);
      }, 180);
    } else {
      setIsLoading(false);
      setStatusStep('');
      setErrorMsg(result.message || 'Invalid Master Key. Please try again.');
      sfx.error();
    }
  };

  return (
    <div
      data-testid="key-gate-modal"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bp-canvas overflow-y-auto"
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="hp-aurora-orb absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#9333EA]/20 blur-[120px]" />
        <div className="hp-aurora-orb absolute -bottom-24 -right-24 w-[380px] h-[380px] rounded-full bg-[#10B981]/12 blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[420px] hp-panel rounded-3xl border border-[#A855F7]/30 p-5 sm:p-7 space-y-5 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.9)]"
      >
        {/* Brand Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl border border-[#C084FC]/45 bg-[#120D20] overflow-hidden shrink-0 shadow-[0_0_24px_rgba(168,85,247,0.3)]">
            <BrandLogo alt="BLACK PANTHER" className="w-full h-full rounded-2xl" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#34D399] font-semibold">
              Master Key Access
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-normal [word-spacing:0.16em] text-white truncate">
              BLACK PANTHER
            </h1>
          </div>
        </div>

        <p className="text-xs text-[#A69BC4] leading-relaxed">
          Enter your Master Key to unlock the live 11-Strategy Command Desk on any device.
        </p>

        {/* Master Key Entry Form */}
        <form onSubmit={handleUnlock} className="space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="license-key-input"
              className="block text-[11px] font-mono-code uppercase tracking-wider text-[#A69BC4]"
            >
              Master Key
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="license-key-input"
                data-testid="license-key-input"
                type={showKey ? 'text' : 'password'}
                value={masterKey}
                onChange={(e) => setMasterKey(e.target.value)}
                placeholder="Enter Master Key"
                disabled={isLoading}
                autoComplete="off"
                spellCheck={false}
                className="w-full min-h-[48px] rounded-xl bg-[#090710] border border-[#A855F7]/30 focus:border-[#C084FC] focus:outline-none pl-4 pr-16 py-2.5 text-sm font-mono-code text-white placeholder-[#645B7F] tracking-wide transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[#1A152C] hover:bg-[#241D3D] border border-[#C084FC]/25 text-[10px] font-mono-code font-bold text-[#E9D5FF] uppercase cursor-pointer transition-colors"
              >
                {showKey ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            data-testid="activate-key-btn"
            disabled={isLoading}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#7E22CE] via-[#9333EA] to-[#6D28D9] hover:from-[#9333EA] hover:to-[#7E22CE] border border-[#C084FC]/50 text-white font-display font-bold text-sm tracking-wide shadow-[0_12px_32px_-10px_rgba(147,51,234,0.75)] cursor-pointer disabled:opacity-55 transition-all"
          >
            {isLoading ? 'Verifying...' : 'Unlock Panel'}
          </button>
        </form>

        {/* Status / Error Feedback */}
        {isLoading && statusStep && (
          <div className="rounded-xl bg-[#10B981]/12 border border-[#10B981]/35 px-3.5 py-2.5 text-xs font-mono-code text-[#6EE7B7]">
            {statusStep}
          </div>
        )}

        {errorMsg && (
          <div
            data-testid="key-gate-error"
            className="rounded-xl bg-[#F43F5E]/14 border border-[#F43F5E]/40 px-3.5 py-2.5 text-xs font-mono-code text-[#FDA4AF] leading-relaxed"
          >
            {errorMsg}
          </div>
        )}
      </motion.div>
    </div>
  );
};
