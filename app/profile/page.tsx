'use client';

import Link from 'next/link';
import { LogIn, LogOut, Mail, Shield, User } from 'lucide-react';
import { useSupabaseAuth } from '@/components/SupabaseAuthProvider';
import GoogleLoginButton from '@/components/GoogleLoginButton';

export default function ProfilePage() {
  const { user, profile, loading, error, signOut } = useSupabaseAuth();

  if (loading) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl items-center justify-center px-4 py-16">
        <div className="nathlee-card w-full p-8 text-center">
          <p className="font-label text-[11px] font-semibold uppercase tracking-[0.18em] text-light-on-surface-variant dark:text-on-surface-variant">Loading profile…</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-xl items-center justify-center px-4 py-16">
        <section className="nathlee-card w-full p-8 text-center sm:p-10">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-primary dark:text-secondary">NathLee Profile</p>
          <h1 className="mb-3 font-display text-3xl font-bold uppercase text-light-on-surface dark:text-on-surface">Sign in to view your profile</h1>
          <p className="mb-7 text-sm text-light-on-surface-variant dark:text-on-surface-variant">Your NathLee profile is linked to your account and loads automatically after sign-in.</p>
          <GoogleLoginButton next="/profile" />
          <p className="mt-6 text-xs text-light-on-surface-variant dark:text-on-surface-variant">
            Or go to the <Link className="underline" href="/login">login page</Link>.
          </p>
        </section>
      </main>
    );
  }

  const avatarUrl = profile?.avatar_url || (typeof user.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : null) || (typeof user.user_metadata?.picture === 'string' ? user.user_metadata.picture : null);
  const displayName = profile?.display_name || (typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : null) || (typeof user.user_metadata?.name === 'string' ? user.user_metadata.name : null) || 'NathLee Member';
  const username = profile?.username;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <section className="nathlee-card overflow-hidden p-6 sm:p-8">
        <p className="font-label text-[10px] font-semibold uppercase tracking-[0.2em] text-primary dark:text-secondary">Member Profile</p>
        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-nath-mint/70 to-nath-pink/60 font-display text-2xl font-extrabold uppercase text-[#0A0A0A]">
            {(displayName || 'N').slice(0, 2)}
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt={displayName} referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
            ) : null}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-bold uppercase text-light-on-surface dark:text-on-surface">{displayName}</h1>
            <p className="mt-1 text-sm text-light-on-surface-variant dark:text-on-surface-variant">
              {username ? `@${username}` : 'No username set yet'}
            </p>
          </div>
        </div>

        {error && <p className="mt-5 rounded-xl border border-error/30 bg-error/5 px-4 py-3 text-sm text-error" role="alert">{error}</p>}

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-light-outline-variant/80 bg-light-surface-container/35 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <p className="flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant"><Mail className="h-3.5 w-3.5" /> Email</p>
            <p className="mt-2 break-all text-sm text-light-on-surface dark:text-on-surface">{user.email || profile?.email || 'Not available'}</p>
          </div>
          <div className="rounded-xl border border-light-outline-variant/80 bg-light-surface-container/35 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <p className="flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant"><User className="h-3.5 w-3.5" /> Username</p>
            <p className="mt-2 text-sm text-light-on-surface dark:text-on-surface">{username ? `@${username}` : 'Not set'}</p>
          </div>
          <div className="rounded-xl border border-light-outline-variant/80 bg-light-surface-container/35 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <p className="flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant"><Shield className="h-3.5 w-3.5" /> Role</p>
            <p className="mt-2 text-sm capitalize text-light-on-surface dark:text-on-surface">{profile?.role || 'member'}</p>
          </div>
          <div className="rounded-xl border border-light-outline-variant/80 bg-light-surface-container/35 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <p className="flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant"><LogIn className="h-3.5 w-3.5" /> Sign-in</p>
            <p className="mt-2 text-sm text-light-on-surface dark:text-on-surface">Google (Supabase)</p>
          </div>
        </div>

        <div id="settings" className="mt-8 border-t border-light-outline-variant pt-6 dark:border-white/[0.08]">
          <h2 className="font-display text-xl font-bold uppercase text-light-on-surface dark:text-on-surface">Settings</h2>
          <p className="mt-2 text-sm text-light-on-surface-variant dark:text-on-surface-variant">
            Language and theme can be changed from the menu in the top navigation bar. Your selections are saved on this device.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => void signOut()} className="nathlee-btn-secondary h-10 px-4 text-[11px]">
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
          <Link href="/" className="nathlee-btn-primary h-10 px-4 text-[11px]">Back to home</Link>
        </div>
      </section>
    </main>
  );
}
