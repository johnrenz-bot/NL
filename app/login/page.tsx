import GoogleLoginButton from "@/components/GoogleLoginButton";
import Link from "next/link";

const messages: Record<string, string> = {
  google_cancelled: "Google sign-in was cancelled. You can try again whenever you’re ready.",
  missing_code: "The sign-in response was incomplete. Please try again.",
  session_exchange_failed: "We couldn’t establish your session. Please try signing in again.",
  profile_lookup_failed: "Your account signed in, but NathLee couldn’t load your member profile. Please try again.",
  profile_sync_failed: "Your account signed in, but its NathLee profile could not be created. Please contact support.",
  provider_error: "Google could not complete sign-in. Please try again, or contact support if it continues.",
  auth_configuration_or_callback_failed: "Sign-in is temporarily unavailable. Please try again later.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const message = error ? messages[error] ?? "Google sign-in could not be completed. Please try again." : null;
  const nextPath = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-xl items-center justify-center px-4 py-16">
      <section className="nathlee-card w-full p-8 text-center sm:p-10">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-primary dark:text-secondary">NathLee Members</p>
        <h1 className="mb-3 font-display text-3xl font-bold uppercase text-light-on-surface dark:text-on-surface">Welcome back</h1>
        <p className="mb-7 text-sm text-light-on-surface-variant dark:text-on-surface-variant">Sign in to continue to your NathLee member account.</p>
        {message && <p className="mb-5 text-sm text-error" role="alert">{message}</p>}
        <GoogleLoginButton next={nextPath} />
        <p className="mt-6 text-xs text-light-on-surface-variant dark:text-on-surface-variant">
          By continuing, you agree to our <Link className="underline" href="/privacy">Privacy Policy</Link>.
        </p>
      </section>
    </main>
  );
}
