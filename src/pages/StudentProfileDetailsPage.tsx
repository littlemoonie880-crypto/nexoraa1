import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  FileText,
  Flag,
  GraduationCap,
  MapPin,
  MessageSquare,
  Star,
} from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { isSafeUrl } from '../lib/firebase.ts';
import {
  createReview,
  getStudentProfileById,
  listReviewsForUser,
  listSavedStudents,
  listSkillsForStudent,
  startOrOpenConversation,
  submitReport,
  toggleSaveStudent,
} from '../services/firestoreService.ts';
import type { ReviewItem, SkillOffering, StudentProfile } from '../types/models.ts';

export default function StudentProfileDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { firebaseUser, userRecord, companyProfile, isEmailVerified } = useAuth();
  const navigate = useNavigate();

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [skills, setSkills] = useState<SkillOffering[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate academic info');
  const [reportSent, setReportSent] = useState(false);

  const loadProfile = async (uid: string) => {
    setLoading(true);
    try {
      const [profile, studSkills, userReviews] = await Promise.all([
        getStudentProfileById(uid),
        listSkillsForStudent(uid),
        listReviewsForUser(uid),
      ]);
      setStudent(profile);
      setSkills(studSkills.filter((s) => s.isActive));
      setReviews(userReviews);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) void loadProfile(id);
  }, [id]);

  useEffect(() => {
    if (!firebaseUser || !id) return;
    listSavedStudents(firebaseUser.uid)
      .then((list) => setIsSaved(list.some((s) => s.studentId === id)))
      .catch(() => {});
  }, [firebaseUser, id]);

  const handleSave = async () => {
    if (!firebaseUser) {
      navigate('/login');
      return;
    }
    if (!student) return;
    const saved = await toggleSaveStudent(firebaseUser.uid, student);
    setIsSaved(saved);
  };

  const handleMessage = async () => {
    if (!firebaseUser || !userRecord) {
      navigate('/login');
      return;
    }
    if (!student) return;
    await startOrOpenConversation({
      myUid: firebaseUser.uid,
      myName: companyProfile?.companyName || userRecord.displayName,
      otherUid: student.uid,
      otherName: student.fullName,
      subject: `Opportunity Collaboration with ${student.fullName}`,
      initialMessage: `Hello ${student.fullName}, we reviewed your profile on NEXORA and would love to discuss an opportunity.`,
    });
    navigate(userRecord.role === 'company' ? '/company/messages' : '/student/messages');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!firebaseUser || !userRecord) {
      navigate('/login');
      return;
    }
    if (!isEmailVerified) {
      setReviewError('Please verify your email address before leaving a review.');
      return;
    }
    if (!student) return;
    if (firebaseUser.uid === student.uid) {
      setReviewError('You cannot review your own profile.');
      return;
    }
    if (comment.trim().length < 5) {
      setReviewError('Please write at least 5 characters.');
      return;
    }

    setSubmittingReview(true);
    try {
      await createReview({
        targetUserId: student.uid,
        authorId: firebaseUser.uid,
        authorName: companyProfile?.companyName || userRecord.displayName,
        rating,
        comment,
      });
      setComment('');
      const refreshed = await listReviewsForUser(student.uid);
      setReviews(refreshed);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Could not post review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !student) {
      navigate('/login');
      return;
    }
    await submitReport({
      reporterId: firebaseUser.uid,
      targetType: 'student',
      targetId: student.uid,
      reason: reportReason,
      details: 'Flagged from public student profile.',
    });
    setReportSent(true);
  };

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Link
          to="/marketplace/companies"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Talent Marketplace</span>
        </Link>

        {loading ? (
          <div className="h-80 rounded-2xl bg-[#171923]/70 animate-pulse" />
        ) : !student ? (
          <div className="rounded-2xl bg-[#171923]/85 border border-white/10 p-10 text-center space-y-3">
            <h1 className="font-display text-2xl font-semibold text-white">Student Profile Not Found</h1>
            <p className="text-sm text-slate-400">This profile may be private or unavailable.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Profile Hero Card */}
            <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-7 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#A855F7] to-[#287BFF] flex items-center justify-center font-display text-xl font-bold text-white shrink-0">
                    {student.fullName
                      .split(/\s+/)
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                      {student.fullName}
                    </h1>
                    <p className="text-sm text-[#A855F7] font-medium">{student.headline}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-[#287BFF]" />
                    {student.university} · {student.academicField} ({student.graduationYear})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {student.location}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-3 shrink-0">
                <span className="font-mono-tabular text-2xl font-semibold text-white">
                  ${student.hourlyRate}/hr
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSave}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                      isSaved
                        ? 'bg-[#287BFF]/20 border-[#287BFF] text-white'
                        : 'border-white/15 text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{isSaved ? 'Saved' : 'Save Student'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleMessage}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-xs font-semibold text-white cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Message Student</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left: Bio + Published Skills */}
              <div className="lg:col-span-7 space-y-6">
                <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-7 space-y-4">
                  <h2 className="font-display text-lg font-semibold text-white">Academic & Technical Bio</h2>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                    {student.bio}
                  </p>
                  <div className="pt-3 border-t border-white/[0.06] flex flex-wrap gap-5 text-xs text-slate-300">
                    <span>Primary Skill: {student.mainSkill}</span>
                    <span>Level: {student.experienceLevel}</span>
                    <span>Availability: {student.availability}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    {student.portfolioUrl && isSafeUrl(student.portfolioUrl) && (
                      <a
                        href={student.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#287BFF] hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View External Portfolio</span>
                      </a>
                    )}
                    {student.cvFileName && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                        <FileText className="w-3.5 h-3.5 text-[#A855F7]" />
                        <span>CV on file: {student.cvFileName}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Published Skill Offerings */}
                <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-7 space-y-4">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Published Skill Offerings ({skills.length})
                  </h2>
                  {skills.length === 0 ? (
                    <p className="text-xs text-slate-400">No standalone skill packages listed yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {skills.map((sk) => (
                        <div
                          key={sk.id}
                          className="rounded-xl bg-[#08090D]/80 border border-white/[0.08] p-5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className="text-sm font-semibold text-white">{sk.title}</h3>
                              <p className="text-xs text-slate-400">
                                {sk.category} · {sk.level} · {sk.deliveryDays} days delivery
                              </p>
                            </div>
                            <span className="font-mono-tabular text-sm font-semibold text-[#A855F7]">
                              ${sk.price}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{sk.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Reviews & Reporting */}
              <div className="lg:col-span-5 space-y-6">
                <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-7 space-y-5">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Endorsements & Reviews ({reviews.length})
                  </h2>

                  {reviews.length === 0 ? (
                    <p className="text-xs text-slate-400">No reviews recorded yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="pb-4 border-b border-white/[0.06] last:border-b-0 last:pb-0 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-white">
                              {rev.authorName}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-mono-tabular text-amber-300">
                              <Star className="w-3.5 h-3.5 fill-amber-300" />
                              {rev.rating}/5
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {firebaseUser && firebaseUser.uid !== student.uid && (
                    <form
                      onSubmit={handleReviewSubmit}
                      className="pt-4 border-t border-white/[0.08] space-y-3"
                    >
                      <h3 className="text-xs font-semibold text-slate-200">Leave a Review</h3>
                      <select
                        value={rating}
                        onChange={(e) => setRating(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                      >
                        <option value={5}>5 — Outstanding Collaboration</option>
                        <option value={4}>4 — Strong Contribution</option>
                        <option value={3}>3 — Solid Work</option>
                        <option value={2}>2 — Needs Improvement</option>
                        <option value={1}>1 — Unsatisfactory</option>
                      </select>
                      <textarea
                        rows={3}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share feedback on technical execution or communication..."
                        className="w-full px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                      />
                      {reviewError && <p className="text-xs text-rose-400">{reviewError}</p>}
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                      >
                        {submittingReview ? 'Submitting...' : 'Post Review'}
                      </button>
                    </form>
                  )}
                </div>

                <div className="rounded-2xl bg-[#171923]/70 border border-white/[0.08] p-5 space-y-3">
                  <button
                    type="button"
                    onClick={() => setReportOpen((v) => !v)}
                    className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report Profile</span>
                  </button>
                  {reportOpen && (
                    <form onSubmit={handleReport} className="space-y-3">
                      {reportSent ? (
                        <p className="text-xs text-emerald-400">Report logged for admin review.</p>
                      ) : (
                        <>
                          <select
                            value={reportReason}
                            onChange={(e) => setReportReason(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                          >
                            <option>Inaccurate academic info</option>
                            <option>Spam or solicitation</option>
                            <option>Policy concern</option>
                          </select>
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200 cursor-pointer"
                          >
                            Submit Report
                          </button>
                        </>
                      )}
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
