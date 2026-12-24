'use client';

import React from 'react';
import Image from 'next/image';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
  type Variants,
} from 'motion/react';
import { ArrowDown, ArrowUpRight, Play, Sparkles, Upload } from 'lucide-react';
import { EDITORIAL_EASE } from '@/components/EditorialMotion';
import { SOCIAL_PLATFORM_LABELS } from '@/lib/fanContent';
import type { DiscoverPost } from '@/lib/discoverPosts';

interface DiscoverHeroProps {
  artworks: DiscoverPost[];
  onOpenPost: (post: DiscoverPost) => void;
  onExplore: () => void;
  onSubmit: () => void;
}

interface CollageSlot {
  /** Position, width and stacking for the slot wrapper. */
  className: string;
  rotate: number;
  /** Parallax multiplier: higher moves more. */
  depth: number;
  sizes: string;
}

const DESKTOP_SLOTS: ReadonlyArray<CollageSlot> = [
  {
    className: 'right-[3%] top-[5%] z-20 w-[54%]',
    rotate: 5,
    depth: 1.2,
    sizes: '(max-width: 1023px) 0px, (max-width: 1279px) 27vw, 22vw',
  },
  {
    className: 'left-[0%] top-[1%] z-10 w-[35%]',
    rotate: -7,
    depth: 0.6,
    sizes: '(max-width: 1023px) 0px, (max-width: 1279px) 18vw, 14vw',
  },
  {
    className: 'bottom-[3%] left-[5%] z-30 w-[43%]',
    rotate: 6,
    depth: 1.6,
    sizes: '(max-width: 1023px) 0px, (max-width: 1279px) 22vw, 17vw',
  },
  {
    className: 'bottom-[9%] right-[0%] z-10 w-[34%]',
    rotate: -5,
    depth: 0.9,
    sizes: '(max-width: 1023px) 0px, (max-width: 1279px) 17vw, 13vw',
  },
  {
    className: 'right-[33%] top-[39%] z-0 hidden w-[25%] xl:block',
    rotate: 11,
    depth: 0.35,
    sizes: '(max-width: 1279px) 0px, 10vw',
  },
];

const MOBILE_SLOTS: ReadonlyArray<CollageSlot> = [
  {
    className: 'left-[0%] top-[7%] z-10 w-[min(58%,17rem)]',
    rotate: -4,
    depth: 0,
    sizes: '(max-width: 1023px) 54vw, 0px',
  },
  {
    className: 'right-[0%] top-[0%] z-20 w-[min(44%,13rem)]',
    rotate: 6,
    depth: 0,
    sizes: '(max-width: 1023px) 41vw, 0px',
  },
  {
    className: 'bottom-[0%] right-[6%] z-30 w-[min(38%,11rem)]',
    rotate: -3,
    depth: 0,
    sizes: '(max-width: 1023px) 35vw, 0px',
  },
];

const STAGE_VARIANTS: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.085, delayChildren: 0.06 },
  },
};

const RISE_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EDITORIAL_EASE },
  },
};

