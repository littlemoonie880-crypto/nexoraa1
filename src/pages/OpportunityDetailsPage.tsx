import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Flag,
  MessageSquare,
  Send,
  Upload,
} from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { isSafeUrl } from '../lib/firebase.ts';
import {
  getOpportunityById,
  listSavedOpportunities,
  startOrOpenConversation,
  submitApplication,
  submitReport,
  toggleSaveOpportunity,
} from '../services/firestoreService.ts';
import type { Opportunity } from '../types/models.ts';

export default function OpportunityDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { firebaseUser, userRecord, studentProfile, isEmailVerified } = useAuth();
  const navigate = useNavigate();

  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);

  const [coverLetter, setCoverLetter] = useState('');
  const [portfolioLink, setPortfolioLink] = useState('');
  const [cvFileName, setCvFileName] = useState('');
  const [applying, setApplying] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);
  const [error, setError] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading description');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getOpportunityById(id)
      .then((opp) => setOpportunity(opp))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!firebaseUser || !id) return;
    listSavedOpportunities(firebaseUser.uid)
      .then((items) => setIsSaved(items.some((s) => s.opportunityId === id)))
      .catch(() => {});
  }, [firebaseUser, id]);

  const handleSave = async () => {
    if (!firebaseUser) {
      navigate('/login');
      return;
    }
    if (!opportunity) return;
    const saved = await toggleSaveOpportunity(firebaseUser.uid, opportunity);
    setIsSaved(saved);
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!firebaseUser || !userRecord) {
      navigate('/login');
      return;
    }
    if (!isEmailVerified) {
      setError('Please verify your email address in your dashboard before applying.');
      return;
    }
    if (coverLetter.trim().length < 10) {
      setError('Please write a cover letter of at least 10 characters.');
      return;
    }
    if (!isSafeUrl(portfolioLink)) {
      setError('Portfolio URL must begin with http:// or https://.');
      return;
    }
    if (!opportunity) return;

    setApplying(true);
    try {
      await submitApplication({
        opportunity,
        studentId: firebaseUser.uid,
        studentName: studentProfile?.fullName || userRecord.displayName,
        studentUniversity: studentProfile?.university || '',
        coverLetter,
        portfolioLink,
        cvFileName: cvFileName || studentProfile?.cvFileName || '',
      });
      setApplySuccess(true);
      setOpportunity((prev) =>
        prev ? { ...prev, applicantsCount: prev.applicantsCount + 1 } : prev,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setApplying(false);
    }
  };

  const handleMessageCompany = async () => {
    if (!firebaseUser || !userRecord) {
      navigate('/login');
      return;
    }
    if (!opportunity) return;
    await startOrOpenConversation({
      myUid: firebaseUser.uid,
      myName: studentProfile?.fullName || userRecord.displayName,
      otherUid: opportunity.companyId,
      otherName: opportunity.companyName,
      subject: `Inquiry: ${opportunity.title}`,
      initialMessage: `Hello ${opportunity.companyName}, I am interested in "${opportunity.title}".`,
    });
    navigate(userRecord.role === 'company' ? '/company/messages' : '/student/messages');
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !opportunity) {
      navigate('/login');
      return;
    }
    await submitReport({
      reporterId: firebaseUser.uid,
      targetType: 'opportunity',
      targetId: opportunity.id,
      reason: reportReason,
      details: reportDetails.trim() || 'Flagged for moderation review.',
    });
    setReportSent(true);
  };

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Link
          to="/marketplace/students"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Student Marketplace</span>
        </Link>

        {loading ? (
          <div className="h-80 rounded-2xl bg-[#171923]/70 animate-pulse" />
        ) : !opportunity ? (
          <div className="rounded-2xl bg-[#171923]/85 border border-white/10 p-10 text-center space-y-3">
            <h1 className="font-display text-2xl font-semibold text-white">Opportunity Not Found</h1>
            <p className="text-sm text-slate-400">This listing may have been closed or removed.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Main Description */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-7 space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#A855F7]/30 to-[#287BFF]/30 border border-white/15 flex items-center justify-center font-display text-sm font-bold text-white">
                      {opportunity.companyLogoCode}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-white">
                          {opportunity.companyName}
                        </span>
                        {opportunity.companyVerified && (
                          <CheckCircle2 className="w-4 h-4 text-[#287BFF]" />
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {opportunity.industry} · {opportunity.location}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSave}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                      isSaved
                        ? 'bg-[#A855F7]/20 border-[#A855F7] text-white'
                        : 'border-white/15 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{isSaved ? 'Saved' : 'Save'}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
                    {opportunity.title}
                  </h1>
                  <p className="text-xs text-slate-400 font-mono-tabular">
                    {opportunity.type} · {opportunity.remoteMode} · {opportunity.duration} · $
                    {opportunity.price.toLocaleString()} · {opportunity.applicantsCount} applicants
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                  <h2 className="text-sm font-semibold text-white">Overview</h2>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                    {opportunity.fullDescription}
                  </p>
                </div>

                {opportunity.requirements.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                    <h2 className="text-sm font-semibold text-white">Requirements</h2>
                    <ul className="space-y-2">
                      {opportunity.requirements.map((req, idx) => (
                        <li key={idx} className="text-sm text-slate-300 flex items-start gap-2.5">
                          <span className="text-[#A855F7] font-mono-tabular text-xs mt-1">
                            0{idx + 1}.
                          </span>
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleMessageCompany}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#287BFF]" />
                    <span>Message Company</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReportOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report Listing</span>
                  </button>
                </div>

                {reportOpen && (
                  <form
                    onSubmit={handleReport}
                    className="pt-4 border-t border-white/10 space-y-3"
                  >
                    {reportSent ? (
                      <p className="text-xs text-emerald-400">
                        Report submitted to NEXORA moderation team.
                      </p>
                    ) : (
                      <>
                        <select
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                        >
                          <option>Misleading description</option>
                          <option>Unpaid or policy violation</option>
                          <option>Spam or duplicate</option>
                        </select>
                        <textarea
                          rows={2}
                          value={reportDetails}
                          onChange={(e) => setReportDetails(e.target.value)}
                          placeholder="Provide brief context for moderators..."
                          className="w-full px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs font-medium text-rose-200 cursor-pointer"
                        >
                          Submit Report
                        </button>
                      </>
                    )}
                  </form>
                )}
              </div>
            </div>

            {/* Application Form */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#171923]/90 border border-white/[0.08] p-7 space-y-5 sticky top-24">
                <h2 className="font-display text-xl font-semibold text-white">
                  Apply for This Opportunity
                </h2>

                {applySuccess ? (
                  <div className="py-6 text-center space-y-3">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                    <p className="text-sm font-semibold text-white">Application Submitted</p>
                    <p className="text-xs text-slate-300">
                      {opportunity.companyName} has been notified. Track status updates from your dashboard.
                    </p>
                    <Link
                      to="/student/applications"
                      className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white"
                    >
                      View My Applications
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleApply} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">
                        Cover Letter / Motivation
                      </label>
                      <textarea
                        required
                        rows={5}
                        value={coverLetter}
                        onChange={(e) => setCoverLetter(e.target.value)}
                        placeholder="Explain your relevant projects, academic background, and availability..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">
                        Portfolio / GitHub URL (optional)
                      </label>
                      <input
                        type="url"
                        value={portfolioLink}
                        onChange={(e) => setPortfolioLink(e.target.value)}
                        placeholder="https://github.com/username"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">
                        Attach CV / Resume (PDF/DOCX)
                      </label>
                      <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-dashed border-white/20 text-xs text-slate-300 hover:border-[#A855F7] cursor-pointer">
                        <span className="truncate">
                          {cvFileName || studentProfile?.cvFileName || 'Select CV file...'}
                        </span>
                        <Upload className="w-4 h-4 text-[#A855F7] shrink-0" />
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              if (f.size > 5 * 1024 * 1024) {
                                setError('CV file must be under 5 MB.');
                                return;
                              }
                              setCvFileName(f.name);
                            }
                          }}
                        />
                      </label>
                    </div>

                    {error && <p className="text-xs text-rose-400">{error}</p>}

                    <button
                      type="submit"
                      disabled={applying}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>{applying ? 'Submitting...' : 'Submit Application'}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
