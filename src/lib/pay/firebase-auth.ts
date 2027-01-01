import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";

export type PayFirebaseUser = {
  uid: string;
  email: string | null;
  isNewUser?: boolean;
};

function readFirebaseConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || "";
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || "";
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || "";
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || "";
  return { apiKey, authDomain, projectId, appId };
}

export function isFirebaseWebAuthConfigured(): boolean {
  const { apiKey, authDomain, projectId } = readFirebaseConfig();
  return Boolean(apiKey && authDomain && projectId);
}

function getFirebaseAuthInstance(): Auth | null {
  if (typeof window === "undefined" || !isFirebaseWebAuthConfigured()) {
    return null;
  }
  const { apiKey, authDomain, projectId, appId } = readFirebaseConfig();
  const app: FirebaseApp =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          apiKey,
          authDomain,
          projectId,
          ...(appId ? { appId } : {}),
        });
  return getAuth(app);
}

function toPayUser(user: User | null, isNewUser?: boolean): PayFirebaseUser | null {
  if (!user) return null;
  return isNewUser === undefined
    ? { uid: user.uid, email: user.email }
    : { uid: user.uid, email: user.email, isNewUser };
}

export function subscribeFirebaseUser(
  onChange: (user: PayFirebaseUser | null) => void
): () => void {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    onChange(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (user) => onChange(toPayUser(user)));
}

export async function signInWithGoogle(): Promise<PayFirebaseUser | null> {
  const auth = getFirebaseAuthInstance();
  if (!auth) throw new Error("Firebase Auth is not configured.");
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return toPayUser(result.user, getAdditionalUserInfo(result)?.isNewUser ?? true);
}

export async function signInWithApple(): Promise<PayFirebaseUser | null> {
  const auth = getFirebaseAuthInstance();
  if (!auth) throw new Error("Firebase Auth is not configured.");
  const provider = new OAuthProvider("apple.com");
  provider.addScope("email");
  provider.addScope("name");
  const result = await signInWithPopup(auth, provider);
  return toPayUser(result.user, getAdditionalUserInfo(result)?.isNewUser ?? true);
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<PayFirebaseUser | null> {
  const auth = getFirebaseAuthInstance();
  if (!auth) throw new Error("Firebase Auth is not configured.");
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return toPayUser(result.user);
}

export async function createAccountWithEmail(
  email: string,
  password: string
): Promise<PayFirebaseUser | null> {
  const auth = getFirebaseAuthInstance();
  if (!auth) throw new Error("Firebase Auth is not configured.");
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  return toPayUser(result.user);
}

export async function signOutFirebase(): Promise<void> {
  const auth = getFirebaseAuthInstance();
  if (!auth) return;
  await signOut(auth);
}

export async function getFirebaseIdToken(): Promise<string | null> {
  const auth = getFirebaseAuthInstance();
  const user = auth?.currentUser;
  if (!user) return null;
  return await user.getIdToken();
}

export async function sendPasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuthInstance();
  if (!auth) throw new Error("Firebase Auth is not configured.");
  await sendPasswordResetEmail(auth, email.trim());
}

const IN_APP_BROWSER_RE =
  /Instagram|FBAN|FBAV|FB_IAB|TikTok|BytedanceWebview|Line\/|Snapchat|LinkedInApp|Twitter/i;

export function isLikelyInAppBrowser(userAgent: string): boolean {
  return IN_APP_BROWSER_RE.test(userAgent);
}

export function getFirebaseErrorCode(err: unknown): string | null {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

export function isEmailAlreadyInUseError(err: unknown): boolean {
  return getFirebaseErrorCode(err) === "auth/email-already-in-use";
}

const FIREBASE_AUTH_ERROR_MESSAGES: Record<string, string> = {
  "auth/email-already-in-use":
    "This email already has a VÉLA account — enter your password to sign in.",
  "auth/invalid-credential":
    "Incorrect email or password. Try again or switch between Sign in and Create account.",
  "auth/wrong-password":
    "Incorrect email or password. Try again or switch between Sign in and Create account.",
  "auth/user-not-found":
    "Incorrect email or password. Try again or switch between Sign in and Create account.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/popup-closed-by-user":
    "Sign-in window was closed before completing. Please try again.",
  "auth/popup-blocked":
    "Your browser blocked the sign-in popup. Allow popups or use Email below.",
  "auth/unauthorized-domain":
    "Web sign-in is not authorized for this domain yet. Please contact support.",
  "auth/operation-not-allowed":
    "This sign-in method is not enabled yet. Please use Email below.",
  "auth/too-many-requests":
    "Too many attempts. Please wait a minute and try again.",
  "auth/account-exists-with-different-credential":
    "An account already exists with this email using another sign-in method. Please sign in with your original method.",
};

export function friendlyAuthErrorMessage(err: unknown): string {
  const code = getFirebaseErrorCode(err);
  if (code && code in FIREBASE_AUTH_ERROR_MESSAGES) {
    return FIREBASE_AUTH_ERROR_MESSAGES[code];
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Could not sign in. Please try again.";
}
