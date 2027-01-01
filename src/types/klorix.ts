export interface PaymentConfig {
  baseMonthlyPrice: number;
  extraMonthDiscount: number;
  bkashNumber: string;
  nagadNumber: string;
  paymentNote: string;
  updatedAt?: number;
}

export interface SiteContentConfig {
  whatsappEnabled: boolean;
  whatsappNumber: string;
  whatsappLabel: string;
  whatsappMessage: string;
  announcementEnabled: boolean;
  announcementText: string;
  supportEmail: string;
  mainAdminTitle: string;
  mainAdminBio: string;
  mainAdminAvatarUrl: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  seoOgImageUrl?: string;
  googleSiteVerification?: string;
  aiFastModel?: string;
  aiCodeModel?: string;
  referralBonusDays?: number;
  updatedAt?: number;
}

export interface SiteMediaEntry {
  id: string;
  imageUrl: string;
  sourceType: 'url' | 'upload';
  updatedAt: number;
  updatedBy?: string;
}

export type SiteMediaMap = Record<string, SiteMediaEntry>;

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  subscriptionStatus: 'none' | 'active' | 'expired' | 'revoked';
  planMonths: number;
  expiresAt: number;
  createdAt: number;
  allowedTools?: string[];
  referralCode?: string;
  referredBy?: string;
}

export interface VisitorRecord {
  id: string;
  visitedAt: number;
  dayKey: string;
  referrerSource: string;
  referrerHost: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop';
  os: string;
  browser: string;
  country: string;
  city: string;
  timezone: string;
  language: string;
  screen: string;
  landingPath: string;
}

export type PaymentMethod = 'bKash' | 'Nagad';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  months: number;
  amount: number;
  originalAmount?: number;
  discountAmount?: number;
  couponCode?: string;
  method: PaymentMethod;
  senderNumber: string;
  trxId: string;
  status: PaymentStatus;
  submittedAt: number;
  reviewedAt?: number;
  reviewedBy?: string;
}

export type CouponDiscountType = 'percent' | 'fixed';

export interface CouponCode {
  id: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  /** Empty array means applicable to all subscription plans; otherwise specific plan month numbers (e.g. [1, 3, 6]). */
  applicablePlans: number[];
  active: boolean;
  /** 0 means unlimited redemptions */
  maxUses: number;
  usedCount: number;
  /** 0 or undefined means no expiration */
  expiresAt?: number;
  createdAt: number;
  createdBy?: string;
  note?: string;
}

export interface CouponEvaluation {
  valid: boolean;
  reason?: string;
  discountAmount: number;
  finalPrice: number;
}

export interface CalculatedPlan {
  months: number;
  regularPrice: number;
  discount: number;
  finalPrice: number;
  label: string;
  sublabel: string;
  featured?: boolean;
}

export interface StudioUsageStats {
  apiKeysCount: number;
  videosGeneratedCount: number;
  imagesGeneratedCount: number;
  imagesTaggedCount: number;
}

export type AppView =
  | 'landing'
  | 'login'
  | 'register'
  | 'checkout'
  | 'dashboard'
  | 'admin';

export const PLAN_MONTH_OPTIONS = [1, 2, 3, 4, 6, 12] as const;

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  baseMonthlyPrice: 200,
  extraMonthDiscount: 50,
  bkashNumber: '01XXXXXXXXX',
  nagadNumber: '01XXXXXXXXX',
  paymentNote:
    'উপরের পার্সোনাল নাম্বারে Send Money (সেন্ড মানি) করে আপনার নাম্বার এবং Transaction ID নিচে সাবমিট করুন।',
};

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  whatsappEnabled: true,
  whatsappNumber: '8801783913100',
  whatsappLabel: 'WhatsApp',
  whatsappMessage: 'আসসালামু আলাইকুম, আমি Klorix Stock সার্ভিস ও সাবস্ক্রিপশন সম্পর্কে জানতে চাই।',
  announcementEnabled: false,
  announcementText: '',
  supportEmail: 'klorixtech@gmail.com',
  mainAdminTitle: 'Founder & Lead Administrator',
  mainAdminBio: 'Klorix Stock Creator Suite — Platform Owner & Operations Lead',
  mainAdminAvatarUrl: '',
  seoTitle: 'Klorix Stock – Adobe Stock 4K Video & Vector Studio',
  seoDescription:
    'Generate 4K Adobe Stock videos, commercial vector images, icon sets, and XMP/IPTC metadata across all 21 categories with Klorix Stock by Klorix Tech.',
  seoKeywords:
    'Klorix Stock, Klorix Tech, ক্লোরিক্স স্টক, Adobe Stock, Adobe Stock video generator, Adobe Stock 4K video maker, Adobe Stock vector generator, icon set maker SVG, Adobe Stock keyword tagger, XMP metadata injector, IPTC metadata, Adobe Stock CSV export',
  seoOgImageUrl: 'https://stock.klorixtech.com/logo.png',
  googleSiteVerification: '',
  aiFastModel: 'gemini-3.5-flash-lite',
  aiCodeModel: 'gemini-3.6-flash',
  referralBonusDays: 7,
};

