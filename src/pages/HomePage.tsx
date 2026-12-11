import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Briefcase, Building2, CheckCircle2, GraduationCap, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { listOpenOpportunities, listPublicStudents } from '../services/firestoreService.ts';

export default function HomePage() {
  const { t } = useI18n();
  const [stats, setStats] = useState({ opportunities: 0, students: 0 });

  useEffect(() => {
    let active = true;
    Promise.all([listOpenOpportunities(), listPublicStudents()])
      .then(([opps, studs]) => {
        if (active) setStats({ opportunities: opps.length, students: studs.length });
      })
      .catch(() => {
        // Keep 0 counts cleanly if uninitialized
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="max-w-3xl space-y-7 lg:space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5 lg:space-y-6"
          >
            <p className="text-xs font-medium tracking-wide text-[#A855F7]">
              NEXORA International Talent Platform
            </p>

            <h1
              className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              {t.hero.headline}
            </h1>

            <p className="text-base lg:text-lg text-slate-300 leading-relaxed max-w-2xl">
              {t.hero.subtext}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-center gap-3.5 lg:gap-4"
          >
            <Link
              to="/marketplace/students"
              className="group inline-flex items-center gap-2.5 px-5 lg:px-6 py-3 lg:py-3.5 rounded-xl bg-gradient-to-r from-[#A855F7] via-[#7E5BEF] to-[#287BFF] text-sm font-semibold text-white shadow-[0_0_32px_rgba(168,85,247,0.35)] hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <span>{t.hero.exploreOpportunities}</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>

            <Link
              to="/marketplace/companies"
              className="group inline-flex items-center gap-2.5 px-5 lg:px-6 py-3 lg:py-3.5 rounded-xl bg-[#171923]/90 border border-white/15 text-sm font-semibold text-white hover:border-[#287BFF]/60 hover:bg-[#171923] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <span>{t.hero.findStudentTalent}</span>
              <ArrowRight className="w-4 h-4 text-[#287BFF] transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </motion.div>

          <div className="pt-4 border-t border-white/[0.08] grid grid-cols-3 gap-4 lg:gap-6 max-w-lg">
            <div>
              <p className="font-display text-2xl lg:text-[1.7rem] font-bold tracking-tight text-white">
                {stats.opportunities > 0 ? stats.opportunities : 'Live'}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400 mt-1.5">
                Open Opportunities
              </p>
            </div>
            <div>
              <p className="font-display text-2xl lg:text-[1.7rem] font-bold tracking-tight text-white">
                {stats.students > 0 ? stats.students : 'Verified'}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400 mt-1.5">
                Student Profiles
              </p>
            </div>
            <div>
              <p className="font-display text-2xl lg:text-[1.7rem] font-bold tracking-tight text-white">
                EN · FR · AR
              </p>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400 mt-1.5">
                Multilingual + RTL
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Destination Gateways */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/marketplace/students"
            className="group rounded-2xl bg-[#171923]/80 backdrop-blur-md border border-white/[0.08] p-7 hover:border-[#A855F7]/50 transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#A855F7]/15 border border-[#A855F7]/30 flex items-center justify-center text-[#A855F7]">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-semibold text-white">Student Marketplace</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Filter verified internships, training sprints, and industry projects by field, compensation, and location.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#A855F7]">
              Open Marketplace <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>

          <Link
            to="/marketplace/companies"
            className="group rounded-2xl bg-[#171923]/80 backdrop-blur-md border border-white/[0.08] p-7 hover:border-[#287BFF]/50 transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#287BFF]/15 border border-[#287BFF]/30 flex items-center justify-center text-[#287BFF]">
                <Building2 className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-semibold text-white">Company Talent Hub</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Discover university specialists, inspect published skill offerings, shortlist candidates, and message directly.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#287BFF]">
              Browse Talent <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>

          <Link
            to="/register"
            className="group rounded-2xl bg-[#171923]/80 backdrop-blur-md border border-white/[0.08] p-7 hover:border-[#FF3CAC]/50 transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF3CAC]/15 border border-[#FF3CAC]/30 flex items-center justify-center text-[#FF3CAC]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-semibold text-white">Role-Based Workspaces</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Dedicated student, company, and verification portals with real applications, wishlists, and live messaging.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF3CAC]">
              Create Account <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        </div>

        {/* Concise Verification & Architecture Strip */}
        <div className="mt-8 rounded-2xl bg-[#171923]/60 border border-white/[0.07] px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#A855F7]" />
              Admin-verified company badges
            </span>
            <span className="inline-flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#287BFF]" />
              End-to-end application tracking
            </span>
          </div>
          <Link to="/about" className="text-xs font-medium text-slate-300 hover:text-white underline underline-offset-4">
            Explore Platform Architecture
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
