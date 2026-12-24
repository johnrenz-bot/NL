import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PhotoGallery } from '@/components/nathlee/PhotoGallery';
import { MeetTheTwo } from '@/components/nathlee/MeetTheTwo';
import { NathLeeHero, NathLeeMarquee } from '@/components/nathlee/NathLeeHero';
import { ReferencesSection } from '@/components/nathlee/ReferencesSection';
import { TwoWorlds } from '@/components/nathlee/TwoWorlds';
import { GALLERY_IMAGES, galleryImage } from '@/lib/nathlee';
import { NathLeeNameText } from '@/components/NathLeeNameText';

export const metadata: Metadata = {
  title: 'Meet Nath & Lee | NathLee Creative Universe',
  description:
    'Two worlds, two identities, one creative universe. Meet Nathan Garcia of Cebu and Gehlee Dangca of Las Piñas - the two artists behind NathLee.',
  openGraph: {
    title: 'Meet Nath & Lee | NathLee Creative Universe',
    description:
      'Two worlds, two identities, one creative universe. Nathan Garcia and Gehlee Dangca, side by side.',
    type: 'website',
    images: [
      {
        url: '/images/NathLee/nathleehero.png',
        width: 735,
        height: 532,
        alt: 'Nathan Garcia and Gehlee Dangca backstage',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Meet Nath & Lee | NathLee Creative Universe',
    description:
      'Two worlds, two identities, one creative universe. Nathan Garcia and Gehlee Dangca, side by side.',
    images: ['/images/NathLee/nathleehero.png'],
  },
};

export default function NathLeePage() {
  return (
    <div className="nl-page">
      <NathLeeHero />
      <NathLeeMarquee />
      <PortraitTriptychSection />
      <MeetTheTwo />
      <TwoWorlds />
      <TogetherSection />
      <GallerySection />
      <ReferencesSection index="07" />
    </div>
  );
}

function PortraitTriptychSection() {
  const nathan = galleryImage('nathan-hero');
  const gehlee = galleryImage('gehlee-hero');
  const together = galleryImage('together-hero');

  return (
    <section className="border-b border-light-outline-variant bg-light-background py-14 dark:border-outline-variant dark:bg-[#080808] sm:py-16">
      <div className="nathlee-shell">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="font-label text-[10px] font-semibold uppercase tracking-[0.22em] text-light-on-surface-variant dark:text-white/50">
              01 · The Two Profiles
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase leading-none text-light-on-surface dark:text-white sm:text-4xl">
              Nath, <span className="font-editorial font-semibold italic normal-case text-light-on-surface-variant dark:text-white/55">&amp;</span> Lee
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-light-on-surface-variant dark:text-white/55">
            Two artists, one frame — explore each profile and the story in between.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-12 lg:items-end">
          <PortraitCard
            image={nathan}
            person="nath"
            href="/nathlee/nath"
            className="order-2 lg:order-1 lg:col-span-4"
            objectPosition="center 18%"
          />

          <figure className="order-1 col-span-2 lg:order-2 lg:col-span-4 lg:-translate-y-3">
            <div className="group relative overflow-hidden rounded-2xl border border-light-outline-variant bg-[#0B0C10] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.35)] dark:border-white/15 dark:shadow-[0_28px_70px_-28px_rgba(0,0,0,0.85)]">
              <div className="relative aspect-[16/10] w-full lg:aspect-[4/5]">
                <Image
                  src={together.src}
                  alt={together.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 34vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
              </div>
              <figcaption className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 text-white">
                <div>
                  <span className="block font-label text-[9px] font-semibold uppercase tracking-[0.22em] text-white/75">
                    Together · In Frame
                  </span>
                  <span className="mt-1 block font-editorial text-xl italic leading-none">
                    <NathLeeNameText>NathLee Universe</NathLeeNameText>
                  </span>
                </div>
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              </figcaption>
            </div>
          </figure>

          <PortraitCard
            image={gehlee}
            person="lee"
            href="/nathlee/lee"
            className="order-3 lg:col-span-4"
            objectPosition="center 30%"
          />
        </div>
      </div>
    </section>
  );
}

function PortraitCard({
  image,
  person,
  href,
  className = '',
  objectPosition,
}: {
  image: ReturnType<typeof galleryImage>;
  person: 'nath' | 'lee';
  href: string;
  className?: string;
  objectPosition?: string;
}) {
  const isNath = person === 'nath';
  return (
    <figure className={className}>
      <Link
        href={href}
        className={`group relative block overflow-hidden rounded-2xl border bg-[#0B0C10] transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
          isNath
            ? 'border-light-outline-variant hover:border-primary/50 dark:border-nath-mint/25 dark:hover:border-nath-mint/60'
            : 'border-light-outline-variant hover:border-accent/50 dark:border-nath-pink/25 dark:hover:border-nath-pink/60'
        }`}
      >
        <div className="relative aspect-[4/5] w-full sm:aspect-[3/4] lg:aspect-[4/5]">
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes="(max-width: 1024px) 46vw, 30vw"
            style={{ objectPosition }}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
        </div>
        <figcaption className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white sm:inset-x-4 sm:bottom-4">
          <span>
            <span
              className={`block font-label text-[9px] font-semibold uppercase tracking-[0.22em] ${
                isNath ? 'text-nath-mint' : 'text-nath-pink'
              }`}
            >
              {isNath ? 'Cebu' : 'Las Piñas'}
            </span>
            <span className="mt-1 block font-display text-xl font-bold uppercase leading-none sm:text-2xl">
              {isNath ? 'Nath' : 'Lee'}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 font-label text-[8px] font-semibold uppercase tracking-[0.18em] text-white/70">
            <span>{isNath ? 'Hip-hop' : 'K-pop'}</span>
            <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </figcaption>
      </Link>
    </figure>
  );
}

function TogetherSection() {
  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-[#0A0A0A] py-16 text-white sm:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-[0.1]" />
      <div className="relative nathlee-shell">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="font-label text-[10px] font-semibold uppercase tracking-[0.22em] text-nath-mint">
              04 · Together
            </span>
            <h2 className="mt-2 font-display text-4xl font-bold uppercase leading-none sm:text-5xl">
              <NathLeeNameText>Nath &amp; Lee</NathLeeNameText>,{' '}
              <span className="font-editorial font-semibold italic normal-case text-nath-mint">
                in frame
              </span>
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/60">
              <NathLeeNameText>Candid frames of Nathan and Gehlee together—from backstage moments to the Bahay ni Kuya hallway.</NathLeeNameText>
            </p>
          </div>
          <span className="font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/40">
            Five together frames
          </span>
        </div>
        <PhotoGallery
          ids={['together-hero', 'together-b1', 'together-b2', 'together-b3', 'together-b4']}
          layout="strip"
          className="mt-8"
        />
      </div>
    </section>
  );
}

function GallerySection() {
  return (
    <section className="relative overflow-hidden bg-[#080808] py-16 text-white sm:py-20 lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-[0.1]" />
      <div className="relative nathlee-shell">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="font-label text-[10px] font-semibold uppercase tracking-[0.22em] text-nath-pink">
              05 · Photo Archive
            </span>
            <h2 className="mt-2 font-display text-4xl font-bold uppercase leading-none sm:text-5xl">
              The{' '}
              <span className="font-editorial font-semibold italic normal-case text-nath-pink">
                contact sheet
              </span>
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/60">
              {GALLERY_IMAGES.length} frames from the local archive—filter by artist, then open
              any photo for the full-screen viewer.
            </p>
          </div>
          <Link
            href="/discover"
            className="inline-flex items-center gap-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-nath-mint underline-offset-4 hover:underline"
          >
            <span>Explore full Discover archive</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <PhotoGallery ids={GALLERY_IMAGES.map((image) => image.id)} withFilters className="mt-8" />
      </div>
    </section>
  );
}
