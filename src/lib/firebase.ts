import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  verifyBeforeUpdateEmail,
  type UserCredential,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseAppletConfig from '../../firebase-applet-config.json';

const env = import.meta.env;
const envApiKey = env.VITE_FIREBASE_API_KEY?.trim() || '';
const envProjectId = env.VITE_FIREBASE_PROJECT_ID?.trim() || '';
const envAuthDomain = env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '';
const envStorageBucket = env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '';
const envMessagingSenderId = env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '';
const envAppId = env.VITE_FIREBASE_APP_ID?.trim() || '';
const envMeasurementId = env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || '';
const envDatabaseId = env.VITE_FIREBASE_FIRESTORE_DATABASE_ID?.trim() || '';

const hasCustomEnvFirebase = Boolean(envApiKey && envProjectId);

const resolvedFirebaseConfig = hasCustomEnvFirebase
  ? {
      apiKey: envApiKey,
      authDomain: envAuthDomain || `${envProjectId}.firebaseapp.com`,
      projectId: envProjectId,
      storageBucket: envStorageBucket || `${envProjectId}.firebasestorage.app`,
      messagingSenderId: envMessagingSenderId,
      appId: envAppId,
      ...(envMeasurementId ? { measurementId: envMeasurementId } : {}),
    }
  : {
      apiKey: firebaseAppletConfig.apiKey,
      authDomain: firebaseAppletConfig.authDomain,
      projectId: firebaseAppletConfig.projectId,
      storageBucket: firebaseAppletConfig.storageBucket,
      messagingSenderId: firebaseAppletConfig.messagingSenderId,
      appId: firebaseAppletConfig.appId,
      ...(firebaseAppletConfig.measurementId
        ? { measurementId: firebaseAppletConfig.measurementId }
        : {}),
    };

const resolvedDatabaseId =
  envDatabaseId ||
  (hasCustomEnvFirebase && envProjectId !== firebaseAppletConfig.projectId
    ? '(default)'
    : firebaseAppletConfig.firestoreDatabaseId || '(default)');

export const firebaseActiveProjectId = resolvedFirebaseConfig.projectId;
export const firebaseActiveAuthDomain = resolvedFirebaseConfig.authDomain;

const app = getApps().length > 0 ? getApp() : initializeApp(resolvedFirebaseConfig);
export const db =
  resolvedDatabaseId && resolvedDatabaseId !== '(default)'
    ? getFirestore(app, resolvedDatabaseId)
    : getFirestore(app);
export const auth = getAuth(app);

// Configure GoogleAuthProvider with explicit identity scopes and account chooser
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.addScope('profile');
googleAuthProvider.addScope('email');
googleAuthProvider.setCustomParameters({
  prompt: 'select_account',
});

// Initialize durable local persistence eagerly at module load (never inside click handlers before popup)
export const authPersistenceReady: Promise<void> = setPersistence(
  auth,
  browserLocalPersistence,
).catch(async () => {
  try {
    await setPersistence(auth, browserSessionPersistence);
  } catch {
    // In-memory persistence remains active if browser storage is restricted
  }
});

// Must be invoked directly inside the user's click handler with zero awaits before it
export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);

export const signInWithGoogleRedirect = () =>
  signInWithRedirect(auth, googleAuthProvider);

export const fetchGoogleRedirectResult = (): Promise<UserCredential | null> =>
  getRedirectResult(auth);

export const signInWithEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);
export const registerWithEmail = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email, password);
export const resendVerification = () => {
  if (!auth.currentUser) throw new Error('No active user');
  return sendEmailVerification(auth.currentUser);
};
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);
export const logOut = () => signOut(auth);

const PENDING_GOOGLE_INTENT_KEY = 'nexora_pending_google_auth';
const PENDING_INTENT_TTL_MS = 15 * 60 * 1000;

export interface PendingGoogleAuthIntent {
  role: 'student' | 'company';
  displayName?: string;
  lang?: 'en' | 'fr' | 'ar';
  source?: 'login' | 'register';
  studentDefaults?: {
    university?: string;
    academicField?: string;
    mainSkill?: string;
    location?: string;
  };
  companyDefaults?: {
    companyName?: string;
    industry?: string;
    location?: string;
  };
  createdAt?: number;
}

