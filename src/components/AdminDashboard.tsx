import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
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
  Save,
  Search,
  Settings,
  ShieldAlert,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL, db } from '../lib/firebase';
import {
  PLAN_MONTH_OPTIONS,
  calculatePlanPrice,
  formatDateTime,
  formatRemainingDays,
  isSubscriptionActive,
  type PaymentConfig,
  type PaymentRecord,
  type UserProfile,
} from '../types/klorix';
import { BrandLogo } from './BrandLogo';
import { SubscriberDashboard } from './SubscriberDashboard';

type AdminTab = 'pending' | 'history' | 'users' | 'settings' | 'studio';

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
  const [loadingData, setLoadingData] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters & Search
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'approved' | 'rejected'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [confirmRevokeUid, setConfirmRevokeUid] = useState<string | null>(null);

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

  // Real-time listeners for users & payments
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

    return () => {
      unsubUsers();
      unsubPayments();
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
        p.method.toLowerCase().includes(q)
      );
    });
  }, [payments, historySearch, historyFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const active = isSubscriptionActive(u, now);
      if (userFilter === 'active' && !active) return false;
      if (userFilter === 'inactive' && active) return false;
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
    const approvedRevenue = payments
      .filter((p) => p.status === 'approved')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    return {
      totalUsers: users.length,
      activeSubscribers,
      pendingCount: pendingPayments.length,
      approvedRevenue,
    };
  }, [users, payments, pendingPayments.length, now]);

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
          role: existingData?.role || 'user',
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

  // Tab 5: Full-screen Studio Tool directly for Admin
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
    { id: 'users', label: 'All Users Control', count: users.length, icon: Users },
    { id: 'settings', label: 'Price & Payment Settings', icon: Settings },
    { id: 'studio', label: 'Vector Video Generator', icon: Film },
  ];

  return (
    <div className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 w-full glass-nav">
        <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo onClick={onBackHome} />
            <span aria-hidden="true" className="hidden sm:inline text-slate-600">/</span>
            <span className="hidden sm:inline text-xs font-semibold text-sky-400 whitespace-nowrap">
              Admin Control Panel
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className="px-3 sm:px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Vector Video Generator</span>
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

      <main className="flex-1 w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20 py-7 space-y-6">
        {/* Top Summary KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-surface rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>মোট ইউজার</span>
              <Users className="w-4 h-4 text-sky-400" />
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-mono text-white tabular-nums">
              {metrics.totalUsers}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Registered Accounts</div>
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
            <div className="mt-1 text-[11px] text-slate-400">Awaiting Approval</div>
          </div>

          <div className="glass-surface rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>মোট অনুমোদিত আয়</span>
              <Wallet className="w-4 h-4 text-sky-400" />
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
                    ? 'border-sky-400 text-white bg-white/[0.05]'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="font-mono text-[11px] text-sky-300 tabular-nums">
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
            <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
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
                      Approve করলে পেমেন্ট অনুমোদিত হবে এবং ইউজারের সাবস্ক্রিপশন অটোমেটিক চালু হয়ে যাবে।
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
                          className="rounded-xl bg-slate-950/70 border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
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
                              <div className="text-slate-400 mt-0.5">{p.method}</div>
                            </div>

                            <div>
                              <div className="text-slate-400">Sender & TrxID</div>
                              <div className="font-mono text-slate-200 mt-0.5 tabular-nums">
                                {p.senderNumber}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyText(p.trxId, 'TrxID')}
                                className="mt-0.5 inline-flex items-center gap-1 font-mono font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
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
                      সব Approved ও Rejected পেমেন্টের রেকর্ড।
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={historySearch}
                        onChange={(e) => setHistorySearch(e.target.value)}
                        placeholder="Search email, TrxID, phone..."
                        className="rounded-lg bg-slate-950/80 border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 w-56"
                      />
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950/80 border border-white/10">
                      {(['all', 'approved', 'rejected'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setHistoryFilter(status)}
                          className={`px-2.5 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
                            historyFilter === status
                              ? 'bg-sky-500 text-slate-950 font-semibold'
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
                          <th className="py-2.5 pr-4 font-medium">Method</th>
                          <th className="py-2.5 pr-4 font-medium">Sender</th>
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
                            <td className="py-3 pr-4 text-slate-200 whitespace-nowrap">
                              {p.method}
                            </td>
                            <td className="py-3 pr-4 font-mono text-slate-300 whitespace-nowrap tabular-nums">
                              {p.senderNumber}
                            </td>
                            <td className="py-3 pr-4 font-mono text-sky-300 whitespace-nowrap">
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

            {/* TAB 3: ALL USERS CONTROL */}
            {activeTab === 'users' && (
              <section className="glass-surface rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-white">All Users Control (সব ইউজার কন্ট্রোল)</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      যেকোনো ইউজারকে ম্যানুয়ালি +১/+২/+৩ মাস Activate অথবা Deactivate / Revoke করুন।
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
                        className="rounded-lg bg-slate-950/80 border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 w-56"
                      />
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950/80 border border-white/10">
                      {(['all', 'active', 'inactive'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setUserFilter(f)}
                          className={`px-2.5 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
                            userFilter === f
                              ? 'bg-sky-500 text-slate-950 font-semibold'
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
                          <th className="py-2.5 pr-4 font-medium">Status</th>
                          <th className="py-2.5 pr-4 font-medium">Remaining</th>
                          <th className="py-2.5 pr-4 font-medium">Joined</th>
                          <th className="py-2.5 font-medium text-right">Manual Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {filteredUsers.map((u) => {
                          const active = isSubscriptionActive(u, now);
                          const isExpired =
                            u.subscriptionStatus === 'active' && u.expiresAt > 0 && u.expiresAt <= now;

                          return (
                            <tr key={u.uid} className="hover:bg-white/[0.02]">
                              <td className="py-3.5 pr-4">
                                <div className="font-semibold text-white">{u.name}</div>
                                <div className="text-slate-400">{u.email}</div>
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
                              <td className="py-3.5 pr-4 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                                {formatDateTime(u.createdAt)}
                              </td>
                              <td className="py-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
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

            {/* TAB 4: PRICE & PAYMENT SETTINGS */}
            {activeTab === 'settings' && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleSaveSettings}
                  className="lg:col-span-7 glass-surface rounded-2xl p-6 space-y-5"
                >
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      Price & Payment Settings
                    </h2>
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
                        className="w-full rounded-xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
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
                        className="w-full rounded-xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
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
                        className="w-full rounded-xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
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
                        className="w-full rounded-xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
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
                      className="w-full rounded-xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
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
                            <span className="text-sm font-bold text-sky-300">৳{calc.finalPrice}</span>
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
                    <ShieldAlert className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <span>
                      সেভ করার সাথে সাথে হোমপেজের Live Pricing এবং ইউজার চেকআউট পেজে নতুন দাম ও নাম্বার রিয়েল-টাইমে আপডেট হবে।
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
