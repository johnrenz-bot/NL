'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Play } from 'lucide-react';
import { SOCIAL_PLATFORM_LABELS } from '@/lib/fanContent';
import type { DiscoverThumbnailResolution } from '@/lib/discoverThumbnails';
import type { ApprovedDiscoverMedia } from '@/lib/discoverMedia';
import type { DiscoverPost } from '@/lib/discoverPosts';

type ThumbnailOutcome = 'pending' | 'ready' | 'fallback';

const CLIENT_TIMEOUT_MS = 12000;
const THUMB_OK_TTL_MS = 6 * 60 * 60 * 1000;
const THUMB_FAIL_TTL_MS = 10 * 60 * 1000;

interface ThumbnailCacheEntry {
  expiresAt: number;
  data: DiscoverThumbnailResolution;
}

const THUMB_CLIENT_CACHE = new Map<string, ThumbnailCacheEntry>();
const THUMB_INFLIGHT = new Map<string, Promise<DiscoverThumbnailResolution | null>>();

function readThumbCache(url: string): DiscoverThumbnailResolution | null {
  const entry = THUMB_CLIENT_CACHE.get(url);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    THUMB_CLIENT_CACHE.delete(url);
    return null;
  }
  return entry.data;
}

function fetchThumbnailCached(url: string): Promise<DiscoverThumbnailResolution | null> {
  const existing = THUMB_INFLIGHT.get(url);
  if (existing) return existing;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  const promise = fetch(`/api/discover/thumbnail?url=${encodeURIComponent(url)}`, {
    signal: controller.signal,
  })
    .then((response) => (response.ok ? response.json() : null))
    .then((data: DiscoverThumbnailResolution | null) => {
      if (data) {
        const ttl = data.status === 'ok' && data.thumbnailUrl ? THUMB_OK_TTL_MS : THUMB_FAIL_TTL_MS;
        THUMB_CLIENT_CACHE.set(url, { expiresAt: Date.now() + ttl, data });
      }
      return data;
    })
    .catch(() => null)
    .finally(() => {
      window.clearTimeout(timer);
      THUMB_INFLIGHT.delete(url);
    });

  THUMB_INFLIGHT.set(url, promise);
  return promise;
}

/**
 * Editorial gallery thumbnail for one Discover post.
 *
 * - Curated local artwork / cover images render immediately with zero shift.
 * - Approved local videos use muted hover preview.
 * - Remote social posts lazily query `/api/discover/thumbnail` (free oEmbed +
 *   public Open Graph metadata). When resolved, the image's real aspect ratio
 *   is reported so cards never stretch or letterbox.
 * - When a platform blocks thumbnail lookup, a clean theme-aware editorial
 *   preview card is shown instead of an empty black logo box.
 */
