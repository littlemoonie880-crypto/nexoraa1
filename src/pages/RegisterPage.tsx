import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, GraduationCap } from 'lucide-react';
import { sendEmailVerification, updateProfile } from 'firebase/auth';
import { PublicLayout } from '../components/Layout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import {
  clearPendingGoogleIntent,
  formatFirebaseAuthError,
  getFirebaseAuthErrorCode,
  registerWithEmail,
  savePendingGoogleIntent,
  signInWithGoogle,
  signInWithGoogleRedirect,
} from '../lib/firebase.ts';

export default function RegisterPage() {
  const {
    authReady,
    firebaseUser,
    userRecord,
    isAdmin,
    redirectAuthError,
    clearRedirectAuthError,
    ensureUserAccount,
  } = useAuth();
  const { lang } = useI18n();
  const navigate = useNavigate();

  const [role, setRole] = useState<'student' | 'company'>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Role-specific fields
  const [university, setUniversity] = useState('');
  const [academicField, setAcademicField] = useState('');
  const [mainSkill, setMainSkill] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Artificial Intelligence');
  const [location, setLocation] = useState('Paris, France');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [offerRedirectFallback, setOfferRedirectFallback] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const autoProvisionedUidRef = useRef<string | null>(null);

  const buildGoogleIntentPayload = () => {
    const computedDisplayName =
      role === 'company' ? companyName.trim() || '' : fullName.trim() || '';
    return {
      role,
      displayName: computedDisplayName,
      lang,
      source: 'register' as const,
      studentDefaults: {
        university: university || 'International University',
        academicField: academicField || 'Computer Science',
        mainSkill: mainSkill || 'Software Engineering',
        location: location || 'Paris, France',
      },
      companyDefaults: {
        companyName: companyName || computedDisplayName,
        industry: industry || 'Artificial Intelligence',
        location: location || 'London, UK',
      },
    };
  };

  // Redirect authenticated users cleanly (including returning from Google signInWithRedirect)
  useEffect(() => {
    if (!authReady || !firebaseUser || verificationSent) return;
    if (userRecord) {
      if (isAdmin || userRecord.role === 'admin') navigate('/admin', { replace: true });
      else if (userRecord.role === 'company') navigate('/company/dashboard', { replace: true });
      else navigate('/student/dashboard', { replace: true });
      return;
    }
    if (!loading && !redirectAuthError && autoProvisionedUidRef.current !== firebaseUser.uid) {
      autoProvisionedUidRef.current = firebaseUser.uid;
      const displayName =
        role === 'company'
          ? companyName.trim() || firebaseUser.displayName || 'Partner Company'
          : fullName.trim() ||
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'Student Member';
      void ensureUserAccount({
        user: firebaseUser,
        role,
        displayName,
        lang,
        studentDefaults: {
          university: university || 'International University',
          academicField: academicField || 'Computer Science',
          mainSkill: mainSkill || 'Software Engineering',
          location: location || 'Paris, France',
        },
        companyDefaults: {
          companyName: companyName || displayName,
          industry: industry || 'Artificial Intelligence',
          location: location || 'London, UK',
        },
      })
        .then((record) => {
          if (record.role === 'admin') navigate('/admin', { replace: true });
          else
            navigate(
              record.role === 'company' ? '/company/dashboard' : '/student/dashboard',
              { replace: true },
            );
        })
        .catch((err) => setError(formatFirebaseAuthError(err)));
    }
  }, [
    authReady,
    firebaseUser,
    userRecord,
    isAdmin,
    verificationSent,
    loading,
    redirectAuthError,
    role,
    fullName,
    companyName,
    university,
    academicField,
    mainSkill,
    industry,
    location,
    lang,
    ensureUserAccount,
    navigate,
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
    savePendingGoogleIntent(buildGoogleIntentPayload());
    try {
      await signInWithGoogleRedirect();
    } catch (redirectErr) {
      clearPendingGoogleIntent();
      setError(formatFirebaseAuthError(redirectErr));
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    // Save selected role synchronously and invoke signInWithPopup with zero preceding awaits
    clearRedirectAuthError();
    setOfferRedirectFallback(false);
    setError('');
    setLoading(true);
    savePendingGoogleIntent(buildGoogleIntentPayload());

    try {
      const cred = await signInWithGoogle();
      const displayName =
        role === 'company'
          ? companyName.trim() || cred.user.displayName || 'Partner Company'
          : fullName.trim() || cred.user.displayName || 'Student Member';
      const record = await ensureUserAccount({
        user: cred.user,
        role,
        displayName,
        lang,
        studentDefaults: {
          university: university || 'International University',
          academicField: academicField || 'Computer Science',
          mainSkill: mainSkill || 'Software Engineering',
          location: location || 'Paris, France',
        },
        companyDefaults: {
          companyName: companyName || displayName,
          industry: industry || 'Artificial Intelligence',
          location: location || 'London, UK',
        },
      });
      if (record.role === 'admin') navigate('/admin', { replace: true });
      else
        navigate(
          record.role === 'company' ? '/company/dashboard' : '/student/dashboard',
          { replace: true },
        );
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

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearRedirectAuthError();
    setOfferRedirectFallback(false);
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setLoading(true);
    try {
      const cred = await registerWithEmail(email.trim(), password);
      const displayName =
        role === 'company' ? companyName.trim() || fullName.trim() : fullName.trim();
      await updateProfile(cred.user, { displayName });
      await sendEmailVerification(cred.user);

      await ensureUserAccount({
        user: cred.user,
        role,
        displayName,
        lang,
        studentDefaults: {
          university,
          academicField,
          mainSkill,
          location,
        },
        companyDefaults: {
          companyName: companyName || displayName,
          industry,
          location,
        },
      });

      setVerificationSent(true);
    } catch (err) {
      const code = getFirebaseAuthErrorCode(err);
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Email/Password provider is currently disabled in Firebase Console (Authentication -> Sign-in method -> Email/Password). You can register immediately using "Continue with Google" above.',
        );
      } else {
        setError(formatFirebaseAuthError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="rounded-2xl bg-[#171923]/90 backdrop-blur-xl border border-white/[0.08] p-7 sm:p-9 space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-3xl font-semibold text-white">Create Your NEXORA Account</h1>
            <p className="text-xs text-slate-400">
              Select your role to tailor your marketplace profile and personal dashboard.
            </p>
          </div>

          {verificationSent ? (
            <div className="rounded-2xl bg-[#08090D] border border-[#A855F7]/40 p-6 text-center space-y-4">
              <h2 className="font-display text-xl font-semibold text-white">Verify Your Email Address</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                We sent a verification link to <span className="text-white font-medium">{email}</span>. Click the link in your inbox, then continue to your workspace.
              </p>
              <button
                type="button"
                onClick={() => navigate(role === 'company' ? '/company/dashboard' : '/student/dashboard')}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white cursor-pointer"
              >
                Continue to Dashboard
              </button>
            </div>
          ) : (
            <>
              {/* Account Type Selector */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    role === 'student'
                      ? 'bg-[#A855F7]/15 border-[#A855F7] text-white'
                      : 'bg-[#08090D] border-white/10 text-slate-400 hover:border-white/25'
                  }`}
                >
                  <GraduationCap className="w-5 h-5 mb-2 text-[#A855F7]" />
                  <p className="text-sm font-semibold">Student Account</p>
                  <p className="text-xs text-slate-400 mt-0.5">Apply for roles & offer skills</p>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('company')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    role === 'company'
                      ? 'bg-[#287BFF]/15 border-[#287BFF] text-white'
                      : 'bg-[#08090D] border-white/10 text-slate-400 hover:border-white/25'
                  }`}
                >
                  <Building2 className="w-5 h-5 mb-2 text-[#287BFF]" />
                  <p className="text-sm font-semibold">Company Account</p>
                  <p className="text-xs text-slate-400 mt-0.5">Publish roles & recruit talent</p>
                </button>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleRegister}
                className="w-full py-3 px-4 rounded-xl bg-white text-slate-900 font-semibold text-sm hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading
                  ? 'Connecting with Google...'
                  : `Continue with Google as ${role === 'student' ? 'Student' : 'Company'}`}
              </button>

              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex-1 h-px bg-white/10" />
                <span>or register with email</span>
                <span className="flex-1 h-px bg-white/10" />
              </div>

              <form onSubmit={handleEmailRegister} className="space-y-4">
                {role === 'student' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">Full Name</label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Amira Haddad"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">University</label>
                        <input
                          type="text"
                          required
                          value={university}
                          onChange={(e) => setUniversity(e.target.value)}
                          placeholder="EPFL / Sorbonne"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">Academic Field</label>
                        <input
                          type="text"
                          required
                          value={academicField}
                          onChange={(e) => setAcademicField(e.target.value)}
                          placeholder="Computer Science"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">Primary Skill</label>
                        <input
                          type="text"
                          required
                          value={mainSkill}
                          onChange={(e) => setMainSkill(e.target.value)}
                          placeholder="React & TypeScript"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">Company Name</label>
                        <input
                          type="text"
                          required
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="Helios Robotics"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#287BFF]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">Industry</label>
                        <input
                          type="text"
                          required
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                          placeholder="Artificial Intelligence"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#287BFF]"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Contact Person Name</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Marc Lefevre"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#287BFF]"
                      />
                    </div>
                  </>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Location</label>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Paris, France"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@domain.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                  />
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
                  {loading ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>

              <p className="text-center text-xs text-slate-400">
                Already have an account?{' '}
                <Link to="/login" className="text-white font-medium hover:text-[#A855F7] underline underline-offset-4">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
