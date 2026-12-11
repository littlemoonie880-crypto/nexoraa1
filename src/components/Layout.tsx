import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { isSafeUrl, logOut, resendVerification } from '../lib/firebase.ts';
import type { SupportedLang } from '../types/models.ts';

export function TopNav() {
  const { firebaseUser, userRecord } = useAuth();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [failedNavAvatarUrl, setFailedNavAvatarUrl] = useState('');

  const rawNavAvatar =
    userRecord?.avatarUrl ||
    (firebaseUser?.photoURL && isSafeUrl(firebaseUser.photoURL) ? firebaseUser.photoURL : '');
  const navAvatar = rawNavAvatar && failedNavAvatarUrl !== rawNavAvatar ? rawNavAvatar : '';

  const primaryNavLinks = [
    { to: '/', label: t.nav.home },
    { to: '/marketplace/students', label: t.nav.forStudents },
    { to: '/marketplace/companies', label: t.nav.forCompanies },
  ];

  const rightNavLinks = [
    { to: '/about', label: t.nav.about },
    { to: '/contact', label: t.nav.contact },
  ];

  const navLinks = [...primaryNavLinks, ...rightNavLinks];

  const renderNavLink = (item: { to: string; label: string }) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        `relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 ${
          isActive ? 'text-white' : 'text-slate-400 hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span>{item.label}</span>
          {isActive && (
            <motion.span
              layoutId="nav-underline"
              className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-gradient-to-r from-[#A855F7] to-[#287BFF]"
            />
          )}
        </>
      )}
    </NavLink>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#050508]/75 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand */}
        <Link
          to="/"
          aria-label="NEXORA Home"
          className="inline-flex h-11 items-center justify-center overflow-hidden shrink-0"
        >
          <img
            src="/assets/aistudio/Pastel_Nexora_Gradient_Education_Logo_47234029.png"
            alt="NEXORA"
            referrerPolicy="no-referrer"
            className="h-[64px] w-auto max-w-none object-contain select-none drop-shadow-[0_0_10px_rgba(241,245,249,0.52)] drop-shadow-[0_0_20px_rgba(168,85,247,0.32)]"
          />
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          {primaryNavLinks.map(renderNavLink)}
        </nav>

        {/* Zone 3: Right-aligned utility links + Primary Action */}
        <div className="flex items-center gap-6 shrink-0">
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            {rightNavLinks.map(renderNavLink)}
          </div>

          {firebaseUser ? (
            <Link
              to="/profile"
              title={userRecord?.displayName || firebaseUser.displayName || firebaseUser.email || t.nav.profile}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:brightness-110 transition-all shadow-[0_0_24px_rgba(40,123,255,0.28)]"
            >
              {navAvatar ? (
                <img
                  src={navAvatar}
                  alt={userRecord?.displayName || firebaseUser.displayName || 'Profile'}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedNavAvatarUrl(navAvatar)}
                  className="w-4 h-4 rounded-full object-cover border border-white/40 shrink-0"
                />
              ) : (
                <UserCircle className="w-3.5 h-3.5" />
              )}
              <span>{t.nav.profile}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center px-5 py-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:brightness-110 transition-all shadow-[0_0_24px_rgba(168,85,247,0.28)]"
            >
              {t.nav.login}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-white/10 text-slate-200 hover:bg-white/5"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="md:hidden border-t border-white/10 bg-[#050508]/95 backdrop-blur-xl px-4 py-4 space-y-2"
          >
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              {firebaseUser ? (
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white"
                >
                  {t.nav.profile}
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-semibold text-white"
                  >
                    {t.nav.login}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl border border-white/15 text-sm font-medium text-slate-200"
                  >
                    {t.nav.register}
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export function Footer() {
  const { lang, setLang, t } = useI18n();
  const langs: { code: SupportedLang; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'fr', label: 'FR' },
    { code: 'ar', label: 'AR' },
  ];

  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#050508]/78 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/Pastel_Nexora_Gradient_Education_Logo_47234029.png"
              alt="NEXORA"
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain rounded-lg bg-white/95 px-2.5 py-1"
            />
          </div>
          <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
            International student and company opportunity platform bridging university talent and verified organizations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
          <Link to="/marketplace/students" className="hover:text-white transition-colors">
            {t.nav.forStudents}
          </Link>
          <Link to="/marketplace/companies" className="hover:text-white transition-colors">
            {t.nav.forCompanies}
          </Link>
          <Link to="/about" className="hover:text-white transition-colors">
            {t.nav.about}
          </Link>
          <Link to="/contact" className="hover:text-white transition-colors">
            {t.nav.contact}
          </Link>
          <Link to="/register" className="hover:text-white transition-colors">
            {t.nav.register}
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#171923] p-1">
            {langs.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLang(item.code)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  lang === item.code
                    ? 'bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">© {new Date().getFullYear()} NEXORA</span>
        </div>
      </div>
    </footer>
  );
}

export function PageWrapper({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 min-h-[calc(100vh-140px)]"
      >
        {children}
      </motion.main>
    </AnimatePresence>
  );
}

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <TopNav />
      <PageWrapper>{children}</PageWrapper>
      <Footer />
    </div>
  );
}

interface SidebarLink {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function DashboardLayout({
  title,
  roleLabel,
  children,
}: {
  title: string;
  roleLabel: string;
  children: React.ReactNode;
}) {
  const { userRecord, isAdmin, firebaseUser, isEmailVerified, unreadCount, refreshUserState } =
    useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [failedSidebarAvatarUrl, setFailedSidebarAvatarUrl] = useState('');
  const [verifyMsg, setVerifyMsg] = useState('');

  const rawSidebarAvatar =
    userRecord?.avatarUrl ||
    (firebaseUser?.photoURL && isSafeUrl(firebaseUser.photoURL) ? firebaseUser.photoURL : '');
  const sidebarAvatar =
    rawSidebarAvatar && failedSidebarAvatarUrl !== rawSidebarAvatar ? rawSidebarAvatar : '';
  const sidebarDisplayName =
    userRecord?.displayName || firebaseUser?.displayName || firebaseUser?.email || 'NEXORA Member';

  const location = useLocation();

  const studentLinks: SidebarLink[] = [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/profile', label: 'Marketplace Profile', icon: Sparkles },
    { to: '/student/applications', label: 'My Applications', icon: FolderKanban },
    { to: '/student/saved', label: 'Saved Opportunities', icon: Bookmark },
    { to: '/student/skills', label: 'My Skills', icon: Compass },
    { to: '/student/skills/new', label: 'Create New Skill', icon: PlusCircle },
    { to: '/student/messages', label: 'Messages', icon: MessageSquare },
    { to: '/student/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
  ];

  const companyLinks: SidebarLink[] = [
    { to: '/company/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/company/profile', label: 'Company Profile', icon: Building2 },
    { to: '/company/opportunities', label: 'My Opportunities', icon: Briefcase },
    { to: '/company/opportunities/new', label: 'Publish Opportunity', icon: PlusCircle },
    { to: '/company/applications', label: 'Student Applications', icon: FolderKanban },
    { to: '/company/saved', label: 'Saved Students', icon: Bookmark },
    { to: '/company/messages', label: 'Messages', icon: MessageSquare },
    { to: '/company/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
  ];

  const adminLinks: SidebarLink[] = [
    { to: '/admin', label: 'Admin Dashboard', icon: LayoutDashboard },
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/admin/verification', label: 'Company Verification', icon: ShieldCheck },
    { to: '/admin/opportunities', label: 'Opportunity Management', icon: Briefcase },
    { to: '/admin/categories', label: 'Category Management', icon: Compass },
    { to: '/admin/reports', label: 'Reports & Contact', icon: Bell },
  ];

  const links =
    roleLabel === 'Admin'
      ? adminLinks
      : userRecord?.role === 'company'
        ? companyLinks
        : studentLinks;

  const isSettingsRoute =
    location.pathname === '/settings' ||
    location.pathname === '/student/settings' ||
    location.pathname === '/company/settings';

  const handleLogout = async () => {
    await logOut();
    navigate('/');
  };

  const handleResend = async () => {
    try {
      await resendVerification();
      setVerifyMsg('Verification email sent. Check your inbox, then click Refresh Status.');
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'Unable to send verification email.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav />
      <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-8">
        {/* Mobile Sidebar Toggle */}
        <div className="lg:hidden flex items-center justify-between rounded-2xl bg-[#171923]/90 border border-white/10 px-4 py-3">
          <span className="text-sm font-medium text-white">{roleLabel} Workspace</span>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="text-xs px-3 py-1.5 rounded-lg border border-white/15 text-slate-200 cursor-pointer"
          >
            {sidebarOpen ? 'Hide Menu' : 'Menu'}
          </button>
        </div>

        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-64 shrink-0`}
        >
          <div className="rounded-2xl bg-[#171923]/85 backdrop-blur-md border border-white/[0.08] p-4 flex flex-col justify-between lg:min-h-[calc(100vh-190px)]">
            <div className="space-y-1">
              <div className="px-3 py-2 mb-2 border-b border-white/[0.06] flex items-center gap-2.5">
                {sidebarAvatar ? (
                  <img
                    src={sidebarAvatar}
                    alt={sidebarDisplayName}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedSidebarAvatarUrl(sidebarAvatar)}
                    className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#A855F7]/30 to-[#287BFF]/30 border border-white/15 flex items-center justify-center text-xs font-semibold text-white shrink-0">
                    {sidebarDisplayName[0]?.toUpperCase() || 'N'}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400">{roleLabel} Workspace</p>
                  <p className="text-sm font-semibold text-white truncate">
                    {sidebarDisplayName}
                  </p>
                </div>
              </div>

              {links.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin'}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-gradient-to-r from-[#A855F7]/20 to-[#287BFF]/20 text-white border border-[#A855F7]/40'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span className="font-mono-tabular text-xs text-[#FF3CAC] font-semibold">
                        {item.badge}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}

              {isAdmin && roleLabel !== 'Admin' && (
                <Link
                  to="/admin"
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#A855F7] hover:bg-white/5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Admin Console</span>
                </Link>
              )}
            </div>

            {/* Bottom-Left Pinned Account Section: My Profile & Settings */}
            <div className="mt-6 pt-3 border-t border-white/[0.08] space-y-1">
              <NavLink
                to="/profile"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-gradient-to-r from-[#A855F7]/20 to-[#287BFF]/20 text-white border border-[#A855F7]/40'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                <UserCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">My Profile</span>
              </NavLink>

              <NavLink
                to="/settings"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive || isSettingsRoute
                      ? 'bg-gradient-to-r from-[#A855F7]/20 to-[#287BFF]/20 text-white border border-[#A855F7]/40'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span className="truncate">Settings</span>
              </NavLink>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full mt-1 flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <section className="flex-1 min-w-0 space-y-6">
          {firebaseUser && !isEmailVerified && (
            <div className="rounded-2xl bg-[#171923] border border-amber-500/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-amber-300">Email Verification Required</p>
                <p className="text-xs text-slate-300">
                  Verify your email address to publish profiles, apply for opportunities, or send messages.
                </p>
                {verifyMsg && <p className="text-xs text-[#A855F7]">{verifyMsg}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResend}
                  className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-white hover:bg-white/5 cursor-pointer"
                >
                  Resend Link
                </button>
                <button
                  type="button"
                  onClick={refreshUserState}
                  className="px-3 py-1.5 rounded-lg bg-[#287BFF] text-xs font-medium text-white hover:brightness-110 cursor-pointer"
                >
                  Refresh Status
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              {title}
            </h1>
            <span className="text-xs text-slate-400">{roleLabel} Portal</span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            {children}
          </motion.div>
        </section>
      </div>
      <Footer />
    </div>
  );
}
