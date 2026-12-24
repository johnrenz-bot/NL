import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Compass } from 'lucide-react';
import { BrandLogo } from '@/components/BrandMark';
import { ParallaxImage } from '@/components/nathlee/ParallaxImage';
import { galleryImage, type GalleryImage } from '@/lib/nathlee';

export function TwoWorlds() {
  return (
    <section className="relative overflow-hidden border-b border-light-outline-variant bg-light-surface-sage text-light-on-surface dark:border-white/10 dark:bg-[#080808] dark:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-35 dark:opacity-[0.12]"
      />

      <div className="relative grid grid-cols-1 lg:grid-cols-2">
        <WorldSide
          kicker="01 · Nath"
          location="Cebu City"
          title="Hip-Hop"
          copy="Dance floors, streetwear runways, and Cebuano grit. The hustle is the aesthetic."
          imageId="nathan-b3"
          tone="mint"
          href="/nathlee/nath"
          cta="Visit Nathan's page"
        />

        <div className="relative z-10 flex items-center justify-center border-t border-light-outline-variant bg-light-surface py-5 dark:border-white/10 dark:bg-[#080808] lg:hidden">
          <span className="grid h-14 w-14 place-items-center rounded-full border border-light-outline bg-light-surface-container dark:border-white/15 dark:bg-[#0A0A0A]">
            <BrandLogo variant="icon" sizes="80px" className="h-8 w-auto" />
          </span>
        </div>

        <WorldSide
          kicker="02 · Lee"
          location="Las Piñas City"
          title="K-Pop"
          copy="Pageant poise, survival-show discipline, and a stage presence built for the spotlight."
          imageId="gehlee-b3"
          tone="pink"
          href="/nathlee/lee"
          cta="Visit Gehlee's page"
          className="lg:border-l lg:border-light-outline-variant dark:lg:border-white/10"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 flex-col items-center lg:flex"
        >
          <span className="nl-split-line absolute bottom-full mb-5 h-20 w-px" />
          <span className="relative grid h-20 w-20 place-items-center rounded-full border border-light-outline bg-light-surface shadow-[0_14px_40px_-16px_rgba(0,0,0,0.25)] dark:border-white/15 dark:bg-[#0A0A0A] dark:shadow-[0_0_60px_rgba(255,255,255,0.08)]">
            <span className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/15 via-transparent to-accent/15 dark:from-nath-mint/20 dark:to-nath-pink/20" />
            <BrandLogo variant="icon" sizes="120px" className="relative h-12 w-auto" />
          </span>
          <span className="nl-split-line absolute top-full mt-5 h-20 w-px" />
        </div>
      </div>

      <div className="relative border-t border-light-outline-variant px-6 py-12 text-center dark:border-white/10 sm:px-10 sm:py-14">
        <div className="mx-auto max-w-2xl">
          <span className="font-label text-[9px] font-semibold uppercase tracking-[0.28em] text-light-on-surface-variant dark:text-white/45">
            Two worlds · one community
          </span>
          <p className="mt-4 font-editorial text-2xl italic leading-snug text-light-on-surface dark:text-white/85 sm:text-3xl">
            Different styles. Different journeys. Two creative worlds brought together through
            music, culture, and fan creativity.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/discover"
              className="nathlee-btn-primary h-10 px-5 text-[10px]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Browse Discover Archive</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function WorldSide({
  kicker,
  location,
  title,
  copy,
  imageId,
  tone,
  href,
  cta,
  className = '',
}: {
  kicker: string;
  location: string;
  title: string;
  copy: string;
  imageId: string;
  tone: 'mint' | 'pink';
  href: string;
  cta: string;
  className?: string;
}) {
  const image: GalleryImage = galleryImage(imageId);
  const isMint = tone === 'mint';
  const accentText = isMint
    ? 'text-[#2F6B45] dark:text-nath-mint'
    : 'text-[#BE185D] dark:text-nath-pink';
  const glow = isMint
    ? 'bg-primary/10 dark:bg-nath-mint/15'
    : 'bg-accent/10 dark:bg-nath-pink/15';
  const border = isMint
    ? 'border-light-outline-variant dark:border-nath-mint/20'
    : 'border-light-outline-variant dark:border-nath-pink/20';
  const initial = isMint ? 'N' : 'L';
  const linkHover = isMint
    ? 'hover:border-primary dark:hover:border-nath-mint'
    : 'hover:border-accent dark:hover:border-nath-pink';

  return (
    <div
      className={`relative overflow-hidden px-6 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20 ${className}`}
    >
      <div
        aria-hidden="true"
        className={`absolute -top-10 h-96 w-96 rounded-full blur-[110px] ${glow} ${
          isMint ? '-left-24' : '-right-24'
        }`}
      />
      <span
        aria-hidden="true"
        className={`absolute right-2 top-2 select-none font-display text-[9rem] font-extrabold leading-none text-black/[0.03] dark:text-white/[0.03] sm:text-[13rem] ${
          isMint ? '' : 'left-2 right-auto'
        }`}
      >
        {initial}
      </span>

      <div className="relative flex h-full flex-col gap-7">
        <div className="flex items-center justify-between gap-4">
          <span className={`font-label text-[10px] font-semibold uppercase tracking-[0.24em] ${accentText}`}>
            {kicker}
          </span>
          <span className="font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-light-on-surface-variant dark:text-white/40">
            {location}
          </span>
        </div>

        <div className={`relative aspect-[16/10] overflow-hidden rounded-2xl border bg-[#0B0C10] ${border}`}>
          <ParallaxImage
            src={image.src}
            alt={image.alt}
            sizes="(max-width: 1024px) 100vw, 50vw"
            objectPosition="center 28%"
            className="object-cover transition-transform duration-500 hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        </div>

        <div>
          <h2 className="font-display text-[clamp(3rem,6.5vw,5rem)] font-extrabold uppercase leading-[0.84] tracking-[-0.02em]">
            {title}
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-light-on-surface-variant dark:text-white/65">
            {copy}
          </p>
          <Link
            href={href}
            className={`mt-5 inline-flex items-center gap-2 border-b pb-1 font-label text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${accentText} ${
              isMint
                ? 'border-primary/40 dark:border-nath-mint/40'
                : 'border-accent/40 dark:border-nath-pink/40'
            } ${linkHover}`}
          >
            {cta}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
