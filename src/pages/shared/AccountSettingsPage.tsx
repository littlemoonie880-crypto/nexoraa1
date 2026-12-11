import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronDown,
  FileText,
  Globe,
  HelpCircle,
  KeyRound,
  Laptop,
  LifeBuoy,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Palette,
  Save,
  Shield,
  ShieldAlert,
  Smartphone,
  Sun,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useI18n } from '../../context/I18nContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import {
  changeUserEmail,
  changeUserPassword,
  deleteOwnAuthAccount,
  hasPasswordProvider,
  logOut,
  resetPassword,
} from '../../lib/firebase.ts';
import {
  deleteOwnAccountData,
  getOrCreateBrowserSessionId,
  listUserSessions,
  logoutAllUserDevices,
  requestAccountDeletion,
  revokeUserSession,
  submitContactMessage,
  submitReport,
  updateUserPreferences,
} from '../../services/firestoreService.ts';
import type {
  AccentTheme,
  InfoVisibility,
  SupportedLang,
  ThemeMode,
  UserSession,
} from '../../types/models.ts';

type SettingsTab =
  | 'account'
  | 'appearance'
  | 'notifications'
  | 'privacy'
  | 'language'
  | 'support';

const TIMEZONES = [
  'UTC',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Zurich',
  'America/New_York',
  'America/Toronto',
  'Asia/Dubai',
  'Asia/Riyadh',
  'Africa/Algiers',
  'Africa/Casablanca',
  'Asia/Singapore',
];

const CURRENCIES = [
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
  { code: 'CHF', label: 'CHF — Swiss Franc' },
  { code: 'AED', label: 'AED — UAE Dirham' },
  { code: 'MAD', label: 'MAD — Moroccan Dirham' },
  { code: 'DZD', label: 'DZD (د.ج) — Algerian Dinar' },
];

const HELP_FAQS = [
  {
    q: 'How do I verify my student or company profile on NEXORA?',
    a: 'Verify your account email via the link sent at registration. Companies can then submit profile details for administrative verification to earn the Verified Organization badge.',
  },
  {
    q: 'How do I control who can see my personal contact details?',
    a: 'Open Privacy & Security in Settings to toggle directory visibility and restrict email, phone, and personal information to Everyone, Verified Companies Only, or Private.',
  },
  {
    q: 'What happens when I click Logout from all devices?',
    a: 'NEXORA clears your active device session records, increments your security session epoch so any other open browser sessions automatically sign out, and logs out this device.',
  },
  {
    q: 'How do I publish a skill offering or internship opportunity?',
    a: 'Students can use "Create New Skill" from the left sidebar, while Companies can use "Publish Opportunity" once their organization profile is saved.',
  },
];

function formatTimestamp(ts: unknown): string {
  try {
    if (
      ts &&
      typeof ts === 'object' &&
      'toDate' in ts &&
      typeof (ts as { toDate: () => Date }).toDate === 'function'
    ) {
      return (ts as { toDate: () => Date }).toDate().toLocaleString();
    }
  } catch {
    // Ignore
  }
  return 'Just now';
}

