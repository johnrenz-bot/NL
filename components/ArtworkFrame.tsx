'use client';

import React, { useCallback, useState } from 'react';
import { PosterVariant } from '@/lib/data';

interface ArtworkFrameProps {
  src?: string;
  alt: string;
  variant?: PosterVariant;
  code?: string;
  monogram?: string;
  className?: string;
  imgClassName?: string;
  objectPosition?: string;
}

const VARIANT_STYLES: Record<PosterVariant, { bg: string; dots: string; accentText: string; sub: string }> = {
  'halftone-pink': {
    bg: 'bg-gradient-to-br from-[#2A1220] via-[#121014] to-[#0A0A0A]',
    dots: 'risograph-dots',
    accentText: 'text-[#F472B6]',
    sub: 'text-[#F472B6]/75',
  },
  'swiss-green': {
    bg: 'bg-gradient-to-br from-[#1A2410] via-[#111510] to-[#0A0A0A]',
    dots: 'risograph-dots-green',
    accentText: 'text-[#5E9E6F]',
    sub: 'text-[#D4D4D8]',
  },
  'monograph-noir': {
    bg: 'bg-gradient-to-br from-[#1C1C1F] via-[#111111] to-[#0A0A0A]',
    dots: 'risograph-dots-green',
    accentText: 'text-white',
    sub: 'text-[#A1A1AA]',
  },
  'polaroid-amber': {
    bg: 'bg-gradient-to-br from-[#252017] via-[#141310] to-[#0A0A0A]',
    dots: 'risograph-dots',
    accentText: 'text-[#F8F8F8]',
    sub: 'text-[#F472B6]',
  },
  'zine-cobalt': {
    bg: 'bg-gradient-to-br from-[#121A1A] via-[#0F1113] to-[#1E1019]',
    dots: 'risograph-dots',
    accentText: 'text-[#F472B6]',
    sub: 'text-[#A1A1AA]',
  },
  'acoustic-sage': {
    bg: 'bg-gradient-to-br from-[#1A2014] via-[#121410] to-[#0A0A0A]',
    dots: 'risograph-dots-green',
    accentText: 'text-[#5E9E6F]',
    sub: 'text-[#F472B6]',
  },
};

export function ArtworkFrame({
  src,
  alt,
  variant = 'swiss-green',
  code,
  monogram,
  className = '',
  imgClassName = '',
}: ArtworkFrameProps) {
  // Track loaded/failed per source so swapping `src` resets the fade-in correctly.
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const loaded = Boolean(src) && loadedSrc === src;
  const failed = Boolean(src) && failedSrc === src;
  const style = VARIANT_STYLES[variant];

  // SSR-rendered or cached images can finish loading before React hydrates, in which
  // case `onLoad` never fires. A ref callback catches those already-complete images.
  const imgRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && src && node.complete && node.naturalWidth > 0) {
        setLoadedSrc(src);
      }
    },
    [src]
  );

  if (src && !failed) {
    return (
      <div className={`relative w-full h-full overflow-hidden ${className}`}>
        {!loaded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer"
          />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element -- Custom loading/fade-in with fallback UI not supported by next/image */}
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className={`w-full h-full object-cover transition-opacity duration-500 ease-out ${
            loaded ? 'opacity-100' : 'opacity-0'
          } ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-between p-5 select-none ${style.bg} ${className}`}
      aria-label={alt}
    >
      <div className={`absolute inset-0 opacity-60 pointer-events-none ${style.dots}`} />
      <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full border border-white/10 pointer-events-none" />
      <div className="absolute -left-6 -bottom-10 w-44 h-44 rounded-full border border-[#F472B6]/20 pointer-events-none" />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className={`font-label text-[11px] font-semibold tracking-[0.14em] uppercase ${style.sub}`}>
          {code || 'NATHLEE ARCHIVE'}
        </span>
        <span className="h-px w-8 bg-white/25" />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center">
        {monogram ? (
          <span className={`font-editorial italic text-6xl sm:text-7xl font-semibold tracking-tight ${style.accentText}`}>
            {monogram}
          </span>
        ) : (
          <div className="text-center px-2">
            <span className={`font-display text-3xl sm:text-4xl font-extrabold uppercase leading-none tracking-tight block ${style.accentText}`}>
              {alt.split('—')[0].trim()}
            </span>
          </div>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
        <span className="font-label text-[10px] tracking-[0.16em] text-white/60 uppercase">
          VOL. 04 · 2026
        </span>
        <span className={`font-editorial italic text-sm ${style.accentText}`}>
          Archive
        </span>
      </div>
    </div>
  );
}
