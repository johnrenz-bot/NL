'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Globe2,
  Handshake,
  Layers,
  RotateCcw,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { normalizeCreatorSearchQuery } from '@/lib/creatorIdentity';
import type { Creator } from '@/lib/data';
import {
  PLATFORM_LIST,
  SOCIAL_PLATFORMS,
  type SocialPlatformId,
} from '@/lib/socialPlatforms';
import {
  buildCreatorDirectory,
  entryDisplayName,
  entryMatchesPlatform,
  entrySearchText,
  primaryAccountFor,
} from '@/lib/creatorDirectory';
import type { PublishedDiscoveredPost } from '@/lib/discoverPosts';
import { fetchPublishedDiscoveredPosts } from '@/lib/discovery/publishedClient';
import { LivingPosterCard } from '@/components/creators/LivingPosterCard';
import { CreatorDirectorySkeleton } from '@/components/creators/CreatorDirectorySkeleton';
import { CreatorPlatformMark } from '@/components/creators/CreatorPlatformMark';
import { EditorialEmptyState, SectionReveal } from '@/components/EditorialMotion';
import { PageHero } from '@/components/ui/PageHero';

const ROLE_FILTERS: ReadonlyArray<{ id: 'all' | Creator['roleFilter']; label: string }> = [
  { id: 'all', label: 'All Creators' },
  { id: 'director', label: 'Creative Directors' },
  { id: 'editor', label: 'Video Editors' },
  { id: 'designer', label: 'Graphic Designers' },
  { id: 'writer', label: 'Writers' },
  { id: 'artist', label: 'Fan Artists' },
];

type RoleFilter = (typeof ROLE_FILTERS)[number]['id'];
type VerifyFilter = 'all' | 'nathlee_verified' | 'pending' | 'unverified';
type SortMode = 'featured' | 'platform' | 'works' | 'name';

const CORE_PLATFORM_TABS: ReadonlyArray<SocialPlatformId> = [
  'tiktok',
  'x',
  'instagram',
  'youtube',
  'facebook',
];

function PlatformPill({
  platform,
  label,
  count,
  active,
  onClick,
}: {
  platform: SocialPlatformId | null;
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 font-label text-[11px] font-semibold uppercase tracking-[0.07em] transition-all duration-200 cursor-pointer ${
        active
          ? 'border-transparent bg-primary text-on-primary shadow-sm'
          : 'border-light-outline-variant bg-light-surface/70 text-light-on-surface-variant hover:border-light-accent-text/30 hover:text-light-on-surface dark:border-outline-variant dark:bg-surface-container-low/70 dark:text-on-surface-variant dark:hover:text-on-surface'
      }`}
    >
      {platform ? (
        <CreatorPlatformMark platform={platform} className="h-3.5 w-3.5" />
      ) : (
        <Users className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{label}</span>
      <span
        className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none tabular-nums ${
          active
            ? 'bg-white/20 text-on-primary'
            : 'bg-light-surface-container text-light-on-surface-variant dark:bg-surface-charcoal dark:text-on-surface-variant'
        }`}
      >
        {count}
      </span>
    </button>
  );
}