export default function AccountSettingsPage({
  roleLabel,
}: {
  roleLabel?: 'Student' | 'Company' | 'Admin';
}) {
  const navigate = useNavigate();
  const { firebaseUser, userRecord, isAdmin, refreshUserState } = useAuth();
  const { lang, setLang } = useI18n();
  const { themeMode, accentTheme, compactMode, reducedMotion, applyAppearance } = useTheme();

  const effectiveRoleLabel: 'Student' | 'Company' | 'Admin' =
    roleLabel || (isAdmin ? 'Admin' : userRecord?.role === 'company' ? 'Company' : 'Student');

  const [activeTab, setActiveTab] = useState<SettingsTab>('account');

  // Account state
  const [displayName, setDisplayName] = useState(userRecord?.displayName || '');
  const [username, setUsername] = useState(userRecord?.username || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newEmail, setNewEmail] = useState(firebaseUser?.email || '');
  const [emailReauthPw, setEmailReauthPw] = useState('');

  // Appearance state
  const [draftTheme, setDraftTheme] = useState<ThemeMode>(userRecord?.themeMode || themeMode);
  const [draftAccent, setDraftAccent] = useState<AccentTheme>(
    userRecord?.accentTheme || accentTheme,
  );
  const [draftCompact, setDraftCompact] = useState<boolean>(
    userRecord?.compactMode ?? compactMode,
  );
  const [draftReducedMotion, setDraftReducedMotion] = useState<boolean>(
    userRecord?.reducedMotion ?? reducedMotion,
  );

  // Notifications state
  const [emailNotifications, setEmailNotifications] = useState(
    userRecord?.emailNotifications ?? true,
  );
  const [platformNotifications, setPlatformNotifications] = useState(
    userRecord?.platformNotifications ?? true,
  );
  const [notifyMessages, setNotifyMessages] = useState(userRecord?.notifyMessages ?? true);
  const [notifyOpportunities, setNotifyOpportunities] = useState(
    userRecord?.notifyOpportunities ?? true,
  );
  const [notifyApplications, setNotifyApplications] = useState(
    userRecord?.notifyApplications ?? true,
  );
  const [notifyUpdates, setNotifyUpdates] = useState(userRecord?.notifyUpdates ?? true);

  // Privacy & Security state
  const [profileVisible, setProfileVisible] = useState(userRecord?.profileVisible ?? true);
  const [infoVisibility, setInfoVisibility] = useState<InfoVisibility>(
    userRecord?.infoVisibility || 'companies',
  );
  const [showEmailOnProfile, setShowEmailOnProfile] = useState(
    userRecord?.showEmailOnProfile ?? false,
  );
  const [showPhoneOnProfile, setShowPhoneOnProfile] = useState(
    userRecord?.showPhoneOnProfile ?? false,
  );
  const [loginAlerts, setLoginAlerts] = useState(userRecord?.loginAlerts ?? true);
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  // Language & Region state
  const [preferredLang, setPreferredLang] = useState<SupportedLang>(
    userRecord?.preferredLang || lang,
  );
  const [country, setCountry] = useState(userRecord?.country || 'United Kingdom');
  const [timezone, setTimezone] = useState(
    userRecord?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  );
  const [currency, setCurrency] = useState(userRecord?.currency || 'USD');

  // Help & Support state
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [supportSubject, setSupportSubject] = useState('');
  const [supportBody, setSupportBody] = useState('');
  const [bugReason, setBugReason] = useState('');
  const [bugDetails, setBugDetails] = useState('');
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  // Account Deletion state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteSubmitted, setDeleteSubmitted] = useState(false);

  // Feedback state
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const currentBrowserSessionId = getOrCreateBrowserSessionId();
  const usesPassword = hasPasswordProvider();

  const loadSessions = useCallback(async () => {
    if (!firebaseUser) return;
    setLoadingSessions(true);
    try {
      const list = await listUserSessions(firebaseUser.uid);
      setSessions(list);
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (!userRecord) return;
    setDisplayName(userRecord.displayName || '');
    setUsername(userRecord.username || '');
    setNewEmail(firebaseUser?.email || userRecord.email || '');
    setDraftTheme(userRecord.themeMode || themeMode);
    setDraftAccent(userRecord.accentTheme || accentTheme);
    setDraftCompact(userRecord.compactMode ?? compactMode);
    setDraftReducedMotion(userRecord.reducedMotion ?? reducedMotion);
    setEmailNotifications(userRecord.emailNotifications ?? true);
    setPlatformNotifications(userRecord.platformNotifications ?? true);
    setNotifyMessages(userRecord.notifyMessages ?? true);
    setNotifyOpportunities(userRecord.notifyOpportunities ?? true);
    setNotifyApplications(userRecord.notifyApplications ?? true);
    setNotifyUpdates(userRecord.notifyUpdates ?? true);
    setProfileVisible(userRecord.profileVisible ?? true);
    setInfoVisibility(userRecord.infoVisibility || 'companies');
    setShowEmailOnProfile(userRecord.showEmailOnProfile ?? false);
    setShowPhoneOnProfile(userRecord.showPhoneOnProfile ?? false);
    setLoginAlerts(userRecord.loginAlerts ?? true);
    setPreferredLang(userRecord.preferredLang || lang);
    setCountry(userRecord.country || 'United Kingdom');
    setTimezone(userRecord.timezone || 'UTC');
    setCurrency(userRecord.currency || 'USD');
  }, [userRecord, firebaseUser?.email]);

  useEffect(() => {
    if (activeTab === 'privacy') {
      void loadSessions();
    }
  }, [activeTab, loadSessions]);

  const clearBanners = () => {
    setStatusMsg('');
    setErrorMsg('');
  };

  const handleSaveAccountInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearBanners();
    if (username && !/^[a-zA-Z0-9_.-]+$/.test(username.trim())) {
      setErrorMsg('Username can only use letters, numbers, dots, underscores, or hyphens.');
      return;
    }
    setSaving(true);
    try {
      await updateUserPreferences(firebaseUser.uid, {
        displayName: displayName.trim() || userRecord?.displayName || 'Member',
        username: username.trim(),
      });
      await refreshUserState();
      setStatusMsg('Account information updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save account information.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearBanners();
    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      await changeUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatusMsg('Your password has been updated securely.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!firebaseUser?.email) return;
    clearBanners();
    setSaving(true);
    try {
      await resetPassword(firebaseUser.email);
      setStatusMsg(`Password reset email sent to ${firebaseUser.email}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearBanners();
    const target = newEmail.trim();
    if (!target || !target.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (target === firebaseUser.email) {
      setErrorMsg('This is already your active email address.');
      return;
    }
    setSaving(true);
    try {
      await changeUserEmail(target, emailReauthPw || undefined);
      setEmailReauthPw('');
      setStatusMsg(
        `Verification link sent to ${target}. Confirm it in your inbox to complete the email change.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update email address.');
    } finally {
      setSaving(false);
    }
  };

  const handleImmediateAccountDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearBanners();
    if (deleteConfirmText.trim() !== 'DELETE') {
      setErrorMsg('Please type DELETE in uppercase to confirm account deletion.');
      return;
    }
    setSaving(true);
    try {
      await deleteOwnAccountData(firebaseUser.uid);
      await deleteOwnAuthAccount(deletePassword || undefined);
      navigate('/', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to delete account immediately.';
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitDeletionRequest = async () => {
    if (!firebaseUser?.email || deleteReason.trim().length < 3) {
      setErrorMsg('Please share a brief reason (at least 3 characters).');
      return;
    }
    clearBanners();
    setSaving(true);
    try {
      await requestAccountDeletion(firebaseUser.uid, firebaseUser.email, deleteReason);
      setDeleteSubmitted(true);
      await refreshUserState();
      setStatusMsg('Formal deletion request submitted for review.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit deletion request.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAppearance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearBanners();
    setSaving(true);
    try {
      applyAppearance({
        themeMode: draftTheme,
        accentTheme: draftAccent,
        compactMode: draftCompact,
        reducedMotion: draftReducedMotion,
      });
      await updateUserPreferences(firebaseUser.uid, {
        themeMode: draftTheme,
        accentTheme: draftAccent,
        compactMode: draftCompact,
        reducedMotion: draftReducedMotion,
      });
      await refreshUserState();
      setStatusMsg('Appearance preferences saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save appearance settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearBanners();
    setSaving(true);
    try {
      await updateUserPreferences(firebaseUser.uid, {
        emailNotifications,
        platformNotifications,
        notifyMessages,
        notifyOpportunities,
        notifyApplications,
        notifyUpdates,
      });
      await refreshUserState();
      setStatusMsg('Notification preferences updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save notification settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearBanners();
    setSaving(true);
    try {
      await updateUserPreferences(firebaseUser.uid, {
        profileVisible,
        infoVisibility,
        showEmailOnProfile,
        showPhoneOnProfile,
        loginAlerts,
      });
      await refreshUserState();
      setStatusMsg('Privacy and security preferences saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save privacy preferences.');
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    if (!firebaseUser) return;
    clearBanners();
    try {
      await revokeUserSession(firebaseUser.uid, sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setStatusMsg('Session removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove session.');
    }
  };

  const handleLogoutAllDevices = async () => {
    if (!firebaseUser) return;
    clearBanners();
    setSaving(true);
    try {
      await logoutAllUserDevices(firebaseUser.uid, userRecord?.sessionEpoch ?? 1);
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(`nexora_epoch_${firebaseUser.uid}`);
      }
      await logOut();
      navigate('/login', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign out all devices.');
      setSaving(false);
    }
  };

  const handleSaveLanguageRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearBanners();
    setSaving(true);
    try {
      setLang(preferredLang);
      await updateUserPreferences(firebaseUser.uid, {
        preferredLang,
        country,
        timezone,
        currency,
      });
      await refreshUserState();
      setStatusMsg('Language and regional preferences saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save language settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleContactSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearBanners();
    if (supportSubject.trim().length < 2 || supportBody.trim().length < 10) {
      setErrorMsg('Please include a subject and at least 10 characters in your message.');
      return;
    }
    setSaving(true);
    try {
      await submitContactMessage({
        name: userRecord?.displayName || firebaseUser.email || 'NEXORA User',
        email: firebaseUser.email || userRecord?.email || 'support@nexora.local',
        subject: `[Support] ${supportSubject.trim()}`,
        message: supportBody.trim(),
      });
      setSupportSubject('');
      setSupportBody('');
      setStatusMsg('Support inquiry sent. Our team will respond via email.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit support message.');
    } finally {
      setSaving(false);
    }
  };

  const handleReportProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearBanners();
    if (bugReason.trim().length < 3 || bugDetails.trim().length < 5) {
      setErrorMsg('Please provide a short title and description of the problem.');
      return;
    }
    setSaving(true);
    try {
      await submitReport({
        reporterId: firebaseUser.uid,
        targetType: 'platform',
        targetId: activeTab,
        reason: bugReason.trim(),
        details: bugDetails.trim(),
      });
      setBugReason('');
      setBugDetails('');
      setStatusMsg('Problem report submitted for technical review.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit problem report.');
    } finally {
      setSaving(false);
    }
  };

  const tabs: {
    id: SettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'account', label: 'Account Settings', icon: UserCog },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'privacy', label: 'Privacy & Security', icon: Shield },
    { id: 'language', label: 'Language & Region', icon: Globe },
    { id: 'support', label: 'Help & Support', icon: LifeBuoy },
  ];

  const filteredFaqs = HELP_FAQS.filter(
    (item) =>
      !faqQuery.trim() ||
      item.q.toLowerCase().includes(faqQuery.toLowerCase()) ||
      item.a.toLowerCase().includes(faqQuery.toLowerCase()),
  );

  return (
    <DashboardLayout title="Settings" roleLabel={effectiveRoleLabel}>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Organized Settings Category Navigation */}
        <div className="xl:col-span-3 rounded-2xl bg-[#171923]/85 backdrop-blur-md border border-white/[0.08] p-3 flex xl:flex-col gap-1.5 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  clearBanners();
                }}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#A855F7]/20 to-[#287BFF]/20 text-white border border-[#A855F7]/40'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#A855F7]' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Settings Panel Viewport */}
        <div className="xl:col-span-9 space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* 1. ACCOUNT SETTINGS */}
              {activeTab === 'account' && (
                <>
                  <form
                    onSubmit={handleSaveAccountInfo}
                    className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-7 space-y-5"
                  >
                    <div className="space-y-1">
                      <h2 className="font-display text-lg font-semibold text-white">
                        Account Information
                      </h2>
                      <p className="text-xs text-slate-400">
                        Manage your account identity, display name, and public handle.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">Display Name</label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">Username</label>
                        <input
                          type="text"
                          maxLength={40}
                          value={username}
                          onChange={(e) =>
                            setUsername(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, ''))
                          }
                          placeholder="username"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Saving...' : 'Save Account Info'}
                    </button>
                  </form>

                  {/* Email Update */}
                  <form
                    onSubmit={handleChangeEmail}
                    className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-7 space-y-4"
                  >
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#287BFF]" />
                      <h2 className="font-display text-lg font-semibold text-white">
                        Change Email Address
                      </h2>
                    </div>
                    <p className="text-xs text-slate-400">
                      Current email: <span className="text-slate-200">{firebaseUser?.email}</span>.
                      A confirmation link will be sent to verify the new address.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        type="email"
                        required
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="new-email@domain.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                      />
                      {usesPassword && (
                        <input
                          type="password"
                          value={emailReauthPw}
                          onChange={(e) => setEmailReauthPw(e.target.value)}
                          placeholder="Current password (if prompted)"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                        />
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-white hover:bg-white/5 cursor-pointer"
                    >
                      Send Verification to New Email
                    </button>
                  </form>

                  {/* Password Change */}
                  <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-7 space-y-4">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#A855F7]" />
                      <h2 className="font-display text-lg font-semibold text-white">
                        Change Password
                      </h2>
                    </div>

                    {usesPassword ? (
                      <form onSubmit={handleChangePassword} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <input
                            type="password"
                            required
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="Current password"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                          />
                          <input
                            type="password"
                            required
                            minLength={8}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="New password (min 8 chars)"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                          />
                          <input
                            type="password"
                            required
                            minLength={8}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm new password"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="submit"
                            disabled={saving}
                            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white cursor-pointer"
                          >
                            Update Password
                          </button>
                          <button
                            type="button"
                            onClick={handleSendResetEmail}
                            className="px-4 py-2.5 rounded-xl border border-white/15 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer"
                          >
                            Or Send Reset Email
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs text-slate-400">
                          You signed in with Google. You can also send a password setup/reset link to{' '}
                          <span className="text-slate-200">{firebaseUser?.email}</span>.
                        </p>
                        <button
                          type="button"
                          onClick={handleSendResetEmail}
                          className="px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-white hover:bg-white/5 cursor-pointer"
                        >
                          Send Password Setup Email
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Delete Account with Confirmation Step */}
                  <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-rose-500/25 p-6 sm:p-7 space-y-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      <h2 className="font-display text-lg font-semibold text-rose-300">
                        Delete Account
                      </h2>
                    </div>

                    {deleteSubmitted || userRecord?.status === 'pending_deletion' ? (
                      <p className="text-xs text-amber-300">
                        Your formal account deletion request is pending processing by NEXORA administration.
                      </p>
                    ) : !showDeleteConfirm ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <p className="text-xs text-slate-400">
                          Permanently delete your account, personal profile data, and active sessions. This cannot be undone.
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(true)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete Account
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleImmediateAccountDelete}
                        className="rounded-xl bg-[#08090D] border border-rose-500/35 p-5 space-y-4"
                      >
                        <p className="text-xs font-medium text-rose-200">
                          Confirm permanent deletion by typing <span className="font-mono-tabular font-bold">DELETE</span> below.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            required
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                            placeholder='Type "DELETE" to confirm'
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#171923] border border-rose-500/30 text-xs text-white"
                          />
                          {usesPassword && (
                            <input
                              type="password"
                              value={deletePassword}
                              onChange={(e) => setDeletePassword(e.target.value)}
                              placeholder="Enter password to verify"
                              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171923] border border-white/10 text-xs text-white"
                            />
                          )}
                        </div>
                        <textarea
                          rows={2}
                          value={deleteReason}
                          onChange={(e) => setDeleteReason(e.target.value)}
                          placeholder="Optional feedback or reason for leaving..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#171923] border border-white/10 text-xs text-white"
                        />
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="submit"
                            disabled={saving}
                            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
                          >
                            {saving ? 'Deleting...' : 'Permanently Delete Account'}
                          </button>
                          <button
                            type="button"
                            onClick={handleSubmitDeletionRequest}
                            disabled={saving}
                            className="px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-slate-300 hover:bg-white/5 cursor-pointer"
                          >
                            Submit Admin Deletion Request Instead
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowDeleteConfirm(false);
                              setDeleteConfirmText('');
                              setDeletePassword('');
                            }}
                            className="px-3 py-2 text-xs text-slate-400 hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </>
              )}

              {/* 2. APPEARANCE */}
              {activeTab === 'appearance' && (
                <form
                  onSubmit={handleSaveAppearance}
                  className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-7 space-y-6"
                >
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-semibold text-white">
                      Appearance & Interface
                    </h2>
                    <p className="text-xs text-slate-400">
                      Customize light or dark surface mode, accent highlights, and motion density.
                    </p>
                  </div>

                  {/* Theme Mode */}
                  <div className="space-y-2.5">
                    <label className="text-xs font-medium text-slate-300">Display Mode</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { id: 'dark' as const, label: 'Dark Mode', desc: 'Signature deep luxury UI', icon: Moon },
                        { id: 'light' as const, label: 'Light Mode', desc: 'Crisp high-daylight canvas', icon: Sun },
                        { id: 'system' as const, label: 'System Sync', desc: 'Follow OS preference', icon: Monitor },
                      ].map((mode) => {
                        const Icon = mode.icon;
                        const active = draftTheme === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => {
                              setDraftTheme(mode.id);
                              applyAppearance({ themeMode: mode.id });
                            }}
                            className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                              active
                                ? 'bg-[#A855F7]/15 border-[#A855F7]/50 text-white'
                                : 'bg-[#08090D] border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <Icon className="w-4 h-4 text-[#A855F7] mb-2" />
                            <p className="text-xs font-semibold text-white">{mode.label}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{mode.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Accent Palette */}
                  <div className="space-y-2.5">
                    <label className="text-xs font-medium text-slate-300">Accent Theme</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { id: 'purple' as const, label: 'Neon Violet', swatch: 'bg-[#A855F7]' },
                        { id: 'blue' as const, label: 'Electric Blue', swatch: 'bg-[#287BFF]' },
                        { id: 'pink' as const, label: 'Aurora Pink', swatch: 'bg-[#FF3CAC]' },
                        { id: 'emerald' as const, label: 'Cyber Emerald', swatch: 'bg-emerald-500' },
                      ].map((accent) => {
                        const active = draftAccent === accent.id;
                        return (
                          <button
                            key={accent.id}
                            type="button"
                            onClick={() => {
                              setDraftAccent(accent.id);
                              applyAppearance({ accentTheme: accent.id });
                            }}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer ${
                              active
                                ? 'bg-white/10 border-[#A855F7]/50 text-white'
                                : 'bg-[#08090D] border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <span className={`w-3.5 h-3.5 rounded-full ${accent.swatch}`} />
                            <span>{accent.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interface Preferences */}
                  <div className="space-y-3 pt-1">
                    <label className="text-xs font-medium text-slate-300">Interface Preferences</label>
                    <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#08090D] border border-white/10 cursor-pointer">
                      <div>
                        <p className="text-xs font-medium text-white">Compact Workspace Density</p>
                        <p className="text-[11px] text-slate-400">
                          Tightens card padding for displaying more information at once.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={draftCompact}
                        onChange={(e) => {
                          setDraftCompact(e.target.checked);
                          applyAppearance({ compactMode: e.target.checked });
                        }}
                        className="accent-[#A855F7] w-4 h-4"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#08090D] border border-white/10 cursor-pointer">
                      <div>
                        <p className="text-xs font-medium text-white">Reduce Motion & Transitions</p>
                        <p className="text-[11px] text-slate-400">
                          Minimizes parallax, floating keyframes, and transition effects.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={draftReducedMotion}
                        onChange={(e) => {
                          setDraftReducedMotion(e.target.checked);
                          applyAppearance({ reducedMotion: e.target.checked });
                        }}
                        className="accent-[#287BFF] w-4 h-4"
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Appearance'}
                  </button>
                </form>
              )}

              {/* 3. NOTIFICATIONS */}
              {activeTab === 'notifications' && (
                <form
                  onSubmit={handleSaveNotifications}
                  className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-7 space-y-5"
                >
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-semibold text-white">
                      Notification Preferences
                    </h2>
                    <p className="text-xs text-slate-400">
                      Control how NEXORA delivers alerts for messages, opportunities, and applications.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        label: 'Email Notifications',
                        desc: 'Receive summaries and critical security or application updates via email.',
                        checked: emailNotifications,
                        onChange: setEmailNotifications,
                      },
                      {
                        label: 'Platform In-App Notifications',
                        desc: 'Show live unread notification badges and alerts inside your workspace.',
                        checked: platformNotifications,
                        onChange: setPlatformNotifications,
                      },
                      {
                        label: 'Direct Messages',
                        desc: 'Notify when a student or verified company sends you a message.',
                        checked: notifyMessages,
                        onChange: setNotifyMessages,
                      },
                      {
                        label: 'New Opportunities & Matches',
                        desc: 'Receive alerts for internships, training sprints, and matching listings.',
                        checked: notifyOpportunities,
                        onChange: setNotifyOpportunities,
                      },
                      {
                        label: 'Application Status Changes',
                        desc: 'Notify immediately when applications are reviewed, shortlisted, or accepted.',
                        checked: notifyApplications,
                        onChange: setNotifyApplications,
                      },
                      {
                        label: 'Platform Updates & Announcements',
                        desc: 'Occasional announcements on new NEXORA features and verification updates.',
                        checked: notifyUpdates,
                        onChange: setNotifyUpdates,
                      },
                    ].map((row) => (
                      <label
                        key={row.label}
                        className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#08090D] border border-white/10 cursor-pointer"
                      >
                        <div>
                          <p className="text-xs font-medium text-white">{row.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{row.desc}</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={row.checked}
                          onChange={(e) => row.onChange(e.target.checked)}
                          className="accent-[#A855F7] w-4 h-4 shrink-0"
                        />
                      </label>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Notifications'}
                  </button>
                </form>
              )}

              {/* 4. PRIVACY & SECURITY */}
              {activeTab === 'privacy' && (
                <>
                  <form
                    onSubmit={handleSavePrivacy}
                    className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-7 space-y-5"
                  >
                    <div className="space-y-1">
                      <h2 className="font-display text-lg font-semibold text-white">
                        Privacy & Visibility Controls
                      </h2>
                      <p className="text-xs text-slate-400">
                        Manage directory discoverability and who can inspect your personal information.
                      </p>
                    </div>

                    <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#08090D] border border-white/10 cursor-pointer">
                      <div>
                        <p className="text-xs font-medium text-white">Public Profile Visibility</p>
                        <p className="text-[11px] text-slate-400">
                          Allow your public profile to appear in NEXORA talent and opportunity directories.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={profileVisible}
                        onChange={(e) => setProfileVisible(e.target.checked)}
                        className="accent-[#287BFF] w-4 h-4 shrink-0"
                      />
                    </label>

                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-300">
                        Who Can View Personal Information
                      </label>
                      <select
                        value={infoVisibility}
                        onChange={(e) => setInfoVisibility(e.target.value as InfoVisibility)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                      >
                        <option value="everyone">Everyone on NEXORA</option>
                        <option value="companies">Verified Companies & Collaborators Only</option>
                        <option value="private">Only Me (Strict Private)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#08090D] border border-white/10 cursor-pointer">
                        <span className="text-xs text-slate-200">Show email on public profile</span>
                        <input
                          type="checkbox"
                          checked={showEmailOnProfile}
                          onChange={(e) => setShowEmailOnProfile(e.target.checked)}
                          className="accent-[#A855F7] w-4 h-4"
                        />
                      </label>
                      <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#08090D] border border-white/10 cursor-pointer">
                        <span className="text-xs text-slate-200">Show phone number on profile</span>
                        <input
                          type="checkbox"
                          checked={showPhoneOnProfile}
                          onChange={(e) => setShowPhoneOnProfile(e.target.checked)}
                          className="accent-[#A855F7] w-4 h-4"
                        />
                      </label>
                    </div>

                    <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#08090D] border border-white/10 cursor-pointer">
                      <div>
                        <p className="text-xs font-medium text-white">Security & New-Login Alerts</p>
                        <p className="text-[11px] text-slate-400">
                          Track and notify when your account signs in from a new browser or device.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={loginAlerts}
                        onChange={(e) => setLoginAlerts(e.target.checked)}
                        className="accent-[#A855F7] w-4 h-4 shrink-0"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Saving...' : 'Save Privacy Settings'}
                    </button>
                  </form>

                  {/* Active Sessions & Logout From All Devices */}
                  <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-7 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-lg font-semibold text-white">
                          Active Sessions & Devices
                        </h2>
                        <p className="text-xs text-slate-400">
                          Review browsers signed in to your account or terminate every active session.
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleLogoutAllDevices}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Logout From All Devices
                      </button>
                    </div>

                    {loadingSessions ? (
                      <p className="text-xs text-slate-400">Loading active sessions...</p>
                    ) : sessions.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Only your current session is active.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {sessions.map((sess) => {
                          const isCurrent = sess.sessionId === currentBrowserSessionId;
                          const isMobile = /iOS|Android/i.test(sess.platform);
                          return (
                            <div
                              key={sess.id}
                              className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#08090D] border border-white/10"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {isMobile ? (
                                  <Smartphone className="w-4 h-4 text-[#A855F7] shrink-0" />
                                ) : (
                                  <Laptop className="w-4 h-4 text-[#287BFF] shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="text-xs font-medium text-white truncate">
                                      {sess.deviceLabel}
                                    </p>
                                    {isCurrent && (
                                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                        Current Device
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500">
                                    Last active: {formatTimestamp(sess.lastActiveAt)}
                                  </p>
                                </div>
                              </div>

                              {!isCurrent && (
                                <button
                                  type="button"
                                  onClick={() => handleRevokeSession(sess.id)}
                                  className="px-3 py-1.5 rounded-lg border border-white/15 text-[11px] font-medium text-slate-300 hover:text-rose-300 hover:border-rose-500/30 cursor-pointer shrink-0"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* 5. LANGUAGE & REGION */}
              {activeTab === 'language' && (
                <form
                  onSubmit={handleSaveLanguageRegion}
                  className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-7 space-y-5"
                >
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-semibold text-white">
                      Language & Regional Preferences
                    </h2>
                    <p className="text-xs text-slate-400">
                      Choose your interface language (including right-to-left Arabic), timezone, and currency display.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Website Language</label>
                      <select
                        value={preferredLang}
                        onChange={(e) => setPreferredLang(e.target.value as SupportedLang)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                      >
                        <option value="en">English (LTR)</option>
                        <option value="fr">Français (LTR)</option>
                        <option value="ar">العربية (RTL)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Region / Country</label>
                      <input
                        type="text"
                        maxLength={80}
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Timezone</label>
                      <select
                        value={timezone}
                        onChange={(e) => setTimezone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                      >
                        {TIMEZONES.map((tz) => (
                          <option key={tz} value={tz}>
                            {tz}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Preferred Currency</label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
                      >
                        {CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Language & Region'}
                  </button>
                </form>
              )}

              {/* 6. HELP & SUPPORT */}
              {activeTab === 'support' && (
                <>
                  {/* Help Center FAQ */}
                  <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 sm:p-7 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-[#A855F7]" />
                        <h2 className="font-display text-lg font-semibold text-white">Help Center</h2>
                      </div>
                      <input
                        type="search"
                        value={faqQuery}
                        onChange={(e) => setFaqQuery(e.target.value)}
                        placeholder="Search help topics..."
                        className="sm:w-64 px-3.5 py-2 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      {filteredFaqs.map((item, idx) => (
                        <div
                          key={item.q}
                          className="rounded-xl bg-[#08090D] border border-white/10 overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left text-xs font-medium text-white cursor-pointer"
                          >
                            <span>{item.q}</span>
                            <ChevronDown
                              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                                openFaq === idx ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {openFaq === idx && (
                            <div className="px-4 pb-3.5 text-xs text-slate-400 leading-relaxed border-t border-white/[0.06] pt-2.5">
                              {item.a}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Contact Support & Report a Problem */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <form
                      onSubmit={handleContactSupport}
                      className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-4"
                    >
                      <div className="flex items-center gap-2">
                        <LifeBuoy className="w-4 h-4 text-[#287BFF]" />
                        <h3 className="font-display text-base font-semibold text-white">
                          Contact Support
                        </h3>
                      </div>
                      <input
                        type="text"
                        required
                        value={supportSubject}
                        onChange={(e) => setSupportSubject(e.target.value)}
                        placeholder="Subject (e.g., Verification question)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                      />
                      <textarea
                        required
                        rows={3}
                        value={supportBody}
                        onChange={(e) => setSupportBody(e.target.value)}
                        placeholder="Describe how our team can help you..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#287BFF] to-[#A855F7] text-xs font-semibold text-white cursor-pointer"
                      >
                        Send Support Message
                      </button>
                    </form>

                    <form
                      onSubmit={handleReportProblem}
                      className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-4"
                    >
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-[#FF3CAC]" />
                        <h3 className="font-display text-base font-semibold text-white">
                          Report a Problem
                        </h3>
                      </div>
                      <input
                        type="text"
                        required
                        value={bugReason}
                        onChange={(e) => setBugReason(e.target.value)}
                        placeholder="Issue title (e.g., Broken link or bug)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                      />
                      <textarea
                        required
                        rows={3}
                        value={bugDetails}
                        onChange={(e) => setBugDetails(e.target.value)}
                        placeholder="Steps to reproduce or details for engineering review..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-xs text-white"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-white hover:bg-white/5 cursor-pointer"
                      >
                        Submit Problem Report
                      </button>
                    </form>
                  </div>

                  {/* Legal Policies */}
                  <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-white">Legal & Compliance</p>
                      <p className="text-[11px] text-slate-400">
                        Review how NEXORA protects your data and governs platform usage.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setLegalModal('terms')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#A855F7]" />
                        Terms of Service
                      </button>
                      <button
                        type="button"
                        onClick={() => setLegalModal('privacy')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/5 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#287BFF]" />
                        Privacy Policy
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Terms / Privacy Policy Reader Modal */}
      <AnimatePresence>
        {legalModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setLegalModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-lg w-full rounded-2xl bg-[#171923] border border-white/15 p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <h3 className="font-display text-lg font-semibold text-white">
                  {legalModal === 'terms' ? 'NEXORA Terms of Service' : 'NEXORA Privacy Policy'}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-xs text-slate-300 leading-relaxed space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {legalModal === 'terms' ? (
                  <>
                    <p>
                      NEXORA connects university students and verified organizations for internships, training tracks, and technical collaborations. Users must provide accurate academic and organizational credentials.
                    </p>
                    <p>
                      Members agree not to misrepresent identities, scrape directory profiles, or send unsolicited spam via direct messaging. Verified badges are granted at administrative discretion and may be revoked upon policy violation.
                    </p>
                    <p>
                      You retain ownership of all portfolio links, bio descriptions, and published skill materials you submit on the platform.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      Private account records including email addresses, phone numbers, notification preferences, and active session metadata are isolated to your authenticated user ID and platform administrators.
                    </p>
                    <p>
                      Public marketplace discovery is strictly controlled by your Profile Visibility and Personal Info Visibility preferences in Settings. You can export, update, or permanently delete your account data at any time.
                    </p>
                  </>
                )}
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-xs font-semibold text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
