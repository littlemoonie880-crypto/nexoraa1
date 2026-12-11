import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { resetPassword } from '../lib/firebase.ts';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="rounded-2xl bg-[#171923]/90 border border-white/[0.08] p-7 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-2xl font-semibold text-white">Password Recovery</h1>
            <p className="text-xs text-slate-400">
              Enter your registered email address and we will send a secure password reset link.
            </p>
          </div>

          {sent ? (
            <div className="py-4 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <p className="text-sm text-slate-300">
                Reset instructions have been sent to <span className="text-white font-medium">{email}</span>.
              </p>
              <Link
                to="/login"
                className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white"
              >
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
              </div>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Sending...' : 'Send Recovery Link'}
              </button>

              <p className="text-center text-xs text-slate-400">
                <Link to="/login" className="hover:text-white underline underline-offset-4">
                  Back to sign in
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
