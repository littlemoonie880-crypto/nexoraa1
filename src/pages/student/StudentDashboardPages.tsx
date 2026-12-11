import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  FolderKanban,
  PlusCircle,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { isSafeUrl } from '../../lib/firebase.ts';
import {
  createSkill,
  deleteSkill,
  listSavedOpportunities,
  listSkillCategories,
  listSkillsForStudent,
  listStudentApplications,
  saveStudentProfile,
  toggleSkillActive,
  updateApplicationStatus,
} from '../../services/firestoreService.ts';
import type {
  ApplicationRecord,
  SavedOpportunity,
  SkillOffering,
  StudentProfile,
  TaxonomyItem,
} from '../../types/models.ts';

export function StudentDashboardPage() {
  const { firebaseUser, studentProfile } = useAuth();
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [saved, setSaved] = useState<SavedOpportunity[]>([]);
  const [skills, setSkills] = useState<SkillOffering[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    Promise.all([
      listStudentApplications(firebaseUser.uid),
      listSavedOpportunities(firebaseUser.uid),
      listSkillsForStudent(firebaseUser.uid),
    ]).then(([a, s, sk]) => {
      setApps(a);
      setSaved(s);
      setSkills(sk);
    });
  }, [firebaseUser]);

  return (
    <DashboardLayout title="Student Dashboard" roleLabel="Student">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-2">
            <p className="text-xs text-slate-400">Active Applications</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white">{apps.length}</p>
            <Link
              to="/student/applications"
              className="text-xs text-[#A855F7] hover:underline inline-flex items-center gap-1"
            >
              Manage Applications <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-2">
            <p className="text-xs text-slate-400">Saved Opportunities</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white">{saved.length}</p>
            <Link
              to="/student/saved"
              className="text-xs text-[#287BFF] hover:underline inline-flex items-center gap-1"
            >
              View Wishlist <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-2">
            <p className="text-xs text-slate-400">Published Skills</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white">{skills.length}</p>
            <Link
              to="/student/skills"
              className="text-xs text-[#FF3CAC] hover:underline inline-flex items-center gap-1"
            >
              Manage Skills <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-white">
              {studentProfile ? studentProfile.headline : 'Complete Your Student Marketplace Profile'}
            </h2>
            <p className="text-xs text-slate-400">
              {studentProfile
                ? `${studentProfile.university} · ${studentProfile.academicField} · $${studentProfile.hourlyRate}/hr`
                : 'Publish your academic background, primary skills, and CV so verified companies can discover you.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/student/profile"
              className="px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-white hover:bg-white/5"
            >
              Edit Profile
            </Link>
            <Link
              to="/marketplace/students"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white"
            >
              Browse Opportunities
            </Link>
          </div>
        </div>

        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Recent Applications</h2>
          {apps.length === 0 ? (
            <p className="text-xs text-slate-400">
              You have not applied to any opportunities yet. Explore the Student Marketplace to apply.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {apps.slice(0, 5).map((app) => (
                <div key={app.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-white">{app.opportunityTitle}</p>
                    <p className="text-xs text-slate-400">{app.companyName}</p>
                  </div>
                  <span className="text-xs font-medium text-[#A855F7] capitalize">{app.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function StudentProfileEditPage() {
  const { firebaseUser, userRecord, studentProfile, refreshUserState } = useAuth();

  const [fullName, setFullName] = useState(
    studentProfile?.fullName || userRecord?.displayName || '',
  );
  const [headline, setHeadline] = useState(
    studentProfile?.headline || 'Computer Science Student & Full-Stack Builder',
  );
  const [university, setUniversity] = useState(studentProfile?.university || '');
  const [academicField, setAcademicField] = useState(studentProfile?.academicField || '');
  const [graduationYear, setGraduationYear] = useState(studentProfile?.graduationYear || 2027);
  const [location, setLocation] = useState(studentProfile?.location || 'Paris, France');
  const [bio, setBio] = useState(studentProfile?.bio || '');
  const [mainSkill, setMainSkill] = useState(studentProfile?.mainSkill || '');
  const [skillCategory, setSkillCategory] = useState(
    studentProfile?.skillCategory || 'Software Engineering',
  );
  const [experienceLevel, setExperienceLevel] = useState<StudentProfile['experienceLevel']>(
    studentProfile?.experienceLevel || 'Intermediate',
  );
  const [hourlyRate, setHourlyRate] = useState(studentProfile?.hourlyRate ?? 35);
  const [availability, setAvailability] = useState<StudentProfile['availability']>(
    studentProfile?.availability || 'Internship',
  );
  const [portfolioUrl, setPortfolioUrl] = useState(studentProfile?.portfolioUrl || '');
  const [cvFileName, setCvFileName] = useState(studentProfile?.cvFileName || '');
  const [isPublic, setIsPublic] = useState(studentProfile?.isPublic ?? true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!studentProfile) return;
    setFullName(studentProfile.fullName);
    setHeadline(studentProfile.headline);
    setUniversity(studentProfile.university);
    setAcademicField(studentProfile.academicField);
    setGraduationYear(studentProfile.graduationYear);
    setLocation(studentProfile.location);
    setBio(studentProfile.bio);
    setMainSkill(studentProfile.mainSkill);
    setSkillCategory(studentProfile.skillCategory);
    setExperienceLevel(studentProfile.experienceLevel);
    setHourlyRate(studentProfile.hourlyRate);
    setAvailability(studentProfile.availability);
    setPortfolioUrl(studentProfile.portfolioUrl || '');
    setCvFileName(studentProfile.cvFileName || '');
    setIsPublic(studentProfile.isPublic);
  }, [studentProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!firebaseUser) return;
    if (bio.trim().length < 10) {
      setError('Bio must be at least 10 characters.');
      return;
    }
    if (!isSafeUrl(portfolioUrl)) {
      setError('Portfolio URL must start with http:// or https://.');
      return;
    }

    setSaving(true);
    try {
      await saveStudentProfile(firebaseUser.uid, {
        fullName: fullName.trim(),
        headline: headline.trim(),
        university: university.trim(),
        academicField: academicField.trim(),
        graduationYear: Number(graduationYear),
        location: location.trim(),
        bio: bio.trim(),
        mainSkill: mainSkill.trim(),
        skillCategory,
        experienceLevel,
        hourlyRate: Number(hourlyRate),
        availability,
        portfolioUrl: portfolioUrl.trim(),
        cvFileName,
        avatarHue: 'purple',
        isPublic,
      });
      await refreshUserState();
      setMessage('Student profile saved and synced to the marketplace.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Student Profile" roleLabel="Student">
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-8 space-y-5 max-w-4xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Headline</label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">University</label>
            <input
              type="text"
              required
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="ETH Zurich"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Academic Field</label>
            <input
              type="text"
              required
              value={academicField}
              onChange={(e) => setAcademicField(e.target.value)}
              placeholder="Computer Science"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Graduation Year</label>
            <input
              type="number"
              min={2000}
              max={2040}
              value={graduationYear}
              onChange={(e) => setGraduationYear(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Main Skill</label>
            <input
              type="text"
              required
              value={mainSkill}
              onChange={(e) => setMainSkill(e.target.value)}
              placeholder="TypeScript & Distributed Systems"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Skill Category</label>
            <select
              value={skillCategory}
              onChange={(e) => setSkillCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            >
              <option>Software Engineering</option>
              <option>AI & Data Science</option>
              <option>UI/UX & Motion</option>
              <option>Cybersecurity</option>
              <option>Growth & Strategy</option>
              <option>Robotics & IoT</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Location</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) =>
                setExperienceLevel(e.target.value as StudentProfile['experienceLevel'])
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
              <option>Expert</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Hourly Rate ($)</label>
            <input
              type="number"
              min={0}
              max={5000}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Availability</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as StudentProfile['availability'])}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            >
              <option>Available</option>
              <option>Internship</option>
              <option>Part-time</option>
              <option>Unavailable</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Academic & Project Bio</label>
          <textarea
            required
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Describe your research, key coursework, and technical builds..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Portfolio URL</label>
            <input
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://github.com/username"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">CV Document (PDF/DOCX)</label>
            <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-dashed border-white/20 text-xs text-slate-300 cursor-pointer">
              <span className="truncate">{cvFileName || 'Upload CV file...'}</span>
              <Upload className="w-4 h-4 text-[#A855F7]" />
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setCvFileName(file.name);
                }}
              />
            </label>
          </div>
        </div>

        <label className="flex items-center justify-between p-4 rounded-xl bg-[#08090D] border border-white/10 cursor-pointer">
          <span className="text-xs text-slate-200">
            List my profile in the public Company Talent Marketplace
          </span>
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="accent-[#A855F7] w-4 h-4"
          />
        </label>

        {error && <p className="text-xs text-rose-400">{error}</p>}
        {message && <p className="text-xs text-emerald-400">{message}</p>}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white cursor-pointer"
        >
          {saving ? 'Saving Profile...' : 'Save Student Profile'}
        </button>
      </form>
    </DashboardLayout>
  );
}

export function StudentApplicationsPage() {
  const { firebaseUser } = useAuth();
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      setApps(await listStudentApplications(firebaseUser.uid));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [firebaseUser]);

  const handleWithdraw = async (app: ApplicationRecord) => {
    await updateApplicationStatus(app, 'withdrawn');
    await load();
  };

  return (
    <DashboardLayout title="My Applications" roleLabel="Student">
      <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-4">
        {loading ? (
          <p className="text-xs text-slate-400">Loading applications...</p>
        ) : apps.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <FolderKanban className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-medium text-white">No applications submitted</p>
            <Link
              to="/marketplace/students"
              className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white"
            >
              Explore Opportunities
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {apps.map((app) => {
              const terminal = ['accepted', 'rejected', 'withdrawn'].includes(app.status);
              return (
                <div
                  key={app.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <Link
                      to={`/opportunities/${app.opportunityId}`}
                      className="text-sm font-semibold text-white hover:text-[#A855F7]"
                    >
                      {app.opportunityTitle}
                    </Link>
                    <p className="text-xs text-slate-400">{app.companyName}</p>
                    <p className="text-xs text-slate-300 line-clamp-2 max-w-2xl">
                      {app.coverLetter}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-semibold capitalize text-[#A855F7]">
                      {app.status}
                    </span>
                    {!terminal && (
                      <button
                        type="button"
                        onClick={() => handleWithdraw(app)}
                        className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-rose-300 cursor-pointer"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function StudentSavedPage() {
  const { firebaseUser } = useAuth();
  const [saved, setSaved] = useState<SavedOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    setLoading(true);
    listSavedOpportunities(firebaseUser.uid)
      .then(setSaved)
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const handleRemove = async (item: SavedOpportunity) => {
    if (!firebaseUser) return;
    const { deleteDoc, doc } = await import('firebase/firestore');
    const { db } = await import('../../lib/firebase.ts');
    await deleteDoc(doc(db, 'savedOpportunities', item.id));
    setSaved((prev) => prev.filter((s) => s.id !== item.id));
  };

  return (
    <DashboardLayout title="Saved Opportunities" roleLabel="Student">
      <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6">
        {loading ? (
          <p className="text-xs text-slate-400">Loading saved opportunities...</p>
        ) : saved.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Bookmark className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-medium text-white">No saved opportunities yet</p>
            <Link
              to="/marketplace/students"
              className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white"
            >
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {saved.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[#08090D]/80 border border-white/10 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <h3 className="text-sm font-semibold text-white">{item.opportunityTitle}</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {item.companyName} · {item.type} · {item.location} · ${item.price}
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <Link
                    to={`/opportunities/${item.opportunityId}`}
                    className="text-xs font-medium text-[#A855F7] hover:underline"
                  >
                    View More Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemove(item)}
                    className="text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function StudentSkillsPage() {
  const { firebaseUser } = useAuth();
  const [skills, setSkills] = useState<SkillOffering[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      setSkills(await listSkillsForStudent(firebaseUser.uid));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [firebaseUser]);

  return (
    <DashboardLayout title="My Skills" roleLabel="Student">
      <div className="space-y-5">
        <div className="flex justify-end">
          <Link
            to="/student/skills/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Skill</span>
          </Link>
        </div>

        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6">
          {loading ? (
            <p className="text-xs text-slate-400">Loading skills...</p>
          ) : skills.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-[#A855F7] mx-auto" />
              <p className="text-sm font-medium text-white">No skill offerings published yet</p>
              <Link
                to="/student/skills/new"
                className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white"
              >
                Publish Your First Skill
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {skills.map((sk) => (
                <div
                  key={sk.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-white">{sk.title}</h3>
                    <p className="text-xs text-slate-400">
                      {sk.category} · {sk.level} · ${sk.price} · {sk.deliveryDays} days
                    </p>
                    <p className="text-xs text-slate-300">{sk.description}</p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleSkillActive(sk.id, !sk.isActive);
                        await load();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white cursor-pointer"
                    >
                      {sk.isActive ? 'Active (Pause)' : 'Paused (Activate)'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteSkill(sk.id);
                        await load();
                      }}
                      className="p-2 rounded-lg border border-white/15 text-slate-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function CreateSkillPage() {
  const { firebaseUser, studentProfile, userRecord } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<TaxonomyItem[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Software Engineering');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'>(
    'Intermediate',
  );
  const [price, setPrice] = useState(350);
  const [deliveryDays, setDeliveryDays] = useState(5);
  const [tagsRaw, setTagsRaw] = useState('React, TypeScript');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listSkillCategories()
      .then((cats) => {
        setCategories(cats);
        if (cats.length > 0) setCategory(cats[0].name);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!firebaseUser) return;
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await createSkill(
        firebaseUser.uid,
        studentProfile?.fullName || userRecord?.displayName || 'Student Member',
        {
          category,
          title,
          description,
          level,
          price,
          deliveryDays,
          tags: tagsRaw
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        },
      );
      navigate('/student/skills');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create skill.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Create New Skill" roleLabel="Student">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-8 space-y-5 max-w-2xl"
      >
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Skill Package Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Full-Stack React & API Prototype"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            >
              {categories.length > 0 ? (
                categories.map((c) => <option key={c.id}>{c.name}</option>)
              ) : (
                <>
                  <option>Software Engineering</option>
                  <option>AI & Data Science</option>
                  <option>UI/UX & Motion</option>
                  <option>Cybersecurity</option>
                </>
              )}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Experience Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as typeof level)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
              <option>Expert</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Package Price ($)</label>
            <input
              type="number"
              min={0}
              max={50000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Delivery Time (days)</label>
            <input
              type="number"
              min={1}
              max={365}
              value={deliveryDays}
              onChange={(e) => setDeliveryDays(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Tags (comma separated)</label>
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Deliverables & Scope</label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what companies receive when engaging this skill..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
          />
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white cursor-pointer"
        >
          <Briefcase className="w-4 h-4 inline mr-2" />
          {submitting ? 'Publishing...' : 'Publish Skill'}
        </button>
      </form>
    </DashboardLayout>
  );
}
