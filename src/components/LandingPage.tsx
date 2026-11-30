import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Cpu,
  FileCode2,
  Layers,
  Menu,
  Palette,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  PLAN_MONTH_OPTIONS,
  calculatePlanPrice,
  type PaymentConfig,
} from '../types/klorix';
import { BrandLogo } from './BrandLogo';

interface LandingPageProps {
  paymentConfig: PaymentConfig;
  accessNotice?: string | null;
  onDismissNotice?: () => void;
  onNavigateLogin: () => void;
  onNavigateRegister: (preselectedMonths?: number) => void;
  onNavigateAdminLogin: () => void;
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
  accessNotice,
  onDismissNotice,
  onNavigateLogin,
  onNavigateRegister,
  onNavigateAdminLogin,
  isLoggedIn,
  isAdmin,
  onOpenDashboard,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const plans = PLAN_MONTH_OPTIONS.map((m) => calculatePlanPrice(m, paymentConfig));

  return (
    <div className="min-h-screen flex flex-col text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 glass-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <BrandLogo
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a
              href="#features"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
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
                className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isAdmin ? 'Open Admin Panel' : 'Open Dashboard'}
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
                  className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={onNavigateAdminLogin}
                  className="px-3.5 py-2 rounded-lg border border-white/12 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-sky-400" />
                  <span>Admin Login</span>
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#080c17]/95 px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/5"
              >
                Features
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/5"
              >
                Pricing
              </a>
            </div>
            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenDashboard();
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-sky-500 text-slate-950 font-semibold text-sm"
                >
                  {isAdmin ? 'Open Admin Panel' : 'Open Dashboard'}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateLogin();
                    }}
                    className="w-full py-2.5 px-4 rounded-lg border border-white/10 text-slate-200 text-sm font-medium"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateRegister();
                    }}
                    className="w-full py-2.5 px-4 rounded-lg bg-sky-500 text-slate-950 font-semibold text-sm"
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateAdminLogin();
                    }}
                    className="w-full py-2.5 px-4 rounded-lg bg-white/[0.04] border border-white/10 text-slate-300 text-sm font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4 text-sky-400" />
                    <span>Admin Login</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Access Restricted Banner if redirected from direct /tool_10.html access */}
      {accessNotice && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <div className="glass-surface rounded-xl px-4 py-3 border border-amber-500/30 flex items-center justify-between gap-4 text-sm text-amber-200">
            <span>{accessNotice}</span>
            {onDismissNotice && (
              <button
                type="button"
                onClick={onDismissNotice}
                className="text-amber-300 hover:text-white p-1 cursor-pointer"
                aria-label="Close notice"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Hero Left Copy */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-medium text-sky-400 mb-4">
                <span>Klorix Stock Studio</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-400">21 Official Adobe Stock Categories</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-400">4K 60 Mbps MP4</span>
              </div>

              <h1
                className="font-extrabold tracking-tight text-white leading-[1.14] text-balance"
                style={{ fontSize: 'clamp(2.2rem, 4.1vw, 3.6rem)' }}
              >
                Adobe Stock Contributors-দের জন্য{' '}
                <span className="bg-gradient-to-r from-slate-100 via-sky-300 to-blue-500 bg-clip-text text-transparent">
                  4K AI Video Factory
                </span>
              </h1>

              <p className="mt-6 text-base sm:text-lg text-slate-300/90 leading-relaxed max-w-2xl">
                এক ক্লিকে ২১টি অফিশিয়াল Adobe Stock ক্যাটাগরির জন্য ক্লিন 2D ফ্ল্যাট অ্যানিমেশন,
                Chroma Key Green/Blue Screen ভিডিও এবং অটোমেটিক XMP ও Keyword মেটাডেটা যুক্ত
                4K 60Mbps MP4 সরাসরি ব্রাউজার থেকেই রেন্ডার করুন।
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => (isLoggedIn ? onOpenDashboard() : onNavigateRegister())}
                  className="px-6 py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>{isLoggedIn ? 'Open Studio Dashboard' : 'Get Started'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#pricing"
                  className="px-6 py-3.5 rounded-xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-slate-100 font-semibold text-sm transition-colors whitespace-nowrap"
                >
                  View Pricing
                </a>
              </div>

              {/* Clean unboxed spec summary */}
              <div className="mt-10 pt-6 border-t border-white/10 grid grid-cols-3 gap-6 max-w-xl">
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-white font-mono tabular-nums">
                    3840×2160
                  </div>
                  <div className="text-xs text-slate-400 mt-1">4K UHD · 60 Mbps</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-white font-mono tabular-nums">
                    21 + 12
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Categories & Presets</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-white font-mono tabular-nums">
                    XMP + UDTA
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Auto SEO Metadata</div>
                </div>
              </div>
            </div>

            {/* Hero Right Visual Workspace Card */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="glass-surface rounded-2xl p-6 flex-1 flex flex-col justify-between gap-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/logo.png"
                      alt="Klorix Stock"
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 object-contain"
                    />
                    <span className="text-sm font-semibold text-white">Studio Render Pipeline</span>
                  </div>
                  <span className="text-xs font-mono text-sky-400 tabular-nums">H.264 · WebCodecs</span>
                </div>

                {/* Chroma Key Viewport Preview */}
                <div className="rounded-xl overflow-hidden border border-white/10 bg-[#070b14]">
                  <div className="aspect-video relative flex items-center justify-center bg-gradient-to-br from-[#064e3b] via-[#059669] to-[#047857] p-6">
                    {/* Crisp Flat 2D Vector Asset Mock */}
                    <div className="relative flex flex-col items-center">
                      <div className="w-36 h-24 rounded-2xl bg-slate-900 border-[3px] border-slate-950 shadow-xl flex flex-col justify-between p-3.5">
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-2.5 rounded-full bg-amber-400" />
                          <div className="w-5 h-5 rounded-full bg-sky-400 border-2 border-slate-950" />
                        </div>
                        <div className="flex items-end gap-1.5 h-8">
                          <div className="w-3 h-4 rounded-sm bg-sky-400" />
                          <div className="w-3 h-7 rounded-sm bg-amber-400" />
                          <div className="w-3 h-5 rounded-sm bg-sky-400" />
                          <div className="w-3 h-8 rounded-sm bg-rose-400" />
                          <div className="w-3 h-6 rounded-sm bg-amber-400" />
                        </div>
                      </div>
                      <div className="mt-2.5 w-28 h-2 rounded-full bg-black/25" />
                    </div>

                    <div className="absolute top-3 left-3 text-[11px] font-mono text-white/90 bg-slate-950/75 px-2.5 py-1 rounded-md">
                      Chroma Green · #00FF00
                    </div>
                    <div className="absolute bottom-3 right-3 text-[11px] font-mono text-white/90 bg-slate-950/75 px-2.5 py-1 rounded-md tabular-nums">
                      4K · 30/60 FPS
                    </div>
                  </div>
                </div>

                {/* Pipeline Metadata Breakdown */}
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.07]">
                    <span className="text-slate-400">AI Generation Engine</span>
                    <span className="text-slate-100 font-medium">Simple & 4-Step Advanced</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.07]">
                    <span className="text-slate-400">Embedded Category</span>
                    <span className="text-slate-100 font-mono">ID #1 – #21 (Auto-Rotate)</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-400">Metadata Verification</span>
                    <span className="text-emerald-400 font-medium">Adobe XMP UUID + 48 Keywords</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section (Asymmetric Bento Grid) */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-white/[0.07]">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-sky-400 mb-2">Studio Capabilities</p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              কন্ট্রিবিউটরদের প্রোডাকশন স্পিড বাড়ানোর সম্পূর্ণ অটোমেটেড ইঞ্জিন
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-400 leading-relaxed">
              আইডিয়া জেনারেশন থেকে শুরু করে 4K এক্সপোর্ট ও XMP মেটাডেটা ভেরিফিকেশন — সবকিছু এক ওয়ার্কস্পেসে।
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Feature 01 — Wide 2-col */}
            <div className="md:col-span-2 glass-surface rounded-2xl p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-mono text-slate-400">01. Category Engine</span>
                  <Layers className="w-5 h-5 text-sky-400 shrink-0" />
                </div>
                <h3 className="mt-3 text-xl font-bold text-white">
                  All 21 Official Adobe Stock Categories
                </h3>
                <p className="mt-2.5 text-sm text-slate-300/90 leading-relaxed max-w-2xl">
                  Animals থেকে Travel পর্যন্ত Adobe Stock-এর ২১টি অফিশিয়াল ক্যাটাগরিতে অটো-রোটেশন
                  করে ইউনিক কমার্শিয়াল ভিডিও কনসেপ্ট তৈরি করে। সাথে থাকছে ১২টি রেডিমেড ফ্ল্যাট ভেক্টর
                  প্রিসেট এবং Simple ও 4-Step Advanced AI কোয়ালিটি মোড।
                </p>
              </div>
              <div className="pt-4 border-t border-white/[0.07] flex flex-wrap gap-x-5 gap-y-2 text-xs font-mono text-slate-400">
                {SAMPLE_CATEGORIES.map((cat) => (
                  <span key={cat}>{cat}</span>
                ))}
                <span className="text-sky-400">+ 13 more official categories</span>
              </div>
            </div>

            {/* Feature 02 — 1-col */}
            <div className="glass-surface rounded-2xl p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-mono text-slate-400">02. GPU Renderer</span>
                  <Cpu className="w-5 h-5 text-sky-400 shrink-0" />
                </div>
                <h3 className="mt-3 text-xl font-bold text-white">
                  4K 60Mbps GPU Turbo Render
                </h3>
                <p className="mt-2.5 text-sm text-slate-300/90 leading-relaxed">
                  Zero-Copy WebCodecs হার্ডওয়্যার অ্যাক্সিলারেটেড H.264 এনকোডার দিয়ে সরাসরি ব্রাউজারেই
                  60 Mbps 4K UHD এবং 35 Mbps 1080p MP4 দ্রুত রেন্ডার ও ডাউনলোড করুন।
                </p>
              </div>
              <div className="pt-4 border-t border-white/[0.07] text-xs font-mono text-slate-400 tabular-nums">
                3840×2160 · 30/60 FPS · 6–15s Loops
              </div>
            </div>

            {/* Feature 03 — 1-col */}
            <div className="glass-surface rounded-2xl p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-mono text-slate-400">03. Binary SEO</span>
                  <FileCode2 className="w-5 h-5 text-sky-400 shrink-0" />
                </div>
                <h3 className="mt-3 text-xl font-bold text-white">
                  Auto XMP & Metadata Injection
                </h3>
                <p className="mt-2.5 text-sm text-slate-300/90 leading-relaxed">
                  রেন্ডার করা প্রতিটি MP4 ফাইলের ভেতরেই Adobe XMP UUID, Category ID (1–21),
                  কমার্শিয়াল টাইটেল ও ৪৮টি অপ্টিমাইজড কিওয়ার্ড বাইনারি লেভেলে ইনজেক্ট ও ভেরিফাই হয়।
                </p>
              </div>
              <div className="pt-4 border-t border-white/[0.07] text-xs font-mono text-slate-400">
                XMP UUID · iTunes UDTA · Built-in Verifier
              </div>
            </div>

            {/* Feature 04 — Wide 2-col */}
            <div className="md:col-span-2 glass-surface rounded-2xl p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-mono text-slate-400">04. Compositing</span>
                  <Palette className="w-5 h-5 text-sky-400 shrink-0" />
                </div>
                <h3 className="mt-3 text-xl font-bold text-white">
                  Chroma Key Green/Blue Screen
                </h3>
                <p className="mt-2.5 text-sm text-slate-300/90 leading-relaxed max-w-2xl">
                  নিখুঁত কি-আউটের জন্য পিওর Chroma Green (#00FF00), Chroma Blue (#0047FF),
                  Black Matte এবং White Studio ব্যাকগ্রাউন্ড সাপোর্ট। অটোমেটিক কালার-ক্ল্যাশ ডিটেকশন
                  এবং SEO টাইটেল/কিওয়ার্ড রিয়েল-টাইমে ব্যাকগ্রাউন্ড অনুযায়ী সিঙ্ক হয়ে যায়।
                </p>
              </div>
              <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center gap-6 text-xs text-slate-300">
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
            </div>
          </div>
        </section>

        {/* Live Pricing Section */}
        <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-white/[0.07]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-sky-400 mb-2">Live Subscription Plans</p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                সহজ ও সাশ্রয়ী সাবস্ক্রিপশন — bKash ও Nagad-এ দ্রুত অ্যাক্টিভেশন
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-400">
                প্রতি মাসে বেস প্রাইস{' '}
                <span className="text-white font-mono font-semibold tabular-nums">
                  ৳{paymentConfig.baseMonthlyPrice}
                </span>{' '}
                এবং প্রতি অতিরিক্ত মাসে{' '}
                <span className="text-emerald-400 font-mono font-semibold tabular-nums">
                  ৳{paymentConfig.extraMonthDiscount} ছাড়
                </span>
                । যেকোনো প্ল্যানে ক্লিক করে এখনই শুরু করুন।
              </p>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
                className={`glass-surface rounded-2xl p-6 flex flex-col justify-between gap-6 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  plan.featured ? 'ring-1 ring-sky-400/50' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-300">{plan.sublabel}</span>
                    {plan.discount > 0 && (
                      <span className="text-xs font-mono font-semibold text-emerald-400 tabular-nums">
                        ৳{plan.discount} ছাড়
                      </span>
                    )}
                  </div>

                  <div className="mt-2 text-2xl font-bold text-white">{plan.label}</div>

                  <div className="mt-4 flex items-baseline gap-2.5">
                    <span className="text-4xl font-extrabold text-white font-mono tabular-nums">
                      ৳{plan.finalPrice}
                    </span>
                    {plan.discount > 0 && (
                      <span className="text-sm text-slate-500 line-through font-mono tabular-nums">
                        ৳{plan.regularPrice}
                      </span>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/[0.07] space-y-2.5 text-sm text-slate-300">
                    <div className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>All 21 Official Adobe Stock Categories</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>4K 60Mbps GPU Turbo Renderer</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>Auto XMP & 48-Keyword Injection</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>{plan.months * 30} Days Full Studio Access</span>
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
                  className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    plan.featured
                      ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                      : 'bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/10'
                  }`}
                >
                  Choose {plan.label}
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.07] bg-[#05080f]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>© {new Date().getFullYear()} Klorix Stock. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-slate-200 transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-slate-200 transition-colors">
              Pricing
            </a>
            {!isLoggedIn && (
              <>
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="hover:text-slate-200 transition-colors cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={onNavigateAdminLogin}
                  className="hover:text-slate-200 transition-colors cursor-pointer"
                >
                  Admin
                </button>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
