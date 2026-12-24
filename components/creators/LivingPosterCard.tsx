'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Crown } from 'lucide-react';
import Image from 'next/image';
import {
  entryProfileHref,
  primaryAccountFor,
  type CreatorDirectoryEntry,
} from '@/lib/creatorDirectory';
import { creatorMonogram } from '@/lib/creatorAvatars';
import {
  SOCIAL_PLATFORMS,
  type SocialPlatformId,
} from '@/lib/socialPlatforms';
import { CreatorPlatformMark } from './CreatorPlatformMark';
import { useCreatorAvatar } from './useCreatorAvatar';
import styles from './LivingPosterCard.module.css';

const HAS_NAME_CHARACTER = new RegExp('[\\p{L}\\p{N}]', 'u');

interface LivingPosterCardProps {
  entry: CreatorDirectoryEntry;
  activePlatform?: 'all' | SocialPlatformId;
  className?: string;
  /** Kept for existing callers; the card no longer rotates background stages. */
  index?: number;
}

/**
 * Shared creator card used by Featured Creators on `/` and the Creator
 * Directory on `/creators`. Photo-first, with a progressive blur and
 * always-visible identity and profile action.
 */
export function LivingPosterCard({
  entry,
  activePlatform = 'all',
  className = '',
}: LivingPosterCardProps) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const primary = primaryAccountFor(entry);
  const account =
    activePlatform !== 'all'
      ? entry.accounts.find((candidate) => candidate.platform === activePlatform) ||
        primary
      : primary;

  const username = account?.username || entry.creatorHandle || 'creator';
  const platform = account?.platform ?? null;
  const profileUrl = account?.profileUrl;
  const internalProfileHref = entryProfileHref(entry);

  const { ref, resolution } = useCreatorAvatar({
    platform,
    username,
    profileUrl,
    existingAvatarUrl: entry.avatarUrl,
  });

  const resolvedDisplayName =
    resolution.displayName && HAS_NAME_CHARACTER.test(resolution.displayName)
      ? resolution.displayName
      : undefined;
  const displayName = entry.name || resolvedDisplayName;
  const title = displayName || `@${username}`;
  // When there is no real display name the heading already is @username, so
  // the meta row only adds the platform instead of repeating the handle.
  const titleIsHandle =
    title.startsWith('@') &&
    title.replace(/^@+/, '').toLowerCase() === username.toLowerCase();
  const monogram = entry.monogram || creatorMonogram(displayName, username);
  const platformLabel = platform ? SOCIAL_PLATFORMS[platform].label : 'Nathlee';

  const avatarUrl = resolution.avatarUrl;
  const showImage = Boolean(avatarUrl) && failedSrc !== avatarUrl;
  const loaded = Boolean(avatarUrl) && loadedSrc === avatarUrl;
  const avatarAlt =
    resolution.source === 'official_metadata' && resolution.verifiedForAccount
      ? `@${username} profile image from ${resolution.sourceLabel}`
      : `${displayName || `@${username}`} creator avatar`;

  const imgRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && avatarUrl && node.complete && node.naturalWidth > 0) {
        setLoadedSrc(avatarUrl);
      }
    },
    [avatarUrl]
  );

  const nameClassName =
    'min-w-0 truncate text-[18px] font-semibold leading-tight tracking-[-0.01em] text-white';

  return (
    <article
      ref={ref}
      className={`group relative aspect-[3/4] w-full overflow-hidden rounded-[28px] border border-white/[0.12] ${styles.nlPoster} ${className}`}
    >
      <div aria-hidden="true" className={styles.nlFallback}>
        <span className={styles.nlMonogram}>{monogram}</span>
      </div>

      {showImage && avatarUrl && (
        <Image
          ref={imgRef}
          src={avatarUrl}
          alt={avatarAlt}
          data-no-lightbox="true"
          fill
          draggable={false}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedSrc(avatarUrl)}
          onError={() => setFailedSrc(avatarUrl)}
          sizes="(max-width: 639px) 92vw, (max-width: 1024px) 46vw, 340px"
          className={`${styles.nlPhoto} ${loaded ? styles.nlPhotoLoaded : ''}`}
        />
      )}

      <span className="pointer-events-none absolute left-3 top-3 z-30 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-md">
        <CreatorPlatformMark platform={platform} className="h-3 w-3 shrink-0" />
        <span className="truncate">{platformLabel}</span>
      </span>

      <div className={styles.nlDetails}>
        <div aria-hidden="true" className={styles.nlBlur} />
        <div aria-hidden="true" className={styles.nlScrim} />

        <div className="absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-3 p-5 text-center text-white">
          <div className="flex max-w-full items-center justify-center gap-1.5">
            {internalProfileHref ? (
              <Link href={internalProfileHref} className={nameClassName}>
                {title}
              </Link>
            ) : profileUrl ? (
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={nameClassName}
              >
                {title}
              </a>
            ) : (
              <h3 className={nameClassName}>{title}</h3>
            )}
            {entry.nathleeVerificationStatus === 'nathlee_verified' && (
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-[#5E9E6F]"
                aria-label="NathLee Verified"
              />
            )}
            {entry.royalTitle && (
              <Crown
                className="h-4 w-4 shrink-0 text-[#F472B6]"
                aria-label={entry.royalTitle === 'king' ? 'NathLee King' : 'NathLee Queen'}
              />
            )}
          </div>

          <p className="flex max-w-full min-w-0 items-center justify-center gap-1.5 text-[13px] font-medium leading-snug text-white/80">
            {!titleIsHandle && (
              <>
                <span className="truncate">@{username}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="inline-flex shrink-0 items-center gap-1">
              <CreatorPlatformMark platform={platform} className="h-3 w-3 shrink-0" />
              <span className="truncate">{platformLabel}</span>
            </span>
          </p>

          {internalProfileHref ? (
            <Link
              href={internalProfileHref}
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-white/85 px-5 text-[13px] font-semibold leading-none text-[#0D0D0D]"
            >
              Visit profile
            </Link>
          ) : profileUrl ? (
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-white/85 px-5 text-[13px] font-semibold leading-none text-[#0D0D0D]"
            >
              Visit profile
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
