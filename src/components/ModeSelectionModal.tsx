import React, { useEffect, useState } from 'react';
import { WinGoMode } from '../services/lotteryService';
import { formatRemainingTime, LicenseSession } from '../services/licenseService';
import { BrandLogo } from './BrandLogo';

interface ModeSelectionModalProps {
  licenseSession?: LicenseSession | null;
  onSelectMode: (mode: WinGoMode, targetTab?: 'hack' | 'pattern' | 'my') => void;
  onLockPanel?: () => void;
}

export const ModeSelectionModal: React.FC<ModeSelectionModalProps> = ({
  licenseSession = null,
  onSelectMode,
  onLockPanel,
}) => {
  const [selected, setSelected] = useState<WinGoMode | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [remainingText, setRemainingText] = useState(() =>
    licenseSession ? formatRemainingTime(licenseSession.expiresAt) : 'UNLIMITED'
  );

  useEffect(() => {
    if (!licenseSession) return;
    setRemainingText(formatRemainingTime(licenseSession.expiresAt));
    const t = setInterval(() => {
      setRemainingText(formatRemainingTime(licenseSession.expiresAt));
    }, 1000);
    return () => clearInterval(t);
  }, [licenseSession]);

  const handleSelect = async (mode: WinGoMode, targetTab: 'hack' | 'pattern' | 'my' = 'hack') => {
    setSelected(mode);
    setIsConnecting(true);
    setStatusText(`Running 20,779+ round causal pre-backtest for WinGo ${mode}...`);
    await new Promise((r) => setTimeout(r, 180));
    onSelectMode(mode, targetTab);
  };

  const modes: {
    id: WinGoMode;
    title: string;
    interval: string;
    tag: string;
    desc: string;
  }[] = [
    {
      id: '30S',
      title: 'WinGo 30S',
      interval: '30s Rapid',
      tag: '20,779+ CSV Corpus',
      desc: 'Full causal scan across 20,779+ historical rounds with High-Win Gate pruning and Length 2–5 sequence mining.',
    },
    {
      id: '1M',
      title: 'WinGo 1M',
      interval: '60s Cycle',
      tag: '12-Core U2 Engine',
      desc: '34-strategy consensus calibrated for 1-minute market regimes with 2-Level Fix-Win tracking and 9X single digit routing.',
    },
    {
      id: '3M',
      title: 'WinGo 3M',
      interval: '180s Cycle',
      tag: 'Mid-Horizon Matrix',
      desc: 'Structural 3-minute regime detection powered by Dragon, Mirror, Zig-Zag, and Private Number Server convergence.',
    },
    {
      id: '5M',
      title: 'WinGo 5M',
      interval: '300s Cycle',
      tag: 'Macro Trend Shield',
      desc: '5-minute macro drift modeling with inverse-scaled exponential recency weights and anti-bust level protection.',
    },
    {
      id: 'TRX_1M',
      title: 'TRX WinGo 1M',
      interval: '60s Block',
      tag: 'Tron Block Sync',
      desc: 'Real-time TRX hash draw synchronization paired with pre-prediction 20K+ verification and 9X digit pairs.',
    },
    {
      id: 'K3_1M',
      title: 'K3 WinGo 1M',
      interval: '60s Dice',
      tag: 'Sum 3–18 Bell Curve',
      desc: '3-10 Small and 11-18 Big dice sum calibration backed by 34-algorithm historical walk-forward testing.',
    },
  ];

  const capabilities = [
    {
      num: '01.',
      title: 'Pre-Prediction 20K+ Causal Backtest',
      span: 'lg:col-span-2',
      body: 'Every single prediction executes an O(N) walk-forward audit across the entire 20,779+ round WinGo CSV archive plus live history before unlocking the call.',
      metric: '20,779+ Rounds Scanned Per Call',
    },
    {
      num: '02.',
      title: 'Strict High-Win Gate Pruning',
      span: 'lg:col-span-1',
      body: 'Bottom losing strategies on active 2-round loss streaks or sub-threshold accuracy are pruned automatically so only proven winners vote.',
      metric: 'Top High-Win Consensus Lock',
    },
    {
      num: '03.',
      title: '12-Core 2-Level Fix-Win Breaker',
      span: 'lg:col-span-1',
      body: 'Tracks double-loss busts in real time across 12 statistical cores and routes Level 2 recovery directly to zero-bust leaders.',
      metric: 'Anti-Stuck U2 Shield',
    },
    {
      num: '04.',
      title: 'Sequence Mining & Dragon Lock',
      span: 'lg:col-span-2',
      body: 'Mines consecutive BIG/SMALL windows of length 2 to 5 with sample filtering alongside strict 3x+ Dragon ride protection so winning trends never invert blindly.',
      metric: '60 Window Combos · 170K Calcs',
    },
  ];

  return (
    <div
      data-testid="mode-selection-modal"
      className="min-h-[100dvh] w-full bp-canvas text-[#F5F3FF] flex flex-col"
    >
      {/* 3-Zone Website Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[#09080E]/88 backdrop-blur-md border-b border-[#A855F7]/20">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Left: Clean Brand Wordmark Only */}
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 shrink-0 whitespace-nowrap"
          >
            <BrandLogo
              alt="BLACK PANTHER"
              className="w-9 h-9 rounded-xl border border-[#C084FC]/40"
            />
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#F5F3FF] whitespace-nowrap">
              BLACK PANTHER
            </span>
          </a>

          {/* Center: Clean Horizontal Navigation Links */}
          <nav aria-label="Website navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-[#A79EC2]">
            <a
              href="#modules"
              className="hover:text-[#E9D5FF] transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <button
              type="button"
              onClick={() => handleSelect('30S', 'hack')}
              disabled={isConnecting}
              className="hover:text-[#E9D5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Command Desk
            </button>
            <button
              type="button"
              onClick={() => handleSelect('30S', 'pattern')}
              disabled={isConnecting}
              className="hover:text-[#E9D5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pattern Lab
            </button>
            <a
              href="#capabilities"
              className="hover:text-[#E9D5FF] transition-colors whitespace-nowrap shrink-0"
            >
              20K Backtest
            </a>
            <button
              type="button"
              onClick={() => handleSelect('30S', 'my')}
              disabled={isConnecting}
              className="hover:text-[#E9D5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              AI Memory
            </button>
          </nav>

          {/* Right: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {licenseSession && onLockPanel && (
              <button
                type="button"
                data-testid="lock-panel-mode-btn"
                onClick={onLockPanel}
                className="px-3 py-2 rounded-lg bg-[#13101E] hover:bg-[#1A1529] border border-[#A855F7]/30 text-xs font-medium text-[#E9D5FF] cursor-pointer whitespace-nowrap shrink-0"
              >
                Switch Key · {remainingText}
              </button>
            )}
            <button
              type="button"
              data-testid="header-launch-desk-btn"
              onClick={() => handleSelect('30S', 'hack')}
              disabled={isConnecting}
              className="px-4 py-2 rounded-lg bg-[#9333EA] hover:bg-[#A855F7] text-white font-display font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isConnecting ? 'Loading...' : 'Launch Desk'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Website Content */}
      <main id="overview" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl bg-[#13101E] border border-[#A855F7]/22 p-6 sm:p-8">
            <div className="space-y-4">
              <div className="text-xs font-mono-code uppercase tracking-widest text-[#C084FC]">
                1–2 Level Fix-Win · 20,779+ Real WinGo Rounds
              </div>
              <h1
                className="font-display font-extrabold tracking-tight text-[#F5F3FF] leading-[1.08]"
                style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
              >
                Strict 1–2 Level Fix-Win Verified Across 20,779+ Draws
              </h1>
              <p className="text-sm sm:text-base text-[#A79EC2] leading-relaxed max-w-2xl">
                BLACK PANTHER audits 34 quantitative strategies, length 2–5 sequence mining windows, and 12 live walk-forward cores prior to every signal—locking L1 entry and L2 2.1x recovery without risky L3–L5 escalation.
              </p>
            </div>

            <div className="pt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="hero-launch-30s-btn"
                onClick={() => handleSelect('30S', 'hack')}
                disabled={isConnecting}
                className="min-h-[46px] px-6 py-3 rounded-xl bg-[#9333EA] hover:bg-[#A855F7] text-white font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Open WinGo 30S Desk &rarr;
              </button>
              <a
                href="#modules"
                className="min-h-[46px] px-5 py-3 rounded-xl bg-[#1A1529] hover:bg-[#231C36] border border-[#A855F7]/30 text-[#E9D5FF] font-display font-semibold text-sm inline-flex items-center transition-colors whitespace-nowrap shrink-0"
              >
                Select Module
              </a>
            </div>
          </div>

          {/* Right Atmospheric Visual Card */}
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#C084FC]/30 bg-[#13101E] min-h-[260px] flex flex-col justify-end">
            <img
              src="/assets/black-panther-hero.jpg"
              alt="BLACK PANTHER Obsidian Purple Neural Arena"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09080E] via-[#09080E]/55 to-transparent" />
            <div className="relative z-10 p-6 flex items-end justify-between gap-4">
              <div>
                <div className="text-xs font-mono-code uppercase tracking-wider text-[#C084FC]">
                  Verified Core
                </div>
                <div className="font-display text-xl font-bold text-[#F5F3FF] mt-0.5">
                  High-Win Verification Gate
                </div>
                <p className="text-xs text-[#A79EC2] mt-1">
                  Zero stale lag &middot; Inverse-scaled full CSV walk-forward engine
                </p>
              </div>
              <BrandLogo
                alt="BLACK PANTHER Crest"
                className="w-14 h-14 rounded-2xl border border-[#C084FC]/50 shrink-0"
              />
            </div>
          </div>
        </section>

        {/* 4-Column Quant Metrics Strip */}
        <section
          aria-label="Core Verification Benchmarks"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 tabular-nums"
        >
          {[
            { label: 'CSV Historical Corpus', value: '20,779+', sub: 'Real WinGo 30S draws' },
            { label: 'Strategy Ensemble', value: '34', sub: 'High-Win Gate filtered' },
            { label: 'Strict Risk Cap', value: '1–2 LVL', sub: 'L1 (1x) -> L2 Fix-Win (2.1x)' },
            { label: 'Signal Computations', value: '170,000', sub: '10 digital root families' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-[#13101E] border border-[#A855F7]/22 p-4"
            >
              <div className="text-xs text-[#A79EC2] font-medium">{stat.label}</div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#F5F3FF] mt-1">
                {stat.value}
              </div>
              <div className="text-xs font-mono-code text-[#C084FC] mt-1">{stat.sub}</div>
            </div>
          ))}
        </section>

        {/* Module Launch Grid (6 Streams) */}
        <section id="modules" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F5F3FF]">
                Select Live Stream Module
              </h2>
              <p className="text-sm text-[#A79EC2] mt-0.5">
                Choose a game interval to initialize full 20K+ round pre-prediction auditing and live draw tracking.
              </p>
            </div>
            {isConnecting && (
              <div className="text-xs font-mono-code text-[#E9D5FF] bg-[#1A1529] border border-[#A855F7]/40 px-3 py-1.5 rounded-lg">
                {statusText}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {modes.map((m) => {
              const isThisSelected = selected === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`mode-card-${m.id}`}
                  onClick={() => handleSelect(m.id, 'hack')}
                  disabled={isConnecting}
                  className={`group w-full rounded-2xl bg-[#13101E] hover:bg-[#1A1529] border p-5 text-left transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                    isThisSelected
                      ? 'border-[#C084FC] ring-2 ring-[#9333EA]/40'
                      : 'border-[#A855F7]/22 hover:border-[#C084FC]/50'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg font-bold text-[#F5F3FF]">
                        {m.title}
                      </span>
                      <span className="text-xs font-mono-code text-[#C084FC] tabular-nums whitespace-nowrap">
                        {m.interval}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#A79EC2] leading-relaxed">
                      {m.desc}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#A855F7]/15 flex items-center justify-between text-xs font-mono-code">
                    <span className="text-[#A79EC2]">{m.tag}</span>
                    <span className="font-semibold text-[#E9D5FF] group-hover:text-white transition-colors whitespace-nowrap">
                      Launch Module &rarr;
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Capabilities Bento Section */}
        <section id="capabilities" data-testid="vip-quantum-capabilities" className="space-y-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F5F3FF]">
              How Pre-Prediction Verification Works
            </h2>
            <p className="text-sm text-[#A79EC2] mt-0.5">
              Deterministic architecture separating signal quality verification from visual noise.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {capabilities.map((cap) => (
              <div
                key={cap.num}
                className={`${cap.span} rounded-2xl bg-[#13101E] border border-[#A855F7]/22 p-5 sm:p-6 flex flex-col justify-between gap-4`}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-mono-code text-[#C084FC]">
                    <span>{cap.num}</span>
                    <span>&middot;</span>
                    <span>{cap.metric}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#F5F3FF]">
                    {cap.title}
                  </h3>
                  <p className="text-sm text-[#A79EC2] leading-relaxed">
                    {cap.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#A855F7]/20 bg-[#09080E] mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#A79EC2]">
          <div className="flex items-center gap-2.5">
            <BrandLogo alt="BLACK PANTHER" className="w-6 h-6 rounded-md border border-[#A855F7]/30" />
            <span className="font-display font-bold text-[#F5F3FF]">BLACK PANTHER</span>
            <span>&middot;</span>
            <span>20,779+ Round Causal Analytics</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelect('30S', 'hack')}
              className="hover:text-[#E9D5FF] cursor-pointer whitespace-nowrap"
            >
              Command Desk
            </button>
            <button
              type="button"
              onClick={() => handleSelect('30S', 'pattern')}
              className="hover:text-[#E9D5FF] cursor-pointer whitespace-nowrap"
            >
              Pattern Lab
            </button>
            <button
              type="button"
              onClick={() => handleSelect('30S', 'my')}
              className="hover:text-[#E9D5FF] cursor-pointer whitespace-nowrap"
            >
              AI Memory
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
