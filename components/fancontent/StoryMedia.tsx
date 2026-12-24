'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import { mediaKindOf, platformKeyOf, SOCIAL_PLATFORM_LABELS } from '@/lib/fanContent';
import { muteOtherVideos } from '@/lib/mediaPlayback';
import type { Creation } from '@/lib/data';

/**
 * Media block for a story entry. Uploaded videos autoplay muted and loop
 * while in view, images fill the frame edge-to-edge, and external works show
 * an honest platform poster that links to the original post (the actual
 * embed lives in the featured section and the media viewer).
 */
export function StoryMedia({ creation }: { creation: Creation }) {
  const kind = mediaKindOf(creation);
  const platform = platformKeyOf(creation);
  const isExternal = creation.sourceType === 'external' || Boolean(creation.externalPostId);
  const videoSrc = kind === 'video' ? creation.mediaUrl || creation.image : undefined;
  const imageSrc = creation.mediaUrl || creation.image;

  if (isExternal) {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#121018] via-[#0D0D0D] to-[#0A0A0A] p-4 text-white">
        <div aria-hidden="true" className="absolute inset-0 nathlee-grid-lines opacity-20" />
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-br opacity-60 ${
            platform === 'instagram' || platform === 'tiktok'
              ? 'from-[#F4A7D7]/20 via-transparent to-[#8134AF]/20'
              : 'from-[#A5F3C4]/15 via-transparent to-white/5'
          }`}
        />
        <div className="relative flex items-center justify-between gap-2">
          <PlatformMark platform={platform} className="h-5 w-5" />
          <span className="font-label text-[8px] font-semibold uppercase tracking-[0.18em] text-white/40">
            External
          </span>
        </div>
        <div className="relative">
          <p className="font-display text-xl font-extrabold uppercase leading-none sm:text-2xl">
            @{creation.creatorUsername || creation.creatorHandle}
          </p>
          <p className="mt-2 font-label text-[8px] font-semibold uppercase tracking-[0.16em] text-white/40">
            {SOCIAL_PLATFORM_LABELS[platform]}
          </p>
          {creation.platformUrl && (
            <a
              href={creation.platformUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-[#0A0A0A] transition-transform hover:scale-[1.03]"
            >
              Watch on {SOCIAL_PLATFORM_LABELS[platform]}
              <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    );
  }

  if (videoSrc) {
    return <AutoVideo src={videoSrc} poster={creation.image} title={creation.title} />;
  }

  if (imageSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageSrc}
        alt={creation.title}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden bg-gradient-to-br from-[#141A10] via-[#101010] to-[#0A0A0A] p-4 text-center text-white">
      <span className="grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-white/[0.04] font-editorial text-xl italic">
        {(creation.title || 'NL').slice(0, 2)}
      </span>
      <span className="font-label text-[8px] font-semibold uppercase tracking-[0.18em] text-white/40">
        {creation.categoryLabel || 'NathLee Archive'}
      </span>
    </div>
  );
}

// Only one in-view video plays at a time across the page.
let activeStoryVideo: HTMLVideoElement | null = null;

function AutoVideo({ src, poster, title }: { src: string; poster?: string; title: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    node.muted = true;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (activeStoryVideo && activeStoryVideo !== node) activeStoryVideo.pause();
            activeStoryVideo = node;
            void node.play().catch(() => setBlocked(true));
          } else {
            node.pause();
            node.muted = true;
            if (activeStoryVideo === node) activeStoryVideo = null;
          }
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      node.pause();
      node.muted = true;
      if (activeStoryVideo === node) activeStoryVideo = null;
    };
  }, []);

  const toggleMuted = () => {
    const node = videoRef.current;
    if (!node) return;
    if (node.muted) {
      node.muted = false;
      // Only one video on the page may carry sound at a time.
      muteOtherVideos(node);
    } else {
      node.muted = true;
    }
    setMuted(node.muted);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={poster}
        aria-label={title}
        onPlay={() => setBlocked(false)}
        onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
        onError={() => setBlocked(true)}
        className="absolute inset-0 h-full w-full object-cover"
      >
        <source src={src} />
      </video>

      {blocked ? (
        <button
          type="button"
          onClick={() => {
            void videoRef.current
              ?.play()
              .then(() => setBlocked(false))
              .catch(() => setBlocked(true));
          }}
          aria-label={`Play video: ${title}`}
          className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-3 bg-black/55 text-white"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full border border-white/30 bg-white/10 backdrop-blur">
            <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
          </span>
          <span className="font-label text-[8px] font-semibold uppercase tracking-[0.2em] text-white/70">
            Play video
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={toggleMuted}
          aria-label={muted ? 'Unmute video' : 'Mute video'}
          aria-pressed={!muted}
          className="absolute bottom-2.5 right-2.5 grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur transition-colors hover:bg-black/70"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}
