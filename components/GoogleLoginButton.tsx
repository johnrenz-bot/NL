
"use client";

import { useState } from "react";
import { getGoogleSignInErrorMessage, signInWithGoogle } from "@/lib/auth/google-login";

export default function GoogleLoginButton({ next = "/" }: { next?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogleLogin() {
    try {
      setLoading(true);
      setError("");
      await signInWithGoogle(next);
      // signInWithGoogle redirects the browser on success; keep loading state.
    } catch (err) {
      console.error("[auth] Google sign-in failed", err);
      setError(getGoogleSignInErrorMessage(err));
      setLoading(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={handleGoogleLogin} disabled={loading} aria-busy={loading}>
        {loading ? "Connecting..." : "Continue with Google"}
      </button>

      {error && <p role="alert">{error}</p>}
    </div>
  );
}
