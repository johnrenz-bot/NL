import firebaseConfig from '../firebase-applet-config.json';

const BOOTSTRAP_ADMIN_EMAIL = 'johnrenzbandianon9@gmail.com';

export interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

type VerifyResult =
  | { ok: true; caller: VerifiedCaller }
  | { ok: false; status: number; error: string };

async function verifyFirebaseAdminRequest(idToken: string): Promise<VerifyResult> {
  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        cache: 'no-store',
      }
    );

    if (!lookupRes.ok) {
      return { ok: false, status: 401, error: 'Session expired or invalid. Please sign in again.' };
    }

    const lookupData = (await lookupRes.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };

    const user = lookupData.users?.[0];
    if (!user?.localId || !user.email) {
      return { ok: false, status: 401, error: 'Unable to verify user identity.' };
    }

    if (user.emailVerified !== true) {
      return { ok: false, status: 403, error: 'Verified email address required for admin actions.' };
    }

    let isAdmin = user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    if (!isAdmin) {
      // Check /admins/{uid} document using the user's own Bearer token (enforced by firestore.rules)
      const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseConfig.projectId
      )}/databases/${encodeURIComponent(
        firebaseConfig.firestoreDatabaseId
      )}/documents/admins/${encodeURIComponent(user.localId)}`;

      const adminRes = await fetch(adminDocUrl, {
        method: 'GET',
        headers: { Authorization: `Bearer ${idToken}` },
        cache: 'no-store',
      });
      isAdmin = adminRes.ok;
    }

    if (!isAdmin) {
      return { ok: false, status: 403, error: 'Administrator privileges required to sync official platform stats.' };
    }

    return {
      ok: true,
      caller: {
        uid: user.localId,
        email: user.email,
        emailVerified: true,
        isAdmin: true,
      },
    };
  } catch {
    return { ok: false, status: 502, error: 'Could not verify session with authentication service.' };
  }
}

async function verifySupabaseAdminRequest(idToken: string): Promise<VerifyResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return { ok: false, status: 401, error: 'Session expired or invalid. Please sign in again.' };
  }

  try {
    const userRes = await fetch(`${url}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${idToken}`,
      },
      cache: 'no-store',
    });

    if (!userRes.ok) {
      return { ok: false, status: 401, error: 'Session expired or invalid. Please sign in again.' };
    }

    const user = (await userRes.json()) as {
      id?: string;
      email?: string | null;
      email_confirmed_at?: string | null;
      confirmed_at?: string | null;
    };

    if (!user?.id || !user.email) {
      return { ok: false, status: 401, error: 'Unable to verify user identity.' };
    }

    const emailVerified = !!user.email_confirmed_at || !!user.confirmed_at;
    if (!emailVerified) {
      return { ok: false, status: 403, error: 'Verified email address required for admin actions.' };
    }

    let isAdmin = user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
    if (!isAdmin) {
      const profileRes = await fetch(
        `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`,
        {
          method: 'GET',
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${idToken}`,
          },
          cache: 'no-store',
        }
      );

      if (profileRes.ok) {
        const rows = (await profileRes.json()) as Array<{ role?: string }>;
        isAdmin = rows?.[0]?.role === 'admin';
      }
    }

    if (!isAdmin) {
      return { ok: false, status: 403, error: 'Administrator privileges required to sync official platform stats.' };
    }

    return {
      ok: true,
      caller: {
        uid: user.id,
        email: user.email,
        emailVerified: true,
        isAdmin: true,
      },
    };
  } catch {
    return { ok: false, status: 502, error: 'Could not verify session with authentication service.' };
  }
}

/**
 * Verifies an admin request using either a Firebase ID token (legacy) or a Supabase access token.
 * This keeps existing Firebase-admin flows working while supporting the shared Supabase sign-in.
 */
export async function verifyAdminRequest(authHeader: string | null): Promise<VerifyResult> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Authentication required. Please sign in as an administrator.' };
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    return { ok: false, status: 401, error: 'Invalid authentication token.' };
  }

  // Try Firebase first for existing admin sessions, then Supabase for the shared OAuth flow.
  const firebaseResult = await verifyFirebaseAdminRequest(idToken);
  if (firebaseResult.ok) return firebaseResult;

  const supabaseResult = await verifySupabaseAdminRequest(idToken);
  if (supabaseResult.ok) return supabaseResult;

  // Prefer the more actionable non-401 error when one side understood the token but denied access.
  if (firebaseResult.status !== 401) return firebaseResult;
  if (supabaseResult.status !== 401) return supabaseResult;
  return firebaseResult;
}
