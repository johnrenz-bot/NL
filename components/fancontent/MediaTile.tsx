'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, Info, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import {
  SOCIAL_PLATFORM_LABELS,
  isSafeHttpUrl,
  platformKeyOf,
  type PermittedMedia,
} from '@/lib/fanContent';
import { muteOtherVideos } from '@/lib/mediaPlayback';
import type { Creation } from '@/lib/data';

/**
 * Clean media tile for permitted creator files.
 *
 * Default state is the media only - no header, caption or padding - at its
 * natural aspect ratio. Hover or keyboard focus fades in the creator overlay
 * (200ms). Touch devices use first tap = overlay, second tap = viewer, plus
 * an always-visible info button. Clicking the tile opens the existing viewer.
 *
 * Videos start muted, play on desktop hover (unless reduced motion is
 * requested) or on the first touch tap, pause out of view, and return to
 * muted when they leave the viewport or the viewer closes. Only one video on
 * the page may carry sound at a time.
 *
 * The same component renders the full media in the viewer (`variant="viewer"`).
 */

interface MediaTileProps {
  creation: Creation;
  media: PermittedMedia;
  onOpen?: () => void;
  onMediaError?: () => void;
  variant?: 'tile' | 'viewer';
  className?: string;
}

const RATIO_MEMORY = new Map<string, number>();

function cleanHandle(value: string | undefined): string {
  return (value || '').trim().replace(/^@+/, '');
}

function normalizeName(value: string): string {
  return value.replace(/^@+/, '').trim().toLowerCase();
}

