import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const CONTACTS_SCOPES = [
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/contacts.other.readonly',
  'https://www.googleapis.com/auth/contacts.readonly',
  'https://www.googleapis.com/auth/directory.readonly',
  'https://www.googleapis.com/auth/user.addresses.read',
  'https://www.googleapis.com/auth/user.birthday.read',
  'https://www.googleapis.com/auth/user.emails.read',
  'https://www.googleapis.com/auth/user.gender.read',
  'https://www.googleapis.com/auth/user.organization.read',
  'https://www.googleapis.com/auth/user.phonenumbers.read',
] as const;

const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);

// In-memory only: OAuth access tokens must never be persisted in localStorage or sessionStorage.
let cachedAccessToken: string | null = null;

function createGoogleContactsProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of CONTACTS_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: 'select_account',
  });
  return provider;
}

export function getGoogleContactsAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearGoogleContactsAccessToken(): void {
  cachedAccessToken = null;
}

export interface GoogleContactsAuthSession {
  user: User;
  accessToken: string;
}

export function initGoogleContactsAuth(
  onAuthSuccess: (session: GoogleContactsAuthSession) => void,
  onAuthRequired: (existingUser: User | null) => void,
): () => void {
  return onAuthStateChanged(firebaseAuth, (user) => {
    if (user && cachedAccessToken) {
      onAuthSuccess({ user, accessToken: cachedAccessToken });
      return;
    }
    if (!user) {
      cachedAccessToken = null;
    }
    onAuthRequired(user);
  });
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/popup-blocked':
      return 'حظر المتصفح نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة لهذا الموقع ثم المحاولة مجدداً.';
    case 'auth/popup-closed-by-user':
      return 'تم إغلاق نافذة تسجيل الدخول قبل إتمام الربط. يمكنك المحاولة مرة أخرى عند رغبتك.';
    case 'auth/cancelled-popup-request':
      return 'تم إلغاء طلب تسجيل الدخول السابق لفتح نافذة جديدة.';
    case 'auth/unauthorized-domain':
      return 'نطاق التشغيل الحالي غير مضاف بعد ضمن النطاقات المصرح بها في Firebase Auth.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بخوادم Google. تحقق من اتصال الإنترنت وأعد المحاولة.';
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'تعذر إتمام تسجيل الدخول عبر Google.';
  }
}

export async function signInWithGoogleContacts(): Promise<GoogleContactsAuthSession> {
  const provider = createGoogleContactsProvider();
  const result = await signInWithPopup(firebaseAuth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken ?? null;

  if (!accessToken) {
    throw new Error(
      'لم يتم استلام رمز الوصول (Access Token) لجهات اتصال Google. يرجى إعادة المحاولة والموافقة على الصلاحيات.',
    );
  }

  cachedAccessToken = accessToken;
  return { user: result.user, accessToken };
}

export async function signOutGoogleContacts(): Promise<void> {
  cachedAccessToken = null;
  await signOut(firebaseAuth);
}
