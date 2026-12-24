'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Layers } from 'lucide-react';
import { CollectionItem } from '@/lib/data';
import { useUniverse } from '@/components/UniverseContext';
import { ArtworkFrame } from '@/components/ArtworkFrame';
import {
  EditorialEmptyState,
  SectionReveal,
  SkeletonCardGrid,
} from '@/components/EditorialMotion';
import { PageHero } from '@/components/ui/PageHero';
import { Drawer } from '@/components/ui/Modal';

export default function CollectionsPage() {
  const { collections, creations, loadingData, setActiveCreation } = useUniverse();
  const [selected, setSelected] = useState<CollectionItem | null>(null);

  const selectedWorks = selected
    ? selected.creationIds
        .map((id) => creations.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
    : [];

  return (
    <div>
      <PageHero
        eyebrow={`Curated Anthologies · ${collections.length} Featured ${
          collections.length === 1 ? 'Collection' : 'Collections'
        }`}
        title={
          <>
            Creative{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              Collections
            </span>
          </>
        }
        description="Thematic anthologies uniting AUs, edits, posters, and photography around iconic eras and community milestones."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              {loadingData
                ? 'Loading…'
                : `${collections.length} ${collections.length === 1 ? 'anthology' : 'anthologies'}`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Curated by the editors
            </span>
          </>
        }
        actions={
          <Link href="/discover" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
            <span>Browse Full Archive</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        }
      />

      <section className="nathlee-shell py-12 sm:py-16">
        {loadingData ? (
          <SkeletonCardGrid
            count={4}
            columns="grid-cols-1 md:grid-cols-2"
            aspect="aspect-[16/9]"
          />
        ) : collections.length === 0 ? (
          <EditorialEmptyState
            eyebrow="Curated Editions"
            title="No Curated Collections Yet"
            description="Placeholder anthologies have been removed. Verified thematic collections published by NATHLEE moderators will appear here."
            icon={<Layers className="h-5 w-5" />}
            actions={
              <Link href="/discover" className="nathlee-btn-primary h-11 px-5 text-[11px]">
                Browse Full Archive
              </Link>
            }
          />
        ) : (
          <SectionReveal>
            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:gap-8">
              {collections.map((col) => (
                <article
                  key={col.id}
                  className="nathlee-card nathlee-card-hover group flex flex-col justify-between overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setSelected(col)}
                    className="relative aspect-[16/9] w-full cursor-pointer overflow-hidden bg-light-surface-container dark:bg-surface-container-low"
                    aria-label={`Open ${col.title} collection`}
                  >
                    <ArtworkFrame
                      src={col.image}
                      alt={col.title}
                      imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/40 px-3 py-1 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-md">
                      {col.era}
                    </span>
                    <span className="absolute bottom-3.5 left-4 font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-accent tabular-nums">
                      {col.worksCount} Works · {col.contributorsCount} Contributors
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                    <div>
                      <span className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                        {col.era}
                      </span>
                      <h2 className="mt-1 font-display text-3xl font-bold uppercase leading-[0.98] text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent sm:text-4xl">
                        {col.title}
                      </h2>
                      <p className="mt-2.5 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                        {col.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-light-outline-variant pt-3.5 dark:border-outline-variant">
                      <span className="font-label text-xs font-semibold uppercase tracking-wider text-secondary">
                        Curated by @{col.curatorHandle}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelected(col)}
                        className="nathlee-btn-primary h-10 shrink-0 px-4 text-[10px]"
                      >
                        Open Collection
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </SectionReveal>
        )}
      </section>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        label={selected?.title || 'Collection'}
        width="max-w-xl"
      >
        {selected && (
          <>
            <div className="relative h-56 shrink-0 overflow-hidden border-b border-light-outline-variant dark:border-outline-variant">
              <ArtworkFrame src={selected.image} alt={selected.title} />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close collection"
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/70 text-white transition-colors hover:border-accent hover:text-accent cursor-pointer"
              >
                <span aria-hidden="true" className="text-lg leading-none">
                  ×
                </span>
              </button>
              <div className="absolute inset-x-6 bottom-4 text-white">
                <span className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-accent tabular-nums">
                  {selected.era} · {selected.worksCount} Works
                </span>
                <h2 className="mt-0.5 font-display text-3xl font-bold uppercase leading-tight sm:text-4xl">
                  {selected.title}
                </h2>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-6">
              <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                {selected.description}
              </p>

              <div className="flex flex-col gap-3 border-t border-light-outline-variant pt-4 dark:border-outline-variant">
                <span className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary">
                  Featured Works in This Anthology
                </span>
                {selectedWorks.length === 0 ? (
                  <p className="py-6 text-center text-sm text-light-on-surface-variant dark:text-on-surface-variant">
                    Works assigned to this anthology will appear here once published.
                  </p>
                ) : (
                  selectedWorks.map((work) => (
                    <button
                      key={work.id}
                      type="button"
                      onClick={() => {
                        setSelected(null);
                        setActiveCreation(work);
                      }}
                      className="group flex cursor-pointer items-center gap-4 rounded-2xl border border-light-outline-variant bg-light-background p-3 text-left transition-all hover:-translate-y-0.5 hover:border-light-accent-text/60 dark:border-white/[0.07] dark:bg-white/[0.025] dark:hover:border-accent/60"
                    >
                      <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl">
                        <ArtworkFrame
                          src={work.image}
                          alt={work.title}
                          variant={work.posterVariant}
                          code={work.categoryLabel}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="font-label text-[11px] font-semibold uppercase tracking-wider text-secondary">
                          {work.categoryLabel} · {work.platform}
                        </span>
                        <h3 className="truncate font-title text-sm font-semibold text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent">
                          {work.title}
                        </h3>
                        <p className="text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                          @{work.creatorHandle}
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-light-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-on-surface-variant" />
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-light-outline-variant p-5 dark:border-outline-variant">
              <Link
                href="/discover"
                onClick={() => setSelected(null)}
                className="nathlee-arrow-link"
              >
                Browse Full Archive
              </Link>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="nathlee-btn-secondary h-10 px-5 text-[11px]"
              >
                Close
              </button>
            </div>
          </>
        )}
      </Drawer>
    </div>
  );
}