export function MediaTile({
  creation,
  media,
  onOpen,
  onMediaError,
  variant = 'tile',
  className = '',
}: MediaTileProps) {
  const isViewer = variant === 'viewer';
  const isVideo = media.type === 'video';

  const platform = platformKeyOf(creation);
  const platformLabel =
    platform === 'other' && creation.sourceType === 'upload'
      ? 'Community upload'
      : SOCIAL_PLATFORM_LABELS[platform];
  const title = creation.title || 'Original media';

  const username = cleanHandle(creation.creatorUsername || creation.creatorHandle);
  const rawDisplayName = (creation.creatorDisplayName || creation.creatorName || '').trim();
  // Never show a display name that merely repeats the handle.
  const displayName =
    rawDisplayName && (!username || normalizeName(rawDisplayName) !== normalizeName(username))
      ? rawDisplayName
      : '';
  const avatarUrl = (creation.creatorAvatarUrl || '').trim();
  const originalHref =
    creation.platformUrl && isSafeHttpUrl(creation.platformUrl)
      ? creation.platformUrl.trim()
      : null;

  const tileRef = useRef<HTMLElement | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pointerTypeRef = useRef<string | null>(null);
  const manualPlayRef = useRef(false);
  const errorReportedRef = useRef(false);

  const [failed, setFailed] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [ratio, setRatio] = useState<number | null>(() => RATIO_MEMORY.get(media.url) ?? null);
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const reportError = useCallback(() => {
    setFailed(true);
    if (!errorReportedRef.current) {
      errorReportedRef.current = true;
      onMediaError?.();
    }
  }, [onMediaError]);

  // Respect live changes to the reduced-motion preference.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduceMotion(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  // Every video starts muted, and unmounting (viewer close / navigation)
  // pauses it and puts it back to muted.
  useEffect(() => {
    if (!isVideo) return;
    const node = videoRef.current;
    if (!node) return;
    node.muted = true;
    node.defaultMuted = true;
    return () => {
      node.pause();
      node.muted = true;
    };
  }, [isVideo, media.url, variant]);

  // Pause and mute when the video leaves the viewport.
  useEffect(() => {
    if (!isVideo) return;
    const node = videoRef.current;
    const target = isViewer ? viewerRef.current : tileRef.current;
    if (!node || !target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            node.pause();
            node.muted = true;
            manualPlayRef.current = false;
          }
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [isVideo, isViewer]);

  // Used for hover preview and the first touch tap: playback here is always
  // muted. Sound only ever turns on through the sound button.
  const playMuted = () => {
    const node = videoRef.current;
    if (!node) return;
    if (!node.muted) node.muted = true;
    void node.play().catch(() => {});
  };

  const togglePlay = () => {
    const node = videoRef.current;
    if (!node) return;
    if (node.paused) {
      manualPlayRef.current = true;
      void node.play().catch(() => {});
    } else {
      manualPlayRef.current = false;
      node.pause();
    }
  };

  const toggleSound = () => {
    const node = videoRef.current;
    if (!node) return;
    if (node.muted) {
      node.muted = false;
      // Only one video may carry sound on the page.
      muteOtherVideos(node);
      if (node.paused) {
        manualPlayRef.current = true;
        void node.play().catch(() => {
          node.muted = true;
        });
      }
    } else {
      node.muted = true;
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLElement>) => {
    pointerTypeRef.current = event.pointerType || 'mouse';
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLElement>) => {
    if (isViewer || event.pointerType !== 'mouse') return;
    if (!isVideo || reduceMotion) return;
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }
    const node = videoRef.current;
    if (node && node.paused) playMuted();
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLElement>) => {
    if (isViewer || event.pointerType !== 'mouse') return;
    if (!isVideo || manualPlayRef.current) return;
    videoRef.current?.pause();
  };

  const handleActivate = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Keyboard activation (detail 0) always opens the viewer.
    const keyboard = event.detail === 0;
    const touchLike =
      pointerTypeRef.current === 'touch' || pointerTypeRef.current === 'pen';
    if (keyboard || !touchLike || pinned) {
      onOpen?.();
      return;
    }
    // First tap on touch: reveal the overlay; for video also start muted playback.
    setPinned(true);
    if (isVideo) {
      manualPlayRef.current = true;
      playMuted();
    }
  };

  const togglePinned = () => setPinned((value) => !value);

  if (failed) {
    return (
      <div
        className={
          isViewer
            ? `flex w-full flex-col items-center justify-center gap-3 p-10 text-center text-white ${className}`
            : `nathlee-card flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 p-6 text-center ${className}`
        }
      >
        <PlatformMark
          platform={platform}
          className={`h-4 w-4 ${isViewer ? 'text-white/50' : 'text-light-on-surface-variant dark:text-white/50'}`}
        />
        <p
          className={`font-label text-[9px] font-semibold uppercase tracking-[0.16em] ${
            isViewer
              ? 'text-white/60'
              : 'text-light-on-surface-variant dark:text-white/60'
          }`}
        >
          This media could not be loaded
        </p>
        {originalHref && (
          <a
            href={originalHref}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-[#0A0A0A]"
          >
            Open original
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    );
  }

  const videoElement = (
    <video
      ref={videoRef}
      src={media.url}
      playsInline
      loop
      muted
      preload="metadata"
      poster={media.poster}
      aria-label={title}
      onLoadedMetadata={(event) => {
        const node = event.currentTarget;
        if (node.videoWidth && node.videoHeight) {
          const next = node.videoWidth / node.videoHeight;
          RATIO_MEMORY.set(media.url, next);
          setRatio(next);
        }
      }}
      onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onError={reportError}
      onClick={isViewer ? togglePlay : undefined}
      className="absolute inset-0 h-full w-full bg-black object-contain"
    />
  );

  const imageElement = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={media.url}
      alt={title}
      loading={isViewer ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      onError={reportError}
      className={
        isViewer
          ? 'mx-auto block h-auto max-h-[78vh] w-auto max-w-full object-contain'
          : 'block h-auto w-full select-none'
      }
    />
  );

  const controls = (
    <div
      className={`absolute z-30 flex items-center gap-2 ${isViewer ? 'bottom-3 right-3' : 'bottom-3 left-3'}`}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          togglePlay();
        }}
        aria-label={playing ? `Pause video: ${title}` : `Play video: ${title}`}
        className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur transition-colors hover:bg-black/80"
      >
        {playing ? (
          <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
        ) : (
          <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          toggleSound();
        }}
        aria-label={muted ? `Turn sound on: ${title}` : `Mute video: ${title}`}
        aria-pressed={!muted}
        className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur transition-colors hover:bg-black/80"
      >
        {muted ? (
          <VolumeX className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Volume2 className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );

  if (isViewer) {
    return (
      <div
        ref={viewerRef}
        data-media-tile="viewer"
        data-media-kind={media.type}
        onPointerDown={handlePointerDown}
        className={`relative mx-auto w-full ${className}`}
      >
        {isVideo ? (
          <div
            className="relative mx-auto w-full overflow-hidden bg-black"
            style={{
              aspectRatio: ratio ? String(ratio) : '16 / 9',
              maxWidth: ratio ? `calc(78vh * ${ratio})` : '100%',
            }}
          >
            {videoElement}
            {controls}
          </div>
        ) : (
          imageElement
        )}
      </div>
    );
  }

  return (
    <article
      ref={tileRef}
      data-media-tile="tile"
      data-media-kind={media.type}
      onPointerDown={handlePointerDown}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={`nathlee-card nathlee-card-hover group relative isolate block overflow-hidden ${className}`}
    >
      {isVideo ? (
        <div
          className="relative w-full overflow-hidden bg-black"
          style={{ aspectRatio: ratio ? String(ratio) : '16 / 9' }}
        >
          {videoElement}
        </div>
      ) : (
        imageElement
      )}

      {onOpen && (
        <button
          type="button"
          onClick={handleActivate}
          aria-label={`Open ${title} in viewer`}
          className="absolute inset-0 z-[5] block h-full w-full cursor-zoom-in rounded-[1.25rem] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
        />
      )}

      {/* Hover / focus / touch-pinned creator overlay */}
      <div
        data-media-overlay
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pt-16 transition-opacity duration-200 ease-out group-hover:opacity-100 group-focus-within:opacity-100 ${
          isVideo ? 'pb-16' : 'pb-4'
        } ${pinned ? 'opacity-100' : 'opacity-0'}`}
      >
        <div className="flex flex-wrap items-end justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {avatarUrl && (
              <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-white/25 bg-white/10 text-white backdrop-blur">
                <PlatformMark platform={platform} className="h-3.5 w-3.5" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </span>
            )}
            {(displayName || username) && (
              <span className="min-w-0">
                {displayName && (
                  <span className="block truncate font-title text-[13px] font-semibold leading-tight text-white">
                    {displayName}
                  </span>
                )}
                {username && (
                  <span className="block truncate font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-white/70">
                    @{username}
                  </span>
                )}
              </span>
            )}
          </div>

          <span className="flex shrink-0 items-center gap-2">
            <span
              title={platformLabel}
              aria-label={platformLabel}
              className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-black/45 text-white/85 backdrop-blur"
            >
              <PlatformMark platform={platform} className="h-3.5 w-3.5" />
            </span>
            {originalHref && (
              <a
                href={originalHref}
                target="_blank"
                rel="noreferrer noopener"
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border border-white/25 bg-black/50 px-3 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur transition-colors hover:bg-black/75 ${
                  pinned
                    ? 'pointer-events-auto'
                    : 'pointer-events-none group-hover:pointer-events-auto group-focus-within:pointer-events-auto'
                }`}
              >
                Open original
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </span>
        </div>
      </div>

      {isVideo && controls}

      {/* Always-visible info button (touch users reveal the overlay with it too) */}
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          togglePinned();
        }}
        aria-expanded={pinned}
        aria-label={pinned ? 'Hide creator information' : 'Show creator information'}
        className="absolute right-3 top-3 z-30 grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur transition-colors hover:bg-black/75"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </article>
  );
}
