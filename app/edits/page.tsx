'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ExternalLink, Film, Play, RotateCcw, Upload } from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { ArtworkFrame } from '@/components/ArtworkFrame';
import { isSafeExternalHref } from '@/lib/socialPlatforms';
import {
  EditorialEmptyState,
  SectionReveal,
  SkeletonCardGrid,
} from '@/components/EditorialMotion';
import { PageHero } from '@/components/ui/PageHero';
import { FilterTabs } from '@/components/ui/FilterTabs';

const EDIT_TABS = ['All Edits', 'FMV', 'Velocity', '4K Stage'] as const;
type EditFilter = (typeof EDIT_TABS)[number];

export default function EditsPage() {
  const {
    creations,
    loadingData,
    setActiveCreation,
    toggleSave,
    isSaved,
    setSubmitModalOpen,
  } = useUniverse();
  const [filter, setFilter] = useState<EditFilter>('All Edits');

  const allEdits = useMemo(() => {
    return creations.filter((item) => item.category === 'edit');
  }, [creations]);

  const tabs = useMemo(
    () =>
      EDIT_TABS.map((tab) => ({
        id: tab,
        label: tab,
        count:
          tab === 'All Edits'
            ? allEdits.length
            : allEdits.filter((item) => item.editType === tab).length,
      })),
    [allEdits]
  );

  const edits = useMemo(() => {
    if (filter === 'All Edits') return allEdits;
    return allEdits.filter((item) => item.editType === filter);
  }, [allEdits, filter]);

  return (
    <div>
      <PageHero
        eyebrow="Motion Archive · TikTok, YouTube & X"
        title={
          <>
            Video Edits &amp;{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              FMVs
            </span>
          </>
        }
        description="Beat-synced choreography cuts, 16mm acoustic tributes, and comeback teasers linked directly to original editors."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              {loadingData ? 'Loading…' : `${allEdits.length} edits archived`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Screening Room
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
            <span>Submit an Edit</span>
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
                    <Film className="h-4 w-4" />
                  </span>
                  <span className="font-display text-2xl font-bold leading-none text-light-on-surface tabular-nums dark:text-on-surface">
                    {String(tab.count).padStart(2, '0')}
                  </span>
                </div>
                <span className="block font-title text-[13px] font-semibold text-light-on-surface dark:text-on-surface">
                  {tab.id === 'All Edits' ? 'All Motion Pieces' : tab.label}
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
            ariaLabel="Video edit filters"
          />
          <span className="shrink-0 font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
            {loadingData ? 'Loading edits…' : `${edits.length} ${edits.length === 1 ? 'Edit' : 'Edits'}`}
          </span>
        </div>
      </section>

      <section className="nathlee-shell py-12 sm:py-16">
        {loadingData ? (
          <SkeletonCardGrid
            count={6}
            columns="grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            aspect="aspect-video"
          />
        ) : allEdits.length === 0 ? (
          <EditorialEmptyState
            eyebrow="Screening Room"
            title="No Video Edits Archived Yet"
            description="Share an FMV, velocity edit, or 4K stage cut from YouTube, TikTok, or X to populate the screening room."
            icon={<Film className="h-5 w-5" />}
            actions={
              <button
                type="button"
                onClick={() => setSubmitModalOpen(true)}
                className="nathlee-btn-primary h-11 px-5 text-[11px]"
              >
                <Upload className="h-4 w-4" />
                <span>Submit Edit</span>
              </button>
            }
          />
        ) : edits.length === 0 ? (
          <EditorialEmptyState
            eyebrow="No Matches"
            title="No Edits In This Format"
            description="Try viewing all edits to explore every archived motion piece."
            icon={<Film className="h-5 w-5" />}
            actions={
              <button
                type="button"
                onClick={() => setFilter('All Edits')}
                className="nathlee-btn-primary h-11 px-5 text-[11px]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Show All Edits</span>
              </button>
            }
          />
        ) : (
          <SectionReveal>
            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
              {edits.map((edit) => {
                const saved = isSaved(edit.id);
                const safeHref = isSafeExternalHref(edit.platformUrl);
                return (
                  <article
                    key={edit.id}
                    className="nathlee-card nathlee-card-hover group flex flex-col justify-between overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveCreation(edit)}
                      className="relative aspect-video w-full cursor-pointer overflow-hidden bg-light-surface-container dark:bg-surface-container-low"
                      aria-label={`Open ${edit.title}`}
                    >
                      <ArtworkFrame
                        src={edit.image}
                        alt={edit.title}
                        variant={edit.posterVariant}
                        code={edit.editType || 'FMV'}
                        imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/40">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/35 bg-black/55 text-white shadow-lg backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </div>
                      <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/40 px-2.5 py-1 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur-md">
                        {edit.editType || 'FMV'}
                      </span>
                      {edit.duration && (
                        <span className="absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 font-label text-[10px] font-semibold tabular-nums text-white backdrop-blur-md">
                          {edit.duration}
                        </span>
                      )}
                    </button>

                    <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                      <div>
                        <span className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-secondary">
                          By{' '}
                          <Link
                            href={`/creators/${edit.creatorHandle}`}
                            className="underline-offset-4 hover:underline"
                          >
                            @{edit.creatorHandle}
                          </Link>{' '}
                          · {edit.platform}
                        </span>
                        <h2 className="mt-1.5 font-display text-2xl font-bold uppercase leading-[1.02] text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent">
                          {edit.title}
                        </h2>
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                          {edit.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 border-t border-light-outline-variant pt-3 dark:border-outline-variant">
                        {safeHref ? (
                          <a
                            href={edit.platformUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="nathlee-btn-primary h-10 flex-1 px-4 text-[10px]"
                          >
                            <span>Watch on {edit.platform.split(' ')[0]}</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveCreation(edit)}
                            className="nathlee-btn-primary h-10 flex-1 px-4 text-[10px]"
                          >
                            <span>Open Details</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleSave(edit.id)}
                          aria-pressed={saved}
                          className={`nathlee-btn h-10 px-4 text-[10px] ${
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
              })}
            </div>
          </SectionReveal>
        )}
      </section>
    </div>
  );
}
