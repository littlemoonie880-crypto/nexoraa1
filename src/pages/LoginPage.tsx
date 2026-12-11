import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import {
  clearPendingGoogleIntent,
  formatFirebaseAuthError,
  getFirebaseAuthErrorCode,
  savePendingGoogleIntent,
  signInWithEmail,
  signInWithGoogle,
  signInWithGoogleRedirect,
} from '../lib/firebase.ts';

export default function LoginPage() {
  const {
    authReady,
    firebaseUser,
    userRecord,
    isAdmin,
    redirectAuthError,
    clearRedirectAuthError,
    ensureUserAccount,
  } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleRole, setGoogleRole] = useState<'student' | 'company'>('student');
  const [error, setError] = useState('');
  const [offerRedirectFallback, setOfferRedirectFallback] = useState(false);
  const [loading, setLoading] = useState(false);
  const autoProvisionedUidRef = useRef<string | null>(null);

  const redirectByRole = useCallback(
    (role: string) => {
      if (role === 'admin' || isAdmin) navigate('/admin', { replace: true });
      else if (role === 'company') navigate('/company/dashboard', { replace: true });
      else navigate('/student/dashboard', { replace: true });
    },
    [isAdmin, navigate],
  );

  // Automatically redirect once authenticated (covers returning from signInWithRedirect)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    if (userRecord) {
      redirectByRole(userRecord.role);
      return;
    }
    if (!loading && !redirectAuthError && autoProvisionedUidRef.current !== firebaseUser.uid) {
      autoProvisionedUidRef.current = firebaseUser.uid;
      void ensureUserAccount({
        user: firebaseUser,
        role: googleRole,
        displayName:
          firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'NEXORA Member',
      })
        .then((record) => redirectByRole(record.role))
        .catch((err) => setError(formatFirebaseAuthError(err)));
    }
  }, [
    authReady,
    firebaseUser,
    userRecord,
    loading,
    redirectAuthError,
    googleRole,
    ensureUserAccount,
    redirectByRole,
  ]);

  useEffect(() => {
    if (redirectAuthError) {
      setError(redirectAuthError);
      setOfferRedirectFallback(true);
    }
  }, [redirectAuthError]);

  const triggerGoogleRedirect = async () => {
    setError('Redirecting to Google Sign-In...');
    setLoading(true);
    savePendingGoogleIntent({
      role: googleRole,
      source: 'login',
    });
    try {
      await signInWithGoogleRedirect();
    } catch (redirectErr) {
      clearPendingGoogleIntent();
      setError(formatFirebaseAuthError(redirectErr));
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearRedirectAuthError();
    setOfferRedirectFallback(false);
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithEmail(email.trim(), password);
      const record = await ensureUserAccount({
        user: cred.user,
        role: 'student',
        displayName: cred.user.displayName || email.split('@')[0] || 'Member',
      });
      redirectByRole(record.role);
    } catch (err) {
      const code = getFirebaseAuthErrorCode(err);
      if (code === 'auth/operation-not-allowed') {
        setError(
          `Email/Password sign-in is not enabled in the Firebase Console (${code}). Use "Continue with Google" above for instant access.`,
        );
      } else {
        setError(formatFirebaseAuthError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    // Save selected role synchronously and invoke signInWithPopup with zero preceding awaits
    clearRedirectAuthError();
    setOfferRedirectFallback(false);
    setError('');
    setLoading(true);
    savePendingGoogleIntent({
      role: googleRole,
      source: 'login',
    });

    try {
      const cred = await signInWithGoogle();
      const record = await ensureUserAccount({
        user: cred.user,
        role: googleRole,
        displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'NEXORA Member',
      });
      redirectByRole(record.role);
    } catch (err) {
      const code = getFirebaseAuthErrorCode(err);
      if (code === 'auth/popup-blocked') {
        await triggerGoogleRedirect();
        return;
      }
      clearPendingGoogleIntent();
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setOfferRedirectFallback(true);
      }
      setError(formatFirebaseAuthError(err));
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-2xl bg-[#171923]/90 backdrop-blur-xl border border-white/[0.08] p-7 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-2xl font-semibold text-white">Welcome back to NEXORA</h1>
            <p className="text-xs text-slate-400">
              Access your student, company, or administration workspace.
            </p>
          </div>

          {/* Google Instant Login */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Account role (for first-time Google sign-in)</span>
              <div className="inline-flex rounded-lg bg-[#08090D] border border-white/10 p-0.5">
                <button
                  type="button"
                  onClick={() => setGoogleRole('student')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    googleRole === 'student' ? 'bg-[#A855F7] text-white' : 'text-slate-400'
                  }`}
                >
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => setGoogleRole('company')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    googleRole === 'company' ? 'bg-[#287BFF] text-white' : 'text-slate-400'
                  }`}
                >
                  Company
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full py-3 px-4 rounded-xl bg-white text-slate-900 font-semibold text-sm hover:bg-slate-100 disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <span>{loading ? 'Connecting with Google...' : 'Continue with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="flex-1 h-px bg-white/10" />
            <span>or sign in with email</span>
            <span className="flex-1 h-px bg-white/10" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">Password</label>
                <Link to="/forgot-password" className="text-xs text-[#A855F7] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300 leading-relaxed space-y-2">
                <p>{error}</p>
                {offerRedirectFallback && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={triggerGoogleRedirect}
                    className="inline-flex items-center gap-1.5 font-semibold text-white underline underline-offset-4 hover:text-[#A855F7] cursor-pointer"
                  >
                    Use full-page Google Sign-In instead
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-400">
            New to NEXORA?{' '}
            <Link to="/register" className="text-white font-medium hover:text-[#A855F7] underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
