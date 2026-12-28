import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clapperboard,
  Cpu,
  FileCode2,
  Film,
  Image as ImageIcon,
  Layers,
  Lock,
  Megaphone,
  Menu,
  Palette,
  ScanSearch,
  Tag,
  X,
} from 'lucide-react';
import { STUDIO_SERVICES, STUDIO_TOOLS } from '../config/tools';
import {
  PLAN_MONTH_OPTIONS,
  calculatePlanPrice,
  type PaymentConfig,
  type SiteContentConfig,
  type SiteMediaMap,
} from '../types/klorix';
import { BrandLogo } from './BrandLogo';
import { TechCircuitBackdrop } from './TechCircuitBackdrop';
import { ToolInterfacePreview } from './ToolInterfacePreview';

interface LandingPageProps {
  paymentConfig: PaymentConfig;
  siteContent: SiteContentConfig;
  siteMedia: SiteMediaMap;
  accessNotice?: string | null;
  onDismissNotice?: () => void;
  onNavigateLogin: () => void;
  onNavigateRegister: (preselectedMonths?: number) => void;
  isLoggedIn: boolean;
  isAdmin: boolean;
  onOpenDashboard: () => void;
}

const SAMPLE_CATEGORIES = [
  '01 Animals',
  '03 Business',
  '08 Graphic Resources',
  '12 Lifestyle',
  '16 Science',
  '19 Technology',
  '20 Transport',
  '21 Travel',
];

