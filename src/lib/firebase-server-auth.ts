export type VerifiedFirebaseIdentity = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
};

/**
 * Verifies a Firebase ID token using Google's Identity Toolkit REST API.
 * Mirrors the approach in /api/pay-dropoff so no firebase-admin dependency is needed.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseIdentity | null> {
  const token = idToken.trim();
  if (!token) return null;

  const firebaseApiKey =
    process.env.FIREBASE_WEB_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ||
    "";
  if (!firebaseApiKey) {
    throw new Error("firebase_auth_unconfigured");
  }

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    }
  );

  if (!lookupRes.ok) {
    return null;
  }

  const lookupJson = (await lookupRes.json().catch(() => null)) as {
    users?: Array<{
      localId?: unknown;
      email?: unknown;
      emailVerified?: unknown;
    }>;
  } | null;

  const first = lookupJson?.users?.[0];
  const uid = typeof first?.localId === "string" ? first.localId.trim() : "";
  if (!uid) {
    return null;
  }

  const email =
    typeof first?.email === "string" && first.email.trim().length > 0
      ? first.email.trim().toLowerCase()
      : null;

  return { uid, email, emailVerified: first?.emailVerified === true };
}

export function extractBearerToken(request: Request): string {
  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  return authHeader.match(/^Bearer\s+(\S+)$/i)?.[1] ?? "";
}
