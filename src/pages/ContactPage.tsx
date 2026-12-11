import React, { useState } from 'react';
import { Mail, MapPin, Send, CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { submitContactMessage } from '../services/firestoreService.ts';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 10) {
      setError('Please enter your name, a valid email address, and a message of at least 10 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject: subject || 'General Inquiry', message });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs font-medium text-[#287BFF]">Contact NEXORA</p>
            <h1 className="font-display text-4xl font-semibold text-white tracking-tight">
              Connect with our partnerships & support team.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Whether you represent a university career center, a hiring enterprise, or a student seeking account assistance, our team responds directly.
            </p>

            <div className="space-y-4 pt-2 border-t border-white/10">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#A855F7] mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-white">Direct Support</p>
                  <p className="text-xs text-slate-400">studyleila8@gmail.com</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#287BFF] mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-white">Algerian Univ Campus</p>
                  <p className="text-xs text-slate-400">University Alger 3, Dely Ibrahim, Alger</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-7 sm:p-8">
              {submitted ? (
                <div className="py-10 text-center space-y-4">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                  <h2 className="font-display text-2xl font-semibold text-white">Message Received</h2>
                  <p className="text-sm text-slate-300 max-w-md mx-auto">
                    Your inquiry has been logged in our system and routed to the NEXORA administration team.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-5 py-2.5 rounded-xl bg-white/10 text-xs font-medium text-white hover:bg-white/15 cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Full Name</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Clara Laurent"
                        className="w-full px-4 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Email Address</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="clara@university.edu"
                        className="w-full px-4 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Subject</label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="University Partnership / Company Verification"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Message</label>
                    <textarea
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us how we can support your organization or academic journey..."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>

                  {error && <p className="text-xs text-rose-400">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