export const ADMIN_FAST_MODEL_OPTIONS = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Default · Fastest Free)' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite (Fast Fallback)' },
  { id: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite Latest (Auto Alias)' },
  { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash Preview (Balanced)' },
  { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (Higher Quality)' },
] as const;

export const ADMIN_CODE_MODEL_OPTIONS = [
  { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash (Default · Best Vector Code)' },
  { id: 'gemini-3.7-flash', label: 'Gemini 3.7 Flash (Detailed Scenes)' },
  { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (Stable Fallback)' },
  { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash Preview (Light Fallback)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Quota Saver)' },
] as const;

export function buildReferralCode(uid: string): string {
  const clean = (uid || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
  return `KLX-${clean || 'USER'}`;
}

export function buildWhatsAppHref(number: string, message?: string): string {
  const raw = (number || '').trim();
  if (!raw || /x/i.test(raw)) return '';
  let digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return '';
  // Convert local Bangladesh mobile numbers (01XXXXXXXXX) to international E.164 (8801XXXXXXXXX)
  if (digits.length === 11 && digits.startsWith('01')) {
    digits = `88${digits}`;
  }
  const query = message && message.trim() ? `?text=${encodeURIComponent(message.trim())}` : '';
  return `https://wa.me/${digits}${query}`;
}

/**
 * Compresses a browser-selected image File into a crisp WebP/JPEG data URL
 * suitable for storing inside a dedicated Firestore siteMedia document.
 */
export function compressImageFileToDataUrl(
  file: File,
  maxWidth = 1120,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ইমেজ ফাইলটি পড়া যায়নি।'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('সঠিক ইমেজ ফরম্যাট সিলেক্ট করুন।'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context তৈরি করা যায়নি।'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        // Keep safely under Firestore 1MB doc cap
        if (dataUrl.length > 750_000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        }
        if (dataUrl.length > 880_000) {
          reject(new Error('ইমেজটি অনেক বড়। অনুগ্রহ করে ছোট সাইজের ইমেজ আপলোড করুন।'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

const PLAN_DESCRIPTIONS: Record<number, { label: string; sublabel: string; featured?: boolean }> = {
  1: { label: '১ মাস', sublabel: 'Starter Access' },
  2: { label: '২ মাস', sublabel: 'Creator Duo' },
  3: { label: '৩ মাস', sublabel: 'Most Popular', featured: true },
  4: { label: '৪ মাস', sublabel: 'Growth Pack' },
  6: { label: '৬ মাস', sublabel: 'Half-Year Pro' },
  12: { label: '১২ মাস', sublabel: 'Annual Studio' },
};

export function normalizeCouponCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
}

export function evaluateCoupon(
  coupon: CouponCode,
  planMonths: number,
  planBasePrice: number,
  now = Date.now()
): CouponEvaluation {
  if (!coupon.active) {
    return {
      valid: false,
      reason: 'এই কুপন কোডটি বর্তমানে বন্ধ (Inactive) রয়েছে।',
      discountAmount: 0,
      finalPrice: planBasePrice,
    };
  }

  if (coupon.expiresAt && coupon.expiresAt > 0 && coupon.expiresAt <= now) {
    return {
      valid: false,
      reason: 'এই কুপন কোডটির মেয়াদ শেষ হয়ে গেছে।',
      discountAmount: 0,
      finalPrice: planBasePrice,
    };
  }

  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return {
      valid: false,
      reason: 'এই কুপন কোডটির ব্যবহারের সীমা শেষ হয়ে গেছে।',
      discountAmount: 0,
      finalPrice: planBasePrice,
    };
  }

  if (
    Array.isArray(coupon.applicablePlans) &&
    coupon.applicablePlans.length > 0 &&
    !coupon.applicablePlans.includes(planMonths)
  ) {
    const allowedLabels = coupon.applicablePlans.map((m) => `${m} মাস`).join(', ');
    return {
      valid: false,
      reason: `এই কুপনটি শুধুমাত্র ${allowedLabels} প্ল্যানের জন্য প্রযোজ্য।`,
      discountAmount: 0,
      finalPrice: planBasePrice,
    };
  }

  const rawDiscount =
    coupon.discountType === 'percent'
      ? Math.round((planBasePrice * coupon.discountValue) / 100)
      : Math.round(coupon.discountValue);

  const discountAmount = Math.max(0, Math.min(planBasePrice, rawDiscount));
  const finalPrice = Math.max(0, planBasePrice - discountAmount);

  return {
    valid: true,
    discountAmount,
    finalPrice,
  };
}

export function calculatePlanPrice(months: number, config: PaymentConfig): CalculatedPlan {
  const base =
    Number.isFinite(config.baseMonthlyPrice) && config.baseMonthlyPrice >= 0
      ? config.baseMonthlyPrice
      : DEFAULT_PAYMENT_CONFIG.baseMonthlyPrice;
  const discPerExtra =
    Number.isFinite(config.extraMonthDiscount) && config.extraMonthDiscount >= 0
      ? config.extraMonthDiscount
      : DEFAULT_PAYMENT_CONFIG.extraMonthDiscount;

  const regularPrice = months * base;
  const discount = Math.max(0, (months - 1) * discPerExtra);
  const finalPrice = Math.max(0, regularPrice - discount);
  const meta = PLAN_DESCRIPTIONS[months] || { label: `${months} মাস`, sublabel: 'Custom Plan' };

  return {
    months,
    regularPrice,
    discount,
    finalPrice,
    label: meta.label,
    sublabel: meta.sublabel,
    featured: meta.featured,
  };
}

export function isSubscriptionActive(profile: UserProfile | null, now = Date.now()): boolean {
  if (!profile) return false;
  return (
    profile.subscriptionStatus === 'active' &&
    typeof profile.expiresAt === 'number' &&
    profile.expiresAt > now
  );
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatCountdownBn(
  expiresAt: number,
  now = Date.now()
): {
  expired: boolean;
  text: string;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const diff = expiresAt - now;
  if (diff <= 0) {
    return { expired: true, text: 'মেয়াদ শেষ হয়েছে', days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const text = `${toBanglaDigits(days)} দিন ${toBanglaDigits(pad(hours))} ঘণ্টা ${toBanglaDigits(pad(minutes))} মিনিট ${toBanglaDigits(pad(seconds))} সেকেন্ড`;
  return { expired: false, text, days, hours, minutes, seconds };
}

export function formatRemainingDays(expiresAt: number, now = Date.now()): string {
  if (!expiresAt || expiresAt <= now) return '0 দিন';
  const diff = expiresAt - now;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  if (days === 0) return `${hours} ঘণ্টা বাকি`;
  return `${days} দিন ${hours} ঘণ্টা`;
}

export function formatDateTime(ts?: number): string {
  if (!ts) return '—';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString();
  }
}

export function readStudioUsageStats(): StudioUsageStats {
  let apiKeysCount = 0;
  let videosGeneratedCount = 0;
  let imagesGeneratedCount = 0;

  try {
    const rawKeys = localStorage.getItem('as_gemini_api_keys_v1') || '';
    apiKeysCount = rawKeys
      .split(/[\n,]+/)
      .map((k) => k.trim())
      .filter((k) => k.length > 8).length;
  } catch {
    apiKeysCount = 0;
  }

  try {
    const rawTopics = localStorage.getItem('as_used_topics_v1') || '[]';
    const parsed = JSON.parse(rawTopics);
    if (Array.isArray(parsed)) {
      videosGeneratedCount = parsed.length;
    }
  } catch {
    videosGeneratedCount = 0;
  }

  try {
    const rawImageTopics = localStorage.getItem('as_used_img_topics_v2') || '[]';
    const parsedImages = JSON.parse(rawImageTopics);
    if (Array.isArray(parsedImages)) {
      imagesGeneratedCount = parsedImages.length;
    }
  } catch {
    imagesGeneratedCount = 0;
  }

  let imagesTaggedCount = 0;

  try {
    const imgTagged = Number(localStorage.getItem('as_tagged_images_v1') || '0') || 0;
    const vidTagged = Number(localStorage.getItem('as_tagged_videos_v1') || '0') || 0;
    imagesTaggedCount = imgTagged + vidTagged;
  } catch {
    imagesTaggedCount = 0;
  }

  return { apiKeysCount, videosGeneratedCount, imagesGeneratedCount, imagesTaggedCount };
}

const STUDIO_GRANT_KEY = 'klorix_studio_grant';

export function setStudioGrant(payload: {
  uid: string;
  email: string;
  expiresAt: number;
  isAdmin: boolean;
}): void {
  try {
    sessionStorage.setItem(
      STUDIO_GRANT_KEY,
      JSON.stringify({
        ...payload,
        issuedAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
}

export function clearStudioGrant(): void {
  try {
    sessionStorage.removeItem(STUDIO_GRANT_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
