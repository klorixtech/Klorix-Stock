import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type User,
} from 'firebase/auth';
import { doc, getDoc, getFirestore, initializeFirestore, setDoc, type Firestore } from 'firebase/firestore';
import {
  buildReferralCode,
  normalizeCouponCode,
  type CouponCode,
  type UserProfile,
} from '../types/klorix';

// Keep authDomain on firebaseapp.com until BOTH:
// 1) vercel.json /__/auth/* proxy is deployed on Vercel serving stock.klorixtech.com
// 2) https://stock.klorixtech.com/__/auth/handler is added in Google Cloud OAuth Redirect URIs
// Then optionally set VITE_FIREBASE_AUTH_DOMAIN=stock.klorixtech.com (or change the fallback below).
const configuredAuthDomain = (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim();

export const firebaseConfig = {
  apiKey: 'AIzaSyDx8CU7Y_jSeQVuh63d-nKFxPiRngezp2c',
  authDomain: configuredAuthDomain || 'klorix-stock.firebaseapp.com',
  projectId: 'klorix-stock',
  storageBucket: 'klorix-stock.firebasestorage.app',
  messagingSenderId: '1050434972732',
  appId: '1:1050434972732:web:100dc730932b1b93bfa739',
  measurementId: 'G-P85E71XE2J',
};

export const ADMIN_EMAIL = 'klorixtech@gmail.com';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback safely if browser blocks persistent storage (e.g. strict private mode)
});

function createFirestoreClient(): Firestore {
  try {
    return initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
      ignoreUndefinedProperties: true,
    });
  } catch {
    return getFirestore(app);
  }
}

export const db = createFirestoreClient();
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isRootAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function isAdminEmail(email?: string | null): boolean {
  return isRootAdminEmail(email);
}

export function isUserAdmin(
  email?: string | null,
  profile?: Pick<UserProfile, 'role'> | null
): boolean {
  return isRootAdminEmail(email) || profile?.role === 'admin';
}

/**
 * Looks up a single coupon document by its normalized code ID.
 * Uses getDoc (not collection list) so regular subscribers can redeem known codes
 * without being allowed to enumerate private coupons in Firestore.
 */
export async function fetchCouponByCode(rawCode: string): Promise<CouponCode | null> {
  const code = normalizeCouponCode(rawCode);
  if (code.length < 2) return null;

  const snap = await getDoc(doc(db, 'coupons', code));
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    id: snap.id,
    code: String(data.code || snap.id).toUpperCase(),
    discountType: data.discountType === 'fixed' ? 'fixed' : 'percent',
    discountValue: Number(data.discountValue || 0),
    applicablePlans: Array.isArray(data.applicablePlans)
      ? data.applicablePlans.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0)
      : [],
    active: Boolean(data.active),
    maxUses: Number(data.maxUses || 0),
    usedCount: Number(data.usedCount || 0),
    expiresAt: data.expiresAt ? Number(data.expiresAt) : undefined,
    createdAt: Number(data.createdAt || 0),
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
    note: data.note ? String(data.note) : undefined,
  };
}

/**
 * Ensures users/{uid} exists on first login/register without ever modifying
 * subscriptionStatus or role on existing records (Firestore Security Rules compliance).
 */
export async function ensureUserDocument(user: User, preferredName?: string): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const existing = await getDoc(userRef);

  if (existing.exists()) {
    const data = existing.data() as Partial<UserProfile>;
    return {
      uid: data.uid || user.uid,
      name: data.name || user.displayName || user.email?.split('@')[0] || 'Contributor',
      email: data.email || user.email || '',
      role: data.role === 'admin' ? 'admin' : 'user',
      subscriptionStatus: data.subscriptionStatus || 'none',
      planMonths: typeof data.planMonths === 'number' ? data.planMonths : 0,
      expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : 0,
      createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
      referralCode:
        typeof data.referralCode === 'string' && data.referralCode.trim()
          ? data.referralCode.trim().toUpperCase()
          : buildReferralCode(data.uid || user.uid),
      referredBy:
        typeof data.referredBy === 'string' && data.referredBy.trim()
          ? data.referredBy.trim().toUpperCase()
          : undefined,
    };
  }

  const fallbackName =
    (preferredName || '').trim() ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Contributor';

  const ownCode = buildReferralCode(user.uid);
  let referredBy: string | undefined;
  try {
    const rawRef = (localStorage.getItem('klorix_ref_code_v1') || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 32);
    if (rawRef.length >= 4 && rawRef !== ownCode) {
      referredBy = rawRef;
    }
  } catch {
    referredBy = undefined;
  }

  const newProfile: UserProfile = {
    uid: user.uid,
    name: fallbackName,
    email: user.email || '',
    role: 'user',
    subscriptionStatus: 'none',
    planMonths: 0,
    expiresAt: 0,
    createdAt: Date.now(),
    referralCode: ownCode,
    ...(referredBy ? { referredBy } : {}),
  };

  await setDoc(userRef, newProfile);
  return newProfile;
}

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।';
    case 'auth/email-already-in-use':
      return 'এই ইমেইল দিয়ে আগেই একটি অ্যাকাউন্ট তৈরি করা আছে। অনুগ্রহ করে Login করুন।';
    case 'auth/weak-password':
      return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
    case 'auth/invalid-email':
      return 'সঠিক ইমেইল ঠিকানা লিখুন।';
    case 'auth/popup-closed-by-user':
      return 'Google লগইন পপআপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।';
    case 'auth/popup-blocked':
      return 'ব্রাউজার পপআপ ব্লক করেছে। পপআপ অ্যালাউ করে আবার চেষ্টা করুন।';
    case 'auth/unauthorized-domain':
      return 'এই ডোমেইনটি Firebase Console → Authentication → Settings → Authorized domains-এ যুক্ত করতে হবে।';
    case 'auth/too-many-requests':
      return 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';
    default:
      return (error as { message?: string })?.message || 'লগইন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
  }
}
