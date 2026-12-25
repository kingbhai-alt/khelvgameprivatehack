import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';
import { getDeviceFingerprint } from '../utils/deviceFingerprint';
import { verifyLicenseKey, checkDeviceAccess, LicenseSession } from '../services/licenseService';
import { sfx } from '../utils/audio';

interface KeyGateModalProps {
  onUnlocked: (session: LicenseSession) => void;
  initialError?: string;
}

export const KeyGateModal: React.FC<KeyGateModalProps> = ({
  onUnlocked,
  initialError,
}) => {
  const [keyInput, setKeyInput] = useState('');
  const [deviceInfo, setDeviceInfo] = useState<{
    deviceId: string;
    shortId: string;
    deviceLabel: string;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [statusStep, setStatusStep] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>(initialError || '');
  const [copiedHw, setCopiedHw] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialError) {
      setErrorMsg(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    getDeviceFingerprint().then((info) => {
      setDeviceInfo(info);
    });
  }, []);

  const handleCopyHwId = () => {
    if (!deviceInfo) return;
    navigator.clipboard.writeText(deviceInfo.deviceId);
    setCopiedHw(true);
    sfx.click();
    setTimeout(() => setCopiedHw(false), 2000);
  };

  const handleAuthenticate = async (e?: React.FormEvent, requireKeyInput = false) => {
    if (e) e.preventDefault();
    const clean = keyInput.trim();
    if (requireKeyInput && !clean) {
      setErrorMsg('Please paste your encrypted BP1 or KLP license key.');
      inputRef.current?.focus();
      sfx.error();
      return;
    }

    setErrorMsg('');
    setIsLoading(true);
    sfx.click();

    if (!clean) {
      setStatusStep('Scanning Hardware Device ID...');
      const devResult = await checkDeviceAccess();
      if (devResult.valid && devResult.session) {
        setStatusStep('Device Authorized · Unlocking Command Desk...');
        sfx.win();
        setTimeout(() => {
          onUnlocked(devResult.session!);
        }, 220);
      } else {
        setIsLoading(false);
        setStatusStep('');
        setErrorMsg(devResult.message || 'No active encrypted key is bound to this Device ID.');
        sfx.error();
      }
      return;
    }

    setStatusStep('Decrypting key & verifying hardware lock...');
    const result = await verifyLicenseKey(clean);

    if (result.valid && result.session) {
      setStatusStep('Access Granted · Permanently Locked to This Device');
      sfx.win();
      setTimeout(() => {
        onUnlocked(result.session!);
      }, 220);
    } else {
      setIsLoading(false);
      setStatusStep('');
      setErrorMsg(result.message || 'Key rejected. Expired, invalid, or locked to another device.');
      sfx.error();
    }
  };

  return (
    <div
      data-testid="key-gate-modal"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bp-canvas overflow-y-auto"
    >
      {/* Subtle GPU ambient violet aura */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="hp-aurora-orb absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#9333EA]/20 blur-[120px]" />
        <div className="hp-aurora-orb absolute -bottom-24 -right-24 w-[380px] h-[380px] rounded-full bg-[#10B981]/12 blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[460px] hp-panel rounded-3xl border border-[#A855F7]/30 p-5 sm:p-7 space-y-5 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.9)]"
      >
        {/* Brand Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl border border-[#C084FC]/45 bg-[#120D20] overflow-hidden shrink-0 shadow-[0_0_24px_rgba(168,85,247,0.3)]">
            <BrandLogo alt="BLACK PANTHER" className="w-full h-full rounded-2xl" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#34D399] font-semibold">
              Encrypted Access Gate
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-normal [word-spacing:0.16em] text-white truncate">
              BLACK PANTHER
            </h1>
          </div>
        </div>

        <p className="text-xs text-[#A69BC4] leading-relaxed">
          Enter your valid encrypted key to unlock the live suite. Each key binds permanently to one hardware device on first login and can never be reused after expiration.
        </p>

        {/* Hardware Device ID Card */}
        <div className="rounded-2xl bg-[#0B0814] border border-[#A855F7]/25 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono-code uppercase tracking-wider text-[#9C92B8]">
              Your Hardware Device ID
            </span>
            <span className="text-[10px] font-mono-code text-[#C084FC] font-semibold">
              1-Key = 1-Device
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <code
              data-testid="device-id-display"
              className="font-mono-code text-xs sm:text-sm font-bold text-[#F5F3FF] tracking-wide tabular-nums break-all"
            >
              {deviceInfo ? deviceInfo.deviceId : 'SCANNING HARDWARE...'}
            </code>
            <button
              type="button"
              data-testid="copy-device-id-btn"
              onClick={handleCopyHwId}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-[#1A152C] hover:bg-[#241D3D] border border-[#C084FC]/30 text-[11px] font-mono-code font-bold text-[#E9D5FF] cursor-pointer shrink-0 transition-colors"
            >
              {copiedHw ? 'COPIED' : 'COPY'}
            </button>
          </div>
        </div>

        {/* Encrypted Key Entry Form */}
        <form onSubmit={(e) => handleAuthenticate(e, Boolean(keyInput.trim()))} className="space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="license-key-input"
              className="block text-[11px] font-mono-code uppercase tracking-wider text-[#A69BC4]"
            >
              Encrypted License Key (BP1 or KLP)
            </label>
            <input
              ref={inputRef}
              id="license-key-input"
              data-testid="license-key-input"
              type="text"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Paste BP1... or KLP-... key"
              disabled={isLoading}
              autoComplete="off"
              spellCheck={false}
              className="w-full min-h-[46px] rounded-xl bg-[#090710] border border-[#A855F7]/30 focus:border-[#C084FC] focus:outline-none px-3.5 py-2.5 text-xs font-mono-code text-white placeholder-[#645B7F] tracking-wide transition-colors"
            />
          </div>

          <button
            type="submit"
            data-testid="activate-key-btn"
            disabled={isLoading}
            className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#7E22CE] via-[#9333EA] to-[#6D28D9] hover:from-[#9333EA] hover:to-[#7E22CE] border border-[#C084FC]/50 text-white font-display font-bold text-sm tracking-wide shadow-[0_12px_32px_-10px_rgba(147,51,234,0.75)] cursor-pointer disabled:opacity-55 transition-all"
          >
            {isLoading ? 'Verifying Key & Device...' : keyInput.trim() ? 'Activate & Lock to Device' : 'Check Bound Device Access'}
          </button>
        </form>

        {/* Status / Rejection Feedback */}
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

        {/* Security Safeguard Summary */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center font-mono-code text-[10px]">
          <div className="rounded-xl bg-[#0B0814] py-2 px-1.5 border border-white/5">
            <div className="text-[#34D399] font-bold">AES-256</div>
            <div className="text-[#8E84A9] mt-0.5">Encrypted</div>
          </div>
          <div className="rounded-xl bg-[#0B0814] py-2 px-1.5 border border-white/5">
            <div className="text-[#C084FC] font-bold">1 Device</div>
            <div className="text-[#8E84A9] mt-0.5">Hard Lock</div>
          </div>
          <div className="rounded-xl bg-[#0B0814] py-2 px-1.5 border border-white/5">
            <div className="text-[#FCD34D] font-bold">Auto-Burn</div>
            <div className="text-[#8E84A9] mt-0.5">On Expiry</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
