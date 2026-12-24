'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { NathLeeNameText } from '@/components/NathLeeNameText';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Camera,
  Coffee,
  Disc,
  Film,
  Layers,
  Palette,
  PlusCircle,
  UserPlus,
} from 'lucide-react';
import { ARCHIVE_DISCIPLINES } from '@/lib/data';
import { contentTypeOf } from '@/lib/fanContent';
import { CAFE_ASSETS } from '@/lib/cafe/data';
import { useUniverse } from '@/components/UniverseContext';
import { useI18n } from '@/components/I18nContext';
import { ArtworkFrame } from '@/components/ArtworkFrame';
import {
  EditorialEmptyState,
  SectionMarquee,
  SectionReveal,
  Stagger,
  StaggerItem,
} from '@/components/EditorialMotion';
import { SectionHeader } from '@/components/ui/PageHero';
import { Ribbon, SparkField } from '@/components/NathLeeDecor';
import { DiscoverPostPreview } from '@/components/discover/DiscoverPostPreview';
import { CommunitySpotlight } from '@/components/home/CommunitySpotlight';
import { HomeCreatorCard } from '@/components/home/HomeCreatorCard';
import { HomeExhibitionCard } from '@/components/home/HomeExhibitionCard';
import {
  buildDiscoverFeedFrom,
  selectExhibitionPosts,
  type DiscoverPost,
} from '@/lib/discoverPosts';
import { buildCreatorDirectory, selectFeaturedCreators } from '@/lib/creatorDirectory';

const DISCIPLINE_ICONS = {
  book: BookOpen,
  film: Film,
  palette: Palette,
  layers: Layers,
  camera: Camera,
  disc: Disc,
};

const DISCIPLINE_IMAGES: Record<string, string> = {
  'Video Reels': '/images/Nathan/nathanstyle.jpg',
  'Video AUs': '/images/UniverseCover/AUS(@syloreah).png',
  'Fan Videos': '/images/NathLee/nathleeb4.png',
  'Motion Edits': '/images/Gehlee/Gehleeb3.jpg',
  'Fan Art': '/images/Gehlee/Gehleeb2.jpg',
  Posters: '/images/NathLee/nathleeb2.png',
};

const MEMORY_LANE_MOMENTS = [
  {
    era: 'Chapter 01',
    title: 'After-Hours Rooftop Cuts',
    caption: 'Late-night FMV tributes, beat-synced edits, and comeback visualizers.',
    image: '/images/Gehlee/Gehleeb3.jpg',
    href: '/discover?category=videos',
  },
  {
    era: 'Chapter 02',
    title: 'Paper, Ink & Zine Culture',
    caption: 'Graphic posters, risograph layouts, and album booklet typography.',
    image: '/images/NathLee/nathleeb4.png',
    href: '/discover?category=poster',
  },
  {
    era: 'Chapter 03',
    title: 'Quiet Letters & Longform AUs',
    caption: 'Slow-burn narratives and serialized worlds preserved beyond social feeds.',
    image: '/images/Gehlee/Gehleeb1.jpg',
    href: '/discover?category=video-au',
  },
  {
    era: 'Chapter 04',
    title: 'Polaroid Diaries & Archives',
    caption: 'Photos, illustrations, and saved frames preserving every era and milestone.',
    image: '/images/NathLee/nathleehero.png',
    href: '/discover?category=images',
  },
];

const MEMORY_LANE_LAYOUT = ['lg:col-span-7', 'lg:col-span-5', 'lg:col-span-5', 'lg:col-span-7'];
const MEMORY_LANE_ASPECT = [
  'lg:aspect-[16/10]',
  'lg:aspect-[4/5]',
  'lg:aspect-[4/5]',
  'lg:aspect-[16/10]',
];

