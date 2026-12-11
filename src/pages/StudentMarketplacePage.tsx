import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, Filter, Search, Sparkles } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import {
  listIndustries,
  listOpenOpportunities,
  seedStarterCatalog,
} from '../services/firestoreService.ts';
import type { Opportunity, TaxonomyItem } from '../types/models.ts';

export default function StudentMarketplacePage() {
  const { t } = useI18n();
  const { isAdmin, firebaseUser } = useAuth();

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [industries, setIndustries] = useState<TaxonomyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [selectedIndustry, setSelectedIndustry] = useState('all');
  const [oppQuery, setOppQuery] = useState('');
  const [companyQuery, setCompanyQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [minPrice, setMinPrice] = useState(0);
  const [sortBy, setSortBy] = useState<'newest' | 'price_desc' | 'price_asc'>('newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [opps, inds] = await Promise.all([listOpenOpportunities(), listIndustries()]);
      setOpportunities(opps);
      setIndustries(inds);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const locations = useMemo(() => {
    const set = new Set(opportunities.map((o) => o.location));
    return Array.from(set).sort();
  }, [opportunities]);

  const industryOptions = useMemo(() => {
    if (industries.length > 0) return industries.map((i) => i.name);
    const set = new Set(opportunities.map((o) => o.industry));
    return Array.from(set).sort();
  }, [industries, opportunities]);

  const filtered = useMemo(() => {
    const list = opportunities.filter((opp) => {
      if (selectedIndustry !== 'all' && opp.industry !== selectedIndustry) return false;
      if (typeFilter !== 'all' && opp.type !== typeFilter) return false;
      if (locationFilter !== 'all' && opp.location !== locationFilter) return false;
      if (opp.price < minPrice) return false;
      if (
        oppQuery.trim() &&
        !`${opp.title} ${opp.shortDescription} ${opp.industry}`
          .toLowerCase()
          .includes(oppQuery.toLowerCase())
      ) {
        return false;
      }
      if (
        companyQuery.trim() &&
        !opp.companyName.toLowerCase().includes(companyQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    return list;
  }, [opportunities, selectedIndustry, typeFilter, locationFilter, minPrice, oppQuery, companyQuery, sortBy]);

  const handleSeed = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    try {
      await seedStarterCatalog(firebaseUser.uid);
      await loadData();
    } finally {
      setSeeding(false);
    }
  };

  const resetFilters = () => {
    setSelectedIndustry('all');
    setOppQuery('');
    setCompanyQuery('');
    setLocationFilter('all');
    setTypeFilter('all');
    setMinPrice(0);
    setSortBy('newest');
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#A855F7]">For Students</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
              {t.market.studentTitle}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{t.market.studentSubtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#171923] border border-white/10 text-xs font-medium text-white cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
            <span className="font-mono-tabular text-xs text-slate-400">
              {filtered.length} open opportunities
            </span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Industry Sidebar */}
          <aside
            className={`${
              mobileFiltersOpen ? 'block' : 'hidden'
            } lg:block w-full lg:w-64 shrink-0 space-y-6`}
          >
            <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Industries</h2>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-[#A855F7] hover:underline cursor-pointer"
                >
                  {t.market.resetFilters}
                </button>
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedIndustry('all')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    selectedIndustry === 'all'
                      ? 'bg-gradient-to-r from-[#A855F7]/25 to-[#287BFF]/25 text-white border border-[#A855F7]/40'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t.market.allIndustries}
                </button>
                {industryOptions.map((ind) => (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => setSelectedIndustry(ind)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      selectedIndustry === ind
                        ? 'bg-gradient-to-r from-[#A855F7]/25 to-[#287BFF]/25 text-white border border-[#A855F7]/40'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {ind}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-5 space-y-4">
              <h2 className="text-sm font-semibold text-white">Minimum Stipend</h2>
              <input
                type="range"
                min={0}
                max={3000}
                step={250}
                value={minPrice}
                onChange={(e) => setMinPrice(Number(e.target.value))}
                className="w-full accent-[#A855F7]"
              />
              <div className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular">
                <span>${minPrice}+ / mo</span>
                <span>Max $3,000+</span>
              </div>
            </div>
          </aside>

          {/* Main Search + Cards Grid */}
          <div className="flex-1 min-w-0 space-y-6">
            {/* Search & Filter Bar */}
            <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="text"
                  value={oppQuery}
                  onChange={(e) => setOppQuery(e.target.value)}
                  placeholder={t.market.searchOpportunities}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="text"
                  value={companyQuery}
                  onChange={(e) => setCompanyQuery(e.target.value)}
                  placeholder={t.market.searchCompanies}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white focus:outline-none focus:border-[#A855F7]"
              >
                <option value="all">{t.market.opportunityType}: All</option>
                <option value="Internship">Internship</option>
                <option value="Training">Training</option>
                <option value="Project">Project</option>
                <option value="Part-Time">Part-Time</option>
              </select>

              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white focus:outline-none focus:border-[#A855F7]"
              >
                <option value="all">{t.market.location}: All</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white focus:outline-none focus:border-[#A855F7]"
              >
                <option value="newest">Sort: Newest</option>
                <option value="price_desc">Sort: Highest Pay</option>
                <option value="price_asc">Sort: Lowest Pay</option>
              </select>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-[340px] rounded-2xl bg-[#171923]/60 border border-white/[0.06] animate-pulse p-6"
                  />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl bg-[#171923]/80 border border-white/[0.08] p-10 text-center space-y-4">
                <Sparkles className="w-8 h-8 text-[#A855F7] mx-auto" />
                <h2 className="font-display text-xl font-semibold text-white">
                  {opportunities.length === 0
                    ? 'Marketplace Catalog Ready to Initialize'
                    : 'No matching opportunities found'}
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  {opportunities.length === 0
                    ? 'Verified companies can publish opportunities directly from their dashboard, or an administrator can populate the starter catalog.'
                    : 'Try adjusting your industry, location, or compensation filters.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {opportunities.length > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-5 py-2.5 rounded-xl border border-white/15 text-xs font-medium text-white hover:bg-white/5 cursor-pointer"
                    >
                      {t.market.resetFilters}
                    </button>
                  )}
                  {isAdmin && opportunities.length === 0 && (
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={handleSeed}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white cursor-pointer"
                    >
                      {seeding ? 'Populating...' : 'Populate Starter Marketplace'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filtered.map((opp) => (
                  <article
                    key={opp.id}
                    className="h-[340px] rounded-2xl bg-[#171923]/85 backdrop-blur-md border border-white/[0.08] hover:border-[#A855F7]/50 p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1"
                  >
                    <div className="space-y-4">
                      {/* Company Header */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#A855F7]/30 to-[#287BFF]/30 border border-white/15 flex items-center justify-center font-display text-xs font-bold text-white shrink-0">
                            {opp.companyLogoCode}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-medium text-slate-200 truncate">
                                {opp.companyName}
                              </p>
                              {opp.companyVerified && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#287BFF] shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">{opp.industry}</p>
                          </div>
                        </div>
                        <span className="font-mono-tabular text-sm font-semibold text-white shrink-0">
                          ${opp.price.toLocaleString()}
                        </span>
                      </div>

                      {/* Title & Unboxed Typographic Metadata */}
                      <div className="space-y-1.5">
                        <h3 className="font-display text-lg font-semibold text-white leading-snug line-clamp-2">
                          {opp.title}
                        </h3>
                        <p className="text-xs text-slate-400 truncate">
                          {opp.type} · {opp.location} · {opp.duration}
                        </p>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                        {opp.shortDescription}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">{opp.remoteMode}</span>
                      <Link
                        to={`/opportunities/${opp.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white hover:brightness-110 transition-all whitespace-nowrap shrink-0"
                      >
                        <span>{t.market.viewMoreDetails}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
