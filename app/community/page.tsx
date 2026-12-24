'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Handshake, LogIn, Plus } from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { SectionReveal } from '@/components/EditorialMotion';
import { PageHero } from '@/components/ui/PageHero';
import { Modal } from '@/components/ui/Modal';

const COLLAB_ROLES = [
  'VIDEO EDITOR',
  'ILLUSTRATOR',
  'AU WRITER',
  'GRAPHIC DESIGNER',
  'PHOTOGRAPHER',
];

export default function CommunityPage() {
  const {
    user,
    signIn,
    loadingData,
    collabPosts,
    addCollabPost,
    joinedChallenge,
    setJoinedChallenge,
    setSubmitModalOpen,
  } = useUniverse();

  const [postOpen, setPostOpen] = useState(false);
  const [lookingFor, setLookingFor] = useState('VIDEO EDITOR');
  const [title, setTitle] = useState('');
  const [authorHandle, setAuthorHandle] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const openPostModal = () => {
    setFormError('');
    setPostOpen(true);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !authorHandle.trim()) {
      setFormError('Please add a project title and your creator handle.');
      return;
    }
    if (submitting) return;
    setFormError('');
    setSubmitting(true);
    try {
      const ok = await addCollabPost({
        lookingFor,
        title: title.trim(),
        authorHandle: authorHandle.trim(),
        details: details.trim() || 'Open for cross-discipline collaboration',
      });
      if (ok) {
        setTitle('');
        setAuthorHandle('');
        setDetails('');
        setPostOpen(false);
      } else {
        setFormError('We could not publish your listing. Please check the details and try again.');
      }
    } catch {
      setFormError('Something went wrong while publishing your listing. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHero
        eyebrow="Announcements · Challenges · Collab Board"
        title={
          <>
            Community{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              Hub
            </span>
          </>
        }
        description="Join creative challenges, find collaborators across disciplines, and stay updated on fandom project drops."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              {collabPosts.length} open collaboration {collabPosts.length === 1 ? 'call' : 'calls'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Challenge closes Dec 30, 2026
            </span>
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={openPostModal}
              className="nathlee-btn-primary h-11 px-5 text-[11px]"
            >
              <Plus className="h-4 w-4" />
              <span>Post Collab Listing</span>
            </button>
            <Link href="/creators" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
              Find Teammates
            </Link>
          </>
        }
        visual={
          <div className="relative overflow-hidden rounded-2xl border border-light-outline-variant bg-gradient-to-br from-[#141A0E] via-[#101010] to-[#0A0A0A] p-5 text-white dark:border-white/[0.07]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-accent/20 blur-2xl"
            />
            <span className="relative font-label text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
              Open Challenge
            </span>
            <h3 className="relative mt-2 font-display text-3xl font-bold uppercase leading-[0.94]">
              Street × Album{' '}
              <span className="nathlee-editorial font-semibold normal-case text-accent">
                Comeback
              </span>
            </h3>
            <p className="relative mt-2.5 text-sm leading-relaxed text-white/70">
              A 3-piece mini-album tribute: cover zine, 45s teaser edit, and a liner-note AU.
            </p>
            <div className="relative mt-4 flex flex-wrap gap-2">
              {['Cover zine', '45s teaser edit', 'Liner-note AU'].map((phase, idx) => (
                <span
                  key={phase}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-white/80"
                >
                  <span className="text-accent">0{idx + 1}</span>
                  {phase}
                </span>
              ))}
            </div>
          </div>
        }
      />

      <SectionReveal>
        <section className="nathlee-shell grid grid-cols-1 items-start gap-8 py-12 sm:py-16 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <article className="nathlee-card relative flex flex-col gap-5 overflow-hidden p-6 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-primary/10 blur-3xl dark:bg-primary/25"
              />
              <div className="relative flex flex-wrap items-center justify-between gap-2 font-label text-[11px] font-semibold uppercase tracking-[0.14em]">
                <span className="inline-flex items-center gap-2 text-light-accent-text dark:text-accent">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-light-accent-text dark:bg-accent" />
                  Open Challenge
                </span>
                <span className="text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
                  Deadline: Dec 30, 2026
                </span>
              </div>
              <h2 className="relative font-display text-4xl font-bold uppercase leading-[0.96] text-light-on-surface dark:text-on-surface sm:text-5xl">
                Street × Album{' '}
                <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
                  Comeback
                </span>{' '}
                Challenge
              </h2>
              <p className="relative max-w-xl text-base leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                Pair up as a writer, editor, and designer to create a 3-piece mini-album tribute:
                one cover zine, one 45s teaser edit, and one liner-note AU.
              </p>
              <div className="relative flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setJoinedChallenge(!joinedChallenge)}
                  aria-pressed={joinedChallenge}
                  className={`nathlee-btn h-11 px-5 text-[11px] ${
                    joinedChallenge
                      ? 'bg-accent text-on-accent hover:bg-accent-dusty'
                      : 'nathlee-btn-primary'
                  }`}
                >
                  {joinedChallenge && <span aria-hidden="true">✓</span>}
                  <span>{joinedChallenge ? 'Joined Challenge' : 'Join Challenge'}</span>
                  {!joinedChallenge && <ArrowRight className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(true)}
                  className="nathlee-btn-secondary h-11 px-5 text-[11px]"
                >
                  Submit Entry
                </button>
                <Link href="/creators" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
                  Find Teammates
                </Link>
              </div>
            </article>

            <article className="flex flex-col gap-3 border-t border-light-outline-variant pt-7 dark:border-outline-variant">
              <span className="nathlee-eyebrow">Platform Announcement</span>
              <h3 className="font-display text-3xl font-bold uppercase leading-[0.98] text-light-on-surface dark:text-on-surface">
                Creator Verification &amp; Public Passports Now Live
              </h3>
              <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant sm:text-base">
                Creators from X, TikTok, Instagram, YouTube, Facebook, Pinterest, and Tumblr can
                request NathLee Verification to link their real public profiles with traceable
                external reach records.
              </p>
              <div className="flex flex-wrap gap-4 pt-1">
                <Link href="/creators" className="nathlee-arrow-link">
                  <span>Browse Creator Directory</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>

            <article className="flex flex-col gap-3 border-t border-light-outline-variant pt-7 dark:border-outline-variant">
              <span className="nathlee-eyebrow">Community Guidelines</span>
              <h3 className="font-display text-2xl font-bold uppercase leading-[0.98] text-light-on-surface dark:text-on-surface sm:text-3xl">
                Attribution &amp; External Linking Standards
              </h3>
              <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant sm:text-base">
                Always credit the original creator handle, preserve direct external links to
                Wattpad, AO3, TikTok, YouTube, or X, and request removal through the Admin desk if
                you own a work listed here.
              </p>
            </article>
          </div>

          <div className="nathlee-card flex flex-col gap-4 p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-3 border-b border-light-outline-variant pb-3.5 dark:border-outline-variant">
              <h2 className="font-display text-3xl font-bold uppercase text-light-on-surface dark:text-on-surface">
                Collaboration Board
              </h2>
              <span className="rounded-full border border-light-outline-variant bg-light-surface-container/70 px-2.5 py-1 font-label text-xs font-semibold uppercase tabular-nums text-light-accent-text dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-accent">
                {collabPosts.length} Open
              </span>
            </div>

            {loadingData ? (
              <div className="flex flex-col gap-3 py-2" aria-busy="true" aria-label="Loading collaboration board">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="skeleton-shimmer h-20 rounded-xl bg-light-surface-container dark:bg-surface-container-low"
                  />
                ))}
              </div>
            ) : collabPosts.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-light-outline bg-light-background text-primary dark:border-outline dark:bg-surface-container-low dark:text-secondary">
                  <Handshake className="h-5 w-5" />
                </div>
                <p className="font-display text-2xl uppercase text-light-on-surface dark:text-on-surface">
                  No Open Calls Yet
                </p>
                <p className="max-w-xs text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  Looking for a writer, editor, illustrator, or photographer? Post the first
                  collaboration call.
                </p>
                <button
                  type="button"
                  onClick={openPostModal}
                  className="nathlee-btn-primary mt-1 h-10 px-5 text-[11px]"
                >
                  <Plus className="h-4 w-4" />
                  Post the First Call
                </button>
              </div>
            ) : (
              <div className="divide-y divide-light-outline-variant dark:divide-outline-variant">
                {collabPosts.map((post) => (
                  <div key={post.id} className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0">
                    <span className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-secondary">
                      Looking for: {post.lookingFor}
                    </span>
                    <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-on-surface">
                      {post.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                      Posted by{' '}
                      <Link
                        href={`/creators/${post.authorHandle}`}
                        className="font-medium text-light-on-surface underline-offset-4 hover:text-light-accent-text hover:underline dark:text-on-surface dark:hover:text-accent"
                      >
                        @{post.authorHandle}
                      </Link>{' '}
                      · {post.details}
                    </p>
                    <span className="pt-0.5 font-label text-[11px] uppercase tabular-nums tracking-wider text-light-on-surface-variant/80 dark:text-on-surface-variant/80">
                      {post.createdAt}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={openPostModal}
              className="nathlee-btn-secondary mt-auto h-11 w-full px-5 text-[11px]"
            >
              <Plus className="h-4 w-4" />
              Add Your Collab Call
            </button>
          </div>
        </section>
      </SectionReveal>

      <Modal
        open={postOpen}
        onClose={() => setPostOpen(false)}
        size="md"
        eyebrow="Community Board"
        title="New Collab Listing"
        description="Tell the community who you are looking for and what you want to make together."
        label="Post a collaboration call"
      >
        {!user ? (
          <div className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
            <span className="grid h-14 w-14 place-items-center rounded-2xl border border-light-outline bg-light-background text-primary shadow-sm dark:border-outline dark:bg-surface-container-low dark:text-accent">
              <LogIn className="h-6 w-6" />
            </span>
            <p className="max-w-sm text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              Sign in with Google to publish a collaboration listing on the community board.
            </p>
            <button
              type="button"
              onClick={() => void signIn()}
              className="nathlee-btn-primary h-11 px-6 text-[11px]"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign in with Google</span>
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleCreatePost}
            className="flex flex-col gap-4 px-5 py-5 sm:px-7 sm:py-6"
            noValidate
          >
            <div>
              <label htmlFor="collab-looking-for" className="nathlee-field-label">
                Looking For
              </label>
              <select
                id="collab-looking-for"
                value={lookingFor}
                onChange={(e) => setLookingFor(e.target.value)}
                className="nathlee-input"
              >
                {COLLAB_ROLES.map((roleOption) => (
                  <option key={roleOption}>{roleOption}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="collab-title" className="nathlee-field-label">
                Project Title
              </label>
              <input
                id="collab-title"
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Spring Acoustic Zine Issue 05"
                className="nathlee-input"
                aria-invalid={Boolean(formError && !title.trim())}
              />
            </div>
            <div>
              <label htmlFor="collab-handle" className="nathlee-field-label">
                Your Handle
              </label>
              <input
                id="collab-handle"
                required
                type="text"
                value={authorHandle}
                onChange={(e) => setAuthorHandle(e.target.value)}
                placeholder="@your_handle"
                className="nathlee-input"
                aria-invalid={Boolean(formError && !authorHandle.trim())}
              />
            </div>
            <div>
              <label htmlFor="collab-details" className="nathlee-field-label">
                Notes
              </label>
              <textarea
                id="collab-details"
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Language, format, or target deadline"
                className="nathlee-textarea resize-none"
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-error/35 bg-error/10 px-3.5 py-2.5 text-xs leading-relaxed text-light-on-surface dark:text-on-surface"
              >
                {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPostOpen(false)}
                className="nathlee-btn-secondary h-11 px-5 text-[11px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
                className={`nathlee-btn-primary relative h-11 px-6 text-[11px] ${
                  submitting ? 'is-loading' : ''
                }`}
              >
                {submitting ? 'Publishing…' : 'Publish Listing'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
