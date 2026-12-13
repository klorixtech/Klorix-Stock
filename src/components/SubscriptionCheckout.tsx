import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { addDoc, collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  LogOut,
  Send,
  Tag,
  X,
  XCircle,
} from 'lucide-react';
import { db, fetchCouponByCode } from '../lib/firebase';
import {
  PLAN_MONTH_OPTIONS,
  calculatePlanPrice,
  evaluateCoupon,
  formatDateTime,
  normalizeCouponCode,
  type CouponCode,
  type PaymentConfig,
  type PaymentMethod,
  type PaymentRecord,
  type UserProfile,
} from '../types/klorix';
import { BrandLogo } from './BrandLogo';
import { TechCircuitBackdrop } from './TechCircuitBackdrop';

interface SubscriptionCheckoutProps {
  user: User;
  userProfile: UserProfile | null;
  paymentConfig: PaymentConfig;
  initialMonths?: number | null;
  onLogout: () => void;
  onBackHome: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function SubscriptionCheckout({
  user,
  userProfile,
  paymentConfig,
  initialMonths,
  onLogout,
  onBackHome,
  onToast,
}: SubscriptionCheckoutProps) {
  const [selectedMonths, setSelectedMonths] = useState<number>(
    initialMonths && PLAN_MONTH_OPTIONS.includes(initialMonths as (typeof PLAN_MONTH_OPTIONS)[number])
      ? initialMonths
      : 1
  );
  const [method, setMethod] = useState<PaymentMethod>('bKash');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [userPayments, setUserPayments] = useState<PaymentRecord[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(true);

  // Coupon Code State
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    if (
      initialMonths &&
      PLAN_MONTH_OPTIONS.includes(initialMonths as (typeof PLAN_MONTH_OPTIONS)[number])
    ) {
      setSelectedMonths(initialMonths);
    }
  }, [initialMonths]);

  // Real-time query of current user's payment submissions (sorted client-side to avoid composite index requirement)
  useEffect(() => {
    const q = query(collection(db, 'payments'), where('userId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: PaymentRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || user.uid),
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
        setUserPayments(list);
        setLoadingPayments(false);
      },
      (err) => {
        console.error('Payments listener error:', err);
        setLoadingPayments(false);
      }
    );
    return () => unsub();
  }, [user.uid]);

  const plans = useMemo(
    () => PLAN_MONTH_OPTIONS.map((m) => calculatePlanPrice(m, paymentConfig)),
    [paymentConfig]
  );

  const activePlan = useMemo(
    () => calculatePlanPrice(selectedMonths, paymentConfig),
    [selectedMonths, paymentConfig]
  );

  // Live evaluation of currently applied coupon whenever plan changes
  const couponEval = useMemo(() => {
    if (!appliedCoupon) {
      return {
        valid: false,
        discountAmount: 0,
        finalPrice: activePlan.finalPrice,
      };
    }
    return evaluateCoupon(appliedCoupon, activePlan.months, activePlan.finalPrice);
  }, [appliedCoupon, activePlan.months, activePlan.finalPrice]);

  const effectivePayable = couponEval.valid ? couponEval.finalPrice : activePlan.finalPrice;
  const effectiveCouponDiscount = couponEval.valid ? couponEval.discountAmount : 0;

  const pendingPayment = useMemo(
    () => userPayments.find((p) => p.status === 'pending') || null,
    [userPayments]
  );

  const latestPayment = userPayments[0] || null;
  const activeNumber =
    method === 'bKash' ? paymentConfig.bkashNumber : paymentConfig.nagadNumber;

