import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  CheckCircle2,
  Globe,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  changeUserEmail,
  hasPasswordProvider,
  isSafeUrl,
} from '../../lib/firebase.ts';
import { savePersonalProfile } from '../../services/firestoreService.ts';

const COUNTRIES = [
  'United Kingdom',
  'France',
  'Germany',
  'Switzerland',
  'United States',
  'Canada',
  'United Arab Emirates',
  'Saudi Arabia',
  'Algeria',
  'Morocco',
  'Egypt',
  'Tunisia',
  'Spain',
  'Italy',
  'Netherlands',
  'Sweden',
  'Singapore',
  'Other',
];

const ACADEMIC_LEVELS = [
  'High School / Pre-University',
  "Associate / Diploma",
  "Bachelor's Degree",
  "Master's Degree",
  'Doctorate / PhD',
  'Bootcamp / Fellowship',
  'Industry Professional',
];

const SUGGESTED_SKILLS = [
  'TypeScript',
  'React',
  'Python',
  'Machine Learning',
  'UI/UX Design',
  'Cloud Architecture',
  'Cybersecurity',
  'Product Strategy',
  'Data Analytics',
];

function formatCreatedDate(createdAt: unknown, metadataCreationTime?: string): string {
  try {
    if (
      createdAt &&
      typeof createdAt === 'object' &&
      'toDate' in createdAt &&
      typeof (createdAt as { toDate: () => Date }).toDate === 'function'
    ) {
      return (createdAt as { toDate: () => Date }).toDate().toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
    if (metadataCreationTime) {
      return new Date(metadataCreationTime).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
  } catch {
    // Fallback cleanly
  }
  return 'Active Member';
}

async function compressAvatarFile(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
    throw new Error('Please choose a PNG, JPG, or WebP image file.');
  }
  if (file.size > 6 * 1024 * 1024) {
    throw new Error('Image size must be 6 MB or less.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to read image file.'));
      el.src = objectUrl;
    });

    const size = 240;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing unavailable.');

    const minDim = Math.min(img.width, img.height);
    const sx = (img.width - minDim) / 2;
    const sy = (img.height - minDim) / 2;
    ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

    let dataUrl = canvas.toDataURL('image/webp', 0.82);
    if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 100000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    }
    if (dataUrl.length > 115000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.6);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function MyProfilePage({
  roleLabelOverride,
}: {
  roleLabelOverride?: 'Student' | 'Company' | 'Admin';
}) {
  const { firebaseUser, userRecord, studentProfile, isAdmin, refreshUserState } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveRoleLabel: 'Student' | 'Company' | 'Admin' =
    roleLabelOverride ||
    (isAdmin ? 'Admin' : userRecord?.role === 'company' ? 'Company' : 'Student');

  const googleAvatarFallback =
    firebaseUser?.photoURL && isSafeUrl(firebaseUser.photoURL) ? firebaseUser.photoURL : '';

  const [avatarUrl, setAvatarUrl] = useState(userRecord?.avatarUrl || googleAvatarFallback);
  const [fullName, setFullName] = useState(
    userRecord?.displayName || studentProfile?.fullName || firebaseUser?.displayName || '',
  );
  const [username, setUsername] = useState(userRecord?.username || '');
  const [email, setEmail] = useState(firebaseUser?.email || userRecord?.email || '');
  const [emailReauthPassword, setEmailReauthPassword] = useState('');
  const [showEmailPrompt, setShowEmailPrompt] = useState(false);

  const [phone, setPhone] = useState(userRecord?.phone || '');
  const [country, setCountry] = useState(userRecord?.country || 'United Kingdom');
  const [location, setLocation] = useState(
    userRecord?.location || studentProfile?.location || '',
  );
  const [bio, setBio] = useState(userRecord?.bio || studentProfile?.bio || '');

  const [university, setUniversity] = useState(
    userRecord?.university || studentProfile?.university || '',
  );
  const [academicLevel, setAcademicLevel] = useState(
    userRecord?.academicLevel || "Bachelor's Degree",
  );
  const [fieldOfStudy, setFieldOfStudy] = useState(
    userRecord?.fieldOfStudy || studentProfile?.academicField || '',
  );

  const [skills, setSkills] = useState<string[]>(
    userRecord?.skills && userRecord.skills.length > 0
      ? userRecord.skills
      : studentProfile?.mainSkill
        ? [studentProfile.mainSkill]
        : [],
  );
  const [skillInput, setSkillInput] = useState('');

  const [portfolioUrl, setPortfolioUrl] = useState(
    userRecord?.portfolioUrl || studentProfile?.portfolioUrl || '',
  );
  const [githubUrl, setGithubUrl] = useState(userRecord?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(userRecord?.linkedinUrl || '');
  const [websiteUrl, setWebsiteUrl] = useState(userRecord?.websiteUrl || '');

  const [saving, setSaving] = useState(false);
  const [emailSaving, setEmailSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [emailMsg, setEmailMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!userRecord && !firebaseUser) return;
    const safeGooglePhoto =
      firebaseUser?.photoURL && isSafeUrl(firebaseUser.photoURL) ? firebaseUser.photoURL : '';
    setAvatarUrl(userRecord?.avatarUrl || safeGooglePhoto);
    setFullName(
      userRecord?.displayName || studentProfile?.fullName || firebaseUser?.displayName || '',
    );
    setUsername(userRecord?.username || '');
    setEmail(firebaseUser?.email || userRecord?.email || '');
    setPhone(userRecord?.phone || '');
    setCountry(userRecord?.country || 'United Kingdom');
    setLocation(userRecord?.location || studentProfile?.location || '');
    setBio(userRecord?.bio || studentProfile?.bio || '');
    setUniversity(userRecord?.university || studentProfile?.university || '');
    setAcademicLevel(userRecord?.academicLevel || "Bachelor's Degree");
    setFieldOfStudy(userRecord?.fieldOfStudy || studentProfile?.academicField || '');
    setSkills(
      userRecord?.skills && userRecord.skills.length > 0
        ? userRecord.skills
        : studentProfile?.mainSkill
          ? [studentProfile.mainSkill]
          : [],
    );
    setPortfolioUrl(userRecord?.portfolioUrl || studentProfile?.portfolioUrl || '');
    setGithubUrl(userRecord?.githubUrl || '');
    setLinkedinUrl(userRecord?.linkedinUrl || '');
    setWebsiteUrl(userRecord?.websiteUrl || '');
  }, [userRecord, firebaseUser, studentProfile]);

  const createdDateDisplay = useMemo(
    () => formatCreatedDate(userRecord?.createdAt, firebaseUser?.metadata?.creationTime),
    [userRecord?.createdAt, firebaseUser?.metadata?.creationTime],
  );

  const initials = useMemo(() => {
    const src = fullName.trim() || firebaseUser?.email || 'NX';
    return src
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [fullName, firebaseUser?.email]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploadingAvatar(true);
    try {
      const compressed = await compressAvatarFile(file);
      setAvatarUrl(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const addSkill = (raw: string) => {
    const clean = raw.trim().slice(0, 50);
    if (!clean) return;
    if (skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkillInput('');
      return;
    }
    if (skills.length >= 20) {
      setErrorMsg('You can add up to 20 skills.');
      return;
    }
    setSkills((prev) => [...prev, clean]);
    setSkillInput('');
  };

  const removeSkill = (target: string) => {
    setSkills((prev) => prev.filter((s) => s !== target));
  };

  const handleEmailUpdate = async () => {
    if (!firebaseUser) return;
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (trimmed === firebaseUser.email) {
      setEmailMsg('Your account is already using this email address.');
      return;
    }
    setErrorMsg('');
    setEmailMsg('');
    setEmailSaving(true);
    try {
      await changeUserEmail(trimmed, emailReauthPassword || undefined);
      setEmailMsg(
        `Verification link sent to ${trimmed}. Open the link in your inbox, then refresh your account status to finalize the change.`,
      );
      setShowEmailPrompt(false);
      setEmailReauthPassword('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update email address.';
      if (msg.includes('requires-recent-login') || msg.includes('current password')) {
        setShowEmailPrompt(true);
        setErrorMsg('Please verify your identity to change your email address.');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setEmailSaving(false);
    }
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }
    if (username && !/^[a-zA-Z0-9_.-]+$/.test(username.trim())) {
      setErrorMsg('Username can only contain letters, numbers, dots, underscores, or hyphens.');
      return;
    }
    for (const [label, url] of [
      ['Portfolio URL', portfolioUrl],
      ['GitHub URL', githubUrl],
      ['LinkedIn URL', linkedinUrl],
      ['Website URL', websiteUrl],
    ] as const) {
      if (!isSafeUrl(url)) {
        setErrorMsg(`${label} must begin with http:// or https://.`);
        return;
      }
    }

    setSaving(true);
    try {
      await savePersonalProfile(
        firebaseUser.uid,
        {
          displayName: fullName,
          username,
          avatarUrl,
          phone,
          country,
          location,
          bio,
          university,
          academicLevel,
          fieldOfStudy,
          skills,
          portfolioUrl,
          githubUrl,
          linkedinUrl,
          websiteUrl,
        },
        userRecord?.role,
      );
      await refreshUserState();
      setSuccessMsg('Profile changes saved and synced to your account.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  const emailChanged =
    Boolean(firebaseUser?.email) && email.trim().toLowerCase() !== firebaseUser?.email?.toLowerCase();

  return (
    <DashboardLayout title="My Profile" roleLabel={effectiveRoleLabel}>
      <form onSubmit={handleSaveChanges} className="space-y-6 max-w-4xl">
        {/* Identity Hero Card */}
        <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 backdrop-blur-md border border-white/[0.08] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName || 'Profile avatar'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarUrl('')}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-white/15 shadow-[0_0_24px_rgba(168,85,247,0.25)]"
                />
              ) : (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-[#A855F7] via-[#7E5BEF] to-[#287BFF] flex items-center justify-center text-2xl font-display font-bold text-white shadow-[0_0_24px_rgba(168,85,247,0.25)]">
                  {initials}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload profile picture"
                className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-[#08090D] border border-white/20 flex items-center justify-center text-slate-200 hover:text-white hover:border-[#A855F7] transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-xl font-semibold text-white truncate">
                  {fullName || 'Complete Your Profile'}
                </h2>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-[#A855F7]/15 border border-[#A855F7]/30 text-[#E9D5FF] capitalize">
                  {userRecord?.role || effectiveRoleLabel}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                {username ? `@${username}` : 'Add a @username'} · {firebaseUser?.email}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#287BFF]" />
                  Member since {createdDateDisplay}
                </span>
                {uploadingAvatar && <span className="text-[#A855F7]">Processing photo...</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-white hover:bg-white/5 cursor-pointer"
            >
              Change Photo
            </button>
            {avatarUrl && (
              <button
                type="button"
                onClick={() => setAvatarUrl('')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/30 text-xs font-medium text-rose-300 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>
        </div>

        {/* Personal Information & Contact */}
        <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 backdrop-blur-md border border-white/[0.08] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
            <UserCheck className="w-4 h-4 text-[#A855F7]" />
            <h3 className="font-display text-base font-semibold text-white">
              Personal & Contact Information
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Full Name</label>
              <input
                type="text"
                required
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Username</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                  @
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, ''))}
                  placeholder="username"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#287BFF]" />
                Email Address
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#287BFF]"
                />
                {emailChanged && (
                  <button
                    type="button"
                    disabled={emailSaving}
                    onClick={handleEmailUpdate}
                    className="px-4 py-2.5 rounded-xl bg-[#287BFF]/20 border border-[#287BFF]/40 text-xs font-semibold text-white hover:bg-[#287BFF]/30 cursor-pointer shrink-0"
                  >
                    {emailSaving ? 'Sending Verification...' : 'Update Email'}
                  </button>
                )}
              </div>
              {showEmailPrompt && hasPasswordProvider() && (
                <div className="mt-2 p-3 rounded-xl bg-[#08090D] border border-amber-500/30 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                  <input
                    type="password"
                    value={emailReauthPassword}
                    onChange={(e) => setEmailReauthPassword(e.target.value)}
                    placeholder="Enter current password to confirm email change"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#171923] border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={handleEmailUpdate}
                    className="px-4 py-2 rounded-lg bg-[#287BFF] text-xs font-semibold text-white cursor-pointer"
                  >
                    Verify & Send Link
                  </button>
                </div>
              )}
              {emailMsg && <p className="text-xs text-emerald-400">{emailMsg}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#A855F7]" />
                Phone Number
              </label>
              <input
                type="tel"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+44 7700 900077"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#287BFF]" />
                Country
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF3CAC]" />
                City / Location
              </label>
              <input
                type="text"
                maxLength={120}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., London, Paris, Zurich, Remote"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">Personal Bio</label>
                <span className="text-[11px] text-slate-500">{bio.length}/1000</span>
              </div>
              <textarea
                rows={3}
                maxLength={1000}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share a short summary of your background, focus areas, and ambitions..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>
          </div>
        </div>

        {/* Academic Background */}
        <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 backdrop-blur-md border border-white/[0.08] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
            <GraduationCap className="w-4 h-4 text-[#287BFF]" />
            <h3 className="font-display text-base font-semibold text-white">
              University & Academic Details
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">University / Institution</label>
              <input
                type="text"
                maxLength={140}
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g., Imperial College London"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#287BFF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Academic Level</label>
              <select
                value={academicLevel}
                onChange={(e) => setAcademicLevel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#287BFF]"
              >
                {ACADEMIC_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Field of Study</label>
              <input
                type="text"
                maxLength={120}
                value={fieldOfStudy}
                onChange={(e) => setFieldOfStudy(e.target.value)}
                placeholder="e.g., Computer Science & AI"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#287BFF]"
              />
            </div>
          </div>
        </div>

        {/* Skills & Expertise */}
        <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 backdrop-blur-md border border-white/[0.08] p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF3CAC]" />
              <h3 className="font-display text-base font-semibold text-white">
                Skills & Areas of Expertise
              </h3>
            </div>
            <span className="text-xs text-slate-500">{skills.length}/20</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#08090D] border border-[#A855F7]/35 text-xs font-medium text-white"
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => removeSkill(skill)}
                  aria-label={`Remove ${skill}`}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
            {skills.length === 0 && (
              <p className="text-xs text-slate-500">
                Add your top technical, academic, or domain skills below.
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              maxLength={50}
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill(skillInput);
                }
              }}
              placeholder="Type a skill (e.g., Full-Stack React, PyTorch, Figma) and press Add"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
            />
            <button
              type="button"
              onClick={() => addSkill(skillInput)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] text-slate-500 mr-1">Suggestions:</span>
            {SUGGESTED_SKILLS.filter((s) => !skills.includes(s)).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => addSkill(item)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-[#08090D]/80 border border-white/10 text-slate-300 hover:text-white hover:border-[#A855F7]/50 cursor-pointer"
              >
                + {item}
              </button>
            ))}
          </div>
        </div>

        {/* Portfolio & Links */}
        <div className="nexora-compact-card rounded-2xl bg-[#171923]/85 backdrop-blur-md border border-white/[0.08] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
            <Link2 className="w-4 h-4 text-[#A855F7]" />
            <h3 className="font-display text-base font-semibold text-white">
              Portfolio & Relevant Links
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Portfolio URL</label>
              <input
                type="url"
                maxLength={300}
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://portfolio.example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">GitHub URL</label>
              <input
                type="url"
                maxLength={300}
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">LinkedIn URL</label>
              <input
                type="url"
                maxLength={300}
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Personal Website</label>
              <input
                type="url"
                maxLength={300}
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white"
              />
            </div>
          </div>
        </div>

        {/* Status & Submit Bar */}
        {errorMsg && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <p className="text-xs text-slate-500">
            Account created: {createdDateDisplay} · All edits persist directly to your NEXORA account.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-[#A855F7] via-[#7E5BEF] to-[#287BFF] text-xs font-semibold text-white shadow-[0_0_24px_rgba(168,85,247,0.3)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Changes...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
