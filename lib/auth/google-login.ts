
"use client";

import { createClient } from "@/lib/supabase/client";

function safeRedirectPath(next: string | undefined, origin: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  try {
    const destination = new URL(next, origin);
    if (destination.origin !== origin) return "/";
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/";
  }
}

export function getGoogleSignInErrorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const err = error as { message?: unknown; code?: unknown; status?: unknown; name?: unknown };
    const code = typeof err.code === "string" ? err.code.toLowerCase() : "";
    const message = typeof err.message === "string" ? err.message.toLowerCase() : "";
    const status = typeof err.status === "number" ? err.status : undefined;

    if (message.includes("popup closed") || code.includes("popup_closed")) {
      return "Google sign-in was cancelled before it could finish.";
    }
    if (message.includes("access_denied") || code === "access_denied") {
      return "Google sign-in was cancelled or permission was denied.";
    }
    if (message.includes("provider is not enabled") || message.includes("unsupported provider")) {
      return "Google sign-in is not enabled for this project. Please contact support.";
    }
    if (message.includes("invalid redirect") || message.includes("redirect_uri")) {
      return "Google sign-in is misconfigured for this site. Please contact support.";
    }
    if (message.includes("fetch") || message.includes("network") || status === 0) {
      return "A network error prevented Google sign-in. Check your connection and try again.";
    }
    if (message.includes("supabase is not configured")) {
      return "Sign-in is temporarily unavailable because authentication is not configured.";
    }
  }

  if (error instanceof Error && error.message.trim()) {
    // Preserve actionable message text when it is safe/user-meaningful, without leaking secrets.
    const safe = error.message.replace(/\s+/g, " ").trim();
    if (safe.length <= 160 && !/secret|token|key=|bearer\s+[a-z0-9._-]+/i.test(safe)) {
      return `Google sign-in could not be completed: ${safe}`;
    }
  }

  return "Google sign-in could not be completed. Please try again.";
}

export async function signInWithGoogle(next?: string): Promise<void> {
  if (typeof window === "undefined") {
    throw new Error("Google sign-in can only be started in the browser.");
  }

  const supabase = createClient();
  const callback = new URL("/auth/callback", window.location.origin);
  callback.searchParams.set("next", safeRedirectPath(next, window.location.origin));

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callback.toString(),
      skipBrowserRedirect: false,
      queryParams: {
        prompt: "select_account",
      },
    },
  });

  if (error) {
    console.error("[auth] Google OAuth start failed", {
      message: error.message,
      status: (error as { status?: number }).status,
      code: (error as { code?: string }).code,
    });
    throw error;
  }

  // In normal browser use Supabase redirects automatically. If a URL is returned but
  // the browser did not navigate (rare), navigate explicitly.
  if (data?.url && typeof window !== "undefined" && window.location.href !== data.url) {
    window.location.assign(data.url);
  }
}
