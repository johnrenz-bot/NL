'use client';

import React, { useCallback, useState } from 'react';
import { ArrowUpRight, Image as ImageIcon } from 'lucide-react';
import type { PosterVariant } from '@/lib/data';
import { SOCIAL_PLATFORMS, type SocialPlatformId } from '@/lib/socialPlatforms';
import { CreatorPlatformMark } from './CreatorPlatformMark';

const VARIANT_STYLES: Record<
  PosterVariant,
  { bg: string; dots: string; monogram: string }
> = {
  'halftone-pink': {
    bg: 'bg-gradient-to-br from-[#2A1220] via-[#121014] to-[#0A0A0A]',
    dots: 'risograph-dots',
    monogram: 'text-[#F9A8D4]',
  },
  'swiss-green': {
    bg: 'bg-gradient-to-br from-[#1A2410] via-[#111510] to-[#0A0A0A]',
    dots: 'risograph-dots-green',
    monogram: 'text-[#5E9E6F]',
  },
  'monograph-noir': {
    bg: 'bg-gradient-to-br from-[#1C1C1F] via-[#111111] to-[#0A0A0A]',
    dots: 'risograph-dots-green',
    monogram: 'text-white',
  },
  'polaroid-amber': {
    bg: 'bg-gradient-to-br from-[#252017] via-[#141310] to-[#0A0A0A]',
    dots: 'risograph-dots',
    monogram: 'text-[#FDE68A]',
  },
  'zine-cobalt': {
    bg: 'bg-gradient-to-br from-[#121A1A] via-[#0F1113] to-[#1E1019]',
    dots: 'risograph-dots',
    monogram: 'text-[#F9A8D4]',
  },
  'acoustic-sage': {
    bg: 'bg-gradient-to-br from-[#1A2014] via-[#121410] to-[#0A0A0A]',
    dots: 'risograph-dots-green',
    monogram: 'text-[#5E9E6F]',
  },
};

interface CreatorPortraitProps {
  variant: PosterVariant;
  monogram: string;
  platform: SocialPlatformId | null;
  username: string;
  avatarUrl?: string;
  avatarAlt: string;
  avatarPending: boolean;
  sourceLabel: string;
  profileUrl?: string;
}

export function CreatorPortrait({
  variant,
  monogram,
  platform,
  username,
  avatarUrl,
  avatarAlt,
  avatarPending,
  sourceLabel,
  profileUrl,
}: CreatorPortraitProps) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const style = VARIANT_STYLES[variant];
  const showImage = Boolean(avatarUrl) && failedSrc !== avatarUrl;
  const loaded = Boolean(avatarUrl) && loadedSrc === avatarUrl;

  const imgRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && avatarUrl && node.complete && node.naturalWidth > 0) {
        setLoadedSrc(avatarUrl);
      }
    },
    [avatarUrl]
  );

  const platformLabel = platform ? SOCIAL_PLATFORMS[platform].label : 'Nathlee';

  const visual = (
    <div
      className={`relative aspect-[4/5] overflow-hidden rounded-[1.15rem] border border-light-outline-variant dark:border-white/[0.08] ${style.bg}`}
    >
      <div aria-hidden="true" className={`absolute inset-0 opacity-50 ${style.dots}`} />
      <div
        aria-hidden="true"
        className="absolute -right-12 -top-12 h-40 w-40 rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-16 -left-12 h-48 w-48 rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.045] blur-2xl"
      />

      {showImage && avatarUrl ? (
        <>
          {loaded && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- Custom loading/fade-in with fallback UI not supported by next/image */}
              <img
                src={avatarUrl}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full scale-125 object-cover opacity-45 blur-2xl"
              />
            </>
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40"
          />
          <div className="absolute inset-0 grid place-items-center px-4">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-full border border-dashed border-white/[0.07]"
              />
              <div className="relative h-24 w-24 overflow-hidden rounded-full border border-white/25 bg-white/10 shadow-[0_18px_45px_-18px_rgba(0,0,0,0.9)] sm:h-28 sm:w-28">
                {!loaded && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 skeleton-shimmer bg-white/10"
                  />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element -- Custom loading/fade-in with fallback UI not supported by next/image */}
                <img
                  ref={imgRef}
                  src={avatarUrl}
                  alt={avatarAlt}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onLoad={() => setLoadedSrc(avatarUrl)}
                  onError={() => setFailedSrc(avatarUrl)}
                  className={`h-full w-full object-cover transition-opacity duration-500 ${
                    loaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </div>
            </div>
          </div>
        </>
      ) : avatarPending ? (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/25"
          />
          <div className="absolute inset-0 grid place-items-center px-4">
            <div
              aria-busy="true"
              className="h-24 w-24 rounded-full border border-white/15 bg-white/10 skeleton-shimmer sm:h-28 sm:w-28"
            >
              <span className="sr-only">{`Loading profile image for @${username}`}</span>
            </div>
          </div>
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/25"
          />
          <div className="absolute inset-0 grid place-items-center px-4">
            <div className="relative grid h-24 w-24 place-items-center rounded-full border border-white/20 bg-white/[0.07] backdrop-blur-md sm:h-28 sm:w-28">
              <span
                className={`font-editorial text-4xl font-semibold italic leading-none sm:text-5xl ${style.monogram}`}
              >
                {monogram}
              </span>
              <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md">
                <CreatorPlatformMark platform={platform} className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </>
      )}

      <div className="absolute left-3 top-3 flex max-w-[calc(100%-3.5rem)] items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-md">
        <CreatorPlatformMark platform={platform} className="h-3 w-3 shrink-0" />
        <span className="truncate">{platformLabel}</span>
      </div>

      {profileUrl && (
        <span
          aria-hidden="true"
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-md transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      )}

      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-2 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-white/75 backdrop-blur-md">
          <ImageIcon className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{sourceLabel}</span>
        </span>
      </div>
    </div>
  );

  if (!profileUrl) return visual;

  return (
    <a
      href={profileUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${platformLabel} profile for @${username} in a new tab`}
      className="block focus-visible:outline-none"
    >
      {visual}
    </a>
  );
}
