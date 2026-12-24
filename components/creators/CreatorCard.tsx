'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, BadgeCheck, Crown, UserRound } from 'lucide-react';
import {
  entryPlatformList,
  entryProfileHref,
  primaryAccountFor,
  type CreatorDirectoryEntry,
} from '@/lib/creatorDirectory';
import { creatorMonogram, fallbackPosterVariant } from '@/lib/creatorAvatars';
import type { PosterVariant } from '@/lib/data';
import {
  formatExactFollowerCount,
  NATHLEE_VERIFICATION_LABELS,
  SOCIAL_PLATFORMS,
  type SocialPlatformId,
} from '@/lib/socialPlatforms';
import { CreatorPlatformMark } from './CreatorPlatformMark';
import { useCreatorAvatar } from './useCreatorAvatar';

const HAS_NAME_CHARACTER = new RegExp('[\\p{L}\\p{N}]', 'u');

const VARIANT_STYLES: Record<
  PosterVariant,
  { bg: string; dots: string; monogram: string }
> = {
  'halftone-pink': {
    bg: 'bg-gradient-to-br from-[#2A1220] via-[#121014] to-[#0D0D0D]',
    dots: 'risograph-dots',
    monogram: 'text-[#F9A8D4]',
  },
  'swiss-green': {
    bg: 'bg-gradient-to-br from-[#13261B] via-[#0F1713] to-[#0D0D0D]',
    dots: 'risograph-dots-green',
    monogram: 'text-[#5E9E6F]',
  },
  'monograph-noir': {
    bg: 'bg-gradient-to-br from-[#1C1C1F] via-[#111111] to-[#0D0D0D]',
    dots: 'risograph-dots-green',
    monogram: 'text-white',
  },
  'polaroid-amber': {
    bg: 'bg-gradient-to-br from-[#252017] via-[#141310] to-[#0D0D0D]',
    dots: 'risograph-dots',
    monogram: 'text-[#FDE68A]',
  },
  'zine-cobalt': {
    bg: 'bg-gradient-to-br from-[#121D1A] via-[#0F1113] to-[#1E1019]',
    dots: 'risograph-dots',
    monogram: 'text-[#F9A8D4]',
  },
  'acoustic-sage': {
    bg: 'bg-gradient-to-br from-[#14231A] via-[#101613] to-[#0D0D0D]',
    dots: 'risograph-dots-green',
    monogram: 'text-[#5E9E6F]',
  },
};

export interface CreatorCardProps {
  entry: CreatorDirectoryEntry;
  activePlatform?: 'all' | SocialPlatformId;
  className?: string;
}

/**
 * Shared Creator Card used on both `/creators` and homepage Featured Creators.
 * - Default state: ONLY card background design + prominent centered avatar/initials.
 * - Hover / focus / first tap: photo smoothly moves upward & scales down, dark overlay
 *   fades in, and all existing creator details & actions slide up without shifting height.
 */