export function DiscoverThumbnail({
  post,
  localMedia,
  previewPlaying = false,
  onAspectRatio,
  onResolvedThumbnail,
  onDisplayedImageChange,
  lightbox = false,
}: {
  post: DiscoverPost;
  localMedia: ApprovedDiscoverMedia | null;
  previewPlaying?: boolean;
  onAspectRatio?: (ratio: number) => void;
  onResolvedThumbnail?: (url: string) => void;
  /** Reports the image currently displayed by this thumbnail (or null for videos / fallbacks). */
  onDisplayedImageChange?: (src: string | null) => void;
  /** Marks the rendered content image as an explicit universal-preview target. */
  lightbox?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState(false);
  const [outcome, setOutcome] = useState<ThumbnailOutcome>('pending');
  const [remoteUrl, setRemoteUrl] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [localFailed, setLocalFailed] = useState(false);
  const [curatedFailed, setCuratedFailed] = useState(false);
  const [videoPoster, setVideoPoster] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const localPath = localMedia?.mediaPath;
  const localType = localMedia?.mediaType;
  const curatedImage = post.thumbnailUrl;
  const showCurated = Boolean(curatedImage) && !curatedFailed;
  const canFetch = inView || typeof IntersectionObserver === 'undefined';
  const username = (post.creatorHandle || '').replace(/^@+/, '').trim();
  const platformLabel = SOCIAL_PLATFORM_LABELS[post.platform] || post.platformLabel;
  const alt =
    post.title ||
    `${post.mediaType === 'video' ? 'Video' : 'Photo'} by @${username} on ${platformLabel}`;

  // Resolve only as the card approaches the viewport.
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '360px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Ask the server resolver for a thumbnail when no local image is available.
  useEffect(() => {
    const needsFetch = (!localPath || localType === 'video') && !showCurated;
    if (!canFetch || !needsFetch) return;
    let cancelled = false;

    const applyResult = (data: DiscoverThumbnailResolution | null) => {
      if (cancelled) return;
      if (data && data.status === 'ok' && data.thumbnailUrl) {
        if (data.aspectRatio) onAspectRatio?.(data.aspectRatio);
        if (localType === 'video') {
          setVideoPoster(data.thumbnailUrl);
        } else {
          setRemoteUrl(data.thumbnailUrl);
          setSource(data.source ?? null);
          setOutcome('ready');
        }
        onResolvedThumbnail?.(data.thumbnailUrl);
      } else {
        setReason(data?.reason ?? null);
        setOutcome('fallback');
      }
    };

    const cached = attempt === 0 ? readThumbCache(post.url) : null;
    if (cached) {
      applyResult(cached);
      return () => {
        cancelled = true;
      };
    }

    fetchThumbnailCached(post.url).then(applyResult);
    return () => {
      cancelled = true;
    };
  }, [canFetch, localPath, localType, post.url, showCurated, attempt, onResolvedThumbnail, onAspectRatio]);

  // Muted hover preview only for existing self-hosted video files.
  useEffect(() => {
    const node = videoRef.current;
    if (!node || !localMedia || localMedia.mediaType !== 'video') return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (previewPlaying && !reducedMotion) {
      node.muted = true;
      void node.play().catch(() => {});
    } else {
      node.pause();
      if (node.currentTime > 0) {
        node.currentTime = 0;
      }
    }
  }, [previewPlaying, localMedia]);

  const handleRemoteError = () => {
    if (attempt === 0) {
      setRemoteUrl(null);
      setImageLoaded(false);
      setOutcome('pending');
      setAttempt(1);
    } else {
      setOutcome('fallback');
    }
  };

  const showRemote = !showCurated && !localMedia && outcome === 'ready' && Boolean(remoteUrl);
  const showSkeleton = !showCurated && !localMedia && !showRemote && outcome === 'pending';
  const showLocalImage = !showCurated && Boolean(localMedia) && localType === 'image' && !localFailed;

  // Tell the parent which real image is on screen so card-level preview
  // triggers can activate for curated, uploaded and dynamically resolved art.
  const displayedImageSrc = showCurated && curatedImage
    ? curatedImage
    : showLocalImage && localMedia
      ? localMedia.mediaPath
      : showRemote && remoteUrl
        ? remoteUrl
        : null;

  useEffect(() => {
    onDisplayedImageChange?.(displayedImageSrc);
  }, [displayedImageSrc, onDisplayedImageChange]);

  const renderState = showCurated
    ? imageLoaded
      ? 'curated'
      : 'loading'
    : localMedia
      ? localType === 'video'
        ? 'local-video'
        : showLocalImage
          ? imageLoaded
            ? 'local'
            : 'loading'
          : 'fallback'
      : showRemote
        ? imageLoaded
          ? 'ready'
          : 'loading'
        : showSkeleton
          ? 'loading'
          : 'fallback';

  const accentDot =
    post.platform === 'tiktok'
      ? 'bg-accent'
      : post.platform === 'instagram'
        ? 'bg-nath-pink'
        : 'bg-nath-mint';

  const actionCue =
    post.platform === 'tiktok'
      ? post.mediaType === 'video'
        ? 'Open video preview'
        : 'Open TikTok story'
      : post.platform === 'instagram'
        ? 'Open Instagram post'
        : post.mediaType === 'video'
          ? 'Open X video post'
          : 'Open X post';

  return (
    <div
      ref={containerRef}
      data-discover-thumbnail={renderState}
      data-thumbnail-source={source ?? undefined}
      data-thumbnail-reason={reason ? reason.slice(0, 200) : undefined}
      className="relative h-full w-full overflow-hidden bg-[#0B0B0D]"
    >
      {showCurated && curatedImage ? (
        <>
          {!imageLoaded && (
            <div
              aria-hidden="true"
              className="skeleton-shimmer absolute inset-0 bg-black/[0.05] dark:bg-white/[0.06]"
            />
          )}
          <Image
            src={curatedImage}
            alt={alt}
            fill
            data-lightbox={lightbox ? 'true' : undefined}
            sizes="(max-width: 639px) 94vw, (max-width: 1023px) 46vw, 31vw"
            onLoad={(event) => {
              const img = event.currentTarget;
              if (img.naturalWidth && img.naturalHeight && onAspectRatio) {
                onAspectRatio(img.naturalWidth / img.naturalHeight);
              }
              setImageLoaded(true);
            }}
            onError={() => setCuratedFailed(true)}
            className={`object-contain transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.045] ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : localMedia && localType === 'video' ? (
        <video
          ref={videoRef}
          src={localMedia.mediaPath}
          poster={videoPoster ?? undefined}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={alt}
          className="absolute inset-0 h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.045]"
        />
      ) : showLocalImage && localMedia ? (
        <>
          {!imageLoaded && (
            <div
              aria-hidden="true"
              className="skeleton-shimmer absolute inset-0 bg-black/[0.05] dark:bg-white/[0.06]"
            />
          )}
          <Image
            src={localMedia.mediaPath}
            alt={alt}
            fill
            data-lightbox={lightbox ? 'true' : undefined}
            sizes="(max-width: 639px) 94vw, (max-width: 1023px) 46vw, 31vw"
            onLoad={(event) => {
              const img = event.currentTarget;
              if (img.naturalWidth && img.naturalHeight && onAspectRatio) {
                onAspectRatio(img.naturalWidth / img.naturalHeight);
              }
              setImageLoaded(true);
            }}
            onError={() => setLocalFailed(true)}
            className={`object-contain transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.045] ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : showRemote && remoteUrl ? (
        <>
          {!imageLoaded && (
            <div
              aria-hidden="true"
              className="skeleton-shimmer absolute inset-0 bg-black/[0.05] dark:bg-white/[0.06]"
            />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={remoteUrl}
            alt={alt}
            data-lightbox={lightbox ? 'true' : undefined}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={(event) => {
              const img = event.currentTarget;
              if (img.naturalWidth && img.naturalHeight && onAspectRatio) {
                onAspectRatio(img.naturalWidth / img.naturalHeight);
              }
              setImageLoaded(true);
            }}
            onError={handleRemoteError}
            className={`absolute inset-0 h-full w-full object-contain transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.045] ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : showSkeleton ? (
        <div
          aria-hidden="true"
          className="skeleton-shimmer absolute inset-0 bg-black/[0.05] dark:bg-white/[0.05]"
        />
      ) : (
        /* Editorial fallback card — clean, theme-aware, never an empty black logo box. */
        <div className="absolute inset-0 flex flex-col justify-between bg-[radial-gradient(90%_80%_at_15%_15%,rgba(94,158,111,0.14),transparent_58%),radial-gradient(85%_75%_at_90%_90%,rgba(244,114,182,0.14),transparent_60%),linear-gradient(155deg,#F8F8FA,#EFEFF4)] p-5 text-left dark:bg-[radial-gradient(90%_80%_at_15%_15%,rgba(94,158,111,0.12),transparent_58%),radial-gradient(85%_75%_at_90%_90%,rgba(244,114,182,0.14),transparent_60%),linear-gradient(155deg,#14151B,#0E0F13)] sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-light-outline bg-white/80 px-2.5 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-on-surface backdrop-blur dark:border-white/15 dark:bg-white/[0.07] dark:text-white/90">
              <span>{platformLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-light-outline bg-white/60 px-2 py-0.5 font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:border-white/12 dark:bg-white/[0.05] dark:text-white/65">
              {post.mediaType === 'video' && <Play className="h-2.5 w-2.5 fill-current" />}
              <span>{post.mediaType === 'video' ? 'Video' : 'Photo'}</span>
            </span>
          </div>

          <div className="my-auto py-4">
            <div className="flex items-center gap-2">
              <span className={`h-1.5 w-1.5 rounded-full ${accentDot}`} aria-hidden="true" />
              <span className="font-label text-[9px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-white/55">
                {post.tag}
              </span>
            </div>
            <h3 className="mt-2 font-editorial text-2xl italic leading-snug text-light-on-surface dark:text-white sm:text-[1.65rem]">
              {post.title}
            </h3>
            {post.description && (
              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-light-on-surface-variant dark:text-white/60 sm:text-[13px]">
                {post.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-black/[0.07] pt-3 dark:border-white/10">
            <span className="inline-flex shrink-0 items-center gap-1 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-primary transition-transform duration-200 group-hover:translate-x-0.5">
              <span>{actionCue}</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
