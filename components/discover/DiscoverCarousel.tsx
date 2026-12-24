'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DiscoverPost } from '@/lib/discoverPosts';

interface DiscoverCarouselProps {
  artworks: DiscoverPost[];
  onOpenPost: (post: DiscoverPost) => void;
}

/**
 * Featured horizontal artwork carousel with scroll-snap, large center slide,
 * partial neighboring slides visible, keyboard/button navigation, and no autoplay.
 */
export function DiscoverCarousel({ artworks, onOpenPost }: DiscoverCarouselProps) {
  const items = artworks.slice(0, 10);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const scrollToIndex = useCallback(
    (index: number) => {
      if (items.length === 0) return;
      const clamped = Math.max(0, Math.min(items.length - 1, index));
      const slide = slideRefs.current[clamped];
      if (!slide) return;
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      slide.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
      setActiveIndex(clamped);
    },
    [items.length]
  );

  // Sync activeIndex as the user swipes or scrolls horizontally.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || items.length === 0) return;

    let rafId = 0;
    const handleScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const trackRect = track.getBoundingClientRect();
        const trackCenter = trackRect.left + trackRect.width / 2;
        let closestIndex = 0;
        let closestDist = Infinity;

        slideRefs.current.forEach((slide, idx) => {
          if (!slide) return;
          const rect = slide.getBoundingClientRect();
          const slideCenter = rect.left + rect.width / 2;
          const dist = Math.abs(trackCenter - slideCenter);
          if (dist < closestDist) {
            closestDist = dist;
            closestIndex = idx;
          }
        });

        setActiveIndex(closestIndex);
      });
    };

    track.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      track.removeEventListener('scroll', handleScroll);
    };
  }, [items.length]);

  if (items.length === 0) return null;

  const activePost = items[activeIndex] ?? items[0];
  const activeCreator = activePost.creatorHandle.replace(/^@+/, '');

  return (
    <section
      aria-label="Featured artwork carousel"
      data-lightbox-gallery="discover-carousel"
      className="border-b border-light-outline-variant bg-light-background py-10 dark:border-outline-variant dark:bg-[#0C0D10] sm:py-12"
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-end justify-between gap-4 px-4 sm:px-6 xl:px-8">
        <div>
          <span className="inline-flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.2em] text-light-on-surface-variant dark:text-on-surface-variant">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            <span>Featured Selections</span>
          </span>
          <h2 className="mt-1.5 font-display text-2xl font-bold uppercase tracking-tight text-light-on-surface dark:text-white sm:text-3xl">
            Curated{' '}
            <span className="font-editorial font-semibold italic normal-case text-primary">
              highlights
            </span>
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="mr-1 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
            {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous featured artwork"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-light-outline bg-light-surface text-light-on-surface transition-colors duration-200 hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/15 dark:bg-white/[0.04] dark:text-white dark:hover:border-primary/50 dark:hover:text-primary"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex >= items.length - 1}
            aria-label="Next featured artwork"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-light-outline bg-light-surface text-light-on-surface transition-colors duration-200 hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/15 dark:bg-white/[0.04] dark:text-white dark:hover:border-primary/50 dark:hover:text-primary"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Horizontal scroll-snap track with peeking neighbors */}
      <div
        ref={trackRef}
        className="mt-6 flex snap-x snap-mandatory items-center gap-4 overflow-x-auto px-[12vw] pb-2 no-scrollbar sm:gap-6 sm:px-[20vw] lg:px-[26vw]"
      >
        {items.map((post, index) => {
          if (!post.thumbnailUrl) return null;
          const isActive = index === activeIndex;
          const username = post.creatorHandle.replace(/^@+/, '');
          const ratio =
            post.width && post.height ? `${post.width} / ${post.height}` : '4 / 3';

          return (
            <div
              key={post.id}
              ref={(el) => {
                slideRefs.current[index] = el;
              }}
              className="w-[74vw] shrink-0 snap-center sm:w-[56vw] lg:w-[44vw] xl:w-[560px]"
            >
              <button
                type="button"
                onClick={() => {
                  if (isActive) {
                    onOpenPost(post);
                  } else {
                    scrollToIndex(index);
                  }
                }}
                aria-label={
                  isActive
                    ? `Open ${post.title || 'artwork'} by @${username}`
                    : `Focus ${post.title || 'artwork'} by @${username}`
                }
                style={{ aspectRatio: ratio }}
                className={`group relative block max-h-[380px] w-full cursor-pointer overflow-hidden rounded-xl border bg-[#08090C] transition-[transform,opacity,border-color,box-shadow] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none sm:max-h-[440px] ${
                  isActive
                    ? 'scale-100 border-black/15 opacity-100 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] dark:border-white/15 dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]'
                    : 'scale-[0.93] border-black/5 opacity-60 hover:opacity-85 dark:border-white/[0.06]'
                }`}
              >
                <Image
                  src={post.thumbnailUrl}
                  alt={post.title || `Featured artwork by @${username}`}
                  fill
                  data-lightbox={isActive ? 'true' : 'include'}
                  sizes="(max-width: 639px) 74vw, (max-width: 1023px) 56vw, 560px"
                  className="object-contain"
                />
              </button>
            </div>
          );
        })}
      </div>

      {/* Active slide caption */}
      <div className="mx-auto mt-4 flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 xl:px-8">
        <div className="min-w-0">
          {activePost.title && (
            <p className="truncate font-title text-sm font-semibold text-light-on-surface dark:text-white">
              {activePost.title}
            </p>
          )}
          <p className="truncate font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
            {activePost.creatorProfileHref ? (
              <Link
                href={activePost.creatorProfileHref}
                className="underline-offset-4 hover:text-light-on-surface hover:underline dark:hover:text-white"
              >
                @{activeCreator}
              </Link>
            ) : (
              <span>@{activeCreator}</span>
            )}
            {' · '}
            {activePost.platformLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenPost(activePost)}
          className="shrink-0 cursor-pointer font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-primary underline-offset-4 hover:underline"
        >
          View artwork
        </button>
      </div>
    </section>
  );
}
