import { Link } from 'react-router-dom';
import { ArrowRight, Globe2, Layers, Lock, Sparkles } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';

export default function AboutPage() {
  const pillars = [
    {
      index: '01.',
      title: 'Academic-to-Industry Pipeline',
      body: 'Universities produce exceptional research and engineering talent, yet students often lack direct channels to vetted teams. NEXORA structures internships, training tracks, and scoped technical projects in one unified workflow.',
      icon: Layers,
    },
    {
      index: '02.',
      title: 'Verified Trust & Role Isolation',
      body: 'Companies undergo administrative verification before receiving public trust markers, while private user records and direct messages remain strictly isolated by authenticated role boundaries.',
      icon: Lock,
    },
    {
      index: '03.',
      title: 'International Multilingual Reach',
      body: 'Designed from day one for cross-border collaboration with English, French, and right-to-left Arabic interface support across student and employer workspaces.',
      icon: Globe2,
    },
    {
      index: '04.',
      title: 'Skill-First Discovery',
      body: 'Students do not rely solely on static CVs. They publish concrete skill packages with transparent pricing, delivery timelines, and portfolio evidence so companies can hire with clarity.',
      icon: Sparkles,
    },
  ];

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium text-[#A855F7]">About NEXORA</p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white tracking-tight" style={{ textWrap: 'balance' }}>
              Bridging university ambition and verified global industry.
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
              NEXORA is an international two-sided talent platform engineered to help students launch meaningful careers through real internships, mentorship sprints, and skill-based project engagements.
            </p>
            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                to="/marketplace/students"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white"
              >
                Explore Opportunities <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/15 text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                Partner With Us
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="flex flex-col items-center gap-4">
              <img
                src="/assets/aistudio/Pastel_Nexora_Gradient_Education_Logo_47234029.png"
                alt="NEXORA Brand Mark"
                referrerPolicy="no-referrer"
                className="w-72 sm:w-80 h-auto object-contain select-none drop-shadow-[0_0_14px_rgba(196,181,253,0.42)]"
              />
              <p className="text-xs text-slate-400 text-center leading-relaxed max-w-xs">
                Built for European, MENA, and North American university talent networks and technology employers.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.index}
                className="rounded-2xl bg-[#171923]/80 border border-white/[0.08] p-7 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-sm text-[#A855F7] font-semibold">
                    {item.index}
                  </span>
                  <Icon className="w-5 h-5 text-slate-400" />
                </div>
                <h2 className="font-display text-xl font-semibold text-white">{item.title}</h2>
                <p className="text-sm text-slate-400 leading-relaxed">{item.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </PublicLayout>
  );
}
