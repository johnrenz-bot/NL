'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Expand } from 'lucide-react';
import { EDITORIAL_EASE } from '@/components/EditorialMotion';
import { useImagePreview } from '@/components/ImagePreview';
import { CreatorPlatformMark } from '@/components/creators/CreatorPlatformMark';
import {
  FAN_ART_SUBJECTS,
  fanArtCreatorHref,
  fanArtCreatorProfileUrl,
  type FanArtSubject,
  type FanArtwork,
} from '@/lib/fanArt';
import { CREATORS, creatorIdForUsername, getCreatorByUsername, userProfileAvatar } from '@/lib/creatorData';
import { creatorProfileHref, normalizeCreatorUsername } from '@/lib/creatorIdentity';

type SubjectFilter = 'all' | FanArtSubject;

/**
 * Editorial masonry gallery for archived fan artwork.
 *
 * One component serves the dedicated /fan-art page and the contribution
 * section on creator profiles. Images keep their real aspect ratio, the
 * creator username links to the creator profile, and the original X post is
 * always one click away. The lightbox supports previous/next, arrow keys,
 * Escape, swipe and reduced motion.
 */
export function FanArtGallery({
  artworks,
  withSubjectFilter = false,
  className = '',
}: {
  artworks: ReadonlyArray<FanArtwork>;
  withSubjectFilter?: boolean;
  className?: string;
}) {
  const [filter, setFilter] = useState<SubjectFilter>('all');
  const reduceMotion = useReducedMotion();
  const { openGallery } = useImagePreview();

  const images = useMemo(
    () => artworks.filter((artwork) => filter === 'all' || artwork.subject === filter),
    [artworks, filter]
  );

  // The shared ImagePreview owns the viewer; this gallery only supplies the
  // items and their real metadata.
  const openLightbox = (artwork: FanArtwork) => {
    const index = images.findIndex((item) => item.id === artwork.id);
    if (index < 0) return;
    openGallery(
      images.map((item) => {
        const username = (item.creatorUsername || '').replace(/^@+/, '').trim();
        const creator = getCreatorByUsername(CREATORS, username);
        const creatorName = creator?.name && normalizeCreatorUsername(creator.name) !== normalizeCreatorUsername(username)
          ? creator.name
          : undefined;
        return {
          id: item.id,
          src: item.image,
          alt: `Fan artwork by @${item.creatorUsername}`,
          title: `${item.category} · ${item.subject}`,
          creatorId: creator?.id || creatorIdForUsername(username),
          creatorName,
          creatorHandle: username,
          creatorAvatarUrl: creator?.avatar || userProfileAvatar(username),
          creatorProfileHref: fanArtCreatorHref(item.creatorUsername) || creatorProfileHref(username),
          creatorProfileUrl: fanArtCreatorProfileUrl(item.creatorUsername),
          creatorCredited: Boolean(username),
          platform: 'x' as const,
          creatorPlatform: 'x' as const,
          creatorPlatformLabel: 'X / Twitter',
          platformLabel: 'X / Twitter',
          description: `Fan artwork by @${item.creatorUsername}, archived in the NathLee fan art gallery.`,
          sourceUrl: item.sourceUrl,
          sourceLabel: 'View on X',
          saveId: item.id,
          shareUrl: '/fan-art',
          width: item.width,
          height: item.height,
        };
      }),
      index
    );
  };

  const subjectCounts = useMemo(() => {
    const counts = new Map<FanArtSubject, number>();
    for (const artwork of artworks) {
      counts.set(artwork.subject, (counts.get(artwork.subject) || 0) + 1);
    }
    return counts;
  }, [artworks]);

  const filters: Array<{ id: SubjectFilter; label: string; count: number }> = [
    { id: 'all', label: 'All artwork', count: artworks.length },
    ...FAN_ART_SUBJECTS.filter((subject) => (subjectCounts.get(subject) || 0) > 0).map(
      (subject) => ({
        id: subject as SubjectFilter,
        label: subject,
        count: subjectCounts.get(subject) || 0,
      })
    ),
  ];

  if (!artworks.length) {
    return (
      <p className={`font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant ${className}`}>
        No archived fan artwork yet.
      </p>
    );
  }

  return (
    <div className={className}>
      {withSubjectFilter && filters.length > 2 && (
        <div
          role="tablist"
          aria-label="Filter fan art by subject"
          className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface/60 p-1 dark:border-white/12 dark:bg-white/[0.03]"
        >
          {filters.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`relative inline-flex cursor-pointer items-center rounded-full px-4 py-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 ${
                  active
                    ? 'bg-light-on-surface text-light-surface dark:bg-white dark:text-[#0A0A0A]'
                    : 'text-light-on-surface-variant hover:text-light-on-surface dark:text-white/60 dark:hover:text-white'
                }`}
              >
                {tab.label}
                <span className="ml-1.5 text-[9px] tabular-nums opacity-60">{tab.count}</span>
              </button>
            );
          })}
        </div>
      )}

      <motion.div
        key={filter}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, ease: EDITORIAL_EASE }}
        className={`${withSubjectFilter && filters.length > 2 ? 'mt-6' : ''} columns-1 gap-4 sm:columns-2 sm:gap-5 lg:columns-3`}
      >
        {images.map((artwork, index) => (
          <FanArtTile
            key={artwork.id}
            artwork={artwork}
            index={index}
            onOpen={() => openLightbox(artwork)}
          />
        ))}
      </motion.div>


    </div>
  );
}

