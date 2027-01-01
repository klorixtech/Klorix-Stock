import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, onSnapshot } from 'firebase/firestore';
import { CheckCircle2, Info, Loader2, X, XCircle } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthView } from './components/AuthView';
import { LandingPage } from './components/LandingPage';
import { SubscriberDashboard } from './components/SubscriberDashboard';
import { SubscriptionCheckout } from './components/SubscriptionCheckout';
import { WhatsAppButton } from './components/WhatsAppButton';
import { logSiteVisit } from './lib/analytics';
import { auth, db, ensureUserDocument, isUserAdmin } from './lib/firebase';
import {
  DEFAULT_PAYMENT_CONFIG,
  DEFAULT_SITE_CONTENT,
  clearStudioGrant,
  buildReferralCode,
  isSubscriptionActive,
  type AppView,
  type PaymentConfig,
  type SiteContentConfig,
  type SiteMediaMap,
  type UserProfile,
} from './types/klorix';

const PUBLIC_CACHE_KEY = 'klorix_public_config_cache_v2';
const PUBLIC_CACHE_TTL_MS = 15 * 60 * 1000; // 15 min cache dramatically saves Firestore free-tier reads
const LEGACY_WHATSAPP_DIGITS = new Set(['8801838403958', '01838403958', '1838403958']);

interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const [siteMedia, setSiteMedia] = useState<SiteMediaMap>({});
  const [view, setView] = useState<AppView>('landing');
  const [selectedPlanMonths, setSelectedPlanMonths] = useState<number | null>(null);
  const [accessNotice, setAccessNotice] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isAdmin = isUserAdmin(user?.email, userProfile);
  const hasActiveSub = isSubscriptionActive(userProfile);

  const pushToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  // Parse optional #/ hash routes without hijacking #tools / #features / #pricing anchors
  useEffect(() => {
    const syncFromHash = () => {
      const h = window.location.hash || '';
      if (!h.startsWith('#/')) return;
      const route = h.slice(2).split('?')[0].toLowerCase();
      if (route === '' || route === 'home' || route === 'landing') {
        setView('landing');
      } else if (route === 'login' || route === 'register' || route === 'dashboard' || route === 'checkout' || route === 'admin') {
        setView(route);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  // Check if redirected from direct tool HTML access attempt
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refCodeRaw = params.get('ref');
      if (refCodeRaw) {
        const cleanRef = refCodeRaw
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, '')
          .slice(0, 32);
        if (cleanRef.length >= 4) {
          try {
            localStorage.setItem('klorix_ref_code_v1', cleanRef);
          } catch {
            // ignore storage errors
          }
        }
      }
      if (params.get('access') === 'restricted') {
        setAccessNotice(
          'সরাসরি Studio টুল অ্যাক্সেস ব্লক করা হয়েছে। অনুগ্রহ করে লগইন করে অ্যাক্টিভ সাবস্ক্রিপশনের মাধ্যমে ড্যাশবোর্ড থেকে টুলটি ওপেন করুন।'
        );
        window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
      }
    } catch {
      // Ignore history API errors in restricted contexts
    }
  }, []);

  // Log one anonymous visit per browser session (deferred so initial render is never blocked)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void logSiteVisit();
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);

  // Load public paymentConfig, siteContent & siteMedia with a 15-minute localStorage cache
  // (avoids 3 permanent onSnapshot listeners & cuts Firestore reads by ~90% for repeat visits)
  useEffect(() => {
    let cancelled = false;

    const applySiteContentData = (d: Record<string, unknown>) => {
      const fastModel =
        typeof d.aiFastModel === 'string' && d.aiFastModel.trim()
          ? d.aiFastModel.trim()
          : DEFAULT_SITE_CONTENT.aiFastModel;
      const codeModel =
        typeof d.aiCodeModel === 'string' && d.aiCodeModel.trim()
          ? d.aiCodeModel.trim()
          : DEFAULT_SITE_CONTENT.aiCodeModel;

      setSiteContent({
        whatsappEnabled:
          typeof d.whatsappEnabled === 'boolean'
            ? d.whatsappEnabled
            : DEFAULT_SITE_CONTENT.whatsappEnabled,
        whatsappNumber: (() => {
          const rawWa = typeof d.whatsappNumber === 'string' ? d.whatsappNumber.trim() : '';
          const waDigits = rawWa.replace(/[^0-9]/g, '');
          if (!rawWa || /x/i.test(rawWa) || LEGACY_WHATSAPP_DIGITS.has(waDigits)) {
            return DEFAULT_SITE_CONTENT.whatsappNumber;
          }
          return rawWa;
        })(),
        whatsappLabel:
          typeof d.whatsappLabel === 'string' && d.whatsappLabel.trim()
            ? d.whatsappLabel.trim()
            : DEFAULT_SITE_CONTENT.whatsappLabel,
        whatsappMessage:
          typeof d.whatsappMessage === 'string'
            ? d.whatsappMessage
            : DEFAULT_SITE_CONTENT.whatsappMessage,
        announcementEnabled: Boolean(d.announcementEnabled),
        announcementText: typeof d.announcementText === 'string' ? d.announcementText : '',
        supportEmail:
          typeof d.supportEmail === 'string'
            ? d.supportEmail.trim()
            : DEFAULT_SITE_CONTENT.supportEmail,
        mainAdminTitle:
          typeof d.mainAdminTitle === 'string' && d.mainAdminTitle.trim()
            ? d.mainAdminTitle.trim()
            : DEFAULT_SITE_CONTENT.mainAdminTitle,
        mainAdminBio:
          typeof d.mainAdminBio === 'string'
            ? d.mainAdminBio
            : DEFAULT_SITE_CONTENT.mainAdminBio,
        mainAdminAvatarUrl:
          typeof d.mainAdminAvatarUrl === 'string' ? d.mainAdminAvatarUrl.trim() : '',
        seoTitle: typeof d.seoTitle === 'string' ? d.seoTitle.trim() : DEFAULT_SITE_CONTENT.seoTitle,
        seoDescription:
          typeof d.seoDescription === 'string'
            ? d.seoDescription.trim()
            : DEFAULT_SITE_CONTENT.seoDescription,
        seoKeywords:
          typeof d.seoKeywords === 'string'
            ? d.seoKeywords.trim()
            : DEFAULT_SITE_CONTENT.seoKeywords,
        seoOgImageUrl:
          typeof d.seoOgImageUrl === 'string'
            ? d.seoOgImageUrl.trim()
            : DEFAULT_SITE_CONTENT.seoOgImageUrl,
        googleSiteVerification:
          typeof d.googleSiteVerification === 'string'
            ? d.googleSiteVerification.trim()
            : '',
        aiFastModel: fastModel,
        aiCodeModel: codeModel,
        referralBonusDays:
          typeof d.referralBonusDays === 'number' &&
          Number.isFinite(d.referralBonusDays) &&
          d.referralBonusDays >= 0
            ? Math.min(365, Math.round(d.referralBonusDays))
            : DEFAULT_SITE_CONTENT.referralBonusDays,
        updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : undefined,
      });
      try {
        localStorage.setItem(
          'klorix_admin_ai_config_v1',
          JSON.stringify({ fastModel, codeModel, updatedAt: Date.now() })
        );
      } catch {
        // ignore storage errors
      }
    };

    const applyPaymentConfigData = (d: Record<string, unknown>) => {
      setPaymentConfig({
        baseMonthlyPrice:
          typeof d.baseMonthlyPrice === 'number' && !Number.isNaN(d.baseMonthlyPrice)
            ? d.baseMonthlyPrice
            : DEFAULT_PAYMENT_CONFIG.baseMonthlyPrice,
        extraMonthDiscount:
          typeof d.extraMonthDiscount === 'number' && !Number.isNaN(d.extraMonthDiscount)
            ? d.extraMonthDiscount
            : DEFAULT_PAYMENT_CONFIG.extraMonthDiscount,
        bkashNumber:
          typeof d.bkashNumber === 'string' && d.bkashNumber.trim()
            ? d.bkashNumber.trim()
            : DEFAULT_PAYMENT_CONFIG.bkashNumber,
        nagadNumber:
          typeof d.nagadNumber === 'string' && d.nagadNumber.trim()
            ? d.nagadNumber.trim()
            : DEFAULT_PAYMENT_CONFIG.nagadNumber,
        paymentNote:
          typeof d.paymentNote === 'string' && d.paymentNote.trim()
            ? d.paymentNote.trim()
            : DEFAULT_PAYMENT_CONFIG.paymentNote,
        updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : undefined,
      });
    };

    async function loadPublicConfig(force = false) {
      if (!force) {
        try {
          const raw = localStorage.getItem(PUBLIC_CACHE_KEY);
          if (raw) {
            const cached = JSON.parse(raw) as {
              ts?: number;
              payment?: Record<string, unknown> | null;
              site?: Record<string, unknown> | null;
              media?: SiteMediaMap | null;
            };
            if (cached.ts && Date.now() - cached.ts < PUBLIC_CACHE_TTL_MS) {
              if (!cancelled) {
                if (cached.payment) applyPaymentConfigData(cached.payment);
                if (cached.site) applySiteContentData(cached.site);
                if (cached.media) setSiteMedia(cached.media);
              }
              return;
            }
          }
        } catch {
          // ignore cache parse errors
        }
      }

      const [payRes, siteRes, mediaRes] = await Promise.allSettled([
        getDoc(doc(db, 'settings', 'paymentConfig')),
        getDoc(doc(db, 'settings', 'siteContent')),
        getDocs(collection(db, 'siteMedia')),
      ]);

      if (cancelled) return;

      let payData: Record<string, unknown> | null = null;
      let siteData: Record<string, unknown> | null = null;
      let mediaMap: SiteMediaMap | null = null;

      if (payRes.status === 'fulfilled' && payRes.value.exists()) {
        payData = payRes.value.data() as Record<string, unknown>;
        applyPaymentConfigData(payData);
      }
      if (siteRes.status === 'fulfilled' && siteRes.value.exists()) {
        siteData = siteRes.value.data() as Record<string, unknown>;
        applySiteContentData(siteData);
      }
      if (mediaRes.status === 'fulfilled') {
        const next: SiteMediaMap = {};
        mediaRes.value.docs.forEach((d) => {
          const data = d.data();
          if (typeof data.imageUrl === 'string' && data.imageUrl.trim()) {
            next[d.id] = {
              id: d.id,
              imageUrl: data.imageUrl.trim(),
              sourceType: data.sourceType === 'upload' ? 'upload' : 'url',
              updatedAt: Number(data.updatedAt || 0),
              updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
            };
          }
        });
        mediaMap = next;
        setSiteMedia(next);
      }

      if (payData || siteData || mediaMap) {
        try {
          // Exclude oversized base64 data URLs from localStorage cache to avoid quota errors
          const lightMedia: SiteMediaMap = {};
          if (mediaMap) {
            Object.entries(mediaMap).forEach(([k, v]) => {
              if (v.sourceType === 'url' || v.imageUrl.length < 40_000) {
                lightMedia[k] = v;
              }
            });
          }
          localStorage.setItem(
            PUBLIC_CACHE_KEY,
            JSON.stringify({
              ts: Date.now(),
              payment: payData,
              site: siteData,
              media: Object.keys(lightMedia).length ? lightMedia : null,
            })
          );
        } catch {
          // ignore localStorage quota errors
        }
      }
    }

    void loadPublicConfig(false);

    const onConfigUpdated = () => {
      try {
        localStorage.removeItem(PUBLIC_CACHE_KEY);
      } catch {
        // ignore storage errors
      }
      void loadPublicConfig(true);
    };
    window.addEventListener('klorix:config-updated', onConfigUpdated);

    return () => {
      cancelled = true;
      window.removeEventListener('klorix:config-updated', onConfigUpdated);
    };
  }, []);

  // Sync Admin-editable SEO & Google Search Console verification tags into <head>
  useEffect(() => {
    const upsertMeta = (attr: 'name' | 'property', key: string, value?: string) => {
      const trimmed = (value || '').trim();
      const selector = `meta[${attr}="${key}"]`;
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!trimmed) {
        if (attr === 'name' && key === 'google-site-verification' && el) {
          el.remove();
        }
        return;
      }
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', trimmed);
    };

    if (siteContent.seoTitle) {
      document.title = siteContent.seoTitle;
      upsertMeta('property', 'og:title', siteContent.seoTitle);
      upsertMeta('name', 'twitter:title', siteContent.seoTitle);
    }
    if (siteContent.seoDescription) {
      upsertMeta('name', 'description', siteContent.seoDescription);
      upsertMeta('property', 'og:description', siteContent.seoDescription);
      upsertMeta('name', 'twitter:description', siteContent.seoDescription);
    }
    if (siteContent.seoKeywords) {
      upsertMeta('name', 'keywords', siteContent.seoKeywords);
    }
    if (siteContent.seoOgImageUrl) {
      upsertMeta('property', 'og:image', siteContent.seoOgImageUrl);
      upsertMeta('name', 'twitter:image', siteContent.seoOgImageUrl);
    }
    upsertMeta('name', 'google-site-verification', siteContent.googleSiteVerification);
  }, [
    siteContent.seoTitle,
    siteContent.seoDescription,
    siteContent.seoKeywords,
    siteContent.seoOgImageUrl,
    siteContent.googleSiteVerification,
  ]);

  // siteMedia is now fetched once via cached loadPublicConfig() above (zero persistent collection listener)

  // Firebase Auth state observer
  useEffect(() => {
    try {
      const unsub = onAuthStateChanged(
        auth,
        (firebaseUser) => {
          setUser(firebaseUser);
          setAuthReady(true);

          if (!firebaseUser) {
            clearStudioGrant();
            setUserProfile(null);
            setProfileLoading(false);
            setView((prev) => (prev === 'login' || prev === 'register' ? prev : 'landing'));
          }
        },
        (err) => {
          console.error('onAuthStateChanged error:', err);
          setAuthReady(true);
        }
      );
      return () => unsub();
    } catch (err) {
      console.error('Auth listener init error:', err);
      setAuthReady(true);
      return undefined;
    }
  }, []);

  // Subscribe to users/{uid} (only create document when missing — eliminates duplicate getDoc read)
  useEffect(() => {
    if (!user) return;
    let active = true;
    let creatingDoc = false;
    setProfileLoading(true);

    const userRef = doc(db, 'users', user.uid);
    const unsub = onSnapshot(
      userRef,
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          const data = snap.data();
          setUserProfile({
            uid: String(data.uid || user.uid),
            name: String(
              data.name || user.displayName || user.email?.split('@')[0] || 'Contributor'
            ),
            email: String(data.email || user.email || ''),
            role: data.role === 'admin' ? 'admin' : 'user',
            subscriptionStatus:
              data.subscriptionStatus === 'active' ||
              data.subscriptionStatus === 'expired' ||
              data.subscriptionStatus === 'revoked'
                ? data.subscriptionStatus
                : 'none',
            planMonths: Number(data.planMonths || 0),
            expiresAt: Number(data.expiresAt || 0),
            createdAt: Number(data.createdAt || Date.now()),
            allowedTools: Array.isArray(data.allowedTools) ? data.allowedTools : undefined,
            referralCode:
              typeof data.referralCode === 'string' && data.referralCode.trim()
                ? data.referralCode.trim().toUpperCase()
                : buildReferralCode(String(data.uid || user.uid)),
            referredBy:
              typeof data.referredBy === 'string' && data.referredBy.trim()
                ? data.referredBy.trim().toUpperCase()
                : undefined,
          });
          setProfileLoading(false);
        } else if (!creatingDoc) {
          creatingDoc = true;
          ensureUserDocument(user)
            .then((profile) => {
              if (!active) return;
              setUserProfile(profile);
              setProfileLoading(false);
            })
            .catch(() => {
              creatingDoc = false;
              if (active) setProfileLoading(false);
            });
        }
      },
      () => {
        if (active) setProfileLoading(false);
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [user]);

  // Automatic real-time view synchronization for logged-in users (including dynamic Admin promotion/demotion)
  useEffect(() => {
    if (!authReady || !user || profileLoading) return;

    if (isAdmin) {
      if (view === 'login' || view === 'register' || view === 'checkout') {
        setView('admin');
      }
      return;
    }

    if (view === 'admin') {
      setView(hasActiveSub ? 'dashboard' : 'checkout');
      return;
    }

    if (hasActiveSub) {
      if (view === 'checkout' || view === 'login' || view === 'register') {
        setView('dashboard');
        pushToast('আপনার সাবস্ক্রিপশন অ্যাক্টিভ হয়েছে! Klorix Creator Suite চালু হচ্ছে।', 'success');
      }
    } else {
      if (view === 'dashboard' || view === 'login' || view === 'register') {
        clearStudioGrant();
        setView('checkout');
      }
    }
  }, [authReady, user, profileLoading, isAdmin, hasActiveSub, view, pushToast]);

  async function handleLogout() {
    clearStudioGrant();
    try {
      await signOut(auth);
      setUserProfile(null);
      setSelectedPlanMonths(null);
      setView('landing');
      pushToast('সফলভাবে লগআউট হয়েছে।', 'info');
    } catch {
      pushToast('লগআউট করতে সমস্যা হয়েছে।', 'error');
    }
  }

  function handleOpenWorkspace() {
    if (!user) {
      setView('login');
      return;
    }
    if (isAdmin) {
      setView('admin');
      return;
    }
    setView(hasActiveSub ? 'dashboard' : 'checkout');
  }

  function handleAuthSuccess(loggedInAsAdmin: boolean) {
    if (loggedInAsAdmin) {
      setView('admin');
      pushToast('Admin Panel-এ স্বাগতম!', 'success');
    } else {
      setView(hasActiveSub ? 'dashboard' : 'checkout');
    }
  }

  function renderView() {
    if (
      user &&
      profileLoading &&
      (view === 'dashboard' || view === 'checkout' || view === 'admin')
    ) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-slate-300 px-4">
          <img
            src="./logo.png"
            alt="Klorix Stock"
            referrerPolicy="no-referrer"
            className="w-12 h-12 object-contain"
          />
          <div className="inline-flex items-center gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-[#ff3385]" />
            <span>আপনার অ্যাকাউন্ট লোড হচ্ছে...</span>
          </div>
        </div>
      );
    }

    if (view === 'login' || view === 'register') {
      return (
        <AuthView
          mode={view}
          selectedPlanMonths={selectedPlanMonths}
          onChangeMode={(next) => setView(next)}
          onBackHome={() => setView('landing')}
          onAuthSuccess={handleAuthSuccess}
        />
      );
    }

    if (view === 'admin' && user && isAdmin) {
      return (
        <AdminDashboard
          user={user}
          paymentConfig={paymentConfig}
          siteContent={siteContent}
          siteMedia={siteMedia}
          onLogout={handleLogout}
          onBackHome={() => setView('landing')}
          onToast={pushToast}
        />
      );
    }

    if (view === 'dashboard' && user && (hasActiveSub || isAdmin)) {
      return (
        <SubscriberDashboard
          user={user}
          userProfile={userProfile}
          isAdmin={isAdmin}
          referralBonusDays={siteContent.referralBonusDays ?? DEFAULT_SITE_CONTENT.referralBonusDays ?? 7}
          onLogout={handleLogout}
          onBackToAdmin={isAdmin ? () => setView('admin') : undefined}
          onSubscriptionExpired={() => {
            setView('checkout');
            pushToast('আপনার সাবস্ক্রিপশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে রিনিউ করুন।', 'info');
          }}
        />
      );
    }

    if (view === 'checkout' && user && !isAdmin) {
      return (
        <SubscriptionCheckout
          user={user}
          userProfile={userProfile}
          paymentConfig={paymentConfig}
          initialMonths={selectedPlanMonths}
          onLogout={handleLogout}
          onBackHome={() => setView('landing')}
          onToast={pushToast}
        />
      );
    }

    return (
      <LandingPage
        paymentConfig={paymentConfig}
        siteContent={siteContent}
        siteMedia={siteMedia}
        accessNotice={accessNotice}
        onDismissNotice={() => setAccessNotice(null)}
        onNavigateLogin={() => setView('login')}
        onNavigateRegister={(months) => {
          if (months) setSelectedPlanMonths(months);
          setView('register');
        }}
        isLoggedIn={Boolean(user)}
        isAdmin={isAdmin}
        onOpenDashboard={handleOpenWorkspace}
      />
    );
  }

  const showFloatingWhatsApp = view !== 'admin' && view !== 'dashboard';

  return (
    <>
      {renderView()}

      {showFloatingWhatsApp && <WhatsAppButton siteContent={siteContent} />}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className={`fixed right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] ${
            showFloatingWhatsApp && siteContent.whatsappEnabled ? 'bottom-20' : 'bottom-4'
          }`}
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`glass-surface rounded-xl px-4 py-3 text-xs font-medium flex items-start gap-2.5 shadow-2xl border ${
                t.type === 'success'
                  ? 'border-emerald-500/40 text-emerald-100'
                  : t.type === 'error'
                    ? 'border-rose-500/45 text-rose-100'
                    : 'border-[#ff1a75]/35 text-slate-100'
              }`}
            >
              {t.type === 'success' && (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )}
              {t.type === 'error' && (
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              {t.type === 'info' && (
                <Info className="w-4 h-4 text-[#ff4d94] shrink-0 mt-0.5" />
              )}
              <span className="flex-1 leading-relaxed">{t.message}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="text-slate-400 hover:text-white cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