export function LandingPage({
  paymentConfig,
  siteContent,
  siteMedia,
  accessNotice,
  onDismissNotice,
  onNavigateLogin,
  onNavigateRegister,
  isLoggedIn,
  isAdmin,
  onOpenDashboard,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const plans = PLAN_MONTH_OPTIONS.map((m) => calculatePlanPrice(m, paymentConfig));

  return (
    <div className="relative min-h-screen w-full flex flex-col text-slate-100 overflow-x-clip">
      {/* High-Tech Midnight-Indigo Circuit Traces + Subtle Animated Adobe Stock Glass Emblems */}
      <TechCircuitBackdrop variant="hero" showFloatingIcons={true} />

      {/* Optional Admin-Controlled Announcement Banner */}
      {siteContent.announcementEnabled && siteContent.announcementText.trim() && (
        <div className="relative z-40 w-full bg-gradient-to-r from-indigo-950 via-[#2a0a3d] to-indigo-950 border-b border-[#ff1a75]/30 px-4 py-2 text-center text-xs font-medium text-pink-100">
          <div className="inline-flex items-center justify-center gap-2">
            <Megaphone className="w-3.5 h-3.5 text-[#ff4d94] shrink-0" />
            <span>{siteContent.announcementText}</span>
          </div>
        </div>
      )}

      {/* Top Navbar (Clean 3-Zone Contract — Zero Admin Login Exposure) */}
      <header className="sticky top-0 z-40 w-full glass-nav">
        <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <BrandLogo
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#tools"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Tools
            </a>
            <a
              href="#features"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </a>
            <a
              href="#pricing"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {isLoggedIn ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-4 py-2 rounded-lg btn-tech-primary font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isAdmin ? 'Open Admin Panel' : 'Open Studio'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateRegister()}
                  className="px-4 py-2 rounded-lg btn-tech-primary font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Register
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="md:hidden p-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#0b0622]/95 backdrop-blur-xl px-4 py-4 space-y-3">
            <div className="flex flex-col gap-1">
              <a
                href="#tools"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm text-slate-200 hover:bg-white/5"
              >
                Tools
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm text-slate-200 hover:bg-white/5"
              >
                Services
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm text-slate-200 hover:bg-white/5"
              >
                Pricing
              </a>
            </div>
            <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2.5">
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenDashboard();
                  }}
                  className="col-span-2 py-2.5 px-4 rounded-xl btn-tech-primary font-semibold text-sm"
                >
                  {isAdmin ? 'Open Admin Panel' : 'Open Studio'}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateLogin();
                    }}
                    className="py-2.5 px-4 rounded-xl btn-tech-outline text-sm font-medium"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateRegister();
                    }}
                    className="py-2.5 px-4 rounded-xl btn-tech-primary font-semibold text-sm"
                  >
                    Register
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Access Restricted Banner */}
      {accessNotice && (
        <div className="relative z-10 w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 pt-4">
          <div className="glass-surface rounded-xl px-4 py-3 border border-amber-500/35 flex items-center justify-between gap-4 text-xs sm:text-sm text-amber-200">
            <span>{accessNotice}</span>
            {onDismissNotice && (
              <button
                type="button"
                onClick={onDismissNotice}
                className="text-amber-300 hover:text-white p-1 shrink-0 cursor-pointer"
                aria-label="Close notice"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      <main className="relative z-10 flex-1 w-full">
        {/* Hero Section */}
        <section className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 pt-12 pb-16 sm:pt-16 sm:pb-22 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-16 items-stretch">
            {/* Hero Left Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-[#ff4d94] mb-4">
                <span>Adobe Stock Creator Suite</span>
                <span aria-hidden="true" className="text-indigo-400/50">·</span>
                <span className="text-indigo-200/80">21 Official Categories</span>
                <span aria-hidden="true" className="text-indigo-400/50">·</span>
                <span className="text-indigo-200/80">4K Video, 16MP Vector &amp; Auto Tagger</span>
              </div>

              <h1
                className="font-extrabold tracking-tight text-white leading-[1.12] text-balance"
                style={{ fontSize: 'clamp(2.1rem, 3.9vw, 4.1rem)' }}
              >
                Adobe Stock Contributors-দের জন্য{' '}
                <span className="bg-gradient-to-r from-[#ff2e88] via-[#ff6aa8] to-indigo-300 bg-clip-text text-transparent">
                  High-Tech AI Studio
                </span>
              </h1>

              <p className="mt-5 text-sm sm:text-base lg:text-lg text-slate-300/90 leading-relaxed max-w-2xl">
                এক ওয়ার্কস্পেসেই <strong>Vector Video Generator (4K 60Mbps)</strong>,{' '}
                <strong>16MP Vector Image Studio</strong>,{' '}
                <strong>Stock Image Tagger Pro</strong> এবং{' '}
                <strong>Stock Video Tagger Pro</strong> — অটোমেটিক Adobe Stock Acceptance চেক, XMP/IPTC বাইনারি মেটাডেটা এবং ক্যাটাগরি-রিনেমসহ সরাসরি ব্রাউজার থেকেই রেন্ডার করুন।
              </p>

              <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => (isLoggedIn ? onOpenDashboard() : onNavigateRegister())}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl btn-tech-primary font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>{isLoggedIn ? 'Open Studio Workspace' : 'Start Creating Now'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#pricing"
                  className="w-full sm:w-auto text-center px-7 py-3.5 rounded-xl btn-tech-outline font-semibold text-sm whitespace-nowrap"
                >
                  View Plans &amp; Offers
                </a>
              </div>

              {/* Clean unboxed spec summary */}
              <div className="mt-10 pt-6 border-t border-white/10 grid grid-cols-3 gap-3 sm:gap-6 max-w-xl">
                <div>
                  <div className="text-base sm:text-xl lg:text-2xl font-bold text-white font-mono tabular-nums">
                    3840×2160
                  </div>
                  <div className="text-[11px] sm:text-xs text-indigo-200/70 mt-1">
                    4K UHD · 60 Mbps
                  </div>
                </div>
                <div>
                  <div className="text-base sm:text-xl lg:text-2xl font-bold text-white font-mono tabular-nums">
                    4 Pro Tools
                  </div>
                  <div className="text-[11px] sm:text-xs text-indigo-200/70 mt-1">
                    Video, Vector &amp; Taggers
                  </div>
                </div>
                <div>
                  <div className="text-base sm:text-xl lg:text-2xl font-bold text-white font-mono tabular-nums">
                    XMP + IPTC
                  </div>
                  <div className="text-[11px] sm:text-xs text-indigo-200/70 mt-1">
                    Auto Binary SEO Embed
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Right Glassmorphic Visual Console */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="glass-surface-strong rounded-2xl p-5 sm:p-6 xl:p-7 flex-1 flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5 gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#ff1a75]/20 border border-[#ff1a75]/40 text-[#ff4d94] font-extrabold text-xs inline-flex items-center justify-center shrink-0">
                      St
                    </span>
                    <span className="text-sm font-semibold text-white truncate">
                      Klorix Adobe Stock Production Pipeline
                    </span>
                  </div>
                  <span className="text-xs font-mono text-indigo-300 tabular-nums shrink-0">
                    WebCodecs · XMP
                  </span>
                </div>

                {/* High-Tech Glass Preview Stage */}
                <div className="rounded-xl overflow-hidden border border-indigo-400/20 bg-[#070416]">
                  <div className="aspect-video relative flex items-center justify-center bg-gradient-to-br from-[#140a3a] via-[#1c0f4d] to-[#0b0724] p-5 overflow-hidden">
                    <svg
                      viewBox="0 0 420 230"
                      fill="none"
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full opacity-55"
                    >
                      <path d="M 0 42 L 78 42 L 122 86 L 122 184" stroke="#4f46e5" strokeWidth="1.2" />
                      <path d="M 420 176 L 336 176 L 296 136 L 296 48" stroke="#ff1a75" strokeWidth="1.2" />
                      <circle cx="122" cy="184" r="3" fill="#6366f1" />
                      <circle cx="296" cy="48" r="3" fill="#ff1a75" />
                    </svg>

                    <div className="relative z-10 w-full max-w-[300px] rounded-2xl bg-[#10092d]/85 backdrop-blur-xl border border-white/15 p-4 shadow-2xl space-y-3">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-[#ff4d94] font-semibold">ADOBE STOCK READY</span>
                        <span className="text-emerald-400 tabular-nums">94% Accept Est.</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-lg bg-white/[0.04] border border-white/10 p-2 text-center">
                          <div className="text-xs font-mono font-bold text-white">4K</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">60 Mbps</div>
                        </div>
                        <div className="rounded-lg bg-white/[0.04] border border-white/10 p-2 text-center">
                          <div className="text-xs font-mono font-bold text-indigo-300">16MP</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">Vector</div>
                        </div>
                        <div className="rounded-lg bg-white/[0.04] border border-white/10 p-2 text-center">
                          <div className="text-xs font-mono font-bold text-pink-300">49</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">Keywords</div>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-indigo-500 via-[#ff1a75] to-emerald-400" />
                      </div>
                    </div>

                    <div className="absolute top-2.5 left-2.5 text-[10px] sm:text-[11px] font-mono text-indigo-200/90 bg-[#080417]/80 px-2.5 py-1 rounded-md border border-white/10">
                      Chroma Key + Mute + XMP
                    </div>
                    <div className="absolute bottom-2.5 right-2.5 text-[10px] sm:text-[11px] font-mono text-pink-200/90 bg-[#080417]/80 px-2.5 py-1 rounded-md border border-white/10 tabular-nums">
                      Cat #01 – #21
                    </div>
                  </div>
                </div>

                {/* Pipeline Metadata Breakdown */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.07] gap-2">
                    <span className="text-slate-400">Included Studio Modules</span>
                    <span className="text-slate-100 font-medium text-right">
                      Video + 16MP Vector + Image &amp; Video Taggers
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.07] gap-2">
                    <span className="text-slate-400">Acceptance &amp; Checklist AI</span>
                    <span className="text-indigo-300 font-mono text-right">
                      GenAI / Release Guide + Approval Score
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 gap-2">
                    <span className="text-slate-400">Metadata Verification</span>
                    <span className="text-emerald-400 font-medium text-right">
                      Adobe XMP UUID + IPTC + Category Rename
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Studio Tools Ecosystem Section — Product-Card Style Top Interface / Custom Image + Text Below */}
        <section id="tools" className="w-full border-t border-white/[0.08]">
          <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 py-16 sm:py-20">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold text-[#ff4d94] mb-2">Klorix Creator Suite</p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                মডিউলার Adobe Stock ক্রিয়েশন ও ট্যাগিং ইকোসিস্টেম
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300/85 leading-relaxed">
                একটি সাবস্ক্রিপশনেই <strong>Vector Video Generator</strong>,{' '}
                <strong>Vector Image Generator (16MP)</strong>,{' '}
                <strong>Stock Image Tagger Pro</strong> এবং{' '}
                <strong>Stock Video Tagger Pro</strong> — ৪টি প্রো টুলের পূর্ণ অ্যাক্সেস পাবেন।
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 xl:gap-8">
              {STUDIO_TOOLS.map((tool) => {
                const isLive = tool.status === 'live';
                const customImg = siteMedia[tool.id]?.imageUrl;
                return (
                  <article
                    key={tool.id}
                    className={`group glass-surface rounded-2xl overflow-hidden flex flex-col transition-colors hover:border-[#ff1a75]/40 ${
                      isLive ? '' : 'opacity-80'
                    }`}
                  >
                    {/* Top Product-Style Interface / Custom Image Showcase */}
                    <ToolInterfacePreview
                      itemId={tool.id}
                      title={tool.name}
                      customImageUrl={customImg}
                      showDefaultInterface={true}
                    />

                    {/* Card Details Below Media */}
                    <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 text-xs font-medium text-indigo-300">
                            {tool.id === 'ai-image-generator' ? (
                              <ImageIcon className="w-4 h-4 shrink-0 text-[#ff4d94]" />
                            ) : tool.id === 'stock-image-tagger' ? (
                              <ScanSearch className="w-4 h-4 shrink-0 text-[#ff4d94]" />
                            ) : tool.id === 'stock-video-tagger' ? (
                              <Clapperboard className="w-4 h-4 shrink-0 text-[#ff4d94]" />
                            ) : (
                              <Film className="w-4 h-4 shrink-0 text-[#ff4d94]" />
                            )}
                            <span>{tool.tagline}</span>
                          </span>
                          <span
                            className={`text-xs font-mono font-semibold shrink-0 ${
                              isLive ? 'text-emerald-400' : 'text-slate-400'
                            }`}
                          >
                            {isLive ? 'Live' : 'Upcoming'}
                          </span>
                        </div>

                        <h3 className="mt-3 text-xl sm:text-2xl font-bold text-white">
                          {tool.name}
                        </h3>
                        <p className="mt-2.5 text-sm text-slate-300/90 leading-relaxed">
                          {tool.description}
                        </p>

                        <div className="mt-5 pt-4 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
                          {tool.highlights.map((item) => (
                            <div key={item} className="flex items-center gap-2">
                              {isLive ? (
                                <Check className="w-3.5 h-3.5 text-[#ff4d94] shrink-0" />
                              ) : (
                                <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              )}
                              <span>{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {isLive ? (
                        <button
                          type="button"
                          onClick={() => (isLoggedIn ? onOpenDashboard() : onNavigateRegister())}
                          className="w-full sm:w-fit px-5 py-2.5 rounded-xl btn-tech-outline font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>{isLoggedIn ? `Launch ${tool.name}` : 'Get Access Now'}</span>
                          <ArrowRight className="w-4 h-4 text-[#ff4d94]" />
                        </button>
                      ) : (
                        <div className="text-xs text-slate-400 font-medium">
                          আসন্ন রিলিজে যুক্ত হবে।
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Services & Capabilities Section (Asymmetric Bento Grid + Optional Admin Product-Style Images) */}
        <section id="features" className="w-full border-t border-white/[0.08]">
          <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 py-16 sm:py-20">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold text-[#ff4d94] mb-2">
                Services &amp; Core Capabilities
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                কন্ট্রিবিউটরদের প্রোডাকশন স্পিড বাড়ানোর অটোমেটেড সার্ভিস
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300/85 leading-relaxed">
                আইডিয়া জেনারেশন, AI ভিশন অ্যানালাইসিস, 4K এক্সপোর্ট এবং XMP/IPTC বাইনারি মেটাডেটা — সবকিছু এক প্ল্যাটফর্মে।
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 xl:gap-8">
              {STUDIO_SERVICES.map((svc) => {
                const customImg = siteMedia[svc.id]?.imageUrl;
                return (
                  <article
                    key={svc.id}
                    className={`group glass-surface rounded-2xl overflow-hidden flex flex-col transition-colors hover:border-[#ff1a75]/35 ${
                      svc.wide ? 'md:col-span-2' : ''
                    }`}
                  >
                    {/* Optional Admin-Uploaded / Linked Product-Style Image Above Text */}
                    <ToolInterfacePreview
                      itemId={svc.id}
                      title={svc.title}
                      customImageUrl={customImg}
                      showDefaultInterface={false}
                    />

                    <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                      <div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-xs font-mono text-indigo-300">{svc.code}</span>
                          {svc.id === 'service-categories' ? (
                            <Layers className="w-5 h-5 text-[#ff4d94] shrink-0" />
                          ) : svc.id === 'service-renderer' ? (
                            <Cpu className="w-5 h-5 text-[#ff4d94] shrink-0" />
                          ) : svc.id === 'service-metadata' ? (
                            <FileCode2 className="w-5 h-5 text-[#ff4d94] shrink-0" />
                          ) : (
                            <Palette className="w-5 h-5 text-[#ff4d94] shrink-0" />
                          )}
                        </div>
                        <h3 className="mt-3 text-lg sm:text-xl font-bold text-white">
                          {svc.title}
                        </h3>
                        <p className="mt-2.5 text-sm text-slate-300/90 leading-relaxed max-w-2xl">
                          {svc.description}
                        </p>
                      </div>

                      {svc.id === 'service-categories' ? (
                        <div className="pt-4 border-t border-white/[0.08] flex flex-wrap gap-x-4 gap-y-2 text-xs font-mono text-slate-400">
                          {SAMPLE_CATEGORIES.map((cat) => (
                            <span key={cat}>{cat}</span>
                          ))}
                          <span className="text-[#ff4d94]">{svc.footerMeta}</span>
                        </div>
                      ) : svc.id === 'service-compositing' ? (
                        <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-slate-300">
                          <span className="inline-flex items-center gap-2">
                            <span className="w-3 h-3 rounded-sm bg-[#00FF00] border border-white/20" />
                            Chroma Green
                          </span>
                          <span className="inline-flex items-center gap-2">
                            <span className="w-3 h-3 rounded-sm bg-[#0047FF] border border-white/20" />
                            Chroma Blue
                          </span>
                          <span className="inline-flex items-center gap-2">
                            <span className="w-3 h-3 rounded-sm bg-black border border-white/25" />
                            Black Matte
                          </span>
                          <span className="inline-flex items-center gap-2">
                            <span className="w-3 h-3 rounded-sm bg-white border border-white/20" />
                            White Studio
                          </span>
                        </div>
                      ) : (
                        <div className="pt-4 border-t border-white/[0.08] text-xs font-mono text-slate-400 tabular-nums">
                          {svc.footerMeta}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Live Pricing Section */}
        <section id="pricing" className="w-full border-t border-white/[0.08]">
          <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 py-16 sm:py-20">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold text-[#ff4d94] mb-2">
                  Klorix Studio Subscription Plans
                </p>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                  সহজ ও সাশ্রয়ী সাবস্ক্রিপশন — bKash ও Nagad-এ দ্রুত অ্যাক্টিভেশন
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-300/85">
                  প্রতি মাসে বেস প্রাইস{' '}
                  <span className="text-white font-mono font-semibold tabular-nums">
                    ৳{paymentConfig.baseMonthlyPrice}
                  </span>{' '}
                  এবং প্রতি অতিরিক্ত মাসে{' '}
                  <span className="text-emerald-400 font-mono font-semibold tabular-nums">
                    ৳{paymentConfig.extraMonthDiscount} ছাড়
                  </span>
                  । চেকআউটে স্পেশাল কুপন কোড ব্যবহার করে আরও ডিসকাউন্ট নিতে পারবেন।
                </p>
              </div>
              <div className="inline-flex items-center gap-2 text-xs text-pink-200/90 font-medium">
                <Tag className="w-4 h-4 text-[#ff4d94] shrink-0" />
                <span>Coupon Codes Supported at Checkout</span>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 xl:gap-8">
              {plans.map((plan) => (
                <div
                  key={plan.months}
                  onClick={() => (isLoggedIn ? onOpenDashboard() : onNavigateRegister(plan.months))}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (isLoggedIn) onOpenDashboard();
                      else onNavigateRegister(plan.months);
                    }
                  }}
                  className={`${
                    plan.featured ? 'glass-surface-strong' : 'glass-surface'
                  } rounded-2xl p-6 flex flex-col justify-between gap-6 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff1a75]`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`text-sm font-semibold ${
                          plan.featured ? 'text-[#ff4d94]' : 'text-indigo-200/85'
                        }`}
                      >
                        {plan.sublabel}
                      </span>
                      {plan.discount > 0 && (
                        <span className="text-xs font-mono font-semibold text-emerald-400 tabular-nums">
                          ৳{plan.discount} ছাড়
                        </span>
                      )}
                    </div>

                    <div className="mt-2 text-2xl font-bold text-white">{plan.label}</div>

                    <div className="mt-4 flex items-baseline gap-2.5">
                      <span className="text-3xl sm:text-4xl font-extrabold text-white font-mono tabular-nums">
                        ৳{plan.finalPrice}
                      </span>
                      {plan.discount > 0 && (
                        <span className="text-sm text-slate-500 line-through font-mono tabular-nums">
                          ৳{plan.regularPrice}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/[0.08] space-y-2.5 text-xs sm:text-sm text-slate-300">
                      <div className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#ff4d94] shrink-0" />
                        <span>All 5 Creator Suite Tools Included</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#ff4d94] shrink-0" />
                        <span>All 21 Official Adobe Stock Categories</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#ff4d94] shrink-0" />
                        <span>4K 60Mbps + Auto XMP &amp; Acceptance AI</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#ff4d94] shrink-0" />
                        <span>{plan.months * 30} Days Full Access</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isLoggedIn) onOpenDashboard();
                      else onNavigateRegister(plan.months);
                    }}
                    className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold cursor-pointer ${
                      plan.featured ? 'btn-tech-primary' : 'btn-tech-outline'
                    }`}
                  >
                    Choose {plan.label}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer (No Admin Link Exposed) */}
      <footer className="relative z-10 w-full border-t border-white/[0.08] bg-[#060314]/85 backdrop-blur-lg">
        <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
            <BrandLogo size="sm" />
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>© {new Date().getFullYear()} Klorix Stock by <strong className="font-semibold text-slate-200">Klorix Tech</strong>. All rights reserved.</span>
            {siteContent.supportEmail && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <a
                  href={`mailto:${siteContent.supportEmail}`}
                  className="hover:text-slate-200 transition-colors"
                >
                  {siteContent.supportEmail}
                </a>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-5 gap-y-2">
            <a href="#tools" className="hover:text-slate-200 transition-colors">
              Tools
            </a>
            <a href="#features" className="hover:text-slate-200 transition-colors">
              Services
            </a>
            <a href="#pricing" className="hover:text-slate-200 transition-colors">
              Pricing
            </a>
            <a href="./privacy.html" className="hover:text-slate-200 transition-colors">
              Privacy Policy
            </a>
            <a href="./terms.html" className="hover:text-slate-200 transition-colors">
              Terms
            </a>
            {!isLoggedIn && (
              <button
                type="button"
                onClick={onNavigateLogin}
                className="hover:text-slate-200 transition-colors cursor-pointer"
              >
                Login
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
