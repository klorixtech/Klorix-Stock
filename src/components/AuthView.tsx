import { useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  ensureUserDocument,
  formatAuthError,
  googleProvider,
  isAdminEmail,
} from '../lib/firebase';
import { BrandLogo } from './BrandLogo';

interface AuthViewProps {
  mode: 'login' | 'register' | 'admin-login';
  selectedPlanMonths?: number | null;
  onChangeMode: (next: 'login' | 'register' | 'admin-login') => void;
  onBackHome: () => void;
  onAuthSuccess: (isAdmin: boolean) => void;
}

export function AuthView({
  mode,
  selectedPlanMonths,
  onChangeMode,
  onBackHome,
  onAuthSuccess,
}: AuthViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdminMode = mode === 'admin-login';
  const isRegister = mode === 'register';

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('ইমেইল এবং পাসওয়ার্ড দিন।');
      return;
    }

    if (isRegister && name.trim().length < 2) {
      setError('আপনার পুরো নাম লিখুন।');
      return;
    }

    if (isRegister && password.length < 6) {
      setError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }

    setLoading(true);
    try {
      if (isAdminMode) {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        if (!isAdminEmail(cred.user.email)) {
          await signOut(auth);
          setError('Access Denied: Admin Only');
          return;
        }
        await ensureUserDocument(cred.user);
        onAuthSuccess(true);
        return;
      }

      if (isRegister) {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: name.trim() });
        await ensureUserDocument(cred.user, name.trim());
        onAuthSuccess(isAdminEmail(cred.user.email));
      } else {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        await ensureUserDocument(cred.user);
        onAuthSuccess(isAdminEmail(cred.user.email));
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (isAdminMode) {
        if (!isAdminEmail(cred.user.email)) {
          await signOut(auth);
          setError('Access Denied: Admin Only');
          return;
        }
        await ensureUserDocument(cred.user);
        onAuthSuccess(true);
        return;
      }

      await ensureUserDocument(cred.user);
      onAuthSuccess(isAdminEmail(cred.user.email));
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal Header */}
      <header className="glass-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo onClick={onBackHome} />
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md glass-surface rounded-2xl p-7 sm:p-8">
          {/* Card Header */}
          <div className="flex flex-col items-center text-center">
            <img
              src="/logo.png"
              alt="Klorix Stock"
              referrerPolicy="no-referrer"
              className="w-12 h-12 object-contain mb-3"
            />
            {isAdminMode ? (
              <>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Restricted Admin Console</span>
                </div>
                <h1 className="text-2xl font-bold text-white tracking-tight">
                  Admin Login
                </h1>
                <p className="mt-1.5 text-xs text-slate-400">
                  শুধুমাত্র অনুমোদিত অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।
                </p>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold text-white tracking-tight">
                  {isRegister ? 'Create Klorix Account' : 'Welcome Back'}
                </h1>
                <p className="mt-1.5 text-xs text-slate-400">
                  {selectedPlanMonths
                    ? `${selectedPlanMonths} মাসের সাবস্ক্রিপশন প্ল্যান সিলেক্ট করা আছে — লগইন করে পেমেন্ট সম্পন্ন করুন।`
                    : isRegister
                      ? 'আপনার 4K AI Video Factory অ্যাকাউন্ট তৈরি করুন।'
                      : 'আপনার Klorix Stock অ্যাকাউন্টে সাইন ইন করুন।'}
                </p>
              </>
            )}
          </div>

          {/* Mode Toggle for User Auth */}
          {!isAdminMode && (
            <div className="mt-6 grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950/70 border border-white/[0.07]">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onChangeMode('login');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  !isRegister
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onChangeMode('register');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isRegister
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Error Alert */}
          {error && (
            <div className="mt-5 rounded-xl bg-rose-500/12 border border-rose-500/35 px-3.5 py-3 flex items-start gap-2.5 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Google One-Click Login (primary option for users, secondary for admin) */}
          {!isAdminMode && (
            <>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading || loading}
                className="mt-5 w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
              >
                {googleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                )}
                <span>Continue with Google (Gmail)</span>
              </button>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] text-slate-400">or with Email & Password</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>
            </>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleEmailSubmit} className={`space-y-4 ${isAdminMode ? 'mt-6' : ''}`}>
            {isRegister && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="আপনার নাম লিখুন"
                    className="w-full rounded-xl bg-slate-950/80 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isAdminMode ? ADMIN_EMAIL : 'you@example.com'}
                  className="w-full rounded-xl bg-slate-950/80 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-slate-950/80 border border-white/10 pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isAdminMode
                  ? 'Sign In to Admin Panel'
                  : isRegister
                    ? 'Create Account'
                    : 'Login'}
              </span>
            </button>
          </form>

          {/* Secondary Google option on Admin Login if admin uses Google Auth */}
          {isAdminMode && (
            <div className="mt-4 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading || loading}
                className="w-full py-2.5 px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs font-medium transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {googleLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Or Sign In with Admin Google Account</span>
              </button>
            </div>
          )}

          {/* Switch between User & Admin Login */}
          <div className="mt-6 pt-4 border-t border-white/[0.07] text-center text-xs text-slate-400">
            {isAdminMode ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onChangeMode('login');
                }}
                className="text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
              >
                Switch to User Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onChangeMode('admin-login');
                }}
                className="text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
              >
                Admin? Sign in via Admin Portal
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
