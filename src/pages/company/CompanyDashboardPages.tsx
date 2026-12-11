import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { isSafeUrl } from '../../lib/firebase.ts';
import {
  createOpportunity,
  deleteOpportunity,
  listCompanyApplications,
  listCompanyOpportunities,
  listIndustries,
  listSavedStudents,
  saveCompanyProfile,
  updateApplicationStatus,
  updateOpportunityStatus,
} from '../../services/firestoreService.ts';
import type {
  ApplicationRecord,
  ApplicationStatus,
  Opportunity,
  OpportunityType,
  RemoteMode,
  SavedStudent,
  TaxonomyItem,
} from '../../types/models.ts';

export function CompanyDashboardPage() {
  const { firebaseUser, companyProfile } = useAuth();
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [saved, setSaved] = useState<SavedStudent[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    Promise.all([
      listCompanyOpportunities(firebaseUser.uid),
      listCompanyApplications(firebaseUser.uid),
      listSavedStudents(firebaseUser.uid),
    ]).then(([o, a, s]) => {
      setOpps(o);
      setApps(a);
      setSaved(s);
    });
  }, [firebaseUser]);

  return (
    <DashboardLayout title="Company Dashboard" roleLabel="Company">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-2">
            <p className="text-xs text-slate-400">Published Opportunities</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white">{opps.length}</p>
            <Link
              to="/company/opportunities"
              className="text-xs text-[#287BFF] hover:underline inline-flex items-center gap-1"
            >
              Manage Listings <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-2">
            <p className="text-xs text-slate-400">Student Applications</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white">{apps.length}</p>
            <Link
              to="/company/applications"
              className="text-xs text-[#A855F7] hover:underline inline-flex items-center gap-1"
            >
              Review Candidates <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-2">
            <p className="text-xs text-slate-400">Shortlisted Students</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white">{saved.length}</p>
            <Link
              to="/company/saved"
              className="text-xs text-[#FF3CAC] hover:underline inline-flex items-center gap-1"
            >
              View Shortlist <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-white">
                {companyProfile ? companyProfile.companyName : 'Set Up Your Company Profile'}
              </h2>
              {companyProfile?.verified && <CheckCircle2 className="w-4 h-4 text-[#287BFF]" />}
            </div>
            <p className="text-xs text-slate-400">
              {companyProfile
                ? `${companyProfile.industry} · ${companyProfile.location} · ${
                    companyProfile.verified ? 'Verified Organization' : 'Pending Verification'
                  }`
                : 'Save your company profile before publishing internships and training programs.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/company/opportunities/new"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-xs font-semibold text-white"
            >
              Publish Opportunity
            </Link>
            <Link
              to="/marketplace/companies"
              className="px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-white hover:bg-white/5"
            >
              Find Talent
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function CompanyProfileEditPage() {
  const { firebaseUser, userRecord, companyProfile, refreshUserState } = useAuth();
  const [companyName, setCompanyName] = useState(
    companyProfile?.companyName || userRecord?.displayName || '',
  );
  const [industry, setIndustry] = useState(companyProfile?.industry || 'Artificial Intelligence');
  const [location, setLocation] = useState(companyProfile?.location || 'London, UK');
  const [website, setWebsite] = useState(companyProfile?.website || '');
  const [companySize, setCompanySize] = useState(
    companyProfile?.companySize || '11-50 employees',
  );
  const [logoCode, setLogoCode] = useState(companyProfile?.logoCode || 'NX');
  const [description, setDescription] = useState(companyProfile?.description || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!companyProfile) return;
    setCompanyName(companyProfile.companyName);
    setIndustry(companyProfile.industry);
    setLocation(companyProfile.location);
    setWebsite(companyProfile.website || '');
    setCompanySize(companyProfile.companySize);
    setLogoCode(companyProfile.logoCode);
    setDescription(companyProfile.description);
  }, [companyProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!firebaseUser) return;
    if (!isSafeUrl(website)) {
      setErr('Website URL must begin with http:// or https://.');
      return;
    }
    if (description.trim().length < 10) {
      setErr('Company description must be at least 10 characters.');
      return;
    }
    setSaving(true);
    try {
      await saveCompanyProfile(firebaseUser.uid, {
        companyName: companyName.trim(),
        industry: industry.trim(),
        location: location.trim(),
        website: website.trim(),
        companySize,
        logoCode: logoCode.trim().toUpperCase().slice(0, 4) || 'NX',
        description: description.trim(),
      });
      await refreshUserState();
      setMsg('Company profile saved.');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to save company profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Company Profile" roleLabel="Company">
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-8 space-y-5 max-w-3xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Company Name</label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Monogram Code (1-4 chars)</label>
            <input
              type="text"
              required
              maxLength={4}
              value={logoCode}
              onChange={(e) => setLogoCode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white uppercase"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Industry</label>
            <input
              type="text"
              required
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Headquarters Location</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Website URL</label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://company.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Company Size</label>
            <select
              value={companySize}
              onChange={(e) => setCompanySize(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            >
              <option>1-10 employees</option>
              <option>11-50 employees</option>
              <option>51-200 employees</option>
              <option>201-500 employees</option>
              <option>500+ employees</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Company Mission & Description</label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
          />
        </div>

        {err && <p className="text-xs text-rose-400">{err}</p>}
        {msg && <p className="text-xs text-emerald-400">{msg}</p>}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-sm font-semibold text-white cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Company Profile'}
        </button>
      </form>
    </DashboardLayout>
  );
}

export function CompanyOpportunitiesPage() {
  const { firebaseUser } = useAuth();
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      setOpps(await listCompanyOpportunities(firebaseUser.uid));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [firebaseUser]);

  return (
    <DashboardLayout title="My Opportunities" roleLabel="Company">
      <div className="space-y-5">
        <div className="flex justify-end">
          <Link
            to="/company/opportunities/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-xs font-semibold text-white"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Publish Opportunity</span>
          </Link>
        </div>

        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6">
          {loading ? (
            <p className="text-xs text-slate-400">Loading opportunities...</p>
          ) : opps.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Briefcase className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm font-medium text-white">No opportunities published yet</p>
              <Link
                to="/company/opportunities/new"
                className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-xs font-semibold text-white"
              >
                Publish Your First Opportunity
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {opps.map((opp) => (
                <div
                  key={opp.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <Link
                      to={`/opportunities/${opp.id}`}
                      className="text-sm font-semibold text-white hover:text-[#287BFF]"
                    >
                      {opp.title}
                    </Link>
                    <p className="text-xs text-slate-400">
                      {opp.type} · {opp.location} · ${opp.price} · {opp.applicantsCount} applicants ·{' '}
                      <span className="text-[#A855F7] capitalize">{opp.status}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await updateOpportunityStatus(
                          opp.id,
                          opp.status === 'open' ? 'closed' : 'open',
                        );
                        await load();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white cursor-pointer"
                    >
                      {opp.status === 'open' ? 'Close Listing' : 'Reopen'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteOpportunity(opp.id);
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

export function PublishOpportunityPage() {
  const { companyProfile } = useAuth();
  const navigate = useNavigate();

  const [industries, setIndustries] = useState<TaxonomyItem[]>([]);
  const [title, setTitle] = useState('');
  const [industry, setIndustry] = useState('Artificial Intelligence');
  const [type, setType] = useState<OpportunityType>('Internship');
  const [remoteMode, setRemoteMode] = useState<RemoteMode>('Hybrid');
  const [location, setLocation] = useState(companyProfile?.location || 'London, UK');
  const [duration, setDuration] = useState('6 Months');
  const [price, setPrice] = useState(2000);
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [requirementsRaw, setRequirementsRaw] = useState(
    'Strong fundamentals in computer science\nCollaborative team communication',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listIndustries()
      .then((list) => {
        setIndustries(list);
        if (list.length > 0) setIndustry(list[0].name);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!companyProfile) {
      setError('Please complete and save your Company Profile before publishing an opportunity.');
      return;
    }
    if (shortDescription.trim().length < 10 || fullDescription.trim().length < 20) {
      setError('Please provide a clear short summary (10+ chars) and full description (20+ chars).');
      return;
    }

    setSubmitting(true);
    try {
      await createOpportunity(companyProfile, {
        industry,
        title,
        type,
        location,
        remoteMode,
        duration,
        price,
        shortDescription,
        fullDescription,
        requirements: requirementsRaw
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean),
        status: 'open',
      });
      navigate('/company/opportunities');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish opportunity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Publish Opportunity" roleLabel="Company">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-8 space-y-5 max-w-3xl"
      >
        {!companyProfile && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 text-xs text-amber-200 flex items-center justify-between">
            <span>Save your Company Profile first to enable publishing.</span>
            <Link to="/company/profile" className="underline font-semibold">
              Go to Company Profile
            </Link>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Opportunity Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="AI Systems Engineering Intern"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Industry</label>
            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            >
              {industries.length > 0 ? (
                industries.map((i) => <option key={i.id}>{i.name}</option>)
              ) : (
                <>
                  <option>Artificial Intelligence</option>
                  <option>FinTech & Banking</option>
                  <option>Cloud & Cybersecurity</option>
                  <option>Product & UX Design</option>
                </>
              )}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Opportunity Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as OpportunityType)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            >
              <option>Internship</option>
              <option>Training</option>
              <option>Project</option>
              <option>Part-Time</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Work Mode</label>
            <select
              value={remoteMode}
              onChange={(e) => setRemoteMode(e.target.value as RemoteMode)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            >
              <option>Hybrid</option>
              <option>Remote</option>
              <option>On-site</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Duration</label>
            <input
              type="text"
              required
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Monthly Stipend / Budget ($)</label>
            <input
              type="number"
              min={0}
              max={100000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Short Card Summary</label>
          <input
            type="text"
            required
            maxLength={320}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Concise summary displayed on marketplace cards..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Full Role Description</label>
          <textarea
            required
            rows={5}
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            placeholder="Detailed responsibilities, mentorship structure, and learning outcomes..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Requirements (one per line)</label>
          <textarea
            rows={3}
            value={requirementsRaw}
            onChange={(e) => setRequirementsRaw(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
          />
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <button
          type="submit"
          disabled={submitting || !companyProfile}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
        >
          {submitting ? 'Publishing...' : 'Publish to Student Marketplace'}
        </button>
      </form>
    </DashboardLayout>
  );
}

export function CompanyApplicationsPage() {
  const { firebaseUser } = useAuth();
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      setApps(await listCompanyApplications(firebaseUser.uid));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [firebaseUser]);

  const handleDecision = async (app: ApplicationRecord, status: ApplicationStatus) => {
    await updateApplicationStatus(app, status);
    await load();
  };

  return (
    <DashboardLayout title="Student Applications" roleLabel="Company">
      <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-4">
        {loading ? (
          <p className="text-xs text-slate-400">Loading applications...</p>
        ) : apps.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">
            No student applications received yet.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {apps.map((app) => {
              const terminal = ['accepted', 'rejected', 'withdrawn'].includes(app.status);
              return (
                <div key={app.id} className="py-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <Link
                        to={`/students/${app.studentId}`}
                        className="text-sm font-semibold text-white hover:text-[#287BFF]"
                      >
                        {app.studentName}
                      </Link>
                      <p className="text-xs text-slate-400">
                        Applied to {app.opportunityTitle} · {app.studentUniversity || 'University'}
                        {app.cvFileName ? ` · CV: ${app.cvFileName}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold capitalize text-[#287BFF]">
                      {app.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{app.coverLetter}</p>

                  {!terminal && (
                    <div className="flex flex-wrap gap-2">
                      {(['reviewing', 'shortlisted', 'accepted', 'rejected'] as const).map(
                        (nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            onClick={() => handleDecision(app, nextStatus)}
                            className="px-3 py-1.5 rounded-lg border border-white/15 text-xs capitalize text-slate-200 hover:bg-white/10 cursor-pointer"
                          >
                            Mark {nextStatus}
                          </button>
                        ),
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function CompanySavedStudentsPage() {
  const { firebaseUser } = useAuth();
  const [saved, setSaved] = useState<SavedStudent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    setLoading(true);
    listSavedStudents(firebaseUser.uid)
      .then(setSaved)
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const handleRemove = async (id: string) => {
    const { deleteDoc, doc } = await import('firebase/firestore');
    const { db } = await import('../../lib/firebase.ts');
    await deleteDoc(doc(db, 'savedStudents', id));
    setSaved((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <DashboardLayout title="Saved Students" roleLabel="Company">
      <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6">
        {loading ? (
          <p className="text-xs text-slate-400">Loading shortlist...</p>
        ) : saved.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Bookmark className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-medium text-white">No saved students yet</p>
            <Link
              to="/marketplace/companies"
              className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-xs font-semibold text-white"
            >
              Browse Talent Marketplace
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
                  <h3 className="text-sm font-semibold text-white">{item.studentName}</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {item.university} · {item.academicField} · {item.mainSkill} · ${item.hourlyRate}/hr
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <Link
                    to={`/students/${item.studentId}`}
                    className="text-xs font-medium text-[#287BFF] hover:underline"
                  >
                    View Profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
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