function ArtworkCard({
  post,
  index,
  sizes,
  onOpen,
}: {
  post: DiscoverPost;
  index: number;
  sizes: string;
  onOpen: (post: DiscoverPost) => void;
}) {
  if (!post.thumbnailUrl) return null;

  const ratio = post.width && post.height ? `${post.width} / ${post.height}` : '4 / 5';
  const username = (post.creatorHandle || '').replace(/^@+/, '').trim();
  const title = (post.title || '').trim();

  return (
    <button
      type="button"
      onClick={() => onOpen(post)}
      aria-haspopup="dialog"
      aria-label={`Open ${post.mediaType} preview: ${title || 'creation'}${
        username ? ` by @${username}` : ''
      }`}
      className="group relative block w-full cursor-zoom-in overflow-hidden rounded-[1.15rem] border border-white/15 bg-[#0B0C10] text-left shadow-[0_30px_70px_-30px_rgba(0,0,0,0.95)] outline-none transition-[border-color,box-shadow] duration-300 hover:border-white/35 hover:shadow-[0_36px_90px_-28px_rgba(0,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className="relative block w-full overflow-hidden" style={{ aspectRatio: ratio }}>
        {/^https?:\/\//i.test(post.thumbnailUrl) ? (
          // Remote archive media has no configured Next image host; the card
          // still shows the real stored preview with the identical framing.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.thumbnailUrl}
            alt={title || `Artwork by @${username}`}
            data-lightbox="true"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.045]"
          />
        ) : (
          <Image
            src={post.thumbnailUrl}
            alt={title || `Artwork by @${username}`}
            fill
            data-lightbox="true"
            sizes={sizes}
            className="object-contain transition-transform duration-700 ease-out group-hover:scale-[1.045]"
          />
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-white/[0.03] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/50 px-2 py-0.5 font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-white/80 backdrop-blur-md">
          {String(index + 1).padStart(2, '0')}
        </span>
        {post.mediaType === 'video' && (
          <span className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md">
            <Play className="ml-0.5 h-2.5 w-2.5 fill-current" aria-hidden="true" />
          </span>
        )}
        <span className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="block truncate font-editorial text-[15px] italic leading-tight text-white">
            {title}
          </span>
          <span className="mt-0.5 flex items-center gap-1 font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-white/60">
            {username && <span className="truncate">@{username}</span>}
            <ArrowUpRight className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          </span>
        </span>
      </span>
    </button>
  );
}

function FloatingArtwork({
  post,
  index,
  slot,
  pointerX,
  pointerY,
  onOpen,
  float = true,
}: {
  post: DiscoverPost;
  index: number;
  slot: CollageSlot;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  onOpen: (post: DiscoverPost) => void;
  float?: boolean;
}) {
  const x = useTransform(pointerX, (value) => value * slot.depth);
  const y = useTransform(pointerY, (value) => value * slot.depth);

  return (
    <motion.div style={{ x, y }} className={`absolute ${slot.className}`}>
      <motion.div
        variants={{
          hidden: { opacity: 0, y: 34, scale: 0.94, rotate: slot.rotate - 5 },
          show: {
            opacity: 1,
            y: 0,
            scale: 1,
            rotate: slot.rotate,
            transition: { duration: 0.8, ease: EDITORIAL_EASE },
          },
        }}
        whileHover={{ scale: 1.035 }}
        className="relative"
      >
        <div className={float ? (index % 2 === 0 ? 'nathlee-float' : 'nathlee-float-slow') : undefined}>
          <ArtworkCard post={post} index={index} sizes={slot.sizes} onOpen={onOpen} />
        </div>
      </motion.div>
    </motion.div>
  );
}

function OrbitMark({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full animate-[spin_26s_linear_infinite] motion-reduce:animate-none"
      >
        <defs>
          <path
            id="discover-orbit-path"
            d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0"
          />
        </defs>
        <text
          fill="rgba(255,255,255,0.42)"
          fontSize="7.1"
          letterSpacing="2.5"
          className="font-label uppercase"
        >
          <textPath href="#discover-orbit-path">
            NathLee · Creative Universe · Discover ·
          </textPath>
        </text>
      </svg>
      <span className="absolute inset-0 grid place-items-center text-nath-mint">
        <Sparkles className="h-4 w-4" />
      </span>
    </div>
  );
}

/**
 * Discover hero: an editorial headline set inside a living exhibition wall.
 * Artwork comes from the real Discover feed passed by the page; it is layered,
 * rotated and parallaxed by pointer depth while preserving every image ratio.
 * Motion is one-shot on entrance and disabled entirely for reduced motion.
 */
