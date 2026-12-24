'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bookmark, Palette, RotateCcw, Upload } from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { ArtworkFrame } from '@/components/ArtworkFrame';
import { MediaTile } from '@/components/fancontent/MediaTile';
import { mediaKindOf, permittedMediaOf } from '@/lib/fanContent';
import type { Creation } from '@/lib/data';
import {
  EditorialEmptyState,
  SectionReveal,
  SkeletonCardGrid,
} from '@/components/EditorialMotion';
import { PageHero } from '@/components/ui/PageHero';
import { FilterTabs } from '@/components/ui/FilterTabs';

const ART_TABS = [
  { id: 'all', label: 'All Works' },
  { id: 'art', label: 'Digital Art' },
  { id: 'design', label: 'Graphic Design' },
  { id: 'merch', label: 'Packaging & Merch' },
] as const;

type ArtFilter = (typeof ART_TABS)[number]['id'];

/**
 * One gallery entry: a clean media tile when the work carries permitted
 * uploaded media, otherwise the existing artwork card. If the tile file fails
 * to load, it falls back to the classic card.
 */
function ArtworkEntry({
  work,
  saved,
  isLead,
  onOpen,
  onToggleSave,
}: {
  work: Creation;
  saved: boolean;
  isLead: boolean;
  onOpen: () => void;
  onToggleSave: () => void;
}) {
  const [tileFailed, setTileFailed] = useState(false);
  const permitted = permittedMediaOf(work);

  if (permitted && !tileFailed) {
    return (
      <MediaTile
        creation={work}
        media={permitted}
        onOpen={onOpen}
        onMediaError={() => setTileFailed(true)}
        className="mb-6 break-inside-avoid"
      />
    );
  }

  return (
    <article className="nathlee-card nathlee-card-hover group mb-6 flex break-inside-avoid flex-col justify-between overflow-hidden">
      <button
        type="button"
        onClick={onOpen}
        className={`${isLead ? 'aspect-[16/10]' : 'aspect-[4/5]'} relative w-full cursor-pointer overflow-hidden bg-light-surface-container dark:bg-surface-container-low`}
        aria-label={`Open ${work.title}`}
      >
        <ArtworkFrame
          src={work.image || (mediaKindOf(work) === 'image' ? work.mediaUrl : undefined)}
          alt={work.title}
          variant={work.posterVariant}
          code={work.posterCode || work.categoryLabel}
          imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-80" />
        <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/40 px-2.5 py-1 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur-md">
          {work.categoryLabel}
        </span>
      </button>
      <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
        <div>
          <span className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
            {work.categoryLabel} ·{' '}
            <Link
              href={`/creators/${work.creatorHandle}`}
              className="underline-offset-4 hover:underline"
            >
              @{work.creatorHandle}
            </Link>
          </span>
          <h2
            className={`mt-1.5 font-display font-bold uppercase leading-[1.02] text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent ${
              isLead ? 'text-3xl sm:text-4xl' : 'text-2xl'
            }`}
          >
            {work.title}
          </h2>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            {work.description}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-light-outline-variant pt-3.5 dark:border-outline-variant">
          <span className="font-label text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
            {(work.savesCount + (saved ? 1 : 0)).toLocaleString()} Saves
          </span>
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            className={`nathlee-btn h-9 px-4 text-[11px] ${
              saved
                ? 'bg-accent text-on-accent hover:bg-accent-dusty'
                : 'nathlee-btn-primary'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export default function ArtGalleryPage() {
  const {
    creations,
    loadingData,
    setActiveCreation,
    toggleSave,
    isSaved,
    setSubmitModalOpen,
  } = useUniverse();
  const [filter, setFilter] = useState<ArtFilter>('all');

  const allArtWorks = useMemo(() => {
    return creations.filter(
      (item) =>
        item.category === 'art' || item.category === 'design' || item.category === 'merch'
    );
  }, [creations]);

  const tabs = useMemo(
    () =>
      ART_TABS.map((tab) => ({
        ...tab,
        count:
          tab.id === 'all'
            ? allArtWorks.length
            : allArtWorks.filter((item) => item.category === tab.id).length,
      })),
    [allArtWorks]
  );

  const works = useMemo(() => {
    if (filter === 'all') return allArtWorks;
    return allArtWorks.filter((item) => item.category === filter);
  }, [allArtWorks, filter]);

  return (
    <div>
      <PageHero
        eyebrow="Exhibition · Graphic Design & Digital Art"
        title={
          <>
            Art &amp; Design{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              Gallery
            </span>
          </>
        }
        description="Editorial poster typography, risograph zine spreads, digital portraits, and album packaging concepts."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              {loadingData ? 'Loading…' : `${allArtWorks.length} works exhibited`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Print · Digital · Object
            </span>
          </>
        }
        actions={
          <button
            type="button"
            onClick={() => setSubmitModalOpen(true)}
            className="nathlee-btn-primary h-11 px-5 text-[11px]"
          >
            <Upload className="h-4 w-4" />
            <span>Submit Artwork</span>
          </button>
        }
        visual={
          <div className="grid grid-cols-2 gap-2.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`group flex flex-col justify-between gap-5 rounded-2xl border p-3.5 text-left transition-all duration-300 hover:-translate-y-0.5 cursor-pointer ${
                  filter === tab.id
                    ? 'border-light-accent-text/50 bg-light-accent-text/[0.06] dark:border-accent/50 dark:bg-accent/[0.08]'
                    : 'border-light-outline-variant bg-light-background/70 hover:border-light-accent-text/35 dark:border-white/[0.07] dark:bg-white/[0.025] dark:hover:border-accent/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-light-surface-container text-primary dark:bg-white/[0.06] dark:text-accent">
                    <Palette className="h-4 w-4" />
                  </span>
                  <span className="font-display text-2xl font-bold leading-none text-light-on-surface tabular-nums dark:text-on-surface">
                    {String(tab.count).padStart(2, '0')}
                  </span>
                </div>
                <span className="block font-title text-[13px] font-semibold text-light-on-surface dark:text-on-surface">
                  {tab.label}
                </span>
              </button>
            ))}
          </div>
        }
      />

      <section className="border-b border-light-outline-variant bg-light-surface/45 backdrop-blur-md dark:border-outline-variant dark:bg-white/[0.015]">
        <div className="nathlee-shell flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <FilterTabs
            tabs={tabs}
            value={filter}
            onChange={setFilter}
            ariaLabel="Art and design filters"
          />
          <span className="shrink-0 font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
            {loadingData ? 'Loading gallery…' : `${works.length} ${works.length === 1 ? 'Work' : 'Works'}`}
          </span>
        </div>
      </section>

      <section className="nathlee-shell py-12 sm:py-16">
        {loadingData ? (
          <SkeletonCardGrid
            count={6}
            columns="grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            aspect="aspect-[4/5]"
          />
        ) : allArtWorks.length === 0 ? (
          <EditorialEmptyState
            eyebrow="Gallery Floor"
            title="No Artworks Exhibited Yet"
            description="Submit digital illustrations, editorial posters, typography studies, or packaging mockups to open the gallery."
            icon={<Palette className="h-5 w-5" />}
            actions={
              <button
                type="button"
                onClick={() => setSubmitModalOpen(true)}
                className="nathlee-btn-primary h-11 px-5 text-[11px]"
              >
                <Upload className="h-4 w-4" />
                <span>Submit Artwork</span>
              </button>
            }
          />
        ) : works.length === 0 ? (
          <EditorialEmptyState
            eyebrow="No Matches"
            title="No Works In This Discipline"
            description="Try viewing all works to see the complete exhibition."
            icon={<Palette className="h-5 w-5" />}
            actions={
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="nathlee-btn-primary h-11 px-5 text-[11px]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Show All Works</span>
              </button>
            }
          />
        ) : (
          <SectionReveal>
            {/* Masonry columns: permitted media tiles keep their natural ratio. */}
            <div className="columns-1 gap-6 md:columns-2 lg:columns-3">
              {works.map((work, idx) => {
                const saved = isSaved(work.id);
                const isLead = works.length >= 2 && idx === 0 && filter === 'all';
                return (
                  <ArtworkEntry
                    key={work.id}
                    work={work}
                    saved={saved}
                    isLead={isLead}
                    onOpen={() => setActiveCreation(work)}
                    onToggleSave={() => toggleSave(work.id)}
                  />
                );
              })}
            </div>
          </SectionReveal>
        )}
      </section>
    </div>
  );
}
