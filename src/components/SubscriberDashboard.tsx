import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Clock,
  Film,
  Info,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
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
  onLogout: () => void;
  onBackToAdmin?: () => void;
  onSubscriptionExpired?: () => void;
}

export function SubscriberDashboard({
  user,
  userProfile,
  isAdmin,
  onLogout,
  onBackToAdmin,
  onSubscriptionExpired,
}: SubscriberDashboardProps) {
  const [now, setNow] = useState(() => Date.now());
  const [usage, setUsage] = useState<StudioUsageStats>(() => readStudioUsageStats());
  const [iframeKey, setIframeKey] = useState(0);
  const [grantReady, setGrantReady] = useState(false);

  const expiresAt = userProfile?.expiresAt || 0;

  // Set sessionStorage studio grant BEFORE mounting the tool_10.html iframe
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

  // Real-time usage tracker reading tool_10.html localStorage keys
  useEffect(() => {
    const refreshUsage = () => setUsage(readStudioUsageStats());
    refreshUsage();

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'as_gemini_api_keys_v1' || e.key === 'as_used_topics_v1' || e.key === null) {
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

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#060911] text-slate-100">
      {/* Top Member Status Bar */}
      <header className="shrink-0 glass-nav px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo size="sm" />
          {isAdmin && onBackToAdmin && (
            <button
              type="button"
              onClick={onBackToAdmin}
              className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-300 hover:bg-sky-500/25 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Panel</span>
            </button>
          )}
        </div>

        {/* Center Live Countdown + Usage Tracker */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          {/* Live Countdown Timer */}
          <div className="inline-flex items-center gap-2 text-slate-200">
            <Clock className="w-4 h-4 text-sky-400 shrink-0" />
            {isAdmin ? (
              <span className="font-semibold text-emerald-400">
                Admin Unlimited Access
              </span>
            ) : (
              <span className="font-mono tabular-nums text-slate-100">
                <span className="text-slate-400 font-sans mr-1">মেয়াদ বাকি:</span>
                <strong className="text-amber-300 font-semibold">{countdown.text}</strong>
              </span>
            )}
          </div>

          <span aria-hidden="true" className="hidden md:inline text-slate-700">|</span>

          {/* Real-Time Usage Tracker */}
          <div className="inline-flex items-center gap-4 font-mono tabular-nums text-slate-200">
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
              <Film className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>
                Videos Generated:{' '}
                <strong className="text-sky-300">{usage.videosGeneratedCount}</strong>
              </span>
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden xl:inline text-xs text-slate-400 truncate max-w-[170px] mr-1">
            {user.email}
          </span>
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
            className="p-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* First-Time API Key Setup Hint (only when 0 keys connected) */}
      {usage.apiKeysCount === 0 && (
        <div className="shrink-0 bg-sky-500/10 border-b border-sky-400/20 px-4 py-1.5 text-xs text-sky-200 flex items-center justify-center gap-2 text-center">
          <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>
            শুরু করতে নিচের টুলের বাম পাশের <strong>১ নম্বর বক্সে (Google AI Studio API Keys)</strong> আপনার Gemini API Key পেস্ট করে <strong>Save API Keys</strong> বাটনে ক্লিক করুন।
          </span>
        </div>
      )}

      {/* Full-Screen Studio Workspace (tool_10.html unmodified core) */}
      <div className="flex-1 min-h-0 w-full relative bg-[#070a12]">
        {grantReady && (
          <iframe
            key={iframeKey}
            src="/tool_10.html"
            title="Klorix Stock — 4K AI Video Factory"
            className="w-full h-full border-0 block"
            allow="clipboard-read; clipboard-write"
          />
        )}
      </div>
    </div>
  );
}
