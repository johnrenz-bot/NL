import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { BrandLogo } from '@/components/BrandMark';
import { SectionReveal } from '@/components/EditorialMotion';
import { SectionHeader } from '@/components/ui/PageHero';
import { PhotoGallery } from '@/components/nathlee/PhotoGallery';
import { ReferencesSection } from '@/components/nathlee/ReferencesSection';
import { galleryImage, type ProfileData } from '@/lib/nathlee';
import { NathLeeNameText } from '@/components/NathLeeNameText';

export function ProfilePage({ profile }: { profile: ProfileData }) {
  const isNath = profile.id === 'nath';
  const hero = galleryImage(profile.heroImageId);
  const otherHero = galleryImage(isNath ? 'gehlee-hero' : 'nathan-hero');

  const profileNumber = isNath ? '01' : '02';
  const accentText = isNath ? 'text-nath-mint' : 'text-nath-pink';
  const accentInk = isNath
    ? 'text-[#2F6B45] dark:text-nath-mint'
    : 'text-[#BE185D] dark:text-nath-pink';
  const accentGlow = isNath
    ? 'bg-primary/10 dark:bg-nath-mint/14'
    : 'bg-accent/10 dark:bg-nath-pink/14';
  const otherAccentInk = isNath
    ? 'text-[#BE185D] dark:text-nath-pink'
    : 'text-[#2F6B45] dark:text-nath-mint';

  return (
    <article className="nl-page bg-light-background text-light-on-surface dark:bg-[#080808] dark:text-white">
      {/* ============ IMAGE HERO ============ */}
      <header className="relative isolate overflow-hidden bg-[#080808] text-white">
        <div aria-hidden="true" className="absolute inset-0">
          <Image
            src={hero.src}
            alt=""
            fill
            priority
            sizes="100vw"
            style={{ objectPosition: profile.heroPosition }}
            className="object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080808] via-[#080808]/80 to-[#080808]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-[#080808]/70" />
          <div
            className={`absolute -bottom-32 h-96 w-96 rounded-full blur-[120px] ${
              isNath ? 'bg-nath-mint/15 left-0' : 'bg-nath-pink/15 right-0'
            }`}
          />
          <BrandLogo
            variant="icon"
            sizes="480px"
            className={`pointer-events-none absolute bottom-24 hidden h-auto w-[420px] opacity-[0.08] lg:block ${
              isNath ? 'right-4' : 'left-4'
            }`}
          />
        </div>

        <div className="relative nathlee-shell flex min-h-[86svh] flex-col justify-between gap-12 pb-8 pt-8">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/nathlee"
              className="inline-flex items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/55 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              The Meet Series
            </Link>
            <BrandLogo
              variant="wordmark"
              priority
              sizes="(max-width: 640px) 120px, 160px"
              className="h-auto w-[120px] sm:w-[160px]"
            />
          </div>

          <div className="relative max-w-3xl">
            <span
              className={`font-label text-[10px] font-semibold uppercase tracking-[0.24em] ${accentText}`}
            >
              Profile {profileNumber} / 02 · {profile.city}
            </span>

            <h1 className="mt-4 font-display text-[clamp(5rem,20vw,13rem)] font-extrabold uppercase leading-[0.78] tracking-[-0.04em] text-white">
              <NathLeeNameText>{profile.mononym}</NathLeeNameText>
              <span className={accentText}>.</span>
            </h1>

            <p className="mt-4 font-display text-2xl font-bold uppercase tracking-wide text-white/90 sm:text-3xl">
              <NathLeeNameText>{profile.name}</NathLeeNameText>
            </p>

            <p className={`mt-1 font-editorial text-xl italic sm:text-2xl ${accentText}`}>
              {profile.alias}
            </p>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/65 sm:text-base">
              {profile.lead}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {profile.disciplines.map((discipline) => (
                <span
                  key={discipline}
                  className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-white/60"
                >
                  {discipline}
                </span>
              ))}
            </div>
          </div>

          <div className="relative flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
            <span className="font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
              Scroll for the story
            </span>
            <Link
              href={profile.otherRoute}
              className="group inline-flex items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-white/60 transition-colors hover:text-white"
            >
              Next profile · {profile.otherName}
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </header>

      {/* ============ FACTS TICKER ============ */}
      <div className="border-b border-light-outline-variant bg-light-surface-container text-light-on-surface dark:border-white/10 dark:bg-[#0B0C0F] dark:text-white">
        <div className="nathlee-shell no-scrollbar flex gap-8 overflow-x-auto py-4">
          {profile.facts.map((fact) => (
            <div key={fact.label} className="flex shrink-0 items-baseline gap-2.5">
              <span
                className={`font-label text-[9px] font-semibold uppercase tracking-[0.18em] ${accentInk}`}
              >
                {fact.label}
              </span>
              <span className="font-title text-sm font-semibold text-light-on-surface/85 dark:text-white/85">
                {fact.value}
              </span>
              <span
                aria-hidden="true"
                className="h-1 w-1 rounded-full bg-light-on-surface-variant/30 dark:bg-white/20"
              />
            </div>
          ))}
        </div>
      </div>

      {/* ============ THE STORY ============ */}
      <section className="border-b border-light-outline-variant py-16 dark:border-white/10 sm:py-24">
        <div className="nathlee-shell">
          <SectionHeader
            index="02"
            eyebrow={isNath ? 'The Nath Files' : 'The Lee Files'}
            title={
              <>
                The story{' '}
                <span className={`nathlee-editorial font-semibold normal-case ${accentInk}`}>
                  so far.
                </span>
              </>
            }
            description={
              isNath
                ? 'From Cebu sidewalks to a national stage—five chapters of hustle, style, and screen time.'
                : 'From Las Piñas runways to a K-pop debut and a solo homecoming—six chapters of stagecraft and reinvention.'
            }
          />

          <div className="mt-12 flex flex-col gap-16 sm:mt-16 sm:gap-24">
            {profile.blocks.map((block, blockIndex) => {
              const image = block.imageId ? galleryImage(block.imageId) : null;
              const flip = isNath ? blockIndex % 2 === 1 : blockIndex % 2 === 0;
              return (
                <SectionReveal key={block.index}>
                  <article className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
                    <div className={`lg:col-span-5 ${flip ? 'lg:order-2' : ''}`}>
                      {image ? (
                        <figure className="relative">
                          <div className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container dark:border-white/10 dark:bg-surface-container-low">
                            <Image
                              src={image.src}
                              alt={image.alt}
                              fill
                              sizes="(max-width: 1024px) 100vw, 42vw"
                              style={{ objectPosition: block.imagePosition }}
                              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                            <figcaption className="absolute inset-x-4 bottom-4 font-editorial text-lg italic text-white/90">
                              {image.caption}
                            </figcaption>
                          </div>
                          <span
                            aria-hidden="true"
                            className={`absolute -top-6 font-display text-7xl font-extrabold leading-none sm:text-8xl ${
                              flip ? 'right-3' : 'left-3'
                            } ${isNath ? 'text-primary/20 dark:text-nath-mint/25' : 'text-accent/25 dark:text-nath-pink/25'}`}
                          >
                            {block.index}
                          </span>
                        </figure>
                      ) : (
                        <div className="relative flex min-h-[16rem] flex-col justify-between overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container p-6 dark:border-white/10 dark:bg-white/[0.03] lg:min-h-[22rem]">
                          <span
                            aria-hidden="true"
                            className={`font-display text-[6.5rem] font-extrabold leading-none ${
                              isNath ? 'text-primary/25 dark:text-nath-mint/35' : 'text-accent/25 dark:text-nath-pink/35'
                            }`}
                          >
                            {block.index}
                          </span>
                          <p className="font-editorial text-2xl italic text-light-on-surface dark:text-white">
                            {block.eyebrow}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-7">
                      <span
                        className={`font-label text-[10px] font-semibold uppercase tracking-[0.22em] ${accentInk}`}
                      >
                        {block.index} · {block.eyebrow}
                      </span>
                      <h3 className="mt-3 font-display text-3xl font-bold uppercase leading-[0.95] text-light-on-surface dark:text-white sm:text-4xl">
                        {block.title}
                      </h3>
                      <div className="mt-4 flex flex-col gap-3.5">
                        {block.paragraphs.map((paragraph, paragraphIndex) => (
                          <p
                            key={paragraphIndex}
                            className="text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant sm:text-[15px]"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </div>
                  </article>
                </SectionReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ QUOTE ============ */}
      <section className="relative overflow-hidden border-b border-light-outline-variant bg-light-surface-sage py-16 text-light-on-surface dark:border-white/10 dark:bg-[#0B0C0F] dark:text-white sm:py-24">
        <div
          aria-hidden="true"
          className="absolute inset-0 nathlee-grid-lines opacity-30 dark:opacity-[0.1]"
        />
        <div
          aria-hidden="true"
          className={`absolute top-0 h-72 w-72 rounded-full blur-[120px] ${accentGlow} ${
            isNath ? 'left-1/4 -translate-x-1/2' : 'right-1/4 translate-x-1/2'
          }`}
        />
        <div className="relative nathlee-shell max-w-4xl">
          <span className={`font-label text-[10px] font-semibold uppercase tracking-[0.24em] ${accentInk}`}>
            In their words
          </span>
          <blockquote className="mt-5 font-editorial text-2xl italic leading-snug text-light-on-surface dark:text-white/90 sm:text-4xl lg:text-[2.75rem]">
            &ldquo;{profile.quote.text}&rdquo;
          </blockquote>
          {profile.quote.translation && (
            <p className="mt-5 border-l-2 border-light-outline pl-4 text-sm italic leading-relaxed text-light-on-surface-variant dark:border-white/15 dark:text-white/50">
              {profile.quote.translation}
            </p>
          )}
          <cite className="mt-6 block font-label text-[9px] font-semibold uppercase not-italic tracking-[0.2em] text-light-on-surface-variant dark:text-white/45">
            — {profile.quote.attribution}
          </cite>
        </div>
      </section>

      {/* ============ PHOTO ARCHIVE & ALBUM ============ */}
      <section
        id="profile-archive"
        className="relative overflow-hidden bg-[#080808] py-16 text-white sm:py-20"
      >
        <div className="nathlee-shell">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className={`font-label text-[10px] font-semibold uppercase tracking-[0.22em] ${accentText}`}>
                03 · Photo Archive
              </span>
              <h2 className="mt-2 font-display text-4xl font-bold uppercase leading-none sm:text-5xl">
                <NathLeeNameText>{profile.name}</NathLeeNameText>{' '}
                <span className={`font-editorial font-semibold italic normal-case ${accentText}`}>
                  in frames
                </span>
              </h2>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-white/55">
              Swipe the strip or open any frame for the full-screen viewer. Arrow keys and Esc work
              inside the viewer.
            </p>
          </div>
          <PhotoGallery ids={profile.galleryIds} layout="strip" className="mt-8" />

          <div className="mt-14 border-t border-white/10 pt-10">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span
                  className={`font-label text-[10px] font-semibold uppercase tracking-[0.22em] ${accentText}`}
                >
                  {profile.mononym} · Album Collection
                </span>
                <h3 className="mt-2 font-display text-3xl font-bold uppercase leading-none text-white sm:text-4xl">
                  The album files
                </h3>
                <p className="mt-3 max-w-md text-xs leading-relaxed text-white/55">
                  {profile.albumIds.length} album frames in the local archive—open any photo for
                  previous and next navigation.
                </p>
              </div>
              <Link
                href="/discover"
                className="inline-flex items-center gap-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-nath-mint underline-offset-4 hover:underline"
              >
                <span>Explore Discover Gallery</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <PhotoGallery ids={profile.albumIds} className="mt-6" />
          </div>
        </div>
      </section>

      <ReferencesSection people={[profile.id]} index="04" />

      {/* ============ NEXT PROFILE & NAVIGATION ============ */}
      <section className="nathlee-shell py-12 sm:py-16">
        <Link
          href={profile.otherRoute}
          className="group grid items-center gap-6 overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container p-5 transition-[border-color,box-shadow] duration-200 hover:border-primary/45 hover:shadow-lg dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-primary/45 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:p-6"
        >
          <div className="relative aspect-[4/5] w-24 overflow-hidden rounded-xl bg-[#0B0C10] sm:w-[120px]">
            <Image
              src={otherHero.src}
              alt={otherHero.alt}
              fill
              sizes="120px"
              className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
            />
          </div>

          <div className="min-w-0">
            <span
              className={`font-label text-[10px] font-semibold uppercase tracking-[0.2em] ${otherAccentInk}`}
            >
              Next Profile
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold uppercase leading-none text-light-on-surface dark:text-white sm:text-4xl">
              <NathLeeNameText>{profile.otherName}</NathLeeNameText>
            </h2>
            <p className="mt-2 max-w-md text-sm text-light-on-surface-variant dark:text-on-surface-variant">
              Continue exploring the NathLee Creative Universe on {profile.otherName}&apos;s
              profile page.
            </p>
          </div>

          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-light-outline bg-light-surface text-light-on-surface transition-transform duration-200 group-hover:translate-x-1 dark:border-white/15 dark:bg-white/[0.06] dark:text-white">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-light-outline-variant pt-6 dark:border-white/10">
          <Link href="/nathlee" className="nathlee-arrow-link">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Nath &amp; Lee</span>
          </Link>
          <Link href="/discover" className="nathlee-arrow-link">
            <span>Browse Discover Gallery</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </article>
  );
}