export function CreatorCard({
  entry,
  activePlatform = 'all',
  className = '',
}: CreatorCardProps) {
  const [revealed, setRevealed] = useState(false);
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

  const { ref, resolution, pending } = useCreatorAvatar({
    platform,
    username,
    profileUrl,
    existingAvatarUrl: entry.avatarUrl,
  });

  useEffect(() => {
    if (!revealed) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setRevealed(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [ref, revealed]);

  const resolvedDisplayName =
    resolution.displayName && HAS_NAME_CHARACTER.test(resolution.displayName)
      ? resolution.displayName
      : undefined;
  const displayName = entry.name || resolvedDisplayName;
  const title = displayName || `@${username}`;
  const monogram = entry.monogram || creatorMonogram(displayName, username);
  const variant =
    entry.posterVariant || fallbackPosterVariant(`${platform || 'nathlee'}:${username}`);
  const style = VARIANT_STYLES[variant];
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

  const statsLine =
    account && typeof account.followerCount === 'number'
      ? `${formatExactFollowerCount(account.followerCount, account.platform)} · ${
          account.statsSourceLabel || 'Source not recorded'
        }`
      : entry.source === 'nathlee_record'
        ? 'Stats not available'
        : null;

  const platforms = entryPlatformList(entry);
  const titleCaseClass = title.startsWith('@') ? 'normal-case' : 'uppercase';

  const handleCardClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (revealed && target.closest('a, button')) return;
    if (!revealed) {
      event.preventDefault();
      setRevealed(true);
    }
  };

  return (
    <article
      ref={ref}
      data-revealed={revealed ? 'true' : 'false'}
      onClick={handleCardClick}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && revealed) setRevealed(false);
      }}
      className={`group relative aspect-[3/4] w-full overflow-hidden rounded-[1.75rem] border border-light-outline-variant/80 shadow-[var(--shadow-card)] transition-[border-color,box-shadow] duration-300 ease-out hover:border-[#5E9E6F]/55 hover:shadow-[var(--shadow-card-hover)] focus-within:ring-2 focus-within:ring-[#5E9E6F] dark:border-white/10 ${style.bg} ${className}`}
    >
      {/* Existing card background texture & geometric rings */}
      <div aria-hidden="true" className={`absolute inset-0 opacity-50 ${style.dots}`} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-12 h-48 w-48 rounded-full border border-white/10"
      />
      {showImage && avatarUrl && loaded && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={avatarUrl}
          alt=""
          aria-hidden="true"
          data-no-lightbox="true"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-35 blur-2xl"
        />
      )}

      {/* Prominent centered profile photo / initials (moves up & scales down on hover) */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[32%] group-hover:scale-[0.58] group-focus-within:-translate-y-[32%] group-focus-within:scale-[0.58] motion-reduce:transition-none ${
          revealed ? '-translate-y-[32%] scale-[0.58]' : ''
        }`}
      >
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-full border border-white/15"
          />
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-full border border-dashed border-white/[0.08]"
          />
          <div className="relative grid h-32 w-32 place-items-center overflow-hidden rounded-full border border-white/25 bg-white/[0.08] shadow-[0_20px_50px_-18px_rgba(0,0,0,0.9)] backdrop-blur-md sm:h-36 sm:w-36">
            {showImage && avatarUrl ? (
              <>
                {!loaded && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 skeleton-shimmer bg-white/10"
                  />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  src={avatarUrl}
                  alt={avatarAlt}
                  data-no-lightbox="true"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onLoad={() => setLoadedSrc(avatarUrl)}
                  onError={() => setFailedSrc(avatarUrl)}
                  className={`h-full w-full object-cover transition-opacity duration-500 ${
                    loaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </>
            ) : pending ? (
              <div
                aria-busy="true"
                className="h-full w-full skeleton-shimmer bg-white/10"
              >
                <span className="sr-only">{`Loading profile image for @${username}`}</span>
              </div>
            ) : (
              <span
                className={`font-editorial text-5xl font-semibold italic leading-none ${style.monogram}`}
              >
                {monogram}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Dark overlay fading in on hover / focus / first tap */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#0D0D0D]/96 via-[#0D0D0D]/80 to-[#0D0D0D]/35 transition-opacity duration-[350ms] ease-out group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none ${
          revealed ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Revealed content (strictly hidden & non-clickable in default state) */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 p-4 text-white transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 motion-reduce:transition-none ${
          revealed
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-5 opacity-0'
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-start gap-1.5">
            {internalProfileHref ? (
              <Link
                href={internalProfileHref}
                className={`truncate font-display text-[1.45rem] font-bold ${titleCaseClass} leading-[1.02] tracking-tight text-white transition-colors hover:text-[#F472B6]`}
              >
                {title}
              </Link>
            ) : profileUrl ? (
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`truncate font-display text-[1.45rem] font-bold ${titleCaseClass} leading-[1.02] tracking-tight text-white transition-colors hover:text-[#F472B6]`}
              >
                {title}
              </a>
            ) : (
              <h3
                className={`truncate font-display text-[1.45rem] font-bold ${titleCaseClass} leading-[1.02] tracking-tight text-white`}
              >
                {title}
              </h3>
            )}
            {entry.nathleeVerificationStatus === 'nathlee_verified' && (
              <BadgeCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#5E9E6F]"
                aria-label="NathLee Verified"
              />
            )}
            {entry.royalTitle && (
              <Crown
                className="mt-0.5 h-4 w-4 shrink-0 text-[#F472B6]"
                aria-label={entry.royalTitle === 'king' ? 'NathLee King' : 'NathLee Queen'}
              />
            )}
          </div>

          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5E9E6F]">
            <span className="truncate">@{username}</span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <CreatorPlatformMark platform={platform} className="h-3 w-3" />
              {platformLabel}
            </span>
          </p>
        </div>

        {(entry.role || entry.featuredWorkTag) && (
          <p className="truncate font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-white/70">
            {entry.role || `Featured work · ${entry.featuredWorkTag}`}
          </p>
        )}

        {entry.bio && (
          <p className="line-clamp-2 text-[12px] leading-relaxed text-white/80">
            {entry.bio}
          </p>
        )}

        {(entry.specialtyTags.length > 0 || platforms.length > 1) && (
          <div className="flex flex-wrap gap-1">
            {entry.specialtyTags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-label text-[8.5px] font-semibold uppercase tracking-[0.08em] text-white/85"
              >
                {tag}
              </span>
            ))}
            {platforms.length > 1 && (
              <span
                className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-label text-[8.5px] font-semibold uppercase tracking-[0.08em] text-white/85"
                title={platforms.map((id) => SOCIAL_PLATFORMS[id].label).join(', ')}
              >
                +{platforms.length - 1} platform{platforms.length - 1 === 1 ? '' : 's'}
              </span>
            )}
          </div>
        )}

        {(statsLine || entry.nathleeVerificationStatus || entry.worksCount > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-t border-white/15 pt-2 font-label text-[8.5px] font-semibold uppercase tracking-[0.08em] text-white/65">
            {entry.worksCount > 0 ? (
              <Link
                href={`/discover?q=${encodeURIComponent(username)}`}
                className="truncate tabular-nums transition-colors hover:text-[#F472B6]"
              >
                {entry.worksCount} {entry.worksCount === 1 ? 'post' : 'posts'} on Discover
              </Link>
            ) : (
              statsLine && <span className="truncate tabular-nums">{statsLine}</span>
            )}
            {entry.nathleeVerificationStatus && (
              <span
                className={`shrink-0 ${
                  entry.nathleeVerificationStatus === 'nathlee_verified'
                    ? 'text-[#5E9E6F]'
                    : ''
                }`}
              >
                {NATHLEE_VERIFICATION_LABELS[entry.nathleeVerificationStatus]}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 pt-0.5">
          {internalProfileHref ? (
            <Link
              href={internalProfileHref}
              className="nathlee-btn-primary h-9 min-w-0 flex-1 px-3 text-[10px]"
            >
              <span>Visit Profile</span>
              <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : profileUrl ? (
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nathlee-btn-primary h-9 min-w-0 flex-1 px-3 text-[10px]"
            >
              <span>Visit Profile</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
          {profileUrl && internalProfileHref && (
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${platformLabel} profile for @${username}`}
              title={`Open ${platformLabel} profile`}
              className="nathlee-btn-secondary h-9 shrink-0 px-3 text-[10px]"
            >
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
