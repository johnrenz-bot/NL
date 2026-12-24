
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null, origin: string): string {
  const candidate = value ?? "/";
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) return "/";
  try {
    const destination = new URL(candidate, origin);
    if (destination.origin !== origin) return "/";
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/";
  }
}

function logAuthCallbackError(stage: string, error: unknown, extra?: Record<string, unknown>) {
  const payload: Record<string, unknown> = { stage, ...extra };
  if (error && typeof error === "object") {
    const e = error as { message?: unknown; code?: unknown; status?: unknown; name?: unknown };
    payload.message = typeof e.message === "string" ? e.message : undefined;
    payload.code = typeof e.code === "string" ? e.code : undefined;
    payload.status = typeof e.status === "number" ? e.status : undefined;
    payload.name = typeof e.name === "string" ? e.name : undefined;
  } else if (error instanceof Error) {
    payload.message = error.message;
    payload.name = error.name;
  } else if (typeof error === "string") {
    payload.message = error;
  }
  console.error("[auth/callback]", payload);
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), origin);
  const oauthError = searchParams.get("error");
  const oauthErrorCode = searchParams.get("error_code");
  const oauthErrorDescription = searchParams.get("error_description");

  const failure = (reason: string) => {
    const destination = new URL("/login", origin);
    destination.searchParams.set("error", reason);
    destination.searchParams.set("next", next);
    return NextResponse.redirect(destination);
  };

  if (oauthError || oauthErrorCode || oauthErrorDescription) {
    const combined = `${oauthError ?? ""} ${oauthErrorCode ?? ""} ${oauthErrorDescription ?? ""}`.toLowerCase();
    logAuthCallbackError("provider_redirect_error", null, {
      oauthError,
      oauthErrorCode,
      oauthErrorDescription,
    });
    if (combined.includes("access_denied") || combined.includes("cancel")) {
      return failure("google_cancelled");
    }
    return failure("provider_error");
  }

  if (!code) {
    logAuthCallbackError("missing_code", null);
    return failure("missing_code");
  }

  try {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      logAuthCallbackError("exchange_code", exchangeError);
      return failure("session_exchange_failed");
    }

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      logAuthCallbackError("get_user", userError ?? "missing_user");
      return failure("session_exchange_failed");
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id,email,display_name,avatar_url")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) {
      logAuthCallbackError("profile_lookup", profileError, { userId: user.id });
      return failure("profile_lookup_failed");
    }

    const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
    const displayName = typeof metadata.full_name === "string"
      ? metadata.full_name
      : typeof metadata.name === "string" ? metadata.name : null;
    const avatarUrl = typeof metadata.avatar_url === "string"
      ? metadata.avatar_url
      : typeof metadata.picture === "string" ? metadata.picture : null;

    if (profile) {
      // Fill only empty Auth-sourced fields. Existing member data, username, and role remain untouched.
      const patch: { email?: string; display_name?: string; avatar_url?: string } = {};
      if (!profile.email && user.email) patch.email = user.email;
      if (!profile.display_name && displayName) patch.display_name = displayName;
      if (!profile.avatar_url && avatarUrl) patch.avatar_url = avatarUrl;
      if (Object.keys(patch).length) {
        const { error: updateError } = await supabase.from("profiles").update(patch).eq("id", user.id);
        if (updateError) {
          logAuthCallbackError("profile_update", updateError, { userId: user.id });
          return failure("profile_sync_failed");
        }
      }
    }

    if (!profile) {
      // Insert only: never mutate an existing username, role, or profile fields on login.
      const { error: insertError } = await supabase.from("profiles").insert({
        id: user.id,
        email: user.email ?? null,
        display_name: displayName,
        avatar_url: avatarUrl,
      });
      if (insertError) {
        // A parallel login may have created the row; re-read before failing.
        const { data: racedProfile, error: retryError } = await supabase
          .from("profiles").select("id").eq("id", user.id).maybeSingle();
        if (retryError || !racedProfile) {
          logAuthCallbackError("profile_insert", insertError, { userId: user.id, retryError });
          return failure("profile_sync_failed");
        }
      }
    }

    return NextResponse.redirect(new URL(next, origin));
  } catch (error) {
    logAuthCallbackError("unexpected", error);
    return failure("auth_configuration_or_callback_failed");
  }
}
