'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Bookmark, ExternalLink, RotateCcw, Upload } from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { FeaturedStoryCard } from '@/components/fancontent/FeaturedStoryCard';
import { MediaTile } from '@/components/fancontent/MediaTile';
import { StoryMedia } from '@/components/fancontent/StoryMedia';
import { FEATURED_EXTERNAL_STORIES, type Creation } from '@/lib/data';
import { permittedMediaOf } from '@/lib/fanContent';
import { isSafeExternalHref } from '@/lib/socialPlatforms';
import {
  EditorialEmptyState,
  SectionReveal,
  SkeletonCardGrid,
} from '@/components/EditorialMotion';
import { PageHero } from '@/components/ui/PageHero';
import { FilterTabs } from '@/components/ui/FilterTabs';

const GENRE_TABS = [
  { id: 'all', label: 'All Genres' },
  { id: 'campus', label: 'University AU' },
  { id: 'slowburn', label: 'Slow Burn' },
  { id: 'completed', label: 'Completed' },
] as const;

type GenreId = (typeof GENRE_TABS)[number]['id'];

/**
 * One story entry: a clean media tile when the story carries permitted
 * uploaded media, otherwise the existing story card. If the tile file fails
 * to load, it falls back to the classic story card.
 */
function StoryCardEntry({
  story,
  saved,
  onOpen,
  onToggleSave,
}: {
  story: Creation;
  saved: boolean;
  onOpen: () => void;
  onToggleSave: () => void;
}) {
  const [tileFailed, setTileFailed] = useState(false);
  const permitted = permittedMediaOf(story);

  if (permitted && !tileFailed) {
    return (
      <MediaTile
        creation={story}
        media={permitted}
        onOpen={onOpen}
        onMediaError={() => setTileFailed(true)}
        className="mb-6 break-inside-avoid"
      />
    );
  }

  const safeHref = isSafeExternalHref(story.platformUrl);
  return (
    <article className="nathlee-card nathlee-card-hover group mb-6 flex break-inside-avoid flex-col gap-6 p-5 sm:flex-row">
      <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden rounded-xl border border-light-outline-variant bg-[#0B0B0B] dark:border-white/10 sm:h-auto sm:w-44">
        <StoryMedia creation={story} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-label text-[11px] font-semibold uppercase tracking-[0.1em]">
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] ${
                story.storyStatus === 'COMPLETED'
                  ? 'bg-primary/10 text-primary dark:bg-secondary/15 dark:text-secondary'
                  : 'bg-light-accent-text/10 text-light-accent-text dark:bg-accent/15 dark:text-accent'
              }`}
            >
              {story.storyStatus || 'ONGOING'}
            </span>
            <span className="text-light-on-surface-variant dark:text-on-surface-variant">
              {story.storySubgenre || 'CAMPUS AU'}
            </span>
            {story.chapters && (
              <>
                <span
                  aria-hidden="true"
                  className="text-light-on-surface-variant dark:text-on-surface-variant"
                >
                  ·
                </span>
                <span className="text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
                  {story.chapters} Ch.
                </span>
              </>
            )}
            <span className="rounded-full border border-light-outline-variant px-2.5 py-1 text-[9px] text-light-on-surface-variant dark:border-outline-variant dark:text-on-surface-variant">
              {story.platform}
            </span>
          </div>

          <button type="button" onClick={onOpen} className="mt-2 block text-left cursor-pointer">
            <h2 className="font-editorial text-3xl font-semibold leading-[1.08] text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent sm:text-[32px]">
              {story.title}
            </h2>
          </button>
          <p className="mt-1.5 font-label text-xs font-semibold uppercase tracking-wider text-secondary">
            By{' '}
            <Link
              href={`/creators/${story.creatorHandle}`}
              className="underline-offset-4 hover:underline"
            >
              @{story.creatorHandle}
            </Link>{' '}
            · {story.language || 'ENGLISH'}
          </p>
          <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            {story.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-light-outline-variant pt-3.5 dark:border-outline-variant">
          {safeHref ? (
            <a
              href={story.platformUrl}
              target="_blank"
              rel="noreferrer"
              className="nathlee-btn-primary h-10 px-4 text-[11px]"
            >
              <span>Read on {story.platform}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <button
              type="button"
              onClick={onOpen}
              className="nathlee-btn-primary h-10 px-4 text-[11px]"
            >
              <span>Open Dossier</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            className={`nathlee-btn h-10 px-4 text-[11px] ${
              saved
                ? 'bg-accent text-on-accent hover:bg-accent-dusty'
                : 'nathlee-btn-secondary'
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

export default function StoriesPage() {
  const {
    creations,
    loadingData,
    toggleSave,
    isSaved,
    setActiveCreation,
    setSubmitModalOpen,
  } = useUniverse();
  const [genre, setGenre] = useState<GenreId>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'chapters'>('newest');

  const allStories = useMemo(() => {
    return creations.filter((item) => item.category === 'story' || item.category === 'wattpad');
  }, [creations]);

  // Curated TikTok AUs are part of the archive, not a separate showcase.
  const externalStories = FEATURED_EXTERNAL_STORIES;
  const totalEntries = allStories.length + externalStories.length;

  const genreTabs = useMemo(
    () =>
      GENRE_TABS.map((tab) => {
        const count =
          tab.id === 'all'
            ? allStories.length + FEATURED_EXTERNAL_STORIES.length
            : allStories.filter((item) => item.storyTags?.includes(tab.id) ?? false).length;
        return { ...tab, count };
      }),
    [allStories]
  );

  const stories = useMemo(() => {
    const filtered =
      genre === 'all'
        ? allStories
        : allStories.filter((item) => item.storyTags?.includes(genre) ?? false);
    const sorted = [...filtered];
    if (sortBy === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'chapters') sorted.sort((a, b) => (b.chapters ?? 0) - (a.chapters ?? 0));
    else sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return sorted;
  }, [allStories, genre, sortBy]);

  return (
    <div>
      <PageHero
        eyebrow="Album Booklet Archive · Wattpad & AO3"
        title={
          <>
            Stories &amp;{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              AU Archive
            </span>
          </>
        }
        description="Curated reading lists with full creator attribution and direct links to original Wattpad and AO3 chapters."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              {loadingData ? 'Loading…' : `${totalEntries} stories archived`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Wattpad · AO3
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
            <span>Submit a Story</span>
          </button>
        }
        visual={
          <div className="relative overflow-hidden rounded-2xl border border-light-outline-variant bg-gradient-to-br from-[#1F141A] via-[#101010] to-[#0A0A0A] p-5 text-white dark:border-white/[0.07]">
            <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-accent/15 blur-2xl" />
            <span className="relative font-label text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
              Reading Room
            </span>
            <p className="relative mt-3 font-editorial text-2xl italic leading-snug sm:text-[27px]">
              &ldquo;Slow-burn narratives and serialized worlds preserved beyond the feed.&rdquo;
            </p>
            <div className="relative mt-5 flex flex-wrap gap-2">
              {genreTabs.slice(1).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGenre(tab.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-white/80 transition-colors hover:border-accent/50 hover:text-white cursor-pointer"
                >
                  {tab.label}
                  <span className="tabular-nums text-accent">{tab.count}</span>
                </button>
              ))}
            </div>
          </div>
        }
      />

      <section className="border-b border-light-outline-variant bg-light-surface/45 backdrop-blur-md dark:border-outline-variant dark:bg-white/[0.015]">
        <div className="nathlee-shell flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <FilterTabs
            tabs={genreTabs}
            value={genre}
            onChange={setGenre}
            ariaLabel="Story genre filters"
          />
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
              aria-label="Sort stories"
              className="nathlee-input !h-9 !w-auto !rounded-full !py-0 font-label !text-[11px] font-semibold"
            >
              <option value="newest">Sort: Newest</option>
              <option value="title">Sort: Title A–Z</option>
              <option value="chapters">Sort: Most Chapters</option>
            </select>
            <span className="shrink-0 font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
              {loadingData
                ? 'Loading stories…'
                : `${stories.length + (genre === 'all' ? externalStories.length : 0)} Stories`}
            </span>
          </div>
        </div>
      </section>

      <section className="nathlee-shell py-12 sm:py-16">
        {loadingData ? (
          <SkeletonCardGrid
            count={4}
            columns="grid-cols-1 md:grid-cols-2"
            aspect="aspect-[16/9]"
          />
        ) : totalEntries === 0 ? (
          <EditorialEmptyState
            eyebrow="Reading List"
            title="No Stories Archived Yet"
            description="Submit a Wattpad AU, AO3 fic, or long-form story to begin the NATHLEE literary archive."
            icon={<BookOpen className="h-5 w-5" />}
            actions={
              <button
                type="button"
                onClick={() => setSubmitModalOpen(true)}
                className="nathlee-btn-primary h-11 px-5 text-[11px]"
              >
                <Upload className="h-4 w-4" />
                <span>Submit Story</span>
              </button>
            }
          />
        ) : stories.length === 0 && genre !== 'all' ? (
          <EditorialEmptyState
            eyebrow="No Matches"
            title="No Stories In This Genre"
            description="Try viewing all genres to browse every archived story and AU."
            icon={<BookOpen className="h-5 w-5" />}
            actions={
              <button
                type="button"
                onClick={() => setGenre('all')}
                className="nathlee-btn-primary h-11 px-5 text-[11px]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Show All Genres</span>
              </button>
            }
          />
        ) : (
          <div className="flex flex-col gap-12">
            {genre === 'all' && externalStories.length > 0 && (
              <SectionReveal>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <span className="font-label text-[10px] font-semibold uppercase tracking-[0.22em] text-light-accent-text dark:text-accent">
                      Featured Fan Creations · From the feed
                    </span>
                    <h2 className="mt-1.5 font-display text-2xl font-bold uppercase leading-none text-light-on-surface dark:text-on-surface sm:text-3xl">
                      Fan Creation Gallery
                    </h2>
                  </div>
                  <span className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
                    {externalStories.length} external posts
                  </span>
                </div>
                <div className="mt-5 grid justify-items-center gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {externalStories.map((feature) => (
                    <FeaturedStoryCard key={feature.id} feature={feature} />
                  ))}
                </div>
                <p className="mt-4 font-label text-[8px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant/70 dark:text-on-surface-variant/70">
                  Official embeds · playback is controlled by the original platform · all credit to
                  the creators
                </p>
              </SectionReveal>
            )}

            {stories.length > 0 && (
              <SectionReveal>
                {/* Masonry columns: media tiles keep their natural ratio. */}
                <div className="columns-1 gap-6 md:columns-2">
                  {stories.map((story) => (
                    <StoryCardEntry
                      key={story.id}
                      story={story}
                      saved={isSaved(story.id)}
                      onOpen={() => setActiveCreation(story)}
                      onToggleSave={() => toggleSave(story.id)}
                    />
                  ))}
                </div>
              </SectionReveal>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
