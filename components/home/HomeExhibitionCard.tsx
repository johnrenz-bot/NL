'use client';

import React, { useCallback, useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { DiscoverThumbnail } from '@/components/discover/DiscoverThumbnail';
import { approvedLocalMediaForPost } from '@/lib/discoverMedia';
import type { DiscoverPost } from '@/lib/discoverPosts';

/**
 * One exhibition frame on the landing page. It renders the same thumbnail
 * pipeline as /discover (local media, curated covers, official metadata
 * fallback) and keeps the card image-first: two short caption lines at most.
 */
export function HomeExhibitionCard({
  post,
  index,
  onOpen,
  className = '',
}: {
  post: DiscoverPost;
  index: number;
  onOpen: (post: DiscoverPost) => void;
  className?: string;
}) {
  const localMedia = approvedLocalMediaForPost(post.platform, post.postId);
  const [ratio, setRatio] = useState<number | null>(null);
  const [remoteReady, setRemoteReady] = useState(false);

  const username = (post.creatorHandle || '').replace(/^@+/, '').trim();
  const hasMedia = Boolean(post.thumbnailUrl) || Boolean(localMedia) || remoteReady;

  const handleRatio = useCallback((next: number) => {
    if (Number.isFinite(next) && next > 0.3 && next < 3.5) setRatio(next);
  }, []);

  const aspectRatio =
    ratio !== null
      ? String(ratio)
      : post.width && post.height
        ? `${post.width} / ${post.height}`
        : hasMedia
          ? post.platform === 'tiktok'
            ? '4 / 5'
            : '4 / 3'
          : '4 / 5';

  return (
    <button
      type="button"
      onClick={() => onOpen(post)}
      aria-haspopup="dialog"
      aria-label={`Open ${post.mediaType} preview: ${post.title || 'creation'}${
        username ? ` by @${username}` : ''
      }`}
      className={`group mb-5 block w-full cursor-zoom-in break-inside-avoid text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${className}`}
    >
      <span className="block overflow-hidden rounded-[1.3rem] border border-light-outline-variant/80 bg-[#0B0B0D] shadow-[var(--shadow-card)] transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-[var(--shadow-card-hover)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 dark:border-white/10">
        <span className="relative block w-full overflow-hidden" style={{ aspectRatio }}>
          <DiscoverThumbnail
            post={post}
            localMedia={localMedia}
            onAspectRatio={handleRatio}
            onResolvedThumbnail={() => setRemoteReady(true)}
            lightbox
          />

          {hasMedia && post.mediaType === 'video' && (
            <span className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
              <span className="grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/45 text-white shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)] backdrop-blur-sm transition-transform duration-300 ease-out group-hover:scale-105">
                <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
              </span>
            </span>
          )}
        </span>
      </span>

      <span className="mt-3 flex items-start justify-between gap-3 px-0.5">
        <span className="min-w-0">
          <span className="block truncate font-editorial text-[17px] italic leading-tight text-light-on-surface transition-colors duration-200 group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent">
            {post.title}
          </span>
          <span className="mt-1 flex min-w-0 items-center gap-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.13em] text-light-on-surface-variant dark:text-on-surface-variant">
            <span className="tabular-nums opacity-60">{String(index + 1).padStart(2, '0')}</span>
            <span aria-hidden="true" className="opacity-40">
              ·
            </span>
            <span className="truncate">{post.platformLabel}</span>
            {username && (
              <>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className="truncate">@{username}</span>
              </>
            )}
          </span>
        </span>
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-light-outline-variant text-light-on-surface-variant transition-all duration-300 group-hover:border-primary/40 group-hover:text-primary dark:border-white/10 dark:text-on-surface-variant dark:group-hover:border-accent/40 dark:group-hover:text-accent">
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}