export function savePendingGoogleIntent(intent: PendingGoogleAuthIntent): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: PendingGoogleAuthIntent = {
      ...intent,
      createdAt: Date.now(),
    };
    window.sessionStorage.setItem(PENDING_GOOGLE_INTENT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore restricted sessionStorage errors
  }
}

export function consumePendingGoogleIntent(): PendingGoogleAuthIntent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_GOOGLE_INTENT_KEY);
    window.sessionStorage.removeItem(PENDING_GOOGLE_INTENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingGoogleAuthIntent;
    if (!parsed || (parsed.role !== 'student' && parsed.role !== 'company')) return null;
    if (parsed.createdAt && Date.now() - parsed.createdAt > PENDING_INTENT_TTL_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingGoogleIntent(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PENDING_GOOGLE_INTENT_KEY);
  } catch {
    // Ignore
  }
}

export function getFirebaseAuthErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  const match = msg.match(/auth\/[a-z0-9-]+/i);
  return match ? match[0].toLowerCase() : '';
}

export function formatFirebaseAuthError(err: unknown): string {
  const code = getFirebaseAuthErrorCode(err);
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/popup-blocked':
      return `Your browser blocked the Google sign-in popup (${code}). Redirecting to Google Sign-In...`;
    case 'auth/popup-closed-by-user':
      return `The Google sign-in popup was closed before completing sign-in (${code}). Click Continue with Google to retry, or use full-page redirect below.`;
    case 'auth/cancelled-popup-request':
      return `A previous sign-in popup was still active (${code}). Please click Continue with Google again.`;
    case 'auth/unauthorized-domain':
      return `Domain "${host}" is not authorized for Firebase project "${firebaseActiveProjectId}" (${code}). Add "${host}" under Firebase Console -> Authentication -> Settings -> Authorized domains.`;
    case 'auth/network-request-failed':
      return `Network error while connecting to Google Authentication (${code}). Check your internet connection and try again.`;
    case 'auth/operation-not-allowed':
      return `Google Sign-In is not enabled for Firebase project "${firebaseActiveProjectId}" (${code}). Enable it under Firebase Console -> Authentication -> Sign-in method -> Google.`;
    case 'auth/account-exists-with-different-credential':
      return `An account already exists with this email using a different sign-in method (${code}). Please sign in with email and password.`;
    case 'auth/user-disabled':
      return `This user account has been disabled (${code}). Contact support for assistance.`;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return `Invalid email or password (${code}). Please verify your credentials and try again.`;
    default: {
      const base = err instanceof Error ? err.message : 'Authentication failed. Please try again.';
      return code && !base.includes(code) ? `${base} (${code})` : base;
    }
  }
}

export function hasPasswordProvider(): boolean {
  return Boolean(
    auth.currentUser?.providerData.some((p) => p.providerId === 'password'),
  );
}

export async function reauthenticateCurrentUser(currentPassword?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No active signed-in user.');

  const usesPassword = user.providerData.some((p) => p.providerId === 'password');
  if (usesPassword) {
    if (!currentPassword) {
      throw new Error('Please enter your current password to verify your identity.');
    }
    if (!user.email) {
      throw new Error('No email associated with this account.');
    }
    const cred = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, cred);
    return;
  }

  await reauthenticateWithPopup(user, googleAuthProvider);
}

export async function changeUserPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No active signed-in user.');
  await reauthenticateCurrentUser(currentPassword);
  await updatePassword(user, newPassword);
}

export async function changeUserEmail(
  newEmail: string,
  currentPassword?: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No active signed-in user.');
  try {
    await verifyBeforeUpdateEmail(user, newEmail.trim());
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/requires-recent-login') {
      await reauthenticateCurrentUser(currentPassword);
      await verifyBeforeUpdateEmail(user, newEmail.trim());
      return;
    }
    throw err;
  }
}

export async function deleteOwnAuthAccount(currentPassword?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No active signed-in user.');
  try {
    await deleteUser(user);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/requires-recent-login') {
      await reauthenticateCurrentUser(currentPassword);
      await deleteUser(user);
      return;
    }
    throw err;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionChecked = false;
export async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'appMeta', 'seedState'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function isSafeUrl(url: string | undefined): boolean {
  if (!url || !url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'id';
}
