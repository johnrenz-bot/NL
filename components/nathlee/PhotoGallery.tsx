'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { GALLERY_IMAGES, type GalleryImage, type GalleryPerson } from '@/lib/nathlee';
import { EDITORIAL_EASE } from '@/components/EditorialMotion';

type GalleryFilter = 'all' | GalleryPerson;

const FILTER_LABELS: Array<{ id: GalleryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'nath', label: 'Nath' },
  { id: 'lee', label: 'Lee' },
  { id: 'both', label: 'Together' },
];

const PERSON_LABEL: Record<GalleryPerson, string> = { nath: 'Nath', lee: 'Lee', both: 'NathLee' };

function personAccent(person: GalleryPerson): string {
  return person === 'lee' ? 'text-nath-pink' : 'text-nath-mint';
}

interface PhotoGalleryProps {
  /** Gallery image ids to include, in display order. */
  ids: string[];
  layout?: 'grid' | 'strip';
  withFilters?: boolean;
  className?: string;
}

export function PhotoGallery({
  ids,
  layout = 'grid',
  withFilters = false,
  className = '',
}: PhotoGalleryProps) {
  const pool = ids
    .map((id) => GALLERY_IMAGES.find((image) => image.id === id))
    .filter((image): image is GalleryImage => Boolean(image));

  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const layoutId = useId();
  const reduceMotion = useReducedMotion();

  const images = pool.filter((image) => filter === 'all' || image.person === filter);

  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  const openLightbox = (image: GalleryImage) => {
    const index = images.findIndex((item) => item.id === image.id);
    if (index < 0) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    setLightboxIndex(index);
  };

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const step = (direction: 1 | -1) => {
    setLightboxIndex((current) => {
      if (current === null || images.length === 0) return current;
      return (current + direction + images.length) % images.length;
    });
  };

  /* Keyboard navigation, body scroll lock and focus handling for the lightbox. */

  useEffect(() => {
    if (lightboxIndex !== null) {
      wasOpenRef.current = true;
      const timer = window.setTimeout(() => closeRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      lastFocusedRef.current?.focus?.();
    }
  }, [lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const count = images.length;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        setLightboxIndex((current) => {
          if (current === null || count === 0) return current;
          return (current + direction + count) % count;
        });
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, images.length, closeLightbox]);

  const activeImage = lightboxIndex !== null ? images[lightboxIndex] : null;
  const touchStartX = useRef<number | null>(null);

  const onTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 48) return;
    step(delta < 0 ? 1 : -1);
  };

  return (
    <div className={className}>
      {withFilters && (
        <div
          role="tablist"
          aria-label="Filter photos by person"
          className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-[1.5rem] border border-white/12 bg-white/[0.03] p-1"
        >
          {FILTER_LABELS.map((tab) => {
            const active = filter === tab.id;
            const count =
              tab.id === 'all' ? pool.length : pool.filter((image) => image.person === tab.id).length;
            const pill =
              tab.id === 'nath'
                ? 'bg-nath-mint'
                : tab.id === 'lee'
                  ? 'bg-nath-pink'
                  : tab.id === 'both'
                    ? 'bg-[linear-gradient(90deg,#A5F3C4_0%,#F4A7D7_100%)]'
                    : 'bg-white';
            const activeText =
              tab.id === 'nath'
                ? 'text-[#04170F]'
                : tab.id === 'lee'
                  ? 'text-[#1D0712]'
                  : tab.id === 'both'
                    ? 'text-[#140610]'
                    : 'text-[#0A0A0A]';
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilter(tab.id);
                  setLightboxIndex(null);
                }}
                className={`relative inline-flex items-center rounded-full px-4 py-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 cursor-pointer ${
                  active ? activeText : 'text-white/60 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`gallery-filter-${layoutId}`}
                    transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
                    className={`absolute inset-0 rounded-full ${pill}`}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span
                  className={`relative z-10 ml-1.5 text-[9px] tabular-nums ${active ? 'opacity-70' : 'opacity-45'}`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {layout === 'grid' ? (
        <motion.div
          key={filter}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: EDITORIAL_EASE }}
          className="mt-6 columns-2 gap-4 sm:gap-5 lg:columns-3 [&>*]:[column-fill:balance]"
        >
          {images.map((image, index) => (
            <GalleryTile
              key={image.id}
              image={image}
              index={index}
              onOpen={() => openLightbox(image)}
            />
          ))}
        </motion.div>
      ) : (
        <PhotoStrip images={images} onOpen={openLightbox} reduceMotion={Boolean(reduceMotion)} />
      )}

      <AnimatePresence>
        {activeImage && (
          <motion.div
            key="lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`Photo viewer: ${activeImage.alt}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="fixed inset-0 z-[95] flex flex-col bg-[#050505]/97 backdrop-blur-xl"
            onClick={closeLightbox}
          >
            <div className="relative z-10 flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`font-label text-[10px] font-semibold uppercase tracking-[0.2em] ${personAccent(
                    activeImage.person
                  )}`}
                >
                  {PERSON_LABEL[activeImage.person]}
                </span>
                <span className="hidden h-3 w-px bg-white/20 sm:block" />
                <span className="truncate font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45 sm:block">
                  NathLee Photo Archive
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-label text-[10px] font-semibold tabular-nums tracking-[0.14em] text-white/45">
                  {String((lightboxIndex ?? 0) + 1).padStart(2, '0')} /{' '}
                  {String(images.length).padStart(2, '0')}
                </span>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    closeLightbox();
                  }}
                  aria-label="Close photo viewer"
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white transition-colors hover:border-white/35 hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-3 pb-3 sm:px-16"
              onClick={(event) => event.stopPropagation()}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous photo"
                  className="absolute left-2 z-20 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur transition-colors hover:border-white/40 hover:bg-white/10 cursor-pointer sm:left-5"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <motion.figure
                key={activeImage.id}
                initial={reduceMotion ? false : { opacity: 0, scale: 0.985, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
                className="flex max-h-full min-h-0 w-full max-w-5xl flex-col items-center"
              >
                <div className="relative flex min-h-0 w-full items-center justify-center">
                  <Image
                    src={activeImage.src}
                    alt={activeImage.alt}
                    width={activeImage.width}
                    height={activeImage.height}
                    sizes="(max-width: 1024px) 94vw, 80vw"
                    className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] sm:max-h-[74vh]"
                  />
                </div>
                <figcaption className="mt-4 max-w-2xl text-center">
                  <p className="font-editorial text-lg italic leading-snug text-white/85 sm:text-xl">
                    {activeImage.caption}
                  </p>
                  <p className="mt-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">
                    NathLee Creative Universe · Photo Archive
                  </p>
                </figcaption>
              </motion.figure>

              {images.length > 1 && (
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next photo"
                  className="absolute right-2 z-20 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur transition-colors hover:border-white/40 hover:bg-white/10 cursor-pointer sm:right-5"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            <p className="relative z-10 pb-4 text-center font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/30">
              Use arrow keys to browse · Esc to close
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GalleryTile({
  image,
  index,
  onOpen,
}: {
  image: GalleryImage;
  index: number;
  onOpen: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <motion.figure
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.04, 0.24), ease: EDITORIAL_EASE }}
      className="mb-4 break-inside-avoid sm:mb-5"
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open photo viewer: ${image.alt}`}
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-[1.15rem] border border-white/10 bg-[#0B0B0D] text-left"
      >
        <span
          className="relative block w-full"
          style={{ aspectRatio: `${image.width} / ${image.height}` }}
        >
          {!loaded && (
            <span
              aria-hidden="true"
              className="skeleton-shimmer absolute inset-0 bg-white/[0.06]"
            />
          )}
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes="(max-width: 640px) 46vw, (max-width: 1024px) 44vw, 30vw"
            onLoad={() => setLoaded(true)}
            className={`object-contain transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.02] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <span className="pointer-events-none absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/40 text-white opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100">
            <Expand className="h-3.5 w-3.5" />
          </span>
        </span>
      </button>
    </motion.figure>
  );
}

function PhotoStrip({
  images,
  onOpen,
  reduceMotion,
}: {
  images: GalleryImage[];
  onOpen: (image: GalleryImage) => void;
  reduceMotion: boolean;
}) {
  const stripRef = useRef<HTMLDivElement>(null);

  const scrollByCards = (direction: 1 | -1) => {
    const node = stripRef.current;
    if (!node) return;
    node.scrollBy({
      left: direction * node.clientWidth * 0.8,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="relative">
      <div
        ref={stripRef}
        className="no-scrollbar mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:gap-5"
      >
        {images.map((image, index) => (
          <StripCard key={image.id} image={image} index={index} onOpen={() => onOpen(image)} />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-4">
        <span className="font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">
          Swipe or scroll the filmstrip
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByCards(-1)}
            aria-label="Scroll photos left"
            className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-white/35 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCards(1)}
            aria-label="Scroll photos right"
            className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-white/35 hover:text-white cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function StripCard({
  image,
  index,
  onOpen,
}: {
  image: GalleryImage;
  index: number;
  onOpen: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      aria-label={`Open photo viewer: ${image.alt}`}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.05, 0.2), ease: EDITORIAL_EASE }}
      style={{ aspectRatio: `${image.width} / ${image.height}` }}
      className="group relative h-[240px] w-auto max-w-[86vw] shrink-0 snap-start self-start cursor-zoom-in overflow-hidden rounded-[1.25rem] border border-white/10 bg-[#0B0B0D] text-left sm:h-[340px] lg:h-[400px]"
    >
      {!loaded && <span aria-hidden="true" className="skeleton-shimmer absolute inset-0 bg-white/[0.06]" />}
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes="(max-width: 640px) 86vw, (max-width: 1024px) 60vw, 40vw"
        onLoad={() => setLoaded(true)}
        className={`object-contain transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.02] ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <span className="pointer-events-none absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/40 text-white opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100">
        <Expand className="h-3.5 w-3.5" />
      </span>
    </motion.button>
  );
}
