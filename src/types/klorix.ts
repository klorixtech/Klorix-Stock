export interface PaymentConfig {
  baseMonthlyPrice: number;
  extraMonthDiscount: number;
  bkashNumber: string;
  nagadNumber: string;
  paymentNote: string;
  updatedAt?: number;
}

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
