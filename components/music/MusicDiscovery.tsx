'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Disc3,
  ExternalLink,
  Music2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ALBUM_ARTWORK_FALLBACK } from '@/lib/music/artwork';
import type {
  MusicDiscoveryItem,
  MusicDiscoveryResponse,
  MusicEntryKind,
} from '@/lib/music/verifiedMusic';
import { MusicArtwork } from './MusicArtwork';
import { SpotifyEntityEmbed } from './SpotifyEntityEmbed';

const COLLECTION_FILTERS = [
  { id: 'all', label: 'All music' },
  { id: 'unis', label: 'UNIS / Gehlee' },
  { id: 'nathlee-playlist', label: 'Official Playlist' },
  { id: 'pbb', label: 'PBB' },
] as const;

function kindLabel(kind: MusicEntryKind): string {
  if (kind === 'artist') return 'Artist';
  if (kind === 'album') return 'Album';
  if (kind === 'playlist') return 'Playlist';
  return 'Track';
}

function DiscoverySkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading music discovery results"
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="nathlee-card overflow-hidden">
          <div className="m-2.5 mb-0 aspect-square rounded-xl bg-light-surface-container skeleton-shimmer dark:bg-surface-container-low" />
          <div className="flex flex-col gap-2 p-3.5">
            <div className="h-4 w-2/3 rounded bg-light-surface-container skeleton-shimmer dark:bg-surface-container-high" />
            <div className="h-2.5 w-1/2 rounded-full bg-light-surface-container skeleton-shimmer dark:bg-surface-container-low" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MusicDiscovery({
  initialItems,
  artistOptions,
}: {
  initialItems: MusicDiscoveryItem[];
  artistOptions: string[];
}) {
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState<string>('all');
  const [artist, setArtist] = useState('all');
  const [items, setItems] = useState<MusicDiscoveryItem[]>(initialItems);
  const [source, setSource] = useState<MusicDiscoveryResponse['source']>('local_verified');
  const [sourceLabel, setSourceLabel] = useState('Verified local catalog');
  const [apiMessage, setApiMessage] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeItem, setActiveItem] = useState<MusicDiscoveryItem | null>(null);
  const requestIdRef = useRef(0);
  const firstRunRef = useRef(true);

  useEffect(() => {
    if (firstRunRef.current) {
      firstRunRef.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams({ q: query.trim(), collection, artist });
        const response = await fetch(`/api/music/discovery?${params.toString()}`, {
          cache: 'no-store',
        });
        const payload = (await response.json().catch(() => null)) as
          | (Partial<MusicDiscoveryResponse> & { error?: { message?: string } })
          | null;
        if (!response.ok) {
          throw new Error(payload?.error?.message || 'Music search failed.');
        }
        if (requestId !== requestIdRef.current) return;

        setItems(Array.isArray(payload?.items) ? (payload.items as MusicDiscoveryItem[]) : []);
        setSource(payload?.source === 'spotify_web_api' ? 'spotify_web_api' : 'local_verified');
        setSourceLabel(payload?.sourceLabel || 'Verified local catalog');
        setApiMessage(typeof payload?.apiMessage === 'string' ? payload.apiMessage : undefined);
      } catch {
        if (requestId !== requestIdRef.current) return;
        setItems([]);
        setError('Could not load music results right now. Please try again.');
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    }, 400);

    return () => window.clearTimeout(timer);
  }, [query, collection, artist, initialItems]);

  const filteredLabel = useMemo(() => {
    if (loading) return 'Searching…';
    return `${items.length} ${items.length === 1 ? 'result' : 'results'}`;
  }, [items.length, loading]);

  useEffect(() => {
    if (source !== 'local_verified' || !apiMessage) return;
    console.warn(
      '[Nathlee Music] Spotify Web API unavailable for discovery. Using the verified local catalog.',
      apiMessage
    );
  }, [source, apiMessage]);

  return (
    <section id="discovery" className="nathlee-shell scroll-mt-28 py-12 sm:py-16">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="nathlee-eyebrow">Search the lounge</span>
          <h2 className="nathlee-section-title mt-3">Music Discovery</h2>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            Search verified songs, artists, and albums. Live Spotify results appear when available;
            otherwise the same search runs over our verified local catalog.
          </p>
        </div>
        <span className="font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
          {filteredLabel}
        </span>
      </div>

      <div className="nathlee-card mt-6 flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant dark:text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a song, artist, album, or mood..."
              aria-label="Search music"
              className="nathlee-input !rounded-full !pl-10 !pr-10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear music search"
                className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-light-on-surface-variant transition-colors hover:bg-light-surface-container hover:text-light-on-surface dark:text-on-surface-variant dark:hover:bg-white/10 dark:hover:text-on-surface cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <select
            value={artist}
            onChange={(event) => setArtist(event.target.value)}
            aria-label="Filter by artist"
            className="nathlee-input !rounded-full font-label !text-[10px] font-semibold sm:max-w-[190px]"
          >
            <option value="all">All artists</option>
            {artistOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.08em] ${
              source === 'spotify_web_api'
                ? 'border-[#4B6043]/30 bg-[#4B6043]/10 text-[#344632] dark:border-[#718568]/30 dark:bg-[#4B6043]/15 dark:text-[#718568]'
                : 'border-light-outline-variant text-light-on-surface-variant dark:border-outline-variant dark:text-on-surface-variant'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                source === 'spotify_web_api' ? 'bg-[#4B6043] dark:bg-[#718568]' : 'bg-[#607858] dark:bg-[#718568]'
              }`}
            />
            {sourceLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {COLLECTION_FILTERS.map((filter) => {
            const active = collection === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCollection(filter.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.08em] transition-colors duration-200 cursor-pointer ${
                  active
                    ? 'border-transparent bg-primary text-on-primary'
                    : 'border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface dark:border-outline-variant dark:text-on-surface-variant dark:hover:text-on-surface'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {source === 'local_verified' && apiMessage && (
          <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-[#4B6043] dark:text-[#718568]" />
            Showing the verified local catalog for these results. Nothing is
            fabricated.
          </p>
        )}
      </div>

      <div className="mt-6">
        {loading ? (
          <DiscoverySkeleton />
        ) : error ? (
          <div className="nathlee-card flex flex-col items-center gap-3 px-5 py-12 text-center">
            <AlertCircle className="h-5 w-5 text-error" />
            <p className="max-w-md text-sm text-light-on-surface-variant dark:text-on-surface-variant">
              {error}
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="nathlee-card flex flex-col items-center gap-3 px-5 py-12 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-light-outline bg-light-background text-light-on-surface-variant dark:border-outline dark:bg-surface-container-low dark:text-on-surface-variant">
              <Search className="h-5 w-5" />
            </span>
            <p className="font-display text-2xl font-bold uppercase tracking-tight text-light-on-surface dark:text-on-surface">
              No matches yet
            </p>
            <p className="max-w-md text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              Try a different song, artist, or collection. PBB music stays empty until a
              verified Spotify moment can be linked.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="nathlee-card nathlee-card-hover group relative flex h-full flex-col overflow-hidden"
              >
                <div className="relative m-2.5 mb-0 aspect-square overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container dark:border-white/[0.08] dark:bg-surface-container-low">
                  <MusicArtwork
                    src={item.artworkUrl}
                    alt={`${item.title} artwork`}
                    fallbackLabel={item.title}
                    fallbackSrc={ALBUM_ARTWORK_FALLBACK}
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2 py-0.5 font-label text-[7px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur-md">
                    {item.kind === 'track' ? (
                      <Music2 className="h-2.5 w-2.5" />
                    ) : (
                      <Disc3 className="h-2.5 w-2.5" />
                    )}
                    {kindLabel(item.kind)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3.5">
                  <p className="line-clamp-2 font-display text-base font-bold uppercase leading-[1.02] tracking-tight text-light-on-surface dark:text-on-surface">
                    {item.title}
                  </p>
                  <p className="truncate font-label text-[9px] font-semibold uppercase tracking-[0.06em] text-secondary">
                    {item.artist}
                  </p>
                  {item.subtitle && (
                    <p className="line-clamp-1 text-[10px] text-light-on-surface-variant dark:text-on-surface-variant">
                      {item.subtitle}
                    </p>
                  )}
                  <span className="mt-auto inline-flex items-center gap-1 pt-1 font-label text-[7px] font-semibold uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-on-surface-variant">
                    <Sparkles className="h-2.5 w-2.5 text-[#F472B6]" />
                    {item.badge || 'Spotify'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveItem(item)}
                  aria-label={`Open details for ${item.title} by ${item.artist}`}
                  className="absolute inset-0 z-20 rounded-[inherit] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#4B6043] dark:focus-visible:outline-[#F472B6]"
                >
                  <span className="sr-only">Open details</span>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        label={activeItem ? `Music details for ${activeItem.title}` : 'Music details'}
        eyebrow={
          activeItem
            ? `${kindLabel(activeItem.kind)} · ${activeItem.badge || 'Spotify'}`
            : undefined
        }
        title={activeItem?.title}
        description={activeItem ? activeItem.artist : undefined}
        size="xl"
      >
        {activeItem && (
          <div className="px-5 py-5 sm:px-7 sm:py-6">
            {activeItem.embedUrl ? (
              <SpotifyEntityEmbed
                src={activeItem.embedUrl}
                title={`Spotify player: ${activeItem.title}`}
                height={activeItem.kind === 'track' ? 152 : 352}
                fallbackUrl={activeItem.spotifyUrl}
              />
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-light-outline bg-light-surface/40 px-5 py-10 text-center dark:border-outline dark:bg-white/[0.02]">
                <AlertCircle className="h-5 w-5 text-[#F472B6]" />
                <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant">
                  No embeddable Spotify player is available for this item.
                </p>
              </div>
            )}
            <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="max-w-md text-[10px] leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                Official Spotify embed. Playback depends on your account and region.
                Nathlee does not rehost audio.
              </p>
              <a
                href={activeItem.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="nathlee-btn-primary h-9 shrink-0 px-4 text-[10px]"
              >
                <span>Open in Spotify</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