function FanArtTile({
  artwork,
  index,
  onOpen,
}: {
  artwork: FanArtwork;
  index: number;
  onOpen: () => void;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <motion.figure
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.035, 0.21), ease: EDITORIAL_EASE }}
      className="mb-4 break-inside-avoid sm:mb-5"
    >
      <div className="group relative overflow-hidden rounded-[1.15rem] border border-light-outline-variant bg-light-surface-container dark:border-white/10 dark:bg-white/[0.04]">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open fan artwork by @${artwork.creatorUsername}`}
          className="block w-full cursor-zoom-in text-left"
        >
          <span
            className="relative block w-full"
            style={{ aspectRatio: `${artwork.width} / ${artwork.height}` }}
          >
            {!loaded && (
              <span
                aria-hidden="true"
                className="skeleton-shimmer absolute inset-0 bg-white/[0.06]"
              />
            )}
            <Image
              src={artwork.image}
              alt={`Fan artwork by @${artwork.creatorUsername}`}
              fill
              sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 30vw"
              onLoad={() => setLoaded(true)}
              className={`object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100" />
          </span>
        </button>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-between gap-2">
          <div className="pointer-events-auto min-w-0">
            <Link
              href={fanArtCreatorHref(artwork.creatorUsername)}
              className="block truncate font-editorial text-base italic leading-tight text-white/90 underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              @{artwork.creatorUsername}
            </Link>
            <span className="mt-1 flex items-center gap-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.16em] text-white/50">
              <CreatorPlatformMark platform="x" className="h-2.5 w-2.5" />
              {artwork.subject} · {artwork.category}
            </span>
          </div>
          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
            <a
              href={fanArtCreatorProfileUrl(artwork.creatorUsername)}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`Open X profile of @${artwork.creatorUsername}`}
              className="grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/35 text-white/75 backdrop-blur transition-colors hover:border-white/50 hover:text-white"
            >
              <CreatorPlatformMark platform="x" className="h-3 w-3" />
            </a>
            <a
              href={artwork.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`Open original X post for artwork by @${artwork.creatorUsername}`}
              className="grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/35 text-white/75 backdrop-blur transition-colors hover:border-white/50 hover:text-white"
            >
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <span
              aria-hidden="true"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/35 text-white opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100"
            >
              <Expand className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </motion.figure>
  );
}