  async function handleApplyCoupon() {
    setCouponError(null);
    const cleaned = normalizeCouponCode(couponInput);
    if (cleaned.length < 2) {
      setCouponError('একটি সঠিক কুপন কোড লিখুন।');
      return;
    }

    setCouponLoading(true);
    try {
      const found = await fetchCouponByCode(cleaned);
      if (!found) {
        setAppliedCoupon(null);
        setCouponError('কুপন কোডটি সঠিক নয় বা পাওয়া যায়নি।');
        return;
      }

      const check = evaluateCoupon(found, activePlan.months, activePlan.finalPrice);
      if (!check.valid) {
        setAppliedCoupon(null);
        setCouponError(check.reason || 'এই কুপন কোডটি ব্যবহার করা যাচ্ছে না।');
        return;
      }

      setAppliedCoupon(found);
      setCouponInput(found.code);
      onToast(`কুপন "${found.code}" অ্যাপ্লাই হয়েছে! ৳${check.discountAmount} ডিসকাউন্ট পেয়েছেন।`, 'success');
    } catch (err) {
      console.error('Coupon lookup error:', err);
      const code = (err as { code?: string })?.code || '';
      if (code === 'permission-denied') {
        setCouponError(
          'Firestore Rules আপডেট না থাকায় কুপন চেক ব্লক হয়েছে। Firebase Console-এ নতুন firestore.rules Publish করুন।'
        );
      } else {
        setCouponError('কুপন যাচাই করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      }
    } finally {
      setCouponLoading(false);
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
  }

  async function handleCopyNumber() {
    try {
      await navigator.clipboard.writeText(activeNumber);
      setCopied(true);
      onToast(`${method} নাম্বার কপি হয়েছে: ${activeNumber}`, 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('কপি করতে সমস্যা হয়েছে, ম্যানুয়ালি কপি করুন।', 'error');
    }
  }

  async function handleSubmitPayment(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const cleanedSender = senderNumber.replace(/\s+/g, '').trim();
    const cleanedTrx = trxId.trim().toUpperCase();

    if (cleanedSender.length < 10 || !/^[0-9+]+$/.test(cleanedSender)) {
      setFormError('সঠিক সেন্ডার মোবাইল নাম্বার লিখুন (যেমন: 017XXXXXXXX)।');
      return;
    }

    if (cleanedTrx.length < 5) {
      setFormError('সঠিক Transaction ID (TrxID) লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        userId: user.uid,
        userName:
          userProfile?.name ||
          user.displayName ||
          user.email?.split('@')[0] ||
          'Contributor',
        userEmail: user.email || '',
        months: activePlan.months,
        amount: effectivePayable,
        originalAmount: activePlan.finalPrice,
        discountAmount: effectiveCouponDiscount,
        method,
        senderNumber: cleanedSender,
        trxId: cleanedTrx,
        status: 'pending',
        submittedAt: Date.now(),
      };

      if (appliedCoupon && couponEval.valid) {
        payload.couponCode = appliedCoupon.code;
      }

      await addDoc(collection(db, 'payments'), payload);

      setSenderNumber('');
      setTrxId('');
      setAppliedCoupon(null);
      setCouponInput('');
      onToast('আপনার পেমেন্ট সাবমিট হয়েছে! অ্যাডমিন অ্যাপ্রুভ করলে সাথে সাথে চালু হবে।', 'success');
    } catch (err) {
      console.error('Payment submission error:', err);
      const code = (err as { code?: string })?.code || '';
      const msg =
        code === 'permission-denied'
          ? 'Firestore Permission Denied — অনুগ্রহ করে Firebase Console → Firestore Database → Rules-এ প্রজেক্টের নতুন firestore.rules পেস্ট করে Publish করুন।'
          : (err as { message?: string })?.message || 'পেমেন্ট সাবমিট করতে সমস্যা হয়েছে।';
      setFormError(msg);
      onToast('পেমেন্ট সাবমিট ব্যর্থ হয়েছে।', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  const wasExpired =
    userProfile &&
    userProfile.subscriptionStatus === 'active' &&
    userProfile.expiresAt > 0 &&
    userProfile.expiresAt <= Date.now();

  return (
    <div className="relative min-h-screen flex flex-col text-slate-100">
      <TechCircuitBackdrop variant="ambient" />

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 w-full glass-nav">
        <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 h-16 flex items-center justify-between gap-4">
          <BrandLogo onClick={onBackHome} />

          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="hidden sm:flex flex-col text-right min-w-0">
              <span className="text-xs font-semibold text-white truncate max-w-[200px]">
                {userProfile?.name || user.displayName || 'Contributor'}
              </span>
              <span className="text-[11px] text-slate-400 truncate max-w-[200px]">
                {user.email}
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 py-8 sm:py-10 space-y-8">
        {/* Status Header */}
        <div>
          <p className="text-xs font-semibold text-[#ff4d94] mb-1.5">
            {wasExpired ? 'Subscription Renewal' : 'Activate Creator Suite Access'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {wasExpired
              ? 'আপনার সাবস্ক্রিপশনের মেয়াদ শেষ হয়েছে — রিনিউ করুন'
              : 'Klorix Creator Suite সাবস্ক্রিপশন'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-300/85">
            পছন্দের প্ল্যান সিলেক্ট করুন, কুপন কোড থাকলে অ্যাপ্লাই করুন এবং bKash বা Nagad-এ Send Money করে নিচে TrxID সাবমিট করুন।
          </p>
        </div>

        {/* Loading Skeleton */}
        {loadingPayments ? (
          <div className="glass-surface rounded-2xl p-8 flex items-center justify-center gap-3 text-sm text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-[#ff4d94]" />
            <span>পেমেন্ট স্ট্যাটাস চেক করা হচ্ছে...</span>
          </div>
        ) : pendingPayment ? (
          /* PENDING PAYMENT STATUS CARD */
          <section className="glass-surface rounded-2xl p-7 sm:p-8 border border-amber-500/35">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-amber-400 text-sm font-semibold">
                  <Clock className="w-5 h-5 shrink-0" />
                  <span>পেমেন্ট পেন্ডিং আছে (অ্যাডমিন অ্যাপ্রুভ করলে চালু হবে)</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  আপনার পেমেন্ট রিকোয়েস্ট সফলভাবে জমা হয়েছে
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  অ্যাডমিন আপনার Transaction ID যাচাই করে Approve করার সাথে সাথেই এই পেজ থেকে
                  অটোমেটিক আপনার Klorix Creator Suite ড্যাশবোর্ড চালু হয়ে যাবে — পেজ রিফ্রেশ করারও প্রয়োজন নেই।
                </p>
              </div>
              <div className="shrink-0 text-left md:text-right">
                <div className="text-xs text-slate-400">Submitted Amount</div>
                <div className="text-3xl font-extrabold font-mono text-amber-300 tabular-nums mt-0.5">
                  ৳{pendingPayment.amount}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {pendingPayment.months} মাস · {pendingPayment.method}
                  {pendingPayment.couponCode ? ` · Coupon: ${pendingPayment.couponCode}` : ''}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-400">Payment Method</div>
                <div className="font-semibold text-white mt-0.5">{pendingPayment.method}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Sender Number</div>
                <div className="font-mono text-white mt-0.5 tabular-nums">
                  {pendingPayment.senderNumber}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Transaction ID (TrxID)</div>
                <div className="font-mono font-bold text-indigo-300 mt-0.5">
                  {pendingPayment.trxId}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Submitted At</div>
                <div className="font-mono text-slate-300 mt-0.5 text-xs tabular-nums">
                  {formatDateTime(pendingPayment.submittedAt)}
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ACTIVE CHECKOUT FLOW */
          <>
            {/* Rejected Notice if last submission was rejected */}
            {latestPayment && latestPayment.status === 'rejected' && (
              <div className="rounded-xl bg-rose-500/12 border border-rose-500/35 p-4 flex items-start gap-3 text-sm text-rose-200">
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">
                    পূর্বের পেমেন্ট রিকোয়েস্টটি (TrxID: <span className="font-mono">{latestPayment.trxId}</span>) রিজেক্ট করা হয়েছে।
                  </div>
                  <p className="text-xs text-rose-200/80 mt-1">
                    ভুল Transaction ID বা নাম্বার হয়ে থাকলে সঠিক তথ্য দিয়ে নিচে আবার সাবমিট করুন।
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Plan, Coupon & Payment Method Selection */}
              <div className="lg:col-span-7 space-y-6">
                {/* Step 1: Select Plan */}
                <section className="glass-surface rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h2 className="text-base font-bold text-white">
                      1. সাবস্ক্রিপশন প্ল্যান সিলেক্ট করুন
                    </h2>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      Base ৳{paymentConfig.baseMonthlyPrice}/mo · -৳{paymentConfig.extraMonthDiscount}/extra mo
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {plans.map((plan) => {
                      const active = selectedMonths === plan.months;
                      return (
                        <button
                          key={plan.months}
                          type="button"
                          onClick={() => setSelectedMonths(plan.months)}
                          className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#ff1a75]/14 border-[#ff1a75] text-white'
                              : 'bg-[#09051d]/65 border-white/10 text-slate-300 hover:border-indigo-400/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-white">{plan.label}</span>
                            {active && <Check className="w-4 h-4 text-[#ff4d94] shrink-0" />}
                          </div>
                          <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-xl font-extrabold font-mono text-white tabular-nums">
                              ৳{plan.finalPrice}
                            </span>
                            {plan.discount > 0 && (
                              <span className="text-xs text-slate-500 line-through font-mono tabular-nums">
                                ৳{plan.regularPrice}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[11px] font-mono tabular-nums">
                            {plan.discount > 0 ? (
                              <span className="text-emerald-400">৳{plan.discount} ছাড়</span>
                            ) : (
                              <span className="text-slate-400">30 Days · All Tools</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Step 2: Coupon Code Redemption */}
                <section className="glass-surface rounded-2xl p-6 space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-base font-bold text-white inline-flex items-center gap-2">
                      <Tag className="w-4 h-4 text-[#ff4d94]" />
                      <span>2. কুপন কোড ব্যবহার করুন (ঐচ্ছিক)</span>
                    </h2>
                    <span className="text-xs text-slate-400">সব সার্ভিস ও প্ল্যানে প্রযোজ্য</span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      placeholder="কুপন কোড লিখুন (যেমন: KLORIX20)"
                      className="flex-1 rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono uppercase text-white placeholder:text-slate-500"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={couponLoading || !couponInput.trim()}
                        onClick={handleApplyCoupon}
                        className="px-5 py-2.5 rounded-xl btn-tech-primary font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        {couponLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Apply Coupon</span>
                      </button>
                      {appliedCoupon && (
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          aria-label="Remove coupon"
                          className="p-2.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {couponError && (
                    <div className="text-xs text-rose-300 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>{couponError}</span>
                    </div>
                  )}

                  {appliedCoupon && couponEval.valid && (
                    <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="text-emerald-200">
                        <strong className="font-mono text-emerald-300">{appliedCoupon.code}</strong>{' '}
                        অ্যাপ্লাই হয়েছে (
                        {appliedCoupon.discountType === 'percent'
                          ? `${appliedCoupon.discountValue}% ছাড়`
                          : `৳${appliedCoupon.discountValue} ছাড়`}
                        )
                      </div>
                      <span className="font-mono font-bold text-emerald-300 tabular-nums">
                        -৳{couponEval.discountAmount}
                      </span>
                    </div>
                  )}

                  {appliedCoupon && !couponEval.valid && (
                    <div className="rounded-xl bg-amber-500/12 border border-amber-500/35 px-3.5 py-2.5 text-xs text-amber-200">
                      {couponEval.reason || 'এই প্ল্যানের জন্য কুপনটি প্রযোজ্য নয়।'}
                    </div>
                  )}
                </section>

                {/* Step 3: Select Payment Method */}
                <section className="glass-surface rounded-2xl p-6">
                  <h2 className="text-base font-bold text-white mb-4">
                    3. পেমেন্ট মেথড সিলেক্ট করুন
                  </h2>

                  <div className="grid grid-cols-2 gap-3.5">
                    <button
                      type="button"
                      onClick={() => setMethod('bKash')}
                      className={`rounded-xl p-4 border text-left transition-colors cursor-pointer ${
                        method === 'bKash'
                          ? 'bg-[#E2136E]/20 border-[#E2136E] text-white'
                          : 'bg-[#09051d]/65 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-bold text-white">bKash</span>
                        <span className="text-[11px] font-mono text-[#f472b6]">Personal</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">Personal Send Money</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMethod('Nagad')}
                      className={`rounded-xl p-4 border text-left transition-colors cursor-pointer ${
                        method === 'Nagad'
                          ? 'bg-[#F6921E]/20 border-[#F6921E] text-white'
                          : 'bg-[#09051d]/65 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-bold text-white">Nagad</span>
                        <span className="text-[11px] font-mono text-amber-400">Personal</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">Personal Send Money</p>
                    </button>
                  </div>
                </section>
              </div>

              {/* Right Column: Send Money Instructions & Form */}
              <div className="lg:col-span-5">
                <section className="glass-surface-strong rounded-2xl p-6 space-y-5">
                  <div className="border-b border-white/10 pb-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-slate-400">Selected Plan</div>
                        <div className="text-base font-bold text-white mt-0.5">
                          {activePlan.label} ({activePlan.months * 30} দিন)
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-400">Payable Total</div>
                        <div className="flex items-baseline justify-end gap-2">
                          {effectiveCouponDiscount > 0 && (
                            <span className="text-sm font-mono text-slate-500 line-through tabular-nums">
                              ৳{activePlan.finalPrice}
                            </span>
                          )}
                          <span className="text-2xl font-extrabold font-mono text-[#ff4d94] tabular-nums">
                            ৳{effectivePayable}
                          </span>
                        </div>
                      </div>
                    </div>

                    {effectiveCouponDiscount > 0 && appliedCoupon && (
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-white/[0.06]">
                        <span className="text-emerald-300">
                          Coupon Discount (<span className="font-mono">{appliedCoupon.code}</span>)
                        </span>
                        <span className="font-mono font-bold text-emerald-400 tabular-nums">
                          -৳{effectiveCouponDiscount}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Send Money Callout */}
                  <div className="rounded-xl bg-[#09051d]/85 border border-white/10 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-extrabold tracking-tight ${
                          method === 'bKash' ? 'text-[#f472b6]' : 'text-amber-400'
                        }`}
                      >
                        Send Money (সেন্ড মানি) — {method}
                      </span>
                      <CreditCard className="w-4 h-4 text-slate-400" />
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.04] border border-white/10 px-3.5 py-2.5">
                      <span className="text-lg sm:text-xl font-mono font-bold text-white tracking-wider tabular-nums">
                        {activeNumber}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyNumber}
                        className="px-3 py-1.5 rounded-lg btn-tech-primary text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copied ? (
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

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {paymentConfig.paymentNote}
                    </p>
                  </div>

                  {formError && (
                    <div className="rounded-xl bg-rose-500/12 border border-rose-500/35 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-200">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Submission Form */}
                  <form onSubmit={handleSubmitPayment} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        আপনার {method} সেন্ডার নাম্বার (Sender Number)
                      </label>
                      <input
                        type="tel"
                        required
                        value={senderNumber}
                        onChange={(e) => setSenderNumber(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Transaction ID (TrxID)
                      </label>
                      <input
                        type="text"
                        required
                        value={trxId}
                        onChange={(e) => setTrxId(e.target.value)}
                        placeholder="e.g. BKA8X92K4M"
                        className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm font-mono uppercase text-white placeholder:text-slate-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 px-4 rounded-xl btn-tech-primary font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>Submit Payment (৳{effectivePayable})</span>
                    </button>
                  </form>
                </section>
              </div>
            </div>
          </>
        )}

        {/* User's Previous Payments History */}
        {userPayments.length > 0 && (
          <section className="glass-surface rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white mb-4">আপনার পেমেন্ট হিস্ট্রি</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Date</th>
                    <th className="py-2.5 pr-4 font-medium">Plan</th>
                    <th className="py-2.5 pr-4 font-medium">Coupon</th>
                    <th className="py-2.5 pr-4 font-medium">Method</th>
                    <th className="py-2.5 pr-4 font-medium">Sender</th>
                    <th className="py-2.5 pr-4 font-medium">TrxID</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                    <th className="py-2.5 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {userPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                        {formatDateTime(p.submittedAt)}
                      </td>
                      <td className="py-3 pr-4 text-slate-200 whitespace-nowrap">
                        {p.months} মাস
                      </td>
                      <td className="py-3 pr-4 font-mono text-emerald-300 whitespace-nowrap">
                        {p.couponCode ? `${p.couponCode} (-৳${p.discountAmount || 0})` : '—'}
                      </td>
                      <td className="py-3 pr-4 text-slate-200 whitespace-nowrap">{p.method}</td>
                      <td className="py-3 pr-4 font-mono text-slate-300 whitespace-nowrap tabular-nums">
                        {p.senderNumber}
                      </td>
                      <td className="py-3 pr-4 font-mono text-indigo-300 whitespace-nowrap">
                        {p.trxId}
                      </td>
                      <td className="py-3 pr-4 font-mono font-semibold text-white text-right whitespace-nowrap tabular-nums">
                        ৳{p.amount}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap font-semibold">
                        {p.status === 'approved' && (
                          <span className="text-emerald-400">Approved</span>
                        )}
                        {p.status === 'pending' && (
                          <span className="text-amber-400">Pending</span>
                        )}
                        {p.status === 'rejected' && (
                          <span className="text-rose-400">Rejected</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
