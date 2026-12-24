'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, ExternalLink } from 'lucide-react';

/**
 * Official Spotify iframe with a loading skeleton and a graceful fallback.
 * Spotify owns the document, artwork, controls, and playback.
 */
export function SpotifyEntityEmbed({
  src,
  title,
  height,
  fallbackUrl,
  fallbackLabel = 'Open in Spotify',
  testId,
  className = '',
}: {
  src: string;
  title: string;
  height: number;
  fallbackUrl: string;
  fallbackLabel?: string;
  testId?: string;
  className?: string;
}) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // Cross-origin iframe loads can finish before React attaches onLoad. Reveal
  // after a short failsafe; the iframe keeps loading on its own.
  useEffect(() => {
    if (ready || failed) return;
    const timer = window.setTimeout(() => setReady(true), 5000);
    return () => window.clearTimeout(timer);
  }, [ready, failed]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl bg-[#121212] ${className}`}
      style={{ height }}
    >
      {!ready && !failed && (
        <div
          aria-busy="true"
          aria-label={`Loading Spotify player for ${title}`}
          className="absolute inset-0 z-20 flex flex-col gap-4 bg-[#121212] p-5"
        >
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 shrink-0 rounded-xl bg-white/10 skeleton-shimmer" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="h-2.5 w-20 rounded-full bg-white/10 skeleton-shimmer" />
              <div className="h-6 w-2/3 rounded-md bg-white/10 skeleton-shimmer" />
              <div className="h-2.5 w-1/3 rounded-full bg-white/10 skeleton-shimmer" />
            </div>
          </div>
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-3">
              <div className="h-8 w-8 rounded bg-white/10 skeleton-shimmer" />
              <div className="h-2.5 flex-1 rounded-full bg-white/10 skeleton-shimmer" />
            </div>
          ))}
        </div>
      )}

      {!failed && (
        <iframe
          data-testid={testId}
          src={src}
          title={title}
          width="100%"
          height={height}
          frameBorder={0}
          allowFullScreen
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          onLoad={() => setReady(true)}
          onError={() => {
            setFailed(true);
            setReady(true);
          }}
          style={{ borderRadius: 12 }}
          className="relative z-10 block w-full max-w-full"
        />
      )}

      {failed && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#121212] px-6 text-center">
          <AlertCircle className="h-5 w-5 text-[#F472B6]" />
          <p className="font-display text-xl font-bold uppercase tracking-tight text-white">
            Spotify player unavailable
          </p>
          <p className="max-w-sm text-xs leading-relaxed text-white/60">
            The official embed could not load in this browser. You can still open it on
            Spotify.
          </p>
          <a
            href={fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="nathlee-btn-primary h-9 px-4 text-[10px]"
          >
            <span>{fallbackLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}