export default function CreatorsPage() {
  const { creators, creations, loadingData, setClaimModalOpen } = useUniverse();

  const [role, setRole] = useState<RoleFilter>('all');
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<'all' | SocialPlatformId>('all');
  const [verifyFilter, setVerifyFilter] = useState<VerifyFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('featured');

  const [discoveredRecords, setDiscoveredRecords] = useState<PublishedDiscoveredPost[]>([]);
  useEffect(() => {
    let active = true;
    fetchPublishedDiscoveredPosts().then((posts) => {
      if (active) setDiscoveredRecords(posts);
    });
    return () => {
      active = false;
    };
  }, []);

  const directory = useMemo(
    () => buildCreatorDirectory(creators, creations, discoveredRecords),
    [creators, creations, discoveredRecords]
  );

  const platformCounts = useMemo(() => {
    const counts = new Map<SocialPlatformId, number>();
    for (const entry of directory) {
      const seen = new Set<SocialPlatformId>();
      for (const account of entry.accounts) {
        if (seen.has(account.platform)) continue;
        seen.add(account.platform);
        counts.set(account.platform, (counts.get(account.platform) || 0) + 1);
      }
    }
    return counts;
  }, [directory]);

  const platformTabs = useMemo(() => {
    const ordered: SocialPlatformId[] = [...CORE_PLATFORM_TABS];
    for (const meta of PLATFORM_LIST) {
      if (!ordered.includes(meta.id) && (platformCounts.get(meta.id) || 0) > 0) {
        ordered.push(meta.id);
      }
    }
    return ordered.map((id) => SOCIAL_PLATFORMS[id]);
  }, [platformCounts]);

  const verifiedCount = useMemo(
    () =>
      directory.filter(
        (entry) => entry.nathleeVerificationStatus === 'nathlee_verified'
      ).length,
    [directory]
  );

  const totalWorks = useMemo(
    () => directory.reduce((sum, entry) => sum + entry.worksCount, 0),
    [directory]
  );

  const roleCounts = useMemo(
    () =>
      ROLE_FILTERS.map((filter) => ({
        ...filter,
        count: directory.filter(
          (entry) => filter.id === 'all' || entry.roleFilter === filter.id
        ).length,
      })),
    [directory]
  );

  const hasFilters =
    role !== 'all' || platform !== 'all' || verifyFilter !== 'all' || query.trim().length > 0;

  const filtered = useMemo(() => {
    const q = normalizeCreatorSearchQuery(query);
    const list = directory.filter((entry) => {
      if (role !== 'all' && entry.roleFilter !== role) return false;
      if (platform !== 'all' && !entryMatchesPlatform(entry, platform)) return false;
      if (verifyFilter !== 'all' && entry.nathleeVerificationStatus !== verifyFilter) return false;
      if (q && !entrySearchText(entry).includes(q)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'works') {
        return b.worksCount - a.worksCount || entryDisplayName(a).localeCompare(entryDisplayName(b));
      }
      if (sortBy === 'name') return entryDisplayName(a).localeCompare(entryDisplayName(b));
      if (sortBy === 'platform') {
        const aPlatform = primaryAccountFor(a)?.platform || '';
        const bPlatform = primaryAccountFor(b)?.platform || '';
        return (
          aPlatform.localeCompare(bPlatform) || entryDisplayName(a).localeCompare(entryDisplayName(b))
        );
      }
      return (
        (a.featuredRank ?? Number.MAX_SAFE_INTEGER) -
          (b.featuredRank ?? Number.MAX_SAFE_INTEGER) ||
        Number(b.featured) - Number(a.featured) ||
        Number(b.nathleeVerificationStatus === 'nathlee_verified') -
          Number(a.nathleeVerificationStatus === 'nathlee_verified') ||
        entryDisplayName(a).localeCompare(entryDisplayName(b))
      );
    });
  }, [directory, role, platform, verifyFilter, query, sortBy]);

  const resetFilters = () => {
    setRole('all');
    setPlatform('all');
    setVerifyFilter('all');
    setQuery('');
  };

  const stats = [
    { label: 'Creators', value: directory.length, icon: Users },
    { label: 'Verified', value: verifiedCount, icon: BadgeCheck },
    { label: 'Platforms', value: platformCounts.size, icon: Globe2 },
    { label: 'Works', value: totalWorks, icon: Layers },
  ];

  const activePlatformLabel =
    platform === 'all' ? 'All platforms' : SOCIAL_PLATFORMS[platform].label;

  return (
    <div>
      <PageHero
        eyebrow="Creator Discovery · Public Directory"
        title={
          <>
            Creator{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              Directory
            </span>
          </>
        }
        description="A living index of fan creators across X, TikTok, Instagram, YouTube, Facebook, Pinterest, and Tumblr. Every card links back to the original account and labels where its image came from - no guessed faces, no invented statistics."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              {loadingData ? 'Loading…' : `${directory.length} creators listed`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {verifiedCount} NathLee verified
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {platformCounts.size} platforms represented
            </span>
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setClaimModalOpen(true)}
              className="nathlee-btn-primary h-11 px-5 text-[11px]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Claim Profile</span>
            </button>
            <Link href="/community" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
              <Handshake className="h-4 w-4" />
              <span>Collaboration Board</span>
            </Link>
          </>
        }
        visual={
          <div className="grid grid-cols-2 gap-2.5">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-light-outline-variant bg-light-background/70 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.025]"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-light-surface-container text-primary dark:bg-white/[0.06] dark:text-accent">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <span className="block font-display text-2xl font-extrabold leading-none text-light-on-surface tabular-nums dark:text-on-surface">
                      {loadingData ? '—' : String(stat.value).padStart(2, '0')}
                    </span>
                    <span className="mt-1 block font-label text-[9px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant dark:text-on-surface-variant">
                      {stat.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        }
      />

      <section className="border-b border-light-outline-variant bg-light-surface/45 backdrop-blur-md dark:border-outline-variant dark:bg-white/[0.015]">
        <div className="nathlee-shell flex flex-col gap-4 py-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant dark:text-on-surface-variant" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search creator name, @handle, or platform..."
                aria-label="Search creators"
                className="nathlee-input !rounded-full !pl-10 !pr-10"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-light-on-surface-variant transition-colors hover:bg-light-surface-container hover:text-light-on-surface dark:text-on-surface-variant dark:hover:bg-white/10 dark:hover:text-on-surface cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:shrink-0">
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as RoleFilter)}
                aria-label="Filter by creator specialty"
                className="nathlee-input !rounded-full font-label !text-xs font-semibold"
              >
                {roleCounts.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label} ({option.count})
                  </option>
                ))}
              </select>
              <select
                value={verifyFilter}
                onChange={(event) => setVerifyFilter(event.target.value as VerifyFilter)}
                aria-label="Filter by verification status"
                className="nathlee-input !rounded-full font-label !text-xs font-semibold"
              >
                <option value="all">All Verification States</option>
                <option value="nathlee_verified">NathLee Verified Only</option>
                <option value="pending">Awaiting Verification</option>
                <option value="unverified">Unverified Creators</option>
              </select>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as SortMode)}
                aria-label="Sort creators"
                className="nathlee-input !rounded-full font-label !text-xs font-semibold"
              >
                <option value="featured">Featured First</option>
                <option value="platform">Platform</option>
                <option value="works">Most Works</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Filter creators by platform"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
            >
              <PlatformPill
                platform={null}
                label="All"
                count={directory.length}
                active={platform === 'all'}
                onClick={() => setPlatform('all')}
              />
              {platformTabs.map((meta) => (
                <PlatformPill
                  key={meta.id}
                  platform={meta.id}
                  label={meta.label}
                  count={platformCounts.get(meta.id) || 0}
                  active={platform === meta.id}
                  onClick={() => setPlatform(meta.id)}
                />
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-4 font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
              {!loadingData && (
                <span>
                  {filtered.length} {filtered.length === 1 ? 'Creator' : 'Creators'}
                </span>
              )}
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-light-accent-text transition-colors hover:opacity-80 dark:text-accent cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Clear filters</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="nathlee-shell py-10 sm:py-12">
        {loadingData ? (
          <CreatorDirectorySkeleton count={8} />
        ) : directory.length === 0 ? (
          <EditorialEmptyState
            eyebrow="Verified Registry"
            title="No Creators Listed Yet"
            description="No creator records are available yet. Real creators can claim a profile, or administrators can add verified records from the Admin Console."
            icon={<Users className="h-5 w-5" />}
            actions={
              <>
                <button
                  type="button"
                  onClick={() => setClaimModalOpen(true)}
                  className="nathlee-btn-primary h-11 px-5 text-[11px]"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Claim Creator Profile</span>
                </button>
                <Link href="/admin" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
                  Open Admin Console
                </Link>
              </>
            }
          />
        ) : filtered.length === 0 ? (
          <EditorialEmptyState
            eyebrow="No Matches"
            title="No Creators Match Your Filter"
            description="Try a different platform, specialty, verification state, or search term."
            icon={<Search className="h-5 w-5" />}
            actions={
              <button
                type="button"
                onClick={resetFilters}
                className="nathlee-btn-primary h-11 px-5 text-[11px]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Directory Filters</span>
              </button>
            }
          />
        ) : (
          <SectionReveal>
            <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <span className="nathlee-eyebrow">
                  The Index · {activePlatformLabel}
                </span>
                <h2 className="nathlee-section-title mt-3">Creator Files</h2>
              </div>
              <p className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                {filtered.length} shown · {directory.length} indexed
              </p>
            </div>

            <div className="nl-poster-grid grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((entry, cardIndex) => (
                <LivingPosterCard
                  key={entry.id}
                  entry={entry}
                  activePlatform={platform}
                  index={cardIndex}
                />
              ))}
            </div>
          </SectionReveal>
        )}
      </section>

      <section className="nathlee-shell pb-14 sm:pb-16">
        <div className="nathlee-card relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-40"
          />
          <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="nathlee-eyebrow">Image Sources</span>
              <h2 className="mt-3 font-display text-2xl font-bold uppercase tracking-tight text-light-on-surface dark:text-on-surface sm:text-3xl">
                Every face has a source
              </h2>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              A creator photo only appears when it comes from the creator&apos;s own record, an
              approved local file, or an official public platform page.
            </p>
          </div>

          <div className="relative mt-6 grid gap-5 md:grid-cols-3">
            {[
              {
                index: '01',
                title: 'Saved profile first',
                text: 'When a creator has a profile photo on file, that photo is always shown first.',
              },
              {
                index: '02',
                title: 'Public sources only',
                text: 'TikTok, YouTube and Instagram images come only from their official public profile pages. No private pages and no unofficial downloads.',
              },
              {
                index: '03',
                title: 'Honest fallback',
                text: 'Some platforms do not share public profile photos, so those cards show a Nathlee initials mark instead of a guessed picture.',
              },
            ].map((note) => (
              <div
                key={note.index}
                className="border-t border-light-outline-variant pt-4 dark:border-outline-variant"
              >
                <span className="font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-secondary">
                  {note.index}
                </span>
                <h3 className="mt-1.5 font-display text-lg font-bold uppercase tracking-tight text-light-on-surface dark:text-on-surface">
                  {note.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  {note.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
