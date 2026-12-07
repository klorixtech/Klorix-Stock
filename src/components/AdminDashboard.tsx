import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Check,
  Clock,
  Copy,
  Film,
  History,
  Loader2,
  LogOut,
  Plus,
  Power,
  Save,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Tag,
  Trash2,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL, db, isRootAdminEmail } from '../lib/firebase';
import {
  PLAN_MONTH_OPTIONS,
  calculatePlanPrice,
  formatDateTime,
  formatRemainingDays,
  isSubscriptionActive,
  normalizeCouponCode,
  type CouponCode,
  type CouponDiscountType,
  type PaymentConfig,
  type PaymentRecord,
  type UserProfile,
} from '../types/klorix';
import { BrandLogo } from './BrandLogo';
import { SubscriberDashboard } from './SubscriberDashboard';
import { TechCircuitBackdrop } from './TechCircuitBackdrop';

type AdminTab = 'pending' | 'history' | 'users' | 'coupons' | 'settings' | 'studio';

interface AdminDashboardProps {
  user: User;
  paymentConfig: PaymentConfig;
  onLogout: () => void;
  onBackHome: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const MONTH_MS = 30 * 86400000;

export function AdminDashboard({
  user,
  paymentConfig,
  onLogout,
  onBackHome,
  onToast,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('pending');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponCode[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters & Search
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'approved' | 'rejected'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'active' | 'inactive' | 'admins'>('all');
  const [confirmRevokeUid, setConfirmRevokeUid] = useState<string | null>(null);
  const [confirmRoleUid, setConfirmRoleUid] = useState<string | null>(null);
  const [confirmDeleteCouponId, setConfirmDeleteCouponId] = useState<string | null>(null);

  // Coupon Creator Form State
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponDiscountType, setCouponDiscountType] = useState<CouponDiscountType>('percent');
  const [couponDiscountValue, setCouponDiscountValue] = useState('20');
  const [couponAllPlans, setCouponAllPlans] = useState(true);
  const [couponSelectedPlans, setCouponSelectedPlans] = useState<number[]>([1, 3, 6]);
  const [couponMaxUses, setCouponMaxUses] = useState('0');
  const [couponExpiryDate, setCouponExpiryDate] = useState('');
  const [couponNote, setCouponNote] = useState('');
  const [savingCoupon, setSavingCoupon] = useState(false);

  // Settings Form State
  const [baseMonthlyPrice, setBaseMonthlyPrice] = useState(String(paymentConfig.baseMonthlyPrice));
  const [extraMonthDiscount, setExtraMonthDiscount] = useState(
    String(paymentConfig.extraMonthDiscount)
  );
  const [bkashNumber, setBkashNumber] = useState(paymentConfig.bkashNumber);
  const [nagadNumber, setNagadNumber] = useState(paymentConfig.nagadNumber);
  const [paymentNote, setPaymentNote] = useState(paymentConfig.paymentNote);
  const [savingSettings, setSavingSettings] = useState(false);

  // Sync settings form whenever live paymentConfig updates from Firestore
  useEffect(() => {
    setBaseMonthlyPrice(String(paymentConfig.baseMonthlyPrice));
    setExtraMonthDiscount(String(paymentConfig.extraMonthDiscount));
    setBkashNumber(paymentConfig.bkashNumber);
    setNagadNumber(paymentConfig.nagadNumber);
    setPaymentNote(paymentConfig.paymentNote);
  }, [paymentConfig]);

  // Real-time listeners for users, payments & coupons
  useEffect(() => {
    let usersLoaded = false;
    let paymentsLoaded = false;
    const markDone = () => {
      if (usersLoaded && paymentsLoaded) setLoadingData(false);
    };

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list: UserProfile[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            name: String(data.name || 'User'),
            email: String(data.email || ''),
            role: data.role === 'admin' ? 'admin' : 'user',
            subscriptionStatus:
              data.subscriptionStatus === 'active' ||
              data.subscriptionStatus === 'expired' ||
              data.subscriptionStatus === 'revoked'
                ? data.subscriptionStatus
                : 'none',
            planMonths: Number(data.planMonths || 0),
            expiresAt: Number(data.expiresAt || 0),
            createdAt: Number(data.createdAt || 0),
          };
        });
        list.sort((a, b) => b.createdAt - a.createdAt);
        setUsers(list);
        usersLoaded = true;
        markDone();
      },
      (err) => {
        console.error('Admin users listener error:', err);
        usersLoaded = true;
        markDone();
      }
    );

