'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bookmark, ExternalLink } from 'lucide-react';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import { FanContentMedia } from '@/components/fancontent/FanContentMedia';
import { MediaTile } from '@/components/fancontent/MediaTile';
import {
  contentTypeLabel,
  permittedMediaOf,
  platformKeyOf,
  SOCIAL_PLATFORM_LABELS,
} from '@/lib/fanContent';
import type { Creation } from '@/lib/data';
import { userProfileAvatar } from '@/lib/creatorData';

interface FanContentCardProps {
  creation: Creation;
  saved?: boolean;
  onToggleSave?: () => void;
  onOpen?: () => void;
  className?: string;
}

/**
 * Unified showcase card for external social posts, admin-curated links
 * and original community uploads. Creator identity always comes from the
 * stored original attribution - never from the person who submitted a link.
 */
export function FanContentCard({
  creation,
  saved = false,
  onToggleSave,
  onOpen,
  className = '',
}: FanContentCardProps) {
  const [tileFailed, setTileFailed] = useState(false);
  const permittedMedia = permittedMediaOf(creation);

  /*
   * Clean media tile first: only for media we are permitted to show (an
   * uploaded file with confirmed permission). External posts and legacy
   * records without permitted media keep the existing official embed or
   * classic card untouched. If the tile file fails to load, fall back to
   * that classic card.
   */
  if (permittedMedia && !tileFailed) {
    return (
      <MediaTile
        creation={creation}
        media={permittedMedia}
        onOpen={onOpen}
        onMediaError={() => setTileFailed(true)}
        className={className}
      />
    );
  }

  const platform = platformKeyOf(creation);
  const isExternal = creation.sourceType === 'external' || Boolean(creation.externalPostId);
  const displayName =
    creation.creatorDisplayName || creation.creatorName || `@${creation.creatorHandle}`;
  const username =
    creation.creatorUsername || creation.creatorHandle;
  const avatarUrl = creation.creatorAvatarUrl || userProfileAvatar(username);
  const isStory = creation.category === 'story' || creation.category === 'wattpad';

  /*
   * X, TikTok and Instagram embeds render the post's own author header.
   * Adding our creator row on top of that would show the same identity twice,
   * so the card only supplies a header when the embed has none (uploads,
   * YouTube) or when the embed fails and the compact fallback takes over.
   */
  const embedCarriesIdentity =
    isExternal &&
    (platform === 'x' || platform === 'tiktok' || platform === 'instagram');
  const showCardHeader = !embedCarriesIdentity;

  const normalize = (value: string) => value.replace(/^@/, '').trim().toLowerCase();
  const showDisplayName = Boolean(displayName) && normalize(displayName) !== normalize(username);

  // External creators must never be linked to a NathLee website account.
  const creatorHref = creation.creatorProfileUrl
    ? creation.creatorProfileUrl
    : !isExternal && creation.creatorHandle
      ? `/creators/${creation.creatorHandle}`
      : null;
  const creatorIsInternal = creatorHref?.startsWith('/') ?? false;

  const accent =
    platform === 'instagram' || platform === 'tiktok'
      ? 'text-nath-pink'
      : platform === 'x' || platform === 'youtube'
        ? 'text-nath-mint'
        : 'text-light-accent-text dark:text-accent';

  const nameNode = creatorHref ? (
    creatorIsInternal ? (
      <Link
        href={creatorHref}
        className="block truncate font-title text-[13px] font-semibold text-light-on-surface transition-colors hover:text-light-accent-text dark:text-on-surface dark:hover:text-accent"
      >
        {displayName}
      </Link>
    ) : (
      <a
        href={creatorHref}
        target="_blank"
        rel="noreferrer noopener"
        className="block truncate font-title text-[13px] font-semibold text-light-on-surface transition-colors hover:text-light-accent-text dark:text-on-surface dark:hover:text-accent"
      >
        {displayName}
      </a>
    )
  ) : (
    <span className="block truncate font-title text-[13px] font-semibold text-light-on-surface dark:text-on-surface">
      {displayName}
    </span>
  );

  return (
    <article
      className={`nathlee-card nathlee-card-hover group flex flex-col overflow-hidden ${className}`}
    >
      {/* Creator header - omitted when the official embed already shows it. */}
      {showCardHeader && (
        <div className="flex items-center gap-3 border-b border-light-outline-variant px-4 py-3.5 dark:border-outline-variant">
          <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border border-light-outline-variant bg-light-surface-container text-light-on-surface dark:border-white/10 dark:bg-white/[0.04] dark:text-on-surface">
            <PlatformMark
              platform={creation.sourceType === 'upload' && !creation.platformId ? 'other' : platform}
              className="h-3.5 w-3.5"
            />
            {avatarUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </span>
          <div className="min-w-0 flex-1">
            {showDisplayName && nameNode}
            <span className="mt-0.5 flex items-center gap-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
              <span className={`truncate ${accent}`}>@{username}</span>
              {isExternal && (
                <>
                  <span aria-hidden="true" className="h-1 w-1 rounded-full bg-current opacity-40" />
                  <span className="truncate">{SOCIAL_PLATFORM_LABELS[platform]}</span>
                </>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Media area */}
      <FanContentMedia creation={creation} onOpen={onOpen} />

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <span className="font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-accent-text dark:text-accent">
          {contentTypeLabel(creation)}
        </span>
        <button type="button" onClick={onOpen} className="text-left cursor-pointer">
          <h3
            className={`text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent ${
              isStory
                ? 'font-editorial text-[22px] font-semibold leading-[1.1]'
                : 'font-display text-xl font-bold uppercase leading-[1.02] sm:text-2xl'
            }`}
          >
            {creation.title}
          </h3>
        </button>
        {creation.description && (
          <p className="line-clamp-2 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            {creation.description}
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-light-outline-variant px-4 py-3 dark:border-outline-variant">
        <div className="flex min-w-0 items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant dark:text-on-surface-variant">
          {creation.addedAgo && <span className="shrink-0 tabular-nums">{creation.addedAgo}</span>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {!isExternal && creation.platformUrl && (
            <a
              href={creation.platformUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Open original source"
              className="grid h-8 w-8 place-items-center rounded-full border border-light-outline text-light-on-surface-variant transition-colors hover:border-light-accent-text/50 hover:text-light-accent-text dark:border-outline dark:text-on-surface-variant dark:hover:border-accent/50 dark:hover:text-accent"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          {onToggleSave && (
            <button
              type="button"
              onClick={onToggleSave}
              aria-pressed={saved}
              aria-label={saved ? 'Remove from saved shelf' : 'Save to shelf'}
              className={`grid h-8 w-8 place-items-center rounded-full border transition-colors cursor-pointer ${
                saved
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-light-outline text-light-on-surface-variant hover:border-light-accent-text/50 hover:text-light-accent-text dark:border-outline dark:text-on-surface-variant dark:hover:border-accent/50 dark:hover:text-accent'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
