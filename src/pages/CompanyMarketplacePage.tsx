import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Filter, GraduationCap, Search, Sparkles } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import {
  listPublicStudents,
  listSkillCategories,
  seedStarterCatalog,
} from '../services/firestoreService.ts';
import type { StudentProfile, TaxonomyItem } from '../types/models.ts';

export default function CompanyMarketplacePage() {
  const { t } = useI18n();
  const { isAdmin, firebaseUser } = useAuth();

  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [categories, setCategories] = useState<TaxonomyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [fieldFilter, setFieldFilter] = useState('all');
  const [maxRate, setMaxRate] = useState(150);
  const [sortBy, setSortBy] = useState<'newest' | 'rate_asc' | 'rate_desc'>('newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [studs, cats] = await Promise.all([listPublicStudents(), listSkillCategories()]);
      setStudents(studs);
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const locations = useMemo(
    () => Array.from(new Set(students.map((s) => s.location))).sort(),
    [students],
  );

  const fields = useMemo(
    () => Array.from(new Set(students.map((s) => s.academicField))).sort(),
    [students],
  );

  const categoryOptions = useMemo(() => {
    if (categories.length > 0) return categories.map((c) => c.name);
    return Array.from(new Set(students.map((s) => s.skillCategory))).sort();
  }, [categories, students]);

  const filtered = useMemo(() => {
    const list = students.filter((s) => {
      if (selectedCategory !== 'all' && s.skillCategory !== selectedCategory) return false;
      if (locationFilter !== 'all' && s.location !== locationFilter) return false;
      if (fieldFilter !== 'all' && s.academicField !== fieldFilter) return false;
      if (s.hourlyRate > maxRate) return false;
      if (
        searchQuery.trim() &&
        !`${s.fullName} ${s.mainSkill} ${s.university} ${s.headline}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'rate_asc') return [...list].sort((a, b) => a.hourlyRate - b.hourlyRate);
    if (sortBy === 'rate_desc') return [...list].sort((a, b) => b.hourlyRate - a.hourlyRate);
    return list;
  }, [students, selectedCategory, locationFilter, fieldFilter, maxRate, searchQuery, sortBy]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setLocationFilter('all');
    setFieldFilter('all');
    setMaxRate(150);
    setSortBy('newest');
  };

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

  const avatarGradient = (hue?: string) => {
    if (hue === 'blue') return 'from-[#287BFF] to-[#0EA5E9]';
    if (hue === 'pink') return 'from-[#FF3CAC] to-[#A855F7]';
    return 'from-[#A855F7] to-[#287BFF]';
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#287BFF]">For Companies</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
              {t.market.companyTitle}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{t.market.companySubtitle}</p>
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
              {filtered.length} student profiles
            </span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Skill Category Sidebar */}
          <aside
            className={`${
              mobileFiltersOpen ? 'block' : 'hidden'
            } lg:block w-full lg:w-64 shrink-0 space-y-6`}
          >
            <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Skill Categories</h2>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-[#287BFF] hover:underline cursor-pointer"
                >
                  {t.market.resetFilters}
                </button>
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-gradient-to-r from-[#287BFF]/25 to-[#A855F7]/25 text-white border border-[#287BFF]/40'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t.market.allCategories}
                </button>
                {categoryOptions.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-gradient-to-r from-[#287BFF]/25 to-[#A855F7]/25 text-white border border-[#287BFF]/40'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-5 space-y-4">
              <h2 className="text-sm font-semibold text-white">Max Hourly Rate</h2>
              <input
                type="range"
                min={15}
                max={150}
                step={5}
                value={maxRate}
                onChange={(e) => setMaxRate(Number(e.target.value))}
                className="w-full accent-[#287BFF]"
              />
              <div className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular">
                <span>Up to ${maxRate}/hr</span>
                <span>$150/hr</span>
              </div>
            </div>
          </aside>

          {/* Main Search + Student Cards */}
          <div className="flex-1 min-w-0 space-y-6">
            <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.market.searchStudents}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#287BFF]"
                />
              </div>

              <select
                value={fieldFilter}
                onChange={(e) => setFieldFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white focus:outline-none focus:border-[#287BFF]"
              >
                <option value="all">{t.market.academicField}: All</option>
                {fields.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white focus:outline-none focus:border-[#287BFF]"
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
                className="px-3 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white focus:outline-none focus:border-[#287BFF]"
              >
                <option value="newest">Sort: Featured</option>
                <option value="rate_asc">Sort: Lowest Rate</option>
                <option value="rate_desc">Sort: Highest Rate</option>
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
                <Sparkles className="w-8 h-8 text-[#287BFF] mx-auto" />
                <h2 className="font-display text-xl font-semibold text-white">
                  {students.length === 0
                    ? 'Student Talent Directory Ready'
                    : 'No matching student profiles'}
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  {students.length === 0
                    ? 'Students can create their public profile upon registration, or an administrator can populate starter talent profiles.'
                    : 'Try widening your skill category, rate cap, or location filters.'}
                </p>
                {isAdmin && students.length === 0 && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeed}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-xs font-semibold text-white cursor-pointer"
                  >
                    {seeding ? 'Populating...' : 'Populate Starter Catalog'}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filtered.map((student) => {
                  const initials = student.fullName
                    .split(/\s+/)
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <article
                      key={student.uid}
                      className="h-[340px] rounded-2xl bg-[#171923]/85 backdrop-blur-md border border-white/[0.08] hover:border-[#287BFF]/50 p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1"
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-11 h-11 rounded-full bg-gradient-to-br ${avatarGradient(
                                student.avatarHue,
                              )} flex items-center justify-center font-display text-sm font-bold text-white shrink-0`}
                            >
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-display text-base font-semibold text-white truncate">
                                {student.fullName}
                              </h3>
                              <p className="text-xs text-slate-400 truncate flex items-center gap-1">
                                <GraduationCap className="w-3.5 h-3.5 shrink-0 text-[#A855F7]" />
                                <span className="truncate">{student.university}</span>
                              </p>
                            </div>
                          </div>
                          <span className="font-mono-tabular text-sm font-semibold text-white shrink-0">
                            ${student.hourlyRate}/hr
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <p className="text-sm font-medium text-[#287BFF] truncate">
                            {student.mainSkill}
                          </p>
                          <p className="text-xs text-slate-400 truncate">
                            {student.academicField} · {student.experienceLevel} · {student.location}
                          </p>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                          {student.bio}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400">{student.availability}</span>
                        <Link
                          to={`/students/${student.uid}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-xs font-semibold text-white hover:brightness-110 transition-all whitespace-nowrap shrink-0"
                        >
                          <span>{t.market.viewProfile}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
