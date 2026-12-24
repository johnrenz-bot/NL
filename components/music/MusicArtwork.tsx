'use client';

import { useCallback, useState } from 'react';
import { Music2 } from 'lucide-react';

function initials(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  return (
    ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase() ||
    'NL'
  );
}

/**
 * Artwork with a loading skeleton and a tiered fallback:
 * the item's own image, then an optional shared fallback cover (for music
 * items), then an editorial initials tile. Remote images are only ever linked
 * from their source - never rehosted.
 */
export function MusicArtwork({
  src,
  alt,
  fallbackLabel,
  fallbackSrc,
  className = '',
  imgClassName = '',
}: {
  src?: string;
  alt: string;
  fallbackLabel?: string;
  /** Shared cover shown when `src` is missing or fails to load. */
  fallbackSrc?: string;
  className?: string;
  imgClassName?: string;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const normalizedSrc = src?.trim() || undefined;
  const normalizedFallback = fallbackSrc?.trim() || undefined;
  const loaded = Boolean(normalizedSrc) && loadedSrc === normalizedSrc;
  const failed = Boolean(normalizedSrc) && failedSrc === normalizedSrc;
  const showFallback = !normalizedSrc || failed;
  const showFallbackImage = showFallback && Boolean(normalizedFallback) && !fallbackFailed;

  const imgRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && normalizedSrc && node.complete && node.naturalWidth > 0) {
        setLoadedSrc(normalizedSrc);
      }
    },
    [normalizedSrc]
  );

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      {showFallback ? (
        <div className="absolute inset-0">
          {showFallbackImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- Shared local fallback with graceful error handling */}
              <img
                src={normalizedFallback}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                onError={() => setFallbackFailed(true)}
                className="h-full w-full object-cover"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent"
              />
            </>
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#252D24] via-[#121014] to-[#1E1019]">
              <span className="font-editorial text-3xl font-semibold italic text-white/75">
                {initials(fallbackLabel || alt)}
              </span>
              <Music2
                className="absolute bottom-3 right-3 h-3.5 w-3.5 text-white/30"
                aria-hidden="true"
              />
            </div>
          )}
        </div>
      ) : (
        <>
          {!loaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-light-surface-container skeleton-shimmer dark:bg-surface-container-low"
            />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element -- Custom loading/fade-in with fallback UI not supported by next/image */}
          <img
            ref={imgRef}
            src={normalizedSrc}
            alt={alt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoadedSrc(normalizedSrc ?? null)}
            onError={() => setFailedSrc(normalizedSrc ?? null)}
            className={`h-full w-full object-cover transition-all duration-700 ease-out ${
              loaded ? 'opacity-100' : 'opacity-0'
            } ${imgClassName}`}
          />
        </>
      )}
    </div>
  );
}
