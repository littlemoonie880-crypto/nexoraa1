export type UserRole = 'student' | 'company' | 'admin';
export type SupportedLang = 'en' | 'fr' | 'ar';
export type AccountStatus = 'active' | 'suspended' | 'pending_deletion';
export type ThemeMode = 'dark' | 'light' | 'system';
export type AccentTheme = 'purple' | 'blue' | 'pink' | 'emerald';
export type InfoVisibility = 'everyone' | 'companies' | 'private';

export interface UserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: AccountStatus;
  preferredLang: SupportedLang;
  emailNotifications: boolean;
  profileVisible: boolean;
  // Personal profile fields
  username?: string;
  avatarUrl?: string;
  phone?: string;
  country?: string;
  location?: string;
  bio?: string;
  university?: string;
  academicLevel?: string;
  fieldOfStudy?: string;
  skills?: string[];
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  websiteUrl?: string;
  // Appearance settings
  themeMode?: ThemeMode;
  accentTheme?: AccentTheme;
  compactMode?: boolean;
  reducedMotion?: boolean;
  // Notification settings
  platformNotifications?: boolean;
  notifyMessages?: boolean;
  notifyOpportunities?: boolean;
  notifyApplications?: boolean;
  notifyUpdates?: boolean;
  // Privacy & security settings
  infoVisibility?: InfoVisibility;
  showEmailOnProfile?: boolean;
  showPhoneOnProfile?: boolean;
  loginAlerts?: boolean;
  // Regional preferences & session control
  timezone?: string;
  currency?: string;
  sessionEpoch?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserSession {
  id: string;
  sessionId: string;
  userId: string;
  deviceLabel: string;
  browser: string;
  platform: string;
  epoch: number;
  lastActiveAt?: unknown;
  createdAt?: unknown;
}

export interface StudentProfile {
  id?: string;
  uid: string;
  fullName: string;
  headline: string;
  university: string;
  academicField: string;
  graduationYear: number;
  location: string;
  bio: string;
  mainSkill: string;
  skillCategory: string;
  experienceLevel: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  hourlyRate: number;
  availability: 'Available' | 'Part-time' | 'Internship' | 'Unavailable';
  portfolioUrl?: string;
  cvFileName?: string;
  avatarHue?: string;
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CompanyProfile {
  id?: string;
  uid: string;
  companyName: string;
  industry: string;
  location: string;
  website?: string;
  companySize: string;
  description: string;
  logoCode: string;
  verified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TaxonomyItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  createdAt?: unknown;
}

export interface SkillOffering {
  id: string;
  studentId: string;
  studentName: string;
  category: string;
  title: string;
  description: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  price: number;
  deliveryDays: number;
  tags: string[];
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type OpportunityType = 'Internship' | 'Training' | 'Project' | 'Part-Time';
export type RemoteMode = 'Remote' | 'Hybrid' | 'On-site';
export type OpportunityStatus = 'open' | 'closed' | 'draft';

export interface Opportunity {
  id: string;
  companyId: string;
  companyName: string;
  companyLogoCode: string;
  companyVerified: boolean;
  industry: string;
  title: string;
  type: OpportunityType;
  location: string;
  remoteMode: RemoteMode;
  duration: string;
  price: number;
  shortDescription: string;
  fullDescription: string;
  requirements: string[];
  status: OpportunityStatus;
  applicantsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ApplicationStatus =
  | 'pending'
  | 'reviewing'
  | 'shortlisted'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export interface ApplicationRecord {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  companyId: string;
  companyName: string;
  studentId: string;
  studentName: string;
  studentUniversity?: string;
  coverLetter: string;
  portfolioLink?: string;
  cvFileName?: string;
  status: ApplicationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedOpportunity {
  id: string;
  userId: string;
  opportunityId: string;
  opportunityTitle: string;
  companyName: string;
  type: string;
  location: string;
  duration: string;
  price: number;
  createdAt?: unknown;
}

export interface SavedStudent {
  id: string;
  userId: string;
  studentId: string;
  studentName: string;
  academicField: string;
  university: string;
  mainSkill: string;
  hourlyRate: number;
  createdAt?: unknown;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  participantAName: string;
  participantBName: string;
  subject: string;
  lastMessage: string;
  lastSenderId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: 'application' | 'message' | 'system' | 'verification';
  link: string;
  read: boolean;
  createdAt?: unknown;
}

export interface ReviewItem {
  id: string;
  targetUserId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  targetType: 'opportunity' | 'student' | 'company' | 'message' | 'platform';
  targetId: string;
  reason: string;
  details: string;
  status: 'open' | 'investigating' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt?: unknown;
}

export interface DeletionRequestItem {
  id: string;
  userId: string;
  email: string;
  reason: string;
  status: 'pending' | 'processed';
  createdAt?: unknown;
}
