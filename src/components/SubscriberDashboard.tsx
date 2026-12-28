import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Clapperboard,
  Clock,
  Copy,
  Film,
  Gift,
  Image as ImageIcon,
  Info,
  KeyRound,
  LayoutGrid,
  Lock,
  LogOut,
  RefreshCw,
  ScanSearch,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DEFAULT_ACTIVE_TOOL_ID, STUDIO_TOOLS } from '../config/tools';
import {
  buildReferralCode,
  clearStudioGrant,
  formatCountdownBn,
  readStudioUsageStats,
  setStudioGrant,
  type StudioUsageStats,
  type UserProfile,
} from '../types/klorix';
import { BrandLogo } from './BrandLogo';

interface SubscriberDashboardProps {
  user: User;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  referralBonusDays?: number;
  onLogout: () => void;
  onBackToAdmin?: () => void;
  onSubscriptionExpired?: () => void;
}

export function SubscriberDashboard({
  user,
  userProfile,
  isAdmin,
  referralBonusDays = 7,
  onLogout,
  onBackToAdmin,
  onSubscriptionExpired,
}: SubscriberDashboardProps) {
  const [now, setNow] = useState(() => Date.now());
  const [usage, setUsage] = useState<StudioUsageStats>(() => readStudioUsageStats());
  const [iframeKey, setIframeKey] = useState(0);
  const [grantReady, setGrantReady] = useState(false);
  const [activeToolId, setActiveToolId] = useState<string>(DEFAULT_ACTIVE_TOOL_ID);
  const [showRefModal, setShowRefModal] = useState(false);
  const [refCopied, setRefCopied] = useState(false);
  const [showAdminNotice, setShowAdminNotice] = useState<boolean>(() => {
    if (!isAdmin) return false;
    try {
      return sessionStorage.getItem('klorix_admin_notice_seen_v1') !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!isAdmin || !showAdminNotice) return;
    try {
      sessionStorage.setItem('klorix_admin_notice_seen_v1', '1');
    } catch {
      // ignore storage errors
    }
    const t = window.setTimeout(() => setShowAdminNotice(false), 4500);
    return () => window.clearTimeout(t);
  }, [isAdmin, showAdminNotice]);

  const expiresAt = userProfile?.expiresAt || 0;
  const activeTool = STUDIO_TOOLS.find((t) => t.id === activeToolId) || STUDIO_TOOLS[0];

  // Set sessionStorage studio grant BEFORE mounting tool iframe
  useEffect(() => {
    setStudioGrant({
      uid: user.uid,
      email: user.email || '',
      expiresAt,
      isAdmin,
    });
    setGrantReady(true);

    return () => {
      clearStudioGrant();
    };
  }, [user.uid, user.email, expiresAt, isAdmin]);

  // Live 1-second countdown tick + automatic expiry enforcement for non-admins
  useEffect(() => {
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (!isAdmin && expiresAt > 0 && expiresAt <= current) {
        clearStudioGrant();
        onSubscriptionExpired?.();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [isAdmin, expiresAt, onSubscriptionExpired]);

  // Real-time usage tracker reading tool localStorage keys
  useEffect(() => {
    const refreshUsage = () => setUsage(readStudioUsageStats());
    refreshUsage();

    const onStorage = (e: StorageEvent) => {
      if (
        e.key === 'as_gemini_api_keys_v1' ||
        e.key === 'as_used_topics_v1' ||
        e.key === 'as_used_img_topics_v2' ||
        e.key === 'as_tagged_images_v1' ||
        e.key === 'as_tagged_videos_v1' ||
        e.key === 'as_used_iconsets_v1' ||
        e.key === null
      ) {
        refreshUsage();
      }
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === 'KLORIX_USAGE_SYNC') {
        refreshUsage();
      }
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener('message', onMessage);
    const poll = window.setInterval(refreshUsage, 1800);

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('message', onMessage);
      window.clearInterval(poll);
    };
  }, []);

  const countdown = formatCountdownBn(expiresAt, now);
  const referralCode = userProfile?.referralCode || buildReferralCode(user.uid);
  const referralLink = `https://stock.klorixtech.com/?ref=${encodeURIComponent(referralCode)}`;

  async function handleCopyReferral() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setRefCopied(true);
      window.setTimeout(() => setRefCopied(false), 2000);
    } catch {
      setRefCopied(false);
    }
  }

  return (
    <div className="min-h-screen lg:h-screen w-full flex flex-col bg-[#080417] text-slate-100 lg:overflow-hidden">
      {/* Top Member Bar */}
      <header className="shrink-0 glass-nav px-3 sm:px-5 py-2.5 z-30">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          {/* Left: Single Brand Logo + Tool Switcher */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <BrandLogo size="sm" />

            {/* Compact Multi-Tool Switcher */}
            <div className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-[#0a051f]/85 border border-white/10 overflow-x-auto max-w-[64vw]">
              {STUDIO_TOOLS.map((tool) => {
                const isSelected = activeTool.id === tool.id;
                const isLive = tool.status === 'live';
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveToolId(tool.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#ff1a75]/20 text-pink-200 border border-[#ff1a75]/45'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {isLive ? (
                      tool.id === 'ai-image-generator' ? (
                        <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                      ) : tool.id === 'stock-image-tagger' ? (
                        <ScanSearch className="w-3.5 h-3.5 shrink-0" />
                      ) : tool.id === 'stock-video-tagger' ? (
                        <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                      ) : tool.id === 'icon-set-maker' ? (
                        <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Film className="w-3.5 h-3.5 shrink-0" />
                      )
                    ) : (
                      <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                    )}
                    <span>{tool.shortName}</span>
                  </button>
                );
              })}
            </div>

            {isAdmin && onBackToAdmin && (
              <button
                type="button"
                onClick={onBackToAdmin}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-indigo-500/18 border border-indigo-400/35 text-indigo-200 hover:bg-indigo-500/28 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#ff4d94]" />
                <span className="hidden sm:inline">Admin Panel</span>
                <span className="sm:hidden">Admin</span>
              </button>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden 2xl:inline text-xs text-slate-400 truncate max-w-[165px] mr-1">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => setShowRefModal(true)}
              title="Invite & Referral Link"
              className="px-2.5 py-1.5 rounded-lg border border-pink-500/35 bg-[#ff1a75]/12 hover:bg-[#ff1a75]/22 text-pink-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5 text-[#ff4d94]" />
              <span className="hidden sm:inline">Invite</span>
            </button>
            {activeTool.status === 'live' && (
              <button
                type="button"
                onClick={() => {
                  setStudioGrant({
                    uid: user.uid,
                    email: user.email || '',
                    expiresAt,
                    isAdmin,
                  });
                  setIframeKey((k) => k + 1);
                }}
                title="Reload Studio"
                aria-label="Reload Studio"
                className="p-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Second Compact Row: Live Countdown + Real-Time Usage + Mobile Tool Tabs */}
        <div className="mt-2 pt-2 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] sm:text-xs">
          {/* Left: Non-admin live countdown, OR one-time Admin Unlimited Access notice */}
          <div className="inline-flex items-center gap-1.5 text-slate-200 min-w-0">
            {isAdmin ? (
              showAdminNotice ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Admin Unlimited Access
                </span>
              ) : (
                <span className="sr-only">Admin mode</span>
              )
            ) : (
              <>
                <Clock className="w-3.5 h-3.5 text-[#ff4d94] shrink-0" />
                <span className="font-mono tabular-nums text-slate-100">
                  <span className="text-slate-400 font-sans mr-1">মেয়াদ বাকি:</span>
                  <strong className="text-amber-300 font-semibold">{countdown.text}</strong>
                </span>
              </>
            )}
          </div>

          {/* Real-Time Usage Tracker */}
          <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <KeyRound
                className={`w-3.5 h-3.5 shrink-0 ${
                  usage.apiKeysCount > 0 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              />
              <span>
                API Keys:{' '}
                <strong
                  className={
                    usage.apiKeysCount > 0 ? 'text-emerald-300' : 'text-amber-300'
                  }
                >
                  {usage.apiKeysCount} Connected
                </strong>
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>
                Videos:{' '}
                <strong className="text-indigo-300">{usage.videosGeneratedCount}</strong>
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="inline-flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                Images:{' '}
                <strong className="text-emerald-300">{usage.imagesGeneratedCount}</strong>
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="inline-flex items-center gap-1.5">
              <ScanSearch className="w-3.5 h-3.5 text-[#ff4d94] shrink-0" />
              <span>
                Tagged:{' '}
                <strong className="text-pink-300">{usage.imagesTaggedCount}</strong>
              </span>
            </span>
          </div>

          {/* Mobile Tool Switcher */}
          <div className="grid grid-cols-2 md:hidden gap-1.5 w-full pt-1">
            {STUDIO_TOOLS.map((tool) => {
              const isSelected = activeTool.id === tool.id;
              const isLive = tool.status === 'live';
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveToolId(tool.id)}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#ff1a75]/20 text-pink-200 border border-[#ff1a75]/45'
                      : 'bg-[#0a051f]/75 text-slate-400 border border-white/[0.08]'
                  }`}
                >
                  {isLive ? (
                    tool.id === 'ai-image-generator' ? (
                      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    ) : tool.id === 'stock-image-tagger' ? (
                      <ScanSearch className="w-3.5 h-3.5 shrink-0" />
                    ) : tool.id === 'stock-video-tagger' ? (
                      <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                    ) : tool.id === 'icon-set-maker' ? (
                      <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Film className="w-3.5 h-3.5 shrink-0" />
                    )
                  ) : (
                    <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                  )}
                  <span className="truncate">{tool.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* First-Time API Key Setup Hint */}
      {activeTool.status === 'live' && usage.apiKeysCount === 0 && (
        <div className="shrink-0 bg-[#ff1a75]/10 border-b border-[#ff1a75]/25 px-4 py-1.5 text-[11px] sm:text-xs text-pink-100 flex items-center justify-center gap-2 text-center">
          <Info className="w-3.5 h-3.5 text-[#ff4d94] shrink-0 hidden sm:inline" />
          <span>
            শুরু করতে নিচের <strong>১ নম্বর বক্সে (Google AI Studio API Keys)</strong> আপনার Gemini API Key পেস্ট করে <strong>Save API Keys</strong> বাটনে ক্লিক করুন।
          </span>
        </div>
      )}

      {/* Workspace Viewport */}
      {activeTool.status === 'live' && activeTool.iframeSrc ? (
        <div className="flex-1 min-h-[78vh] lg:min-h-0 w-full relative bg-[#080417]">
          {grantReady && (
            <iframe
              key={`${activeTool.id}-${iframeKey}`}
              src={activeTool.iframeSrc}
              title={activeTool.name}
              className="w-full h-full min-h-[78vh] lg:min-h-0 border-0 block"
              allow="clipboard-read; clipboard-write"
            />
          )}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="max-w-lg w-full glass-surface rounded-2xl p-7 sm:p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[#ff1a75]/15 border border-[#ff1a75]/30 flex items-center justify-center mx-auto">
              <ImageIcon className="w-6 h-6 text-[#ff4d94]" />
            </div>
            <div>
              <div className="text-xs font-mono text-[#ff4d94] mb-1.5">
                Upcoming Add-on Module
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">{activeTool.name}</h2>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                {activeTool.description}
              </p>
            </div>
            <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-slate-400">
              {activeTool.highlights.map((h) => (
                <div key={h}>{h}</div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActiveToolId(DEFAULT_ACTIVE_TOOL_ID)}
              className="px-5 py-2.5 rounded-xl btn-tech-primary font-bold text-xs sm:text-sm cursor-pointer"
            >
              Back to Vector Video Generator
            </button>
          </div>
        </div>
      )}

      {/* Referral Invite Modal */}
      {showRefModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowRefModal(false)}
        >
          <div
            className="w-full max-w-md glass-surface rounded-2xl p-6 space-y-4 border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white inline-flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#ff4d94]" />
                  <span>Refer &amp; Invite Creators</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  {referralBonusDays > 0
                    ? `আপনার লিংকে কেউ জয়েন করে সাবস্ক্রাইব করলে ${referralBonusDays} দিন বোনাস মেয়াদ যুক্ত হবে।`
                    : 'আপনার রেফারেল লিংক বন্ধুদের সাথে শেয়ার করুন।'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRefModal(false)}
                aria-label="Close"
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] text-slate-400">
                Your Code:{' '}
                <strong className="font-mono text-emerald-300">{referralCode}</strong>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={referralLink}
                  className="flex-1 rounded-xl glass-input px-3 py-2 text-xs font-mono text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleCopyReferral}
                  className="px-3.5 py-2 rounded-xl btn-tech-primary text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {refCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