export function HomeView() {
  const { t } = useI18n();
  const {
    creations,
    creators,
    setActiveCreation,
    setClaimModalOpen,
    setSubmitModalOpen,
    joinedChallenge,
    setJoinedChallenge,
  } = useUniverse();

  const [activeDiscoverPost, setActiveDiscoverPost] = useState<DiscoverPost | null>(null);

  // The landing exhibition reads the exact Discover feed /discover renders:
  // static curated posts + fan art + live archive records, deduplicated.
  const discoverFeed = useMemo(() => buildDiscoverFeedFrom(creations), [creations]);
  const exhibitionPosts = useMemo(
    () => selectExhibitionPosts(discoverFeed, 7),
    [discoverFeed]
  );

  // The same directory /creators builds - registry records merged with the
  // existing curated credits. Nothing is re-declared on this page.
  const creatorDirectory = useMemo(
    () => buildCreatorDirectory(creators, creations),
    [creators, creations]
  );
  const featuredCreators = useMemo(
    () => selectFeaturedCreators(creatorDirectory, 6),
    [creatorDirectory]
  );

  const handleOpenDiscoverPost = (post: DiscoverPost) => {
    // The media modal handles every post it can show; anything without media
    // or a post id continues to its original source instead.
    if (post.thumbnailUrl || post.postId) {
      setActiveDiscoverPost(post);
      return;
    }
    if (typeof window !== 'undefined') {
      window.open(post.url, '_blank', 'noopener,noreferrer');
    }
  };

  const recentList = creations.slice(0, 4);
  const trendingList = [...creations]
    .sort((a, b) => b.viewsCount + b.savesCount * 3 - (a.viewsCount + a.savesCount * 3))
    .slice(0, 5);

  const getDisciplineCountLabel = (contentType: string) => {
    const count = creations.filter((w) => contentTypeOf(w) === contentType).length;
    return `${count} ${count === 1 ? t('common.entry') : t('common.entries')}`;
  };

  return (
    <div className="flex flex-col">
      <SectionMarquee
        items={[
          'Video Reels',
          'Video AUs',
          'Fan Videos',
          'Motion Edits',
          'Fan Art',
          'Posters',
          'Verified Creators',
        ]}
      />

      {/* ============ DP BLAST BANNER ============ */}
      <section className="border-b border-light-outline-variant dark:border-outline-variant">
        <div className="nathlee-shell py-4 sm:py-5">
          <div className="relative overflow-hidden rounded-[1.5rem] border border-white/10 bg-[#0A0A0A] px-4 py-5 shadow-[0_18px_45px_-28px_rgba(0,0,0,0.45)] sm:px-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- Animated campaign background */}
            <img
              src="/images/Dp-blast/nathlee_universe_2026_bg.gif"
              alt=""
              aria-hidden="true"
              data-no-lightbox="true"
              className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/88 via-[#0A0A0A]/62 to-[#0A0A0A]/35" />
            <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-label text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A5F3C4]">
                  {t('home.dpBlast.eyebrow')}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="font-display text-2xl font-extrabold uppercase leading-none tracking-tight text-white">
                    {t('home.dpBlast.title')}
                  </h2>
                  <p className="text-sm text-white/72">
                    {t('home.dpBlast.description')}
                  </p>
                </div>
              </div>
              <Link
                href="/dp-blast"
                className="group inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-full bg-white px-4 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0A0A0A] transition-transform duration-200 hover:scale-[1.02] active:scale-95 sm:self-auto"
              >
                {t('home.dpBlast.cta')}
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

            {/* ============ NATHLEE CAFE PROMO ============ */}
      <section className="border-b border-light-outline-variant dark:border-outline-variant">
        <div className="nathlee-shell py-8 sm:py-10">
          <div className="relative isolate overflow-hidden rounded-[2rem] border border-[#D8C7B2]/35 bg-[#1A120D] shadow-[0_28px_70px_-30px_rgba(26,18,13,0.65)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- Animated cozy cafe background; GIF must preserve animation. */}
            <img
              src={CAFE_ASSETS.snowBg}
              alt=""
              aria-hidden="true"
              data-no-lightbox="true"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#120C08]/88 via-[#1A120D]/62 to-[#1A120D]/28"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120C08]/55 via-transparent to-[#120C08]/15"
            />

            <div className="relative grid gap-6 px-5 py-7 sm:px-8 sm:py-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10 lg:px-10 lg:py-10">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="shrink-0 rounded-[1.25rem] border border-white/15 bg-black/20 p-2.5 shadow-[0_10px_30px_-16px_rgba(0,0,0,0.7)] backdrop-blur-sm">
                    <Image
                      src={CAFE_ASSETS.logo}
                      alt="NathLee Caf� logo"
                      width={96}
                      height={96}
                      className="h-16 w-16 object-contain sm:h-20 sm:w-20"
                    />
                  </div>
                  <div>
                    <p className="font-label text-[10px] font-semibold uppercase tracking-[0.24em] text-[#F2D9BE]">
                      {t('home.cafePromo.eyebrow')}
                    </p>
                    <h2 className="mt-2 font-display text-[clamp(2rem,5vw,3.6rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-[#FFF8F1]">
                      NathLee <span className="nathlee-editorial font-semibold normal-case text-[#F3CFAE]">Caf�</span>
                    </h2>
                  </div>
                </div>

                <p className="mt-5 max-w-xl font-body text-base leading-relaxed text-[#F7EBDD] sm:text-lg">
                  {t('home.cafePromo.copy')}
                </p>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#E8D6C3]/82">
                  {t('home.cafePromo.sub')}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    href="/cafe"
                    className="group inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#F6E7D6] px-5 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2A1B12] shadow-[0_10px_24px_-14px_rgba(0,0,0,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FFF6EC] active:translate-y-0"
                  >
                    {t('home.cafePromo.cta')}
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/15 px-3 py-2 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-[#F1DFC9]/85 backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F3CFAE]" aria-hidden="true" />
                    Cozy corner � Winter mood
                  </span>
                </div>
              </div>

              <div className="hidden lg:block">
                <div className="relative w-[min(28vw,320px)]">
                  <div aria-hidden="true" className="absolute -inset-6 rounded-full bg-[#F3CFAE]/10 blur-3xl" />
                  <Image
                    src={CAFE_ASSETS.logo}
                    alt="NathLee Caf�"
                    width={420}
                    height={420}
                    className="relative h-auto w-full object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
                    data-no-lightbox="true"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ NATH & LEE FEATURE ============ */}
      <section className="border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24">
        <SectionReveal className="nathlee-shell">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
            <div className="lg:col-span-7">
              <p className="font-label text-[10px] font-semibold uppercase tracking-[0.24em] text-primary dark:text-nath-mint">
                {t('home.nathlee.eyebrow')}
              </p>
              <div className="relative mt-4">
                <div className="relative aspect-[16/11] overflow-hidden bg-light-surface-container dark:bg-[#111] sm:aspect-[16/10]">
                  <Image
                    src="/images/NathLee/nathleehero.png"
                    alt="Nathan Garcia and Gehlee Dangca facing each other backstage"
                    fill
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="object-cover object-[center_28%]"
                    priority={false}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent"
                  />
                </div>
                <div className="relative -mt-8 sm:-mt-12 lg:-mt-16">
                  <h2 className="font-display text-[3.5rem] font-extrabold uppercase leading-[0.82] tracking-[-0.04em] text-light-on-surface dark:text-on-surface sm:text-[5rem] lg:text-[6.5rem]">
                    <span className="block"><NathLeeNameText>Nath</NathLeeNameText></span>
                    <span className="block pl-[0.18em] text-light-on-surface-variant dark:text-white/35">
                      <span className="text-nath-pink">&amp;</span> <NathLeeNameText>Lee</NathLeeNameText>
                    </span>
                  </h2>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 lg:pb-2">
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="relative aspect-[4/5] overflow-hidden bg-light-surface-container dark:bg-[#111]">
                  <Image
                    src="/images/NathLee/nathleeb1.png"
                    alt="Nathan Garcia and Gehlee Dangca side by side at a Pinoy Big Brother moment"
                    fill
                    sizes="(max-width: 1024px) 50vw, 24vw"
                    className="object-cover object-center"
                  />
                </div>
                <div className="relative mt-8 aspect-[4/5] overflow-hidden bg-light-surface-container dark:bg-[#111] sm:mt-12">
                  <Image
                    src="/images/NathLee/nathleeb4.png"
                    alt="Nathan Garcia and Gehlee Dangca seated together with scripts in hand"
                    fill
                    sizes="(max-width: 1024px) 50vw, 24vw"
                    className="object-cover object-[center_35%]"
                  />
                </div>
              </div>

              <div className="mt-8 max-w-md">
                <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant sm:text-[15px]">
                  <NathLeeNameText>{t('home.nathlee.description')}</NathLeeNameText>
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    href="/nathlee"
                    className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-on-primary transition-transform duration-200 hover:scale-[1.02] active:scale-95 dark:bg-nath-mint dark:text-[#04170F]"
                  >
                    {t('home.nathlee.cta')}
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href="/nathlee/nath"
                    className="inline-flex h-11 items-center rounded-full border border-[#4B9E67]/35 px-5 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#3F8F5B] transition-colors hover:bg-[#4B9E67]/10 dark:border-nath-mint/35 dark:text-nath-mint dark:hover:bg-nath-mint/10"
                  >
                    Nath
                  </Link>
                  <Link
                    href="/nathlee/lee"
                    className="inline-flex h-11 items-center rounded-full border border-[#D86BA3]/35 px-5 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#C85E96] transition-colors hover:bg-[#D86BA3]/10 dark:border-nath-pink/35 dark:text-nath-pink dark:hover:bg-nath-pink/10"
                  >
                    Lee
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </SectionReveal>
      </section>

      {/* ============ 01 — FEATURED CREATIONS ============ */}
      <section className="border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24">
        <SectionReveal className="nathlee-shell">
          <SectionHeader
            index="01"
            eyebrow={t('home.exhibition.eyebrow')}
            title={t('home.exhibition.title')}
            description={t('home.exhibition.description')}
            action={
              <Link href="/discover" className="nathlee-arrow-link">
                <span>{t('home.exhibition.action')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />

          <div className="mt-8">
            {exhibitionPosts.length === 0 ? (
              <EditorialEmptyState
                eyebrow={t('home.exhibition.eyebrow')}
                title={t('home.exhibition.emptyTitle')}
                description={t('home.exhibition.emptyDesc')}
                icon={<Layers className="h-5 w-5" />}
                actions={
                  <Link href="/discover" className="nathlee-btn-primary h-11 px-6 text-[11px]">
                    <span>{t('home.exhibition.openDiscover')}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                }
              />
            ) : (
              <div
                data-lightbox-gallery="home-exhibition"
                className="columns-1 gap-5 sm:columns-2 lg:columns-3"
              >
                {exhibitionPosts.map((post, index) => (
                  <HomeExhibitionCard
                    key={post.id}
                    post={post}
                    index={index}
                    onOpen={handleOpenDiscoverPost}
                  />
                ))}
              </div>
            )}
          </div>
        </SectionReveal>
      </section>

      {/* ============ 02 — FEATURED CREATORS ============ */}
      <section className="relative overflow-hidden border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24">
        <div
          aria-hidden="true"
          className="nathlee-glow -right-20 top-20 h-72 w-72 bg-accent/10 dark:bg-accent/[0.06]"
        />
        <SectionReveal className="nathlee-shell relative flex flex-col gap-8">
          <SectionHeader
            index="02"
            eyebrow={t('home.creators.eyebrow')}
            title={t('home.creators.title')}
            description={t('home.creators.description')}
            action={
              <Link href="/creators" className="nathlee-arrow-link">
                <span>{t('home.creators.action')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />

          {featuredCreators.length === 0 ? (
            <EditorialEmptyState
              eyebrow={t('home.creators.eyebrow')}
              title={t('home.creators.emptyTitle')}
              description={t('home.creators.emptyDesc')}
              icon={<BadgeCheck className="h-5 w-5" />}
              actions={
                <>
                  <button
                    type="button"
                    onClick={() => setClaimModalOpen(true)}
                    className="nathlee-btn-primary h-11 px-5 text-[11px]"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>{t('home.creators.claim')}</span>
                  </button>
                  <Link href="/creators" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
                    {t('home.creators.browse')}
                  </Link>
                </>
              }
            />
          ) : (
            <div className="nl-poster-grid grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredCreators.map((entry, cardIndex) => (
                <HomeCreatorCard
                  key={entry.id}
                  entry={entry}
                  index={cardIndex}
                />
              ))}
            </div>
          )}
        </SectionReveal>
      </section>

      {/* ============ 03 — COMMUNITY SPOTLIGHT ============ */}
      <CommunitySpotlight />

      {/* ============ 04 — TRENDING + 05 — EXPLORE ============ */}
      <section className="border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24">
        <SectionReveal className="nathlee-shell grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <SectionHeader
              index="04"
              eyebrow={t('home.trending.eyebrow')}
              title={t('home.trending.title')}
              action={
                <Link href="/discover" className="nathlee-arrow-link">
                  {t('home.trending.action')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />

            {trendingList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-light-outline-variant px-6 py-12 text-center dark:border-outline-variant">
                <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant">
                  {t('home.trending.empty')}
                </p>
              </div>
            ) : (
              <ol className="flex flex-col">
                {trendingList.map((item, idx) => (
                  <li key={item.id} className="border-b border-light-outline-variant/70 last:border-b-0 dark:border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => setActiveCreation(item)}
                      className="group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-2xl px-3 py-3.5 text-left transition-colors hover:bg-light-surface/65 dark:hover:bg-white/[0.035] cursor-pointer"
                    >
                      <span
                        className={`w-8 shrink-0 font-display text-3xl font-extrabold tabular-nums leading-none ${
                          idx === 0
                            ? 'text-light-accent-text dark:text-accent'
                            : 'text-light-on-surface-variant/45 dark:text-on-surface-variant/40'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="hidden h-14 w-14 shrink-0 overflow-hidden rounded-xl sm:block">
                        <ArtworkFrame
                          src={item.image}
                          alt={item.title}
                          variant={item.posterVariant}
                          code={item.categoryLabel}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-title text-[15px] font-semibold text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                          @{item.creatorHandle} · {item.categoryLabel} · {item.platform}
                        </span>
                      </span>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-transparent text-light-on-surface-variant transition-all group-hover:border-light-outline-variant group-hover:text-light-accent-text dark:text-on-surface-variant dark:group-hover:border-white/10 dark:group-hover:text-accent">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="flex flex-col gap-5 lg:col-span-7">
            <SectionHeader
              index="05"
              eyebrow={t('home.explore.eyebrow')}
              title={t('home.explore.title')}
              description={t('home.explore.description')}
            />

            <Stagger className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
              {ARCHIVE_DISCIPLINES.map((disc, idx) => {
                const Icon = DISCIPLINE_ICONS[disc.icon as keyof typeof DISCIPLINE_ICONS];
                const bgImage = DISCIPLINE_IMAGES[disc.title];
                return (
                  <StaggerItem key={disc.title}>
                    <Link
                      href={disc.href}
                      className="group relative block aspect-[4/5] overflow-hidden rounded-[1.4rem] border border-light-outline-variant bg-surface-container-low dark:border-white/[0.08]"
                    >
                      {bgImage && (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element -- Decorative background image in card, not content */}
                          <img
                            src={bgImage}
                            alt={disc.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                          />
                        </>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/45 to-black/15 transition-colors duration-300 group-hover:from-[#1C1C1C]/95" />
                      <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
                        <span className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-md transition-colors group-hover:border-accent/50 group-hover:text-accent">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-label text-[10px] font-semibold tabular-nums tracking-[0.12em] text-white/55">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <div className="absolute inset-x-3.5 bottom-3.5">
                        <h3 className="font-display text-[22px] font-bold uppercase leading-[0.95] text-white sm:text-2xl">
                          {disc.title}
                        </h3>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white/70 tabular-nums">
                            {getDisciplineCountLabel(disc.contentType)}
                          </span>
                          <ArrowUpRight
                            className={`h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                              disc.accent === 'pink' ? 'text-accent' : 'text-secondary'
                            }`}
                          />
                        </div>
                      </div>
                    </Link>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </SectionReveal>
      </section>

      {/* ============ 06 — RECENTLY ADDED + 07 — COMMUNITY ============ */}
      <section className="border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24">
        <SectionReveal className="nathlee-shell grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="flex flex-col gap-5 lg:col-span-6">
            <SectionHeader
              index="06"
              eyebrow={t('home.recent.eyebrow')}
              title={t('home.recent.title')}
              action={
                <Link href="/discover" className="nathlee-arrow-link">
                  {t('home.recent.action')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />

            {recentList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-light-outline-variant px-6 py-12 text-center dark:border-outline-variant">
                <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant">
                  {t('home.recent.empty')}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {recentList.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveCreation(item)}
                    className="nathlee-card nathlee-card-hover group flex w-full items-center gap-4 p-3 text-left cursor-pointer"
                  >
                    <span className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                      <ArtworkFrame
                        src={item.image}
                        alt={item.title}
                        variant={item.posterVariant}
                        code={item.categoryLabel}
                        imgClassName="transition-transform duration-700 group-hover:scale-105"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-title text-[15px] font-semibold text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent">
                        {item.title}
                      </span>
                      <span className="mt-1 block truncate text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                        @{item.creatorHandle} · {item.categoryLabel} · {item.platform}
                      </span>
                    </span>
                    <span
                      className={`hidden shrink-0 font-label text-[10px] font-semibold uppercase tracking-[0.08em] tabular-nums sm:block ${
                        idx === 0
                          ? 'text-light-accent-text dark:text-accent'
                          : 'text-light-on-surface-variant dark:text-on-surface-variant'
                      }`}
                    >
                      {item.addedAgo}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-light-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-on-surface-variant" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-5 lg:col-span-6">
            <SectionHeader
              index="07"
              eyebrow={t('home.community.eyebrow')}
              title={t('home.community.title')}
              action={
                <Link href="/discover?platform=upload" className="nathlee-arrow-link">
                  {t('home.community.action')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />

            <div className="relative flex flex-1 flex-col justify-between gap-6 overflow-hidden rounded-[1.9rem] border border-white/10 bg-gradient-to-br from-[#141A0E] via-[#101010] to-[#0A0A0A] p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_28px_70px_-32px_rgba(0,0,0,0.85)] sm:p-8">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent/12 blur-3xl" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-25" />

              <div className="relative flex items-center justify-between gap-3 border-b border-white/12 pb-3.5">
                <span className="inline-flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                  {t('home.community.openChallenge')}
                </span>
                <span className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-white/65 tabular-nums">
                  {t('home.community.deadline')}
                </span>
              </div>

              <div className="relative">
                <h3 className="font-display text-4xl font-bold uppercase leading-[0.94] text-balance sm:text-[44px]">
                  Street × Album <span className="nathlee-editorial font-semibold normal-case text-accent">Comeback</span> Challenge
                </h3>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/70">
                  {t('home.community.challengeDesc')}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {['Cover zine', '45s teaser edit', 'Liner-note AU'].map((phase, idx) => (
                    <span
                      key={phase}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-white/75"
                    >
                      <span className="text-accent">0{idx + 1}</span>
                      {phase}
                    </span>
                  ))}
                </div>
              </div>

              <div className="relative flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setJoinedChallenge(!joinedChallenge)}
                  aria-pressed={joinedChallenge}
                  className={`nathlee-btn h-11 px-6 text-[11px] ${
                    joinedChallenge
                      ? 'border border-accent/50 bg-white/10 text-white hover:bg-white/15'
                      : 'bg-accent text-on-accent shadow-[0_10px_24px_-10px_rgba(244,114,182,0.5)] hover:bg-accent-dusty'
                  }`}
                >
                  {joinedChallenge ? t('home.community.joined') : t('home.community.join')}
                  {joinedChallenge ? <BadgeCheck className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                </button>
                <Link
                  href="/discover?platform=upload"
                  className="nathlee-btn h-11 border border-white/20 px-6 text-[11px] text-white hover:border-accent/60 hover:bg-white/[0.06]"
                >
                  {t('home.community.uploads')}
                </Link>
              </div>
            </div>
          </div>
        </SectionReveal>
      </section>

      {/* ============ 08 — MEMORY LANE ============ */}
      <section className="border-b border-light-outline-variant py-16 dark:border-outline-variant sm:py-20 lg:py-24">
        <SectionReveal className="nathlee-shell">
          <SectionHeader
            index="08"
            eyebrow={t('home.memory.eyebrow')}
            title={t('home.memory.title')}
            description={t('home.memory.description')}
          />

          <Stagger className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-12">
            {MEMORY_LANE_MOMENTS.map((moment, idx) => (
              <StaggerItem key={moment.era} className={MEMORY_LANE_LAYOUT[idx]}>
                <Link href={moment.href} className="group flex h-full flex-col gap-4">
                  <div
                    className={`relative aspect-[4/5] overflow-hidden rounded-[1.6rem] border border-light-outline-variant bg-surface-container-low dark:border-white/[0.08] ${MEMORY_LANE_ASPECT[idx]}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- Decorative background image in card, not content */}
                    <img
                      src={moment.image}
                      alt={moment.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                    <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-md">
                      <span className="text-accent">{String(idx + 1).padStart(2, '0')}</span>
                      {moment.era}
                    </span>
                    <span className="absolute bottom-4 right-4 grid h-10 w-10 translate-y-2 place-items-center rounded-full bg-white text-[#0A0A0A] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                  <div>
                    <h3 className="font-editorial text-[26px] font-semibold italic leading-[1.08] text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent">
                      {moment.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                      {moment.caption}
                    </p>
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </SectionReveal>
      </section>

      {/* ============ CLOSING CTA ============ */}
      <section className="py-16 sm:py-20">
        <SectionReveal className="nathlee-shell">
          <div className="relative overflow-hidden rounded-[2.25rem] border border-white/10 bg-gradient-to-br from-[#101610] via-[#0D0D0D] to-[#0A0A0A] px-6 py-12 text-white shadow-[0_36px_90px_-40px_rgba(0,0,0,0.85)] sm:px-12 sm:py-16">
            <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-20 h-72 w-72 rounded-full bg-emerald/20 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-25" />
            <Ribbon className="pointer-events-none absolute -right-16 -top-12 h-[440px] w-[440px] opacity-50" />
            <SparkField className="pointer-events-none absolute inset-0" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 select-none whitespace-nowrap font-display text-[24vw] font-extrabold uppercase leading-none text-white/[0.03] sm:text-[18vw]"
            >
              NathLee
            </span>

            <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <span className="font-label text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                  {t('home.cta.eyebrow')}
                </span>
                <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-[0.94] text-balance sm:text-6xl">
                  {t('home.cta.titlePrefix')} <span className="nathlee-editorial font-semibold normal-case text-accent">{t('home.cta.titleAccent')}</span>
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
                  {t('home.cta.description')}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(true)}
                  className="nathlee-btn-primary h-12 px-6 text-[12px]"
                >
                  <PlusCircle className="h-4 w-4" />
                  {t('home.cta.submit')}
                </button>
                <button
                  type="button"
                  onClick={() => setClaimModalOpen(true)}
                  className="nathlee-btn h-12 border border-white/25 px-6 text-[12px] text-white hover:border-accent/60 hover:bg-white/[0.06]"
                >
                  {t('home.cta.claim')}
                </button>
              </div>
            </div>
          </div>
        </SectionReveal>
      </section>

      <DiscoverPostPreview
        post={activeDiscoverPost}
        posts={exhibitionPosts}
        morePosts={discoverFeed}
        onSelectPost={setActiveDiscoverPost}
        onClose={() => setActiveDiscoverPost(null)}
      />
    </div>
  );
}