export function DiscoverHero({ artworks, onOpenPost, onExplore, onSubmit }: DiscoverHeroProps) {
  const reduceMotion = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const pointerX = useSpring(rawX, { stiffness: 55, damping: 16, mass: 0.7 });
  const pointerY = useSpring(rawY, { stiffness: 55, damping: 16, mass: 0.7 });

  const mediaItems = artworks.filter((post) => Boolean(post.thumbnailUrl));
  const desktopItems = mediaItems.slice(0, DESKTOP_SLOTS.length);
  const mobileItems = mediaItems.slice(0, MOBILE_SLOTS.length);
  const hasMedia = mediaItems.length > 0;
  const videoCount = mediaItems.filter((post) => post.mediaType === 'video').length;
  const platformCounts = new Map<string, number>();
  for (const post of mediaItems) {
    platformCounts.set(post.platform, (platformCounts.get(post.platform) || 0) + 1);
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    rawX.set(((event.clientX - rect.left) / rect.width - 0.5) * 26);
    rawY.set(((event.clientY - rect.top) / rect.height - 0.5) * 18);
  };

  const resetPointer = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <header
      data-lightbox-gallery="discover-hero"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
      className="relative isolate overflow-hidden border-b border-white/10 bg-[#08080A] text-white"
    >
      {/* Atmosphere */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-[-18%] h-[520px] w-[520px] rounded-full bg-nath-mint/[0.13] blur-[120px]" />
        <div className="absolute right-[-12%] top-[4%] h-[560px] w-[560px] rounded-full bg-nath-pink/[0.14] blur-[130px]" />
        <div className="absolute bottom-[-32%] left-[28%] h-[440px] w-[440px] rounded-full bg-accent/[0.08] blur-[120px]" />
        <div className="nathlee-grid-lines absolute inset-0 opacity-[0.5]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,transparent_10%,#08080A_78%)]" />
        <span className="absolute -bottom-10 left-1/2 -translate-x-1/2 select-none whitespace-nowrap font-display text-[26vw] font-extrabold uppercase leading-none text-white/[0.028]">
          NathLee
        </span>
      </div>

      <motion.div
        variants={STAGE_VARIANTS}
        initial={reduceMotion ? false : 'hidden'}
        animate="show"
        className="nathlee-shell relative flex flex-col"
      >
        <div className="grid items-center gap-10 pb-2 pt-10 sm:pt-12 lg:min-h-[600px] lg:grid-cols-12 lg:gap-6 lg:pb-6 lg:pt-14 xl:min-h-[660px]">
          {/* Editorial copy */}
          <div
            className={`relative z-40 ${
              hasMedia ? 'lg:col-span-7 xl:col-span-6' : 'lg:col-span-12'
            }`}
          >
            <motion.div variants={RISE_VARIANTS} className="flex items-center gap-3">
              <span className="h-px w-8 bg-gradient-to-r from-nath-mint to-nath-pink" />
              <span className="font-label text-[9px] font-semibold uppercase tracking-[0.28em] text-white/55 sm:text-[10px]">
                Community Archive · Fan Exhibition
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-nath-pink sm:block" />
            </motion.div>

            <motion.h1
              variants={RISE_VARIANTS}
              className="mt-5 font-display uppercase sm:mt-6"
            >
              <span className="block text-[clamp(3.4rem,8.8vw,7.4rem)] font-extrabold leading-[0.82] tracking-[-0.035em]">
                Discover
              </span>
              <span className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0 sm:mt-2">
                <span className="nathlee-editorial text-[clamp(1.9rem,4.6vw,3.6rem)] font-semibold italic leading-none text-nath-mint">
                  the
                </span>
                <span className="text-[clamp(2.5rem,6.6vw,5.2rem)] font-extrabold leading-[0.9] tracking-[-0.03em]">
                  NathLee
                </span>
              </span>
              <span className="nathlee-editorial mt-0.5 block text-[clamp(2.7rem,7.4vw,5.9rem)] font-semibold italic leading-[0.92] text-nath-pink">
                gallery<span className="font-display not-italic text-white">.</span>
              </span>
            </motion.h1>

            <motion.p
              variants={RISE_VARIANTS}
              className="mt-5 max-w-lg text-sm leading-relaxed text-white/60 sm:mt-6 sm:text-[15px]"
            >
              A living exhibition of fan art, edits, AUs and motion pieces from the NathLee
              universe - every work credited to the creator who made it.
            </motion.p>

            <motion.div variants={RISE_VARIANTS} className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8">
              <button
                type="button"
                onClick={onExplore}
                className="group inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full bg-accent px-6 font-label text-[11px] font-semibold uppercase tracking-[0.13em] text-on-accent shadow-[0_16px_36px_-16px_rgba(94,158,111,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-accent-dusty hover:shadow-[0_20px_44px_-16px_rgba(94,158,111,0.75)] active:translate-y-0"
              >
                <span>Explore Gallery</span>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-black/15">
                  <ArrowDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-0.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={onSubmit}
                className="group inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.04] px-6 font-label text-[11px] font-semibold uppercase tracking-[0.13em] text-white backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-nath-mint/60 hover:bg-white/[0.08] active:translate-y-0"
              >
                <Upload className="h-4 w-4 text-nath-mint transition-transform duration-300 group-hover:-translate-y-0.5" />
                <span>Submit a Creation</span>
              </button>
            </motion.div>

            <motion.div
              variants={RISE_VARIANTS}
              className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-white/40 sm:mt-8"
            >
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-nath-mint motion-reduce:animate-none" />
                {mediaItems.length} works on view
              </span>
              <span>{platformCounts.size} platforms</span>
              {videoCount > 0 && (
                <span>
                  {videoCount} motion {videoCount === 1 ? 'piece' : 'pieces'}
                </span>
              )}
            </motion.div>
          </div>

          {/* Desktop exhibition wall */}
          {hasMedia && (
            <div className="relative hidden h-[560px] lg:col-span-5 lg:block xl:col-span-6 xl:h-[620px]">
              <div
                aria-hidden="true"
                className="absolute left-[18%] top-[20%] h-56 w-56 rounded-full border border-white/[0.06]"
              />
              <div
                aria-hidden="true"
                className="absolute left-[26%] top-[26%] h-40 w-40 rounded-full border border-dashed border-white/[0.05]"
              />
              {desktopItems.map((post, index) => (
                <FloatingArtwork
                  key={post.id}
                  post={post}
                  index={index}
                  slot={DESKTOP_SLOTS[index]}
                  pointerX={pointerX}
                  pointerY={pointerY}
                  onOpen={onOpenPost}
                />
              ))}
            </div>
          )}
        </div>

        {/* Mobile / tablet collage */}
        {hasMedia && (
          <motion.div
            variants={RISE_VARIANTS}
            className="relative mb-2 mt-2 h-[330px] w-full max-w-[560px] self-center sm:h-[400px] lg:hidden"
          >
            {mobileItems.map((post, index) => (
              <FloatingArtwork
                key={post.id}
                post={post}
                index={index}
                slot={MOBILE_SLOTS[index]}
                pointerX={pointerX}
                pointerY={pointerY}
                onOpen={onOpenPost}
                float={false}
              />
            ))}
          </motion.div>
        )}

        {/* Editorial rail */}
        <motion.div
          variants={RISE_VARIANTS}
          className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-white/10 py-4 sm:py-5"
        >
          <button
            type="button"
            onClick={onExplore}
            className="group inline-flex cursor-pointer items-center gap-3 font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/50 transition-colors hover:text-white"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full border border-white/20 transition-colors group-hover:border-white/45">
              <ArrowDown className="h-3 w-3 transition-transform duration-300 group-hover:translate-y-0.5" />
            </span>
            <span>Scroll the exhibition</span>
          </button>

          <OrbitMark className="relative hidden h-[64px] w-[64px] shrink-0 lg:block" />

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
            {Array.from(platformCounts.entries()).map(([platform, count]) => (
              <span key={platform} className="inline-flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-nath-pink/70" />
                {SOCIAL_PLATFORM_LABELS[platform as keyof typeof SOCIAL_PLATFORM_LABELS] ||
                  platform}
                <span className="tabular-nums text-white/25">{count}</span>
              </span>
            ))}
            <span className="hidden items-center gap-2 sm:inline-flex">
              <span className="h-1 w-1 rounded-full bg-nath-mint/70" />
              Live archive
            </span>
          </div>
        </motion.div>
      </motion.div>
    </header>
  );
}
