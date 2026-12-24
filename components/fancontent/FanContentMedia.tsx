'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Expand, ExternalLink, Loader2, Play, VideoOff } from 'lucide-react';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import { MediaTile } from '@/components/fancontent/MediaTile';
import { SocialEmbed } from '@/components/fancontent/SocialEmbed';
import {
  contentTypeLabel,
  mediaKindOf,
  permittedMediaOf,
  platformKeyOf,
} from '@/lib/fanContent';
import { muteOtherVideos } from '@/lib/mediaPlayback';
import type { Creation } from '@/lib/data';

interface FanContentMediaProps {
  creation: Creation;
  onOpen?: () => void;
  viewer?: boolean;
  className?: string;
}

/**
 * Media surface shared by archive cards and the full-screen viewer.
 * Images and videos keep their natural ratio (object-contain), while
 * external posts use the official platform embed.
 */
export function FanContentMedia({
  creation,
  onOpen,
  viewer = false,
  className = '',
}: FanContentMediaProps) {
  const platform = platformKeyOf(creation);
  const kind = mediaKindOf(creation);
  const isExternal = creation.sourceType === 'external' || Boolean(creation.externalPostId);
  const isStory = creation.category === 'story' || creation.category === 'wattpad';
  const imageSrc = creation.mediaUrl || creation.image;

  const [ratio, setRatio] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  // In the viewer, permitted creator files use the same full-media surface as
  // the tile (muted start, play/sound buttons, single-audible registry).
  const permitted = viewer ? permittedMediaOf(creation) : null;
  if (permitted) {
    return (
      <MediaTile
        creation={creation}
        media={permitted}
        variant="viewer"
        className={className}
      />
    );
  }

  if (isExternal && creation.platformUrl) {
    // Flush, full-bleed: the official embed already carries its own frame,
    // header and padding. Extra wrapper padding is what produced the
    // double-border / white-edge look.
    return (
      <div className={className}>
        <SocialEmbed
          platform={platform}
          postUrl={creation.platformUrl}
          creatorLabel={
            creation.creatorDisplayName ||
            creation.creatorName ||
            `@${creation.creatorUsername || creation.creatorHandle}`
          }
          autoLoad={viewer}
          hideMeta={viewer}
        />
      </div>
    );
  }

  if (kind === 'video') {
    const videoSrc = creation.mediaUrl || creation.image;
    if (videoSrc) {
      return (
        <VideoMedia
          src={videoSrc}
          poster={creation.image && creation.image !== videoSrc ? creation.image : undefined}
          title={creation.title}
          viewer={viewer}
          className={className}
        />
      );
    }
  }

  if (kind !== 'video' && imageSrc && !failed) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#0B0B0B] ${className}`}>
        <span
          className="relative block w-full"
          style={{
            aspectRatio: ratio ? String(ratio) : '4 / 3',
            maxHeight: viewer ? '72vh' : 540,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={creation.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={(event) => {
              const node = event.currentTarget;
              if (node.naturalWidth && node.naturalHeight) {
                setRatio(node.naturalWidth / node.naturalHeight);
              }
            }}
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-contain"
          />
        </span>
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        {onOpen && (
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Open creation: ${creation.title}`}
            className="group absolute inset-0 cursor-zoom-in"
          >
            <span className="absolute bottom-3 right-3 grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/40 text-white opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100">
              <Expand className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0E1712] via-[#101010] to-[#0A0A0A] p-5 text-white ${
        isStory ? 'aspect-[4/3]' : 'aspect-[16/10]'
      } ${className}`}
    >
      <div aria-hidden="true" className="absolute inset-0 nathlee-grid-lines opacity-20" />
      <div className="relative flex items-center justify-between gap-2">
        <span className="font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">
          {isStory ? 'Written Work' : contentTypeLabel(creation)}
        </span>
        <PlatformMark platform={platform} className="h-3.5 w-3.5 text-white/40" />
      </div>
      <p className="relative font-editorial text-2xl italic leading-tight text-white/90">
        {creation.title}
      </p>
      <div className="relative flex items-center justify-between gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.16em]">
        <span className="truncate text-nath-mint">
          @{creation.creatorUsername || creation.creatorHandle}
        </span>
        <span className="shrink-0 text-white/40">{creation.platform || 'NathLee Archive'}</span>
      </div>
    </div>
  );
}

/**
 * HTML5 video for records without a permitted-media tile. It always starts
 * muted and never autoplays; sound can only be turned on through its controls,
 * which also mute every other video on the page. Leaving the viewport pauses
 * it and returns it to muted.
 */
function VideoMedia({
  src,
  poster,
  title,
  viewer = false,
  className = '',
}: {
  src: string;
  poster?: string;
  title: string;
  viewer?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [failed, setFailed] = useState(false);
  // Preserve the source aspect ratio once metadata is known; 16:9 until then.
  const [ratio, setRatio] = useState<number | null>(null);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    node.muted = true;
    node.defaultMuted = true;
    return () => {
      node.pause();
      node.muted = true;
    };
  }, [src]);

  useEffect(() => {
    const target = containerRef.current;
    const node = videoRef.current;
    if (!target || !node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            node.pause();
            node.muted = true;
          }
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  if (failed) {
    return (
      <div
        className={`flex aspect-video w-full flex-col items-center justify-center gap-3 bg-[#0A0A0A] p-6 text-center text-white ${className}`}
      >
        <VideoOff className="h-6 w-6 text-white/40" aria-hidden="true" />
        <p className="font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
          This video could not be loaded
        </p>
        <a
          href={src}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-2 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-white/70 transition-colors hover:text-white"
        >
          Open video file
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-black ${className}`}
      style={{
        aspectRatio: ratio ? String(ratio) : '16 / 9',
        maxHeight: viewer ? '72vh' : '460px',
      }}
    >
      <video
        ref={videoRef}
        controls={started}
        playsInline
        muted
        preload="metadata"
        poster={poster}
        src={src}
        onLoadedMetadata={(event) => {
          const node = event.currentTarget;
          if (node.videoWidth && node.videoHeight) setRatio(node.videoWidth / node.videoHeight);
        }}
        onVolumeChange={(event) => {
          if (!event.currentTarget.muted) muteOtherVideos(event.currentTarget);
        }}
        onCanPlay={() => setBuffering(false)}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => {
          setBuffering(false);
          setStarted(true);
        }}
        onError={() => setFailed(true)}
        className="absolute inset-0 h-full w-full bg-black object-contain"
      >
        Your browser does not support embedded video.
      </video>

      {!started && (
        <button
          type="button"
          onClick={() => {
            setStarted(true);
            setBuffering(true);
            const node = videoRef.current;
            if (node) {
              node.muted = true;
              void node.play().catch(() => setBuffering(false));
            } else {
              setBuffering(false);
            }
          }}
          aria-label={`Play video: ${title}`}
          className="group absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-4 bg-gradient-to-t from-black/85 via-black/30 to-black/45 text-white"
        >
          <span className="grid h-16 w-16 place-items-center rounded-full border border-white/30 bg-white/10 backdrop-blur-md transition-transform duration-200 group-hover:scale-105 group-hover:bg-white/20">
            <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
          </span>
          <span className="font-label text-[9px] font-semibold uppercase tracking-[0.22em] text-white/65">
            Play video
          </span>
        </button>
      )}

      {started && buffering && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/30">
          <Loader2 className="h-6 w-6 animate-spin text-white/80" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}
