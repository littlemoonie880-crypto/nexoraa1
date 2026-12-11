import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/Layout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  adminSetCompanyVerified,
  checkCatalogSeeded,
  createTaxonomy,
  deleteOpportunity,
  deleteTaxonomy,
  listAllOpportunitiesAdmin,
  listCompanyProfiles,
  listContactMessagesAdmin,
  listDeletionRequestsAdmin,
  listIndustries,
  listReportsAdmin,
  listSkillCategories,
  listUsersAdmin,
  seedStarterCatalog,
  updateOpportunityStatus,
  updateReportAdmin,
  updateUserStatusAdmin,
} from '../../services/firestoreService.ts';
import type {
  CompanyProfile,
  ContactMessageItem,
  DeletionRequestItem,
  Opportunity,
  ReportItem,
  TaxonomyItem,
  UserRecord,
} from '../../types/models.ts';

export function AdminDashboardPage() {
  const { firebaseUser } = useAuth();
  const [counts, setCounts] = useState({ users: 0, companies: 0, opps: 0, reports: 0 });
  const [seeded, setSeeded] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const load = async () => {
    const [u, c, o, r, isSeeded] = await Promise.all([
      listUsersAdmin(),
      listCompanyProfiles(),
      listAllOpportunitiesAdmin(),
      listReportsAdmin(),
      checkCatalogSeeded(),
    ]);
    setCounts({ users: u.length, companies: c.length, opps: o.length, reports: r.length });
    setSeeded(isSeeded);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSeed = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    try {
      await seedStarterCatalog(firebaseUser.uid);
      await load();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <DashboardLayout title="Admin Overview" roleLabel="Admin">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-5">
            <p className="text-xs text-slate-400">Registered Users</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white mt-1">
              {counts.users}
            </p>
          </div>
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-5">
            <p className="text-xs text-slate-400">Companies</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white mt-1">
              {counts.companies}
            </p>
          </div>
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-5">
            <p className="text-xs text-slate-400">Opportunities</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white mt-1">
              {counts.opps}
            </p>
          </div>
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-5">
            <p className="text-xs text-slate-400">Moderation Reports</p>
            <p className="font-mono-tabular text-3xl font-semibold text-white mt-1">
              {counts.reports}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Starter Marketplace Catalog
            </h2>
            <p className="text-xs text-slate-400">
              {seeded
                ? 'Curated starter industries, skill categories, companies, opportunities, and student profiles are active.'
                : 'Initialize the starter catalog in Firestore so visitors can immediately explore sample opportunities and student talent.'}
            </p>
          </div>
          <button
            type="button"
            disabled={seeded || seeding}
            onClick={handleSeed}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white disabled:opacity-45 cursor-pointer shrink-0"
          >
            {seeded ? 'Catalog Initialized' : seeding ? 'Populating...' : 'Populate Starter Catalog'}
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [deletions, setDeletions] = useState<DeletionRequestItem[]>([]);

  const load = async () => {
    const [u, d] = await Promise.all([listUsersAdmin(), listDeletionRequestsAdmin()]);
    setUsers(u);
    setDeletions(d);
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <DashboardLayout title="User Management" roleLabel="Admin">
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 border-b border-white/[0.08]">
              <tr>
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Role</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 pr-4 text-white font-medium">{u.displayName}</td>
                  <td className="py-3 pr-4 text-slate-300">{u.email}</td>
                  <td className="py-3 pr-4 text-[#A855F7] capitalize">{u.role}</td>
                  <td className="py-3 pr-4 text-slate-300 capitalize">{u.status}</td>
                  <td className="py-3">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateUserStatusAdmin(
                            u.uid,
                            u.status === 'active' ? 'suspended' : 'active',
                          );
                          await load();
                        }}
                        className="px-3 py-1 rounded-lg border border-white/15 text-slate-200 hover:bg-white/5 cursor-pointer"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-white">
            Account Deletion Requests ({deletions.length})
          </h2>
          {deletions.length === 0 ? (
            <p className="text-xs text-slate-400">No deletion requests pending.</p>
          ) : (
            deletions.map((d) => (
              <div
                key={d.id}
                className="py-3 border-b border-white/[0.06] last:border-b-0 flex justify-between text-xs"
              >
                <div>
                  <p className="text-white font-medium">{d.email}</p>
                  <p className="text-slate-400">{d.reason}</p>
                </div>
                <span className="text-amber-300 capitalize">{d.status}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminVerificationPage() {
  const [companies, setCompanies] = useState<CompanyProfile[]>([]);

  const load = async () => setCompanies(await listCompanyProfiles());

  useEffect(() => {
    void load();
  }, []);

  return (
    <DashboardLayout title="Company Verification" roleLabel="Admin">
      <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 divide-y divide-white/[0.06]">
        {companies.length === 0 ? (
          <p className="text-xs text-slate-400">No company profiles registered yet.</p>
        ) : (
          companies.map((c) => (
            <div
              key={c.uid}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{c.companyName}</span>
                  {c.verified && <CheckCircle2 className="w-4 h-4 text-[#287BFF]" />}
                </div>
                <p className="text-xs text-slate-400">
                  {c.industry} · {c.location} · {c.companySize}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminSetCompanyVerified(c.uid, !c.verified);
                  await load();
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  c.verified
                    ? 'border border-white/15 text-slate-200 hover:bg-white/5'
                    : 'bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{c.verified ? 'Revoke Verification' : 'Verify Company'}</span>
              </button>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}

export function AdminOpportunitiesPage() {
  const [opps, setOpps] = useState<Opportunity[]>([]);

  const load = async () => setOpps(await listAllOpportunitiesAdmin());

  useEffect(() => {
    void load();
  }, []);

  return (
    <DashboardLayout title="Opportunity Management" roleLabel="Admin">
      <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 divide-y divide-white/[0.06]">
        {opps.map((o) => (
          <div
            key={o.id}
            className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-semibold text-white">{o.title}</p>
              <p className="text-xs text-slate-400">
                {o.companyName} · {o.industry} · {o.status}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await updateOpportunityStatus(o.id, o.status === 'open' ? 'closed' : 'open');
                  await load();
                }}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white cursor-pointer"
              >
                {o.status === 'open' ? 'Close' : 'Reopen'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteOpportunity(o.id);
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
    </DashboardLayout>
  );
}

export function AdminCategoriesPage() {
  const [industries, setIndustries] = useState<TaxonomyItem[]>([]);
  const [categories, setCategories] = useState<TaxonomyItem[]>([]);
  const [target, setTarget] = useState<'industries' | 'skillCategories'>('industries');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const load = async () => {
    const [inds, cats] = await Promise.all([listIndustries(), listSkillCategories()]);
    setIndustries(inds);
    setCategories(cats);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    if (!slug) return;
    await createTaxonomy(target, { name, slug, description });
    setName('');
    setDescription('');
    await load();
  };

  return (
    <DashboardLayout title="Category Management" roleLabel="Admin">
      <div className="space-y-6">
        <form
          onSubmit={handleAdd}
          className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="space-y-1">
            <label className="text-xs text-slate-300">Taxonomy</label>
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value as typeof target)}
              className="w-full px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
            >
              <option value="industries">Industry</option>
              <option value="skillCategories">Skill Category</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-300">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aerospace Engineering"
              className="w-full px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-300">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional summary"
              className="w-full px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white cursor-pointer"
          >
            Add Category
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-3">
            <h2 className="font-display text-base font-semibold text-white">Industries</h2>
            {industries.map((ind) => (
              <div key={ind.id} className="flex items-center justify-between text-xs py-2 border-b border-white/[0.06]">
                <span className="text-white">{ind.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteTaxonomy('industries', ind.id);
                    await load();
                  }}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-3">
            <h2 className="font-display text-base font-semibold text-white">Skill Categories</h2>
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between text-xs py-2 border-b border-white/[0.06]">
                <span className="text-white">{cat.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteTaxonomy('skillCategories', cat.id);
                    await load();
                  }}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminReportsPage() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [contacts, setContacts] = useState<ContactMessageItem[]>([]);

  const load = async () => {
    const [r, c] = await Promise.all([listReportsAdmin(), listContactMessagesAdmin()]);
    setReports(r);
    setContacts(c);
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <DashboardLayout title="Reports & Contact Inquiries" roleLabel="Admin">
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Moderation Reports ({reports.length})
          </h2>
          {reports.length === 0 ? (
            <p className="text-xs text-slate-400">No reports filed.</p>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="py-4 border-b border-white/[0.06] last:border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {rep.targetType} · {rep.reason}
                  </p>
                  <p className="text-xs text-slate-300">{rep.details}</p>
                  <p className="text-[11px] text-slate-400 mt-1">Status: {rep.status}</p>
                </div>
                <div className="flex items-center gap-2">
                  {(['investigating', 'resolved', 'dismissed'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={async () => {
                        await updateReportAdmin(rep.id, status, `Marked ${status} by admin.`);
                        await load();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-white/15 text-xs capitalize text-slate-200 hover:bg-white/10 cursor-pointer"
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Contact Submissions ({contacts.length})
          </h2>
          {contacts.length === 0 ? (
            <p className="text-xs text-slate-400">No contact inquiries yet.</p>
          ) : (
            contacts.map((c) => (
              <div key={c.id} className="py-3 border-b border-white/[0.06] last:border-b-0 space-y-1">
                <p className="text-sm font-semibold text-white">
                  {c.subject} — <span className="text-slate-400 font-normal">{c.name} ({c.email})</span>
                </p>
                <p className="text-xs text-slate-300">{c.message}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