    const unsubPayments = onSnapshot(
      collection(db, 'payments'),
      (snap) => {
        const list: PaymentRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || ''),
            userName: String(data.userName || ''),
            userEmail: String(data.userEmail || ''),
            months: Number(data.months || 1),
            amount: Number(data.amount || 0),
            originalAmount:
              typeof data.originalAmount === 'number' ? data.originalAmount : undefined,
            discountAmount:
              typeof data.discountAmount === 'number' ? data.discountAmount : undefined,
            couponCode: typeof data.couponCode === 'string' ? data.couponCode : undefined,
            method: data.method === 'Nagad' ? 'Nagad' : 'bKash',
            senderNumber: String(data.senderNumber || ''),
            trxId: String(data.trxId || ''),
            status:
              data.status === 'approved' || data.status === 'rejected'
                ? data.status
                : 'pending',
            submittedAt: Number(data.submittedAt || 0),
            reviewedAt: data.reviewedAt ? Number(data.reviewedAt) : undefined,
            reviewedBy: data.reviewedBy ? String(data.reviewedBy) : undefined,
          };
        });
        list.sort((a, b) => b.submittedAt - a.submittedAt);
        setPayments(list);
        paymentsLoaded = true;
        markDone();
      },
      (err) => {
        console.error('Admin payments listener error:', err);
        paymentsLoaded = true;
        markDone();
      }
    );

    const unsubCoupons = onSnapshot(
      collection(db, 'coupons'),
      (snap) => {
        const list: CouponCode[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            code: String(data.code || d.id).toUpperCase(),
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
        });
        list.sort((a, b) => b.createdAt - a.createdAt);
        setCoupons(list);
      },
      (err) => {
        console.error('Admin coupons listener error:', err);
      }
    );

    return () => {
      unsubUsers();
      unsubPayments();
      unsubCoupons();
    };
  }, []);

  const now = Date.now();

  const pendingPayments = useMemo(
    () => payments.filter((p) => p.status === 'pending'),
    [payments]
  );

  const historyPayments = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return payments.filter((p) => {
      if (p.status === 'pending') return false;
      if (historyFilter !== 'all' && p.status !== historyFilter) return false;
      if (!q) return true;
      return (
        p.userName.toLowerCase().includes(q) ||
        p.userEmail.toLowerCase().includes(q) ||
        p.trxId.toLowerCase().includes(q) ||
        p.senderNumber.toLowerCase().includes(q) ||
        p.method.toLowerCase().includes(q) ||
        (p.couponCode || '').toLowerCase().includes(q)
      );
    });
  }, [payments, historySearch, historyFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const active = isSubscriptionActive(u, now);
      const userIsAdmin = u.role === 'admin' || isRootAdminEmail(u.email);
      if (userFilter === 'active' && !active) return false;
      if (userFilter === 'inactive' && active) return false;
      if (userFilter === 'admins' && !userIsAdmin) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userFilter, now]);

  const metrics = useMemo(() => {
    const activeSubscribers = users.filter((u) => isSubscriptionActive(u, now)).length;
    const adminCount = users.filter((u) => u.role === 'admin' || isRootAdminEmail(u.email)).length;
    const activeCoupons = coupons.filter(
      (c) => c.active && (!c.expiresAt || c.expiresAt > now) && (c.maxUses === 0 || c.usedCount < c.maxUses)
    ).length;
    const approvedRevenue = payments
      .filter((p) => p.status === 'approved')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    return {
      totalUsers: users.length,
      activeSubscribers,
      adminCount,
      activeCoupons,
      pendingCount: pendingPayments.length,
      approvedRevenue,
    };
  }, [users, payments, coupons, pendingPayments.length, now]);

  const previewConfig: PaymentConfig = {
    baseMonthlyPrice: Math.max(0, Number(baseMonthlyPrice) || 0),
    extraMonthDiscount: Math.max(0, Number(extraMonthDiscount) || 0),
    bkashNumber,
    nagadNumber,
    paymentNote,
  };

  async function handleApprovePayment(payment: PaymentRecord) {
    setBusyId(payment.id);
    try {
      const userRef = doc(db, 'users', payment.userId);
      const userSnap = await getDoc(userRef);
      const existingData = userSnap.exists() ? (userSnap.data() as Partial<UserProfile>) : null;
      const existingExpiresAt =
        typeof existingData?.expiresAt === 'number' ? existingData.expiresAt : 0;

      const newExpiresAt =
        Math.max(Date.now(), existingExpiresAt || 0) + payment.months * MONTH_MS;

      await setDoc(
        userRef,
        {
          uid: payment.userId,
          name: existingData?.name || payment.userName || 'Contributor',
          email: existingData?.email || payment.userEmail || '',
          role: existingData?.role === 'admin' ? 'admin' : 'user',
          subscriptionStatus: 'active',
          planMonths: payment.months,
          expiresAt: newExpiresAt,
          createdAt: existingData?.createdAt || Date.now(),
        },
        { merge: true }
      );

      await updateDoc(doc(db, 'payments', payment.id), {
        status: 'approved',
        reviewedAt: Date.now(),
        reviewedBy: user.email || ADMIN_EMAIL,
      });

      if (payment.couponCode) {
        try {
          await updateDoc(doc(db, 'coupons', normalizeCouponCode(payment.couponCode)), {
            usedCount: increment(1),
          });
        } catch {
          // Coupon may have been deleted after submission; payment approval still stands.
        }
      }

      onToast(
        `${payment.userName || payment.userEmail}-এর ${payment.months} মাসের সাবস্ক্রিপশন চালু হয়েছে!`,
        'success'
      );
    } catch (err) {
      console.error('Approve payment error:', err);
      onToast('Approve করতে সমস্যা হয়েছে: ' + ((err as Error)?.message || ''), 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectPayment(payment: PaymentRecord) {
    setBusyId(payment.id);
    try {
      await updateDoc(doc(db, 'payments', payment.id), {
        status: 'rejected',
        reviewedAt: Date.now(),
        reviewedBy: user.email || ADMIN_EMAIL,
      });
      onToast(`TrxID ${payment.trxId} রিজেক্ট করা হয়েছে।`, 'info');
    } catch (err) {
      console.error('Reject payment error:', err);
      onToast('Reject করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleManualExtend(targetUser: UserProfile, addMonths: number) {
    setBusyId(`${targetUser.uid}-${addMonths}`);
    try {
      const userRef = doc(db, 'users', targetUser.uid);
      const existingExpiresAt = targetUser.expiresAt || 0;
      const newExpiresAt = Math.max(Date.now(), existingExpiresAt) + addMonths * MONTH_MS;

      await setDoc(
        userRef,
        {
          subscriptionStatus: 'active',
          planMonths: addMonths,
          expiresAt: newExpiresAt,
        },
        { merge: true }
      );
      onToast(`${targetUser.email}-কে +${addMonths} মাস অ্যাক্টিভেট করা হয়েছে!`, 'success');
    } catch (err) {
      console.error('Manual activate error:', err);
      onToast('ইউজার আপডেট করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevokeUser(targetUser: UserProfile) {
    setBusyId(`${targetUser.uid}-revoke`);
    try {
      await setDoc(
        doc(db, 'users', targetUser.uid),
        {
          subscriptionStatus: 'none',
          planMonths: 0,
          expiresAt: 0,
        },
        { merge: true }
      );
      setConfirmRevokeUid(null);
      onToast(`${targetUser.email}-এর সাবস্ক্রিপশন বাতিল (Revoke) করা হয়েছে।`, 'info');
    } catch (err) {
      console.error('Revoke error:', err);
      onToast('Deactivate করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleUserAdminRole(targetUser: UserProfile, nextRole: 'admin' | 'user') {
    if (isRootAdminEmail(targetUser.email)) {
      onToast('Root Admin অ্যাকাউন্টের রোল পরিবর্তন করা যাবে না।', 'error');
      return;
    }
    if (targetUser.uid === user.uid && nextRole !== 'admin') {
      onToast('নিরাপত্তার কারণে নিজের Admin অ্যাক্সেস নিজে রিমুভ করা যাবে না।', 'error');
      return;
    }

    setBusyId(`${targetUser.uid}-role`);
    try {
      await setDoc(
        doc(db, 'users', targetUser.uid),
        { role: nextRole },
        { merge: true }
      );
      setConfirmRoleUid(null);
      onToast(
        nextRole === 'admin'
          ? `${targetUser.name || targetUser.email}-কে সফলভাবে Admin করা হয়েছে!`
          : `${targetUser.name || targetUser.email}-এর Admin অ্যাক্সেস রিমুভ করা হয়েছে।`,
        nextRole === 'admin' ? 'success' : 'info'
      );
    } catch (err) {
      console.error('Role update error:', err);
      onToast('রোল আপডেট করতে সমস্যা হয়েছে: ' + ((err as Error)?.message || ''), 'error');
    } finally {
      setBusyId(null);
    }
  }

  function handleGenerateRandomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 6; i += 1) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    setCouponCodeInput(`KLX-${suffix}`);
  }

  function handleTogglePlanChip(month: number) {
    setCouponSelectedPlans((prev) =>
      prev.includes(month) ? prev.filter((m) => m !== month) : [...prev, month].sort((a, b) => a - b)
    );
  }

  async function handleCreateCoupon(e: FormEvent) {
    e.preventDefault();
    const cleanedCode = normalizeCouponCode(couponCodeInput);
    const valueNum = Number(couponDiscountValue);
    const maxUsesNum = Math.max(0, Math.floor(Number(couponMaxUses) || 0));

    if (cleanedCode.length < 2 || cleanedCode.length > 32) {
      onToast('কুপন কোড কমপক্ষে ২ অক্ষরের হতে হবে (A-Z, 0-9, -, _)।', 'error');
      return;
    }
    if (!Number.isFinite(valueNum) || valueNum <= 0) {
      onToast('সঠিক ডিসকাউন্ট মান লিখুন।', 'error');
      return;
    }
    if (couponDiscountType === 'percent' && valueNum > 100) {
      onToast('শতকরা (%) ডিসকাউন্ট ১০০%-এর বেশি হতে পারবে না।', 'error');
      return;
    }
    if (!couponAllPlans && couponSelectedPlans.length === 0) {
      onToast('কমপক্ষে ১টি সাবস্ক্রিপশন প্ল্যান সিলেক্ট করুন অথবা All Plans চালু রাখুন।', 'error');
      return;
    }

    let expiresAtMs = 0;
    if (couponExpiryDate) {
      const parsed = new Date(`${couponExpiryDate}T23:59:59`).getTime();
      if (Number.isFinite(parsed)) {
        expiresAtMs = parsed;
      }
    }

    setSavingCoupon(true);
    try {
      const ref = doc(db, 'coupons', cleanedCode);
      const existing = await getDoc(ref);
      const prevUsedCount = existing.exists() ? Number(existing.data().usedCount || 0) : 0;

      const docData: Record<string, unknown> = {
        code: cleanedCode,
        discountType: couponDiscountType,
        discountValue: valueNum,
        applicablePlans: couponAllPlans ? [] : couponSelectedPlans,
        active: true,
        maxUses: maxUsesNum,
        usedCount: prevUsedCount,
        createdAt: existing.exists() ? Number(existing.data().createdAt || Date.now()) : Date.now(),
        createdBy: user.email || ADMIN_EMAIL,
      };
      if (expiresAtMs > 0) docData.expiresAt = expiresAtMs;
      if (couponNote.trim()) docData.note = couponNote.trim();

      await setDoc(ref, docData);
      setCouponCodeInput('');
      setCouponNote('');
      setCouponExpiryDate('');
      onToast(
        existing.exists()
          ? `কুপন "${cleanedCode}" আপডেট হয়েছে!`
          : `নতুন কুপন কোড "${cleanedCode}" তৈরি হয়েছে!`,
        'success'
      );
    } catch (err) {
      console.error('Create coupon error:', err);
      onToast('কুপন সেভ করতে সমস্যা হয়েছে: ' + ((err as Error)?.message || ''), 'error');
    } finally {
      setSavingCoupon(false);
    }
  }

  async function handleToggleCouponActive(coupon: CouponCode) {
    setBusyId(`coupon-toggle-${coupon.id}`);
    try {
      await updateDoc(doc(db, 'coupons', coupon.id), {
        active: !coupon.active,
      });
      onToast(
        !coupon.active
          ? `কুপন "${coupon.code}" চালু (Active) করা হয়েছে।`
          : `কুপন "${coupon.code}" বন্ধ (Paused) করা হয়েছে।`,
        'info'
      );
    } catch (err) {
      console.error('Toggle coupon error:', err);
      onToast('কুপন আপডেট করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteCoupon(coupon: CouponCode) {
    setBusyId(`coupon-del-${coupon.id}`);
    try {
      await deleteDoc(doc(db, 'coupons', coupon.id));
      setConfirmDeleteCouponId(null);
      onToast(`কুপন "${coupon.code}" ডিলিট করা হয়েছে।`, 'info');
    } catch (err) {
      console.error('Delete coupon error:', err);
      onToast('কুপন ডিলিট করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    const parsedBase = Number(baseMonthlyPrice);
    const parsedDiscount = Number(extraMonthDiscount);

    if (!Number.isFinite(parsedBase) || parsedBase < 0) {
      onToast('সঠিক বেস প্রাইস লিখুন।', 'error');
      return;
    }
    if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0) {
      onToast('সঠিক ডিসকাউন্ট অ্যামাউন্ট লিখুন।', 'error');
      return;
    }

    setSavingSettings(true);
    try {
      await setDoc(
        doc(db, 'settings', 'paymentConfig'),
        {
          baseMonthlyPrice: parsedBase,
          extraMonthDiscount: parsedDiscount,
          bkashNumber: bkashNumber.trim(),
          nagadNumber: nagadNumber.trim(),
          paymentNote: paymentNote.trim(),
          updatedAt: Date.now(),
        },
        { merge: true }
      );
      onToast('নতুন প্রাইসিং ও পেমেন্ট নাম্বার পুরো ওয়েবসাইটে লাইভ আপডেট হয়েছে!', 'success');
    } catch (err) {
      console.error('Settings save error:', err);
      onToast('সেটিংস সেভ করতে সমস্যা হয়েছে: ' + ((err as Error)?.message || ''), 'error');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleCopyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`${label} কপি হয়েছে`, 'success');
    } catch {
      onToast('কপি করতে সমস্যা হয়েছে', 'error');
    }
  }

  // Full-screen Studio Tool directly for Admin
  if (activeTab === 'studio') {
    return (
      <SubscriberDashboard
        user={user}
        userProfile={null}
        isAdmin={true}
        onLogout={onLogout}
        onBackToAdmin={() => setActiveTab('pending')}
      />
    );
  }

  const tabs: { id: AdminTab; label: string; count?: number; icon: typeof Clock }[] = [
    { id: 'pending', label: 'Pending Payments', count: pendingPayments.length, icon: Clock },
    { id: 'history', label: 'Payment History', icon: History },
    { id: 'users', label: 'Users & Admins', count: users.length, icon: Users },
    { id: 'coupons', label: 'Coupon Codes', count: coupons.length, icon: Tag },
    { id: 'settings', label: 'Price & Payment', icon: Settings },
    { id: 'studio', label: 'Creator Studio', icon: Film },
  ];

  return (
    <div className="relative min-h-screen flex flex-col text-slate-100 overflow-x-hidden">
      <TechCircuitBackdrop variant="ambient" />

      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 w-full glass-nav">
        <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo onClick={onBackHome} />
            <span aria-hidden="true" className="hidden sm:inline text-slate-600">/</span>
            <span className="hidden sm:inline text-xs font-semibold text-[#ff4d94] whitespace-nowrap">
              Admin Control Panel
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className="px-3 sm:px-3.5 py-2 rounded-lg btn-tech-primary font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Open Creator Studio</span>
              <span className="sm:hidden">Studio</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 py-7 space-y-6">
        {/* Top Summary KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-surface rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>মোট ইউজার ও অ্যাডমিন</span>
              <Users className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-mono text-white tabular-nums">
              {metrics.totalUsers}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {metrics.adminCount} Admin{metrics.adminCount === 1 ? '' : 's'} · Registered Accounts
            </div>
          </div>

          <div className="glass-surface rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>অ্যাক্টিভ সাবস্ক্রাইবার</span>
              <UserCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-mono text-emerald-400 tabular-nums">
              {metrics.activeSubscribers}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Active Right Now</div>
          </div>

          <div className="glass-surface rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>পেন্ডিং পেমেন্ট</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-mono text-amber-300 tabular-nums">
              {metrics.pendingCount}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {metrics.activeCoupons} Active Coupon{metrics.activeCoupons === 1 ? '' : 's'}
            </div>
          </div>

          <div className="glass-surface rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>মোট অনুমোদিত আয়</span>
              <Wallet className="w-4 h-4 text-[#ff4d94]" />
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-mono text-white tabular-nums">
              ৳{metrics.approvedRevenue.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Approved Revenue (BDT)</div>
          </div>
        </section>

        {/* Tab Navigation Bar */}
        <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-white/10">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 rounded-t-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'border-[#ff1a75] text-white bg-white/[0.06]'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="font-mono text-[11px] text-[#ff6ea8] tabular-nums">
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* TAB CONTENT */}
        {loadingData ? (
          <div className="glass-surface rounded-2xl p-10 flex items-center justify-center gap-3 text-sm text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-[#ff4d94]" />
            <span>রিয়েল-টাইম ডাটা লোড হচ্ছে...</span>
          </div>
        ) : (
          <>
            {/* TAB 1: PENDING PAYMENTS */}
            {activeTab === 'pending' && (
              <section className="glass-surface rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">Pending Payments (পেমেন্ট অ্যাপ্রুভাল)</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Approve করলে পেমেন্ট অনুমোদিত হবে, কুপন কাউন্ট আপডেট হবে এবং ইউজারের সাবস্ক্রিপশন অটোমেটিক চালু হয়ে যাবে।
                    </p>
                  </div>
                </div>

                {pendingPayments.length === 0 ? (
                  <div className="py-12 text-center border border-dashed border-white/10 rounded-xl text-sm text-slate-400">
                    এই মুহূর্তে কোনো পেন্ডিং পেমেন্ট নেই।
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingPayments.map((p) => {
                      const isBusy = busyId === p.id;
                      return (
                        <div
                          key={p.id}
                          className="rounded-xl bg-[#09051d]/75 border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 flex-1 text-xs">
                            <div className="min-w-0">
                              <div className="text-slate-400">User</div>
                              <div className="font-semibold text-white truncate mt-0.5">
                                {p.userName || 'Unnamed User'}
                              </div>
                              <div className="text-slate-400 truncate">{p.userEmail}</div>
                            </div>

                            <div>
                              <div className="text-slate-400">Plan & Amount</div>
                              <div className="font-mono font-bold text-emerald-400 text-sm mt-0.5 tabular-nums">
                                ৳{p.amount} · {p.months} মাস
                              </div>
                              <div className="text-slate-400 mt-0.5">
                                {p.method}
                                {p.couponCode ? (
                                  <span className="text-pink-300 font-mono ml-1.5">
                                    · {p.couponCode} (-৳{p.discountAmount || 0})
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            <div>
                              <div className="text-slate-400">Sender & TrxID</div>
                              <div className="font-mono text-slate-200 mt-0.5 tabular-nums">
                                {p.senderNumber}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyText(p.trxId, 'TrxID')}
                                className="mt-0.5 inline-flex items-center gap-1 font-mono font-bold text-indigo-300 hover:text-indigo-200 cursor-pointer"
                              >
                                <span>{p.trxId}</span>
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>

                            <div>
                              <div className="text-slate-400">Submitted At</div>
                              <div className="font-mono text-slate-300 mt-0.5 tabular-nums">
                                {formatDateTime(p.submittedAt)}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApprovePayment(p)}
                              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRejectPayment(p)}
                              className="px-3.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 font-semibold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 2: PAYMENT HISTORY */}
            {activeTab === 'history' && (
              <section className="glass-surface rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-white">Payment History</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      সব Approved ও Rejected পেমেন্টের রেকর্ড (কুপন ডিসকাউন্টসহ)।
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={historySearch}
                        onChange={(e) => setHistorySearch(e.target.value)}
                        placeholder="Search email, TrxID, coupon..."
                        className="rounded-lg glass-input pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 w-56"
                      />
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#09051d]/80 border border-white/10">
                      {(['all', 'approved', 'rejected'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setHistoryFilter(status)}
                          className={`px-2.5 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
                            historyFilter === status
                              ? 'bg-[#ff1a75] text-white font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {historyPayments.length === 0 ? (
                  <div className="py-12 text-center border border-dashed border-white/10 rounded-xl text-sm text-slate-400">
                    কোনো পেমেন্ট হিস্ট্রি পাওয়া যায়নি।
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-slate-400">
                          <th className="py-2.5 pr-4 font-medium">Submitted</th>
                          <th className="py-2.5 pr-4 font-medium">User</th>
                          <th className="py-2.5 pr-4 font-medium">Plan</th>
                          <th className="py-2.5 pr-4 font-medium">Coupon</th>
                          <th className="py-2.5 pr-4 font-medium">Method</th>
                          <th className="py-2.5 pr-4 font-medium">TrxID</th>
                          <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                          <th className="py-2.5 font-medium text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {historyPayments.map((p) => (
                          <tr key={p.id} className="hover:bg-white/[0.02]">
                            <td className="py-3 pr-4 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                              {formatDateTime(p.submittedAt)}
                            </td>
                            <td className="py-3 pr-4">
                              <div className="font-medium text-white">{p.userName || '—'}</div>
                              <div className="text-slate-400">{p.userEmail}</div>
                            </td>
                            <td className="py-3 pr-4 text-slate-200 whitespace-nowrap">
                              {p.months} মাস
                            </td>
                            <td className="py-3 pr-4 font-mono text-pink-300 whitespace-nowrap">
                              {p.couponCode ? `${p.couponCode} (-৳${p.discountAmount || 0})` : '—'}
                            </td>
                            <td className="py-3 pr-4 text-slate-200 whitespace-nowrap">
                              {p.method}
                            </td>
                            <td className="py-3 pr-4 font-mono text-indigo-300 whitespace-nowrap">
                              {p.trxId}
                            </td>
                            <td className="py-3 pr-4 font-mono font-semibold text-white text-right whitespace-nowrap tabular-nums">
                              ৳{p.amount}
                            </td>
                            <td className="py-3 text-right whitespace-nowrap font-semibold">
                              {p.status === 'approved' ? (
                                <span className="text-emerald-400">Approved</span>
                              ) : (
                                <span className="text-rose-400">Rejected</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* TAB 3: USERS & MULTI-ADMIN ROLE CONTROL */}
            {activeTab === 'users' && (
              <section className="glass-surface rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      Users &amp; Admin Role Control
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      যেকোনো রেজিস্টার্ড ইউজারকে Admin বানাতে বা Admin রোল রিমুভ করতে এবং ম্যানুয়ালি সাবস্ক্রিপশন কন্ট্রোল করতে পারবেন।
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search name or email..."
                        className="rounded-lg glass-input pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 w-56"
                      />
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#09051d]/80 border border-white/10">
                      {(['all', 'active', 'inactive', 'admins'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setUserFilter(f)}
                          className={`px-2.5 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
                            userFilter === f
                              ? 'bg-[#ff1a75] text-white font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredUsers.length === 0 ? (
                  <div className="py-12 text-center border border-dashed border-white/10 rounded-xl text-sm text-slate-400">
                    কোনো ইউজার পাওয়া যায়নি।
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-slate-400">
                          <th className="py-2.5 pr-4 font-medium">User</th>
                          <th className="py-2.5 pr-4 font-medium">Role</th>
                          <th className="py-2.5 pr-4 font-medium">Subscription</th>
                          <th className="py-2.5 pr-4 font-medium">Remaining</th>
                          <th className="py-2.5 font-medium text-right">Admin &amp; Plan Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {filteredUsers.map((u) => {
                          const active = isSubscriptionActive(u, now);
                          const isExpired =
                            u.subscriptionStatus === 'active' && u.expiresAt > 0 && u.expiresAt <= now;
                          const isRoot = isRootAdminEmail(u.email);
                          const userIsAdmin = isRoot || u.role === 'admin';
                          const isSelf = u.uid === user.uid;

                          return (
                            <tr key={u.uid} className="hover:bg-white/[0.02]">
                              <td className="py-3.5 pr-4">
                                <div className="font-semibold text-white">{u.name}</div>
                                <div className="text-slate-400">{u.email}</div>
                              </td>
                              <td className="py-3.5 pr-4 whitespace-nowrap font-semibold">
                                {isRoot ? (
                                  <span className="inline-flex items-center gap-1.5 text-[#ff4d94]">
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    <span>Root Admin</span>
                                  </span>
                                ) : userIsAdmin ? (
                                  <span className="inline-flex items-center gap-1.5 text-indigo-300">
                                    <Shield className="w-3.5 h-3.5" />
                                    <span>Admin</span>
                                  </span>
                                ) : (
                                  <span className="text-slate-400">User</span>
                                )}
                              </td>
                              <td className="py-3.5 pr-4 whitespace-nowrap font-semibold">
                                {active ? (
                                  <span className="text-emerald-400">Active ({u.planMonths || 1}m)</span>
                                ) : isExpired ? (
                                  <span className="text-amber-400">Expired</span>
                                ) : (
                                  <span className="text-slate-400">Inactive</span>
                                )}
                              </td>
                              <td className="py-3.5 pr-4 font-mono text-slate-200 whitespace-nowrap tabular-nums">
                                {active ? formatRemainingDays(u.expiresAt, now) : '—'}
                              </td>
                              <td className="py-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {/* Role Promote / Demote Control */}
                                  {!isRoot && !isSelf && (
                                    confirmRoleUid === u.uid ? (
                                      <div className="inline-flex items-center gap-1 mr-1">
                                        <button
                                          type="button"
                                          disabled={busyId === `${u.uid}-role`}
                                          onClick={() =>
                                            handleToggleUserAdminRole(u, userIsAdmin ? 'user' : 'admin')
                                          }
                                          className="px-2.5 py-1.5 rounded-lg bg-[#ff1a75] hover:bg-[#ff3385] text-white font-semibold text-[11px] cursor-pointer"
                                        >
                                          {userIsAdmin ? 'Confirm Remove' : 'Confirm Admin'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmRoleUid(null)}
                                          className="px-2 py-1.5 rounded-lg bg-white/10 text-slate-300 text-[11px] cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmRoleUid(u.uid)}
                                        className={`px-2.5 py-1.5 rounded-lg border font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer mr-1 ${
                                          userIsAdmin
                                            ? 'bg-amber-500/12 hover:bg-amber-500/22 border-amber-500/35 text-amber-300'
                                            : 'bg-indigo-500/15 hover:bg-indigo-500/28 border-indigo-400/35 text-indigo-200'
                                        }`}
                                      >
                                        {userIsAdmin ? (
                                          <>
                                            <ShieldOff className="w-3 h-3" />
                                            <span>Remove Admin</span>
                                          </>
                                        ) : (
                                          <>
                                            <ShieldCheck className="w-3 h-3" />
                                            <span>Make Admin</span>
                                          </>
                                        )}
                                      </button>
                                    )
                                  )}

                                  {[1, 2, 3].map((m) => (
                                    <button
                                      key={m}
                                      type="button"
                                      disabled={busyId === `${u.uid}-${m}`}
                                      onClick={() => handleManualExtend(u, m)}
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-semibold text-[11px] disabled:opacity-50 cursor-pointer"
                                    >
                                      +{m}M
                                    </button>
                                  ))}

                                  {confirmRevokeUid === u.uid ? (
                                    <div className="inline-flex items-center gap-1 ml-1">
                                      <button
                                        type="button"
                                        disabled={busyId === `${u.uid}-revoke`}
                                        onClick={() => handleRevokeUser(u)}
                                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[11px] cursor-pointer"
                                      >
                                        Confirm
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmRevokeUid(null)}
                                        className="px-2 py-1.5 rounded-lg bg-white/10 text-slate-300 text-[11px] cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={!active && u.subscriptionStatus === 'none'}
                                      onClick={() => setConfirmRevokeUid(u.uid)}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-semibold text-[11px] disabled:opacity-35 cursor-pointer ml-1"
                                    >
                                      Revoke
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* TAB 4: COUPON CODES MANAGEMENT */}
            {activeTab === 'coupons' && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Create Coupon Form */}
                <form
                  onSubmit={handleCreateCoupon}
                  className="lg:col-span-5 glass-surface rounded-2xl p-6 space-y-4"
                >
                  <div>
                    <h2 className="text-lg font-bold text-white">Create Coupon Code</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      নতুন ডিসকাউন্ট কুপন তৈরি করুন — ইউজাররা চেকআউটে কোড বসালেই দাম কমে যাবে।
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-slate-300">
                        Coupon Code
                      </label>
                      <button
                        type="button"
                        onClick={handleGenerateRandomCode}
                        className="text-[11px] font-semibold text-[#ff4d94] hover:text-pink-300 cursor-pointer"
                      >
                        Auto Generate
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      value={couponCodeInput}
                      onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                      placeholder="e.g. EID30 or KLORIX50"
                      className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono uppercase text-white placeholder:text-slate-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Discount Type
                      </label>
                      <select
                        value={couponDiscountType}
                        onChange={(e) => setCouponDiscountType(e.target.value as CouponDiscountType)}
                        className="w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white"
                      >
                        <option value="percent" className="bg-[#0e0826]">
                          Percentage (%)
                        </option>
                        <option value="fixed" className="bg-[#0e0826]">
                          Fixed Amount (৳)
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        {couponDiscountType === 'percent' ? 'Discount (%)' : 'Discount (৳)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={couponDiscountType === 'percent' ? 100 : undefined}
                        required
                        value={couponDiscountValue}
                        onChange={(e) => setCouponDiscountValue(e.target.value)}
                        className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono text-white"
                      />
                    </div>
                  </div>

                  {/* Applicable Plans Selector */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-300">
                        Applicable Plans
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={couponAllPlans}
                          onChange={(e) => setCouponAllPlans(e.target.checked)}
                          className="accent-[#ff1a75] w-3.5 h-3.5"
                        />
                        <span>All Plans (সব প্ল্যান)</span>
                      </label>
                    </div>

                    {!couponAllPlans && (
                      <div className="grid grid-cols-3 gap-2">
                        {PLAN_MONTH_OPTIONS.map((m) => {
                          const checked = couponSelectedPlans.includes(m);
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() => handleTogglePlanChip(m)}
                              className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                checked
                                  ? 'bg-[#ff1a75]/20 border-[#ff1a75] text-white'
                                  : 'bg-[#09051d]/70 border-white/10 text-slate-400 hover:text-white'
                              }`}
                            >
                              {m} মাস
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Max Uses (0 = Unlimited)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={couponMaxUses}
                        onChange={(e) => setCouponMaxUses(e.target.value)}
                        className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Expiry Date (Optional)
                      </label>
                      <input
                        type="date"
                        value={couponExpiryDate}
                        onChange={(e) => setCouponExpiryDate(e.target.value)}
                        className="w-full rounded-xl glass-input px-3 py-2.5 text-xs font-mono text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Internal Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={couponNote}
                      onChange={(e) => setCouponNote(e.target.value)}
                      placeholder="e.g. Eid Campaign / VIP Creator Offer"
                      className="w-full rounded-xl glass-input px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingCoupon}
                    className="w-full py-3 px-4 rounded-xl btn-tech-primary font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {savingCoupon ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>Save Coupon Code</span>
                  </button>
                </form>

                {/* Live Coupon List */}
                <div className="lg:col-span-7 glass-surface rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-white">Active &amp; Saved Coupons</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        মোট {coupons.length}টি কুপন · কপি, পজ বা ডিলিট করুন যেকোনো সময়।
                      </p>
                    </div>
                  </div>

                  {coupons.length === 0 ? (
                    <div className="py-14 text-center border border-dashed border-white/10 rounded-xl text-sm text-slate-400">
                      এখনও কোনো কুপন কোড তৈরি করা হয়নি। বাম পাশের ফর্ম থেকে প্রথম কুপনটি তৈরি করুন।
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-white/10 text-slate-400">
                            <th className="py-2.5 pr-3 font-medium">Code</th>
                            <th className="py-2.5 pr-3 font-medium">Discount</th>
                            <th className="py-2.5 pr-3 font-medium">Plans</th>
                            <th className="py-2.5 pr-3 font-medium">Usage</th>
                            <th className="py-2.5 pr-3 font-medium">Status</th>
                            <th className="py-2.5 font-medium text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {coupons.map((c) => {
                            const isExpired = Boolean(c.expiresAt && c.expiresAt <= now);
                            const isMaxed = c.maxUses > 0 && c.usedCount >= c.maxUses;
                            const statusLabel = !c.active
                              ? 'Paused'
                              : isExpired
                                ? 'Expired'
                                : isMaxed
                                  ? 'Limit Reached'
                                  : 'Active';
                            const statusColor = !c.active
                              ? 'text-slate-400'
                              : isExpired || isMaxed
                                ? 'text-amber-400'
                                : 'text-emerald-400';

                            return (
                              <tr key={c.id} className="hover:bg-white/[0.02]">
                                <td className="py-3.5 pr-3 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(c.code, 'Coupon Code')}
                                    className="inline-flex items-center gap-1.5 font-mono font-bold text-white hover:text-[#ff4d94] cursor-pointer"
                                  >
                                    <span>{c.code}</span>
                                    <Copy className="w-3 h-3 text-slate-400" />
                                  </button>
                                  {c.note && (
                                    <div className="text-[11px] text-slate-400 mt-0.5 max-w-[160px] truncate">
                                      {c.note}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3.5 pr-3 font-mono font-bold text-emerald-400 whitespace-nowrap tabular-nums">
                                  {c.discountType === 'percent'
                                    ? `${c.discountValue}% OFF`
                                    : `৳${c.discountValue} OFF`}
                                </td>
                                <td className="py-3.5 pr-3 text-slate-300 whitespace-nowrap">
                                  {c.applicablePlans.length === 0
                                    ? 'All Plans'
                                    : c.applicablePlans.map((m) => `${m}M`).join(', ')}
                                </td>
                                <td className="py-3.5 pr-3 font-mono text-slate-200 whitespace-nowrap tabular-nums">
                                  {c.usedCount} / {c.maxUses > 0 ? c.maxUses : '∞'}
                                </td>
                                <td className={`py-3.5 pr-3 whitespace-nowrap font-semibold ${statusColor}`}>
                                  {statusLabel}
                                </td>
                                <td className="py-3.5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={busyId === `coupon-toggle-${c.id}`}
                                      onClick={() => handleToggleCouponActive(c)}
                                      className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Power className="w-3 h-3" />
                                      <span>{c.active ? 'Pause' : 'Enable'}</span>
                                    </button>

                                    {confirmDeleteCouponId === c.id ? (
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          disabled={busyId === `coupon-del-${c.id}`}
                                          onClick={() => handleDeleteCoupon(c)}
                                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[11px] cursor-pointer"
                                        >
                                          Delete
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteCouponId(null)}
                                          className="px-2 py-1.5 rounded-lg bg-white/10 text-slate-300 text-[11px] cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteCouponId(c.id)}
                                        aria-label={`Delete coupon ${c.code}`}
                                        className="p-1.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* TAB 5: PRICE & PAYMENT SETTINGS */}
            {activeTab === 'settings' && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleSaveSettings}
                  className="lg:col-span-7 glass-surface rounded-2xl p-6 space-y-5"
                >
                  <div>
                    <h2 className="text-lg font-bold text-white">Price &amp; Payment Settings</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Save করার সাথে সাথে Firestore (<span className="font-mono">settings/paymentConfig</span>) থেকে পুরো ওয়েবসাইটে নতুন দাম ও নাম্বার আপডেট হয়ে যাবে।
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        ১ মাসের বেস প্রাইস (৳)
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={baseMonthlyPrice}
                        onChange={(e) => setBaseMonthlyPrice(e.target.value)}
                        className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        প্রতি অতিরিক্ত মাসে ডিসকাউন্ট (৳)
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={extraMonthDiscount}
                        onChange={(e) => setExtraMonthDiscount(e.target.value)}
                        className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        bKash পার্সোনাল নাম্বার
                      </label>
                      <input
                        type="text"
                        required
                        value={bkashNumber}
                        onChange={(e) => setBkashNumber(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Nagad পার্সোনাল নাম্বার
                      </label>
                      <input
                        type="text"
                        required
                        value={nagadNumber}
                        onChange={(e) => setNagadNumber(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      পেমেন্টের নির্দেশনা লেখা (Payment Note)
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-6 py-3 rounded-xl btn-tech-primary font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {savingSettings ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>Save Live Settings</span>
                  </button>
                </form>

                {/* Live Pricing Formula Preview */}
                <div className="lg:col-span-5 glass-surface rounded-2xl p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-white">Live Price Preview</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      ফর্মুলা: <span className="font-mono">(months × base) - ((months - 1) × discount)</span>
                    </p>
                  </div>

                  <div className="divide-y divide-white/[0.07] text-xs">
                    {PLAN_MONTH_OPTIONS.map((m) => {
                      const calc = calculatePlanPrice(m, previewConfig);
                      return (
                        <div key={m} className="py-3 flex items-center justify-between gap-3">
                          <div>
                            <span className="font-semibold text-white">{calc.label}</span>
                            <span className="text-slate-400 ml-2">({m * 30} দিন)</span>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <span className="text-sm font-bold text-[#ff4d94]">৳{calc.finalPrice}</span>
                            {calc.discount > 0 && (
                              <span className="text-[11px] text-emerald-400 ml-2">
                                (৳{calc.discount} ছাড়)
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-start gap-2 text-xs text-slate-400">
                    <ShieldAlert className="w-4 h-4 text-[#ff4d94] shrink-0 mt-0.5" />
                    <span>
                      নতুন প্রাইসিং, কুপন ও অ্যাডমিন রোল সবকিছু রিয়েল-টাইমে Firestore থেকে সিঙ্ক হয়।
                    </span>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
