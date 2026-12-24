'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ArrowLeft, ArrowUpRight, Crown } from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { creatorMonogram, fallbackPosterVariant } from '@/lib/creatorAvatars';
import {
  entryCreatorAliases,
  primaryAccountFor,
  type CreatorDirectoryEntry,
} from '@/lib/creatorDirectory';
import { buildDiscoverFeedFrom, discoverPostsForCreator } from '@/lib/discoverPosts';
import { SOCIAL_PLATFORMS } from '@/lib/socialPlatforms';
import { CreatorPlatformMark } from './CreatorPlatformMark';
import { CreatorPortrait } from './CreatorPortrait';
import { CreatorWorksGallery } from './CreatorWorksGallery';
import { useCreatorAvatar } from './useCreatorAvatar';

/**
 * Public profile for a curated directory creator (no Nathlee registry record).
 *
 * It reuses the same directory entry, avatar pipeline and portrait component as
 * the /creators cards. Every published work is read from the shared Discover
 * feed by canonical username - there is no separate creator gallery data.
 */
export function CuratedCreatorProfile({ entry }: { entry: CreatorDirectoryEntry }) {
  const { creations } = useUniverse();
  const account = primaryAccountFor(entry);
  const username = account?.username || entry.creatorHandle || 'creator';
  const platform = account?.platform ?? null;
  const profileUrl = account?.profileUrl;

  const { ref, resolution, pending } = useCreatorAvatar({
    platform,
    username,
    profileUrl,
    existingAvatarUrl: entry.avatarUrl,
  });

  // Every artwork, image and video credited to this creator in Discover.
  const posts = useMemo(
    () =>
      discoverPostsForCreator(
        buildDiscoverFeedFrom(creations),
        entryCreatorAliases(entry)
      ),
    [creations, entry]
  );

  const videoCount = posts.filter((post) => post.mediaType === 'video').length;
  const imageCount = posts.length - videoCount;
  const platformCount = new Set(entry.accounts.map((item) => item.platform)).size;

  const displayName = (resolution.displayName || entry.name || '').trim();
  const title = displayName || `@${username}`;
  const monogram = entry.monogram || creatorMonogram(displayName, username);
  const variant =
    entry.posterVariant || fallbackPosterVariant(`${platform || 'nathlee'}:${username}`);
  const platformLabel = platform ? SOCIAL_PLATFORMS[platform].label : 'Nathlee';
  const otherAccounts = entry.accounts.filter((item) => item.id !== account?.id);

  return (
    <article ref={ref}>
      <div className="nathlee-shell flex flex-wrap items-center justify-between gap-3 pt-6">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant"
        >
          <Link
            href="/creators"
            className="transition-colors hover:text-light-accent-text dark:hover:text-accent"
          >
            Creator Directory
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-light-on-surface dark:text-on-surface">@{username}</span>
        </nav>
        <span className="inline-flex items-center gap-1.5 font-label text-[11px] font-semibold uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-on-surface-variant">
          <CreatorPlatformMark platform={platform} className="h-3.5 w-3.5" />
          <span>Public Profile · {platformLabel}</span>
        </span>
      </div>

      <section className="nathlee-shell border-b border-light-outline-variant pb-12 pt-4 dark:border-outline-variant sm:pb-16">
        <div className="grid gap-8 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] md:items-center lg:gap-12">
          <CreatorPortrait
            variant={variant}
            monogram={monogram}
            platform={platform}
            username={username}
            avatarUrl={resolution.avatarUrl}
            avatarAlt={`@${username} creator avatar`}
            avatarPending={pending}
            sourceLabel={resolution.sourceLabel}
            profileUrl={profileUrl}
          />

          <div className="min-w-0">
            <span className="nathlee-eyebrow">Creator Profile · {platformLabel}</span>
            <h1 className="mt-3 break-words font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-light-on-surface dark:text-on-surface sm:text-5xl lg:text-6xl">
              {title}
            </h1>
            <p className="mt-2 font-label text-sm font-semibold text-secondary">@{username}</p>

            {entry.role && (
              <p className="mt-2 inline-flex items-center gap-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-accent-text dark:text-accent">
                {entry.royalTitle && (
                  <Crown
                    className="h-3.5 w-3.5"
                    aria-label={entry.royalTitle === 'king' ? 'NathLee King' : 'NathLee Queen'}
                  />
                )}
                {entry.role}
              </p>
            )}

            {entry.bio && (
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                {entry.bio}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.08em] tabular-nums">
              <span className="nathlee-chip">
                {posts.length} published {posts.length === 1 ? 'work' : 'works'}
              </span>
              {imageCount > 0 && (
                <span className="nathlee-chip">
                  {imageCount} {imageCount === 1 ? 'image' : 'images'}
                </span>
              )}
              {videoCount > 0 && (
                <span className="nathlee-chip">
                  {videoCount} {videoCount === 1 ? 'video' : 'videos'}
                </span>
              )}
              {platformCount > 0 && (
                <span className="nathlee-chip">
                  {platformCount} {platformCount === 1 ? 'platform' : 'platforms'}
                </span>
              )}
            </div>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              {posts.length > 0
                ? `Every artwork, image and video by @${username} is collected below directly from the Discover archive, with each original post linked.`
                : `@${username} is listed in the creator directory. No published Discover work is attributed to this account yet.`}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {profileUrl && (
                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nathlee-btn-primary h-10 px-4 text-[11px]"
                >
                  <span>Open {platformLabel} profile</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <Link href="/discover" className="nathlee-btn-secondary h-10 px-4 text-[11px]">
                <span>Discover archive</span>
              </Link>
            </div>

            {otherAccounts.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {otherAccounts.map((item) =>
                  item.profileUrl ? (
                    <a
                      key={item.id}
                      href={item.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant px-2.5 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.08em] text-light-on-surface-variant transition-colors hover:border-light-accent-text/40 hover:text-light-on-surface dark:border-white/12 dark:text-on-surface-variant dark:hover:text-white"
                    >
                      <CreatorPlatformMark platform={item.platform} className="h-2.5 w-2.5" />
                      <span>@{item.username}</span>
                    </a>
                  ) : null
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="nathlee-shell py-12 sm:py-16">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="nathlee-eyebrow">Published Works · {posts.length}</span>
            <h2 className="nathlee-section-title mt-3">Works by @{username}</h2>
          </div>
          <p className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
            Synced from Discover · original posts linked
          </p>
        </div>

        <CreatorWorksGallery
          posts={posts}
          emptyTitle="No Published Works Yet"
          emptyDescription={`No artwork, image or video by @${username} has been published in the Discover archive yet.`}
        />
      </section>

      <div className="nathlee-shell pb-10">
        <Link href="/creators" className="nathlee-arrow-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to the creator directory
        </Link>
      </div>
    </article>
  );
}
