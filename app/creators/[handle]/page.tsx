'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowDown,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderOpen,
  Globe,
  History,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { ArtworkFrame } from '@/components/ArtworkFrame';
import { CreatorWorksGallery } from '@/components/creators/CreatorWorksGallery';
import { CuratedCreatorProfile } from '@/components/creators/CuratedCreatorProfile';
import {
  buildCreatorDirectory,
  entryMatchesUsername,
} from '@/lib/creatorDirectory';
import { creatorAliases, normalizeCreatorUsername } from '@/lib/creatorIdentity';
import {
  buildDiscoverFeedFrom,
  creationToDiscoverPost,
  discoverPostKey,
  discoverPostsForCreator,
} from '@/lib/discoverPosts';
import { SocialAccountRecord, StatsHistoryRecord } from '@/lib/data';
import {
  formatDateDisplay,
  formatExactFollowerCount,
  isSafeExternalHref,
  NATHLEE_VERIFICATION_LABELS,
  OWNERSHIP_STATUS_LABELS,
  PLATFORM_VERIFICATION_LABELS,
  SOCIAL_PLATFORMS,
  STATS_SOURCE_LABELS,
} from '@/lib/socialPlatforms';
import {
  EditorialEmptyState,
  SectionReveal,
  SkeletonProfileView,
} from '@/components/EditorialMotion';
import { FilterTabs } from '@/components/ui/FilterTabs';
import { Modal } from '@/components/ui/Modal';

type PortfolioFilter = 'all' | 'edit' | 'design';

export default function CreatorProfilePage() {
  const params = useParams<{ handle: string }>();
  const rawHandle = typeof params?.handle === 'string' ? params.handle : '';

  const {
    creators,
    creations,
    loadingData,
    setActiveCreation,
    setClaimModalOpen,
    fetchAccountStatsHistory,
  } = useUniverse();

  // Filter and modal state are keyed by handle so navigating between profiles resets them
  // without an effect-driven cascading render.
  const [filterState, setFilterState] = useState<{
    handle: string;
    value: PortfolioFilter;
  }>({ handle: rawHandle, value: 'all' });
  const portfolioFilter = filterState.handle === rawHandle ? filterState.value : 'all';
  const setPortfolioFilter = (value: PortfolioFilter) =>
    setFilterState({ handle: rawHandle, value });

  const [historyState, setHistoryState] = useState<{
    handle: string;
    account: SocialAccountRecord;
    entries: StatsHistoryRecord[];
    loading: boolean;
  } | null>(null);
  const historyModal = historyState && historyState.handle === rawHandle ? historyState : null;
  const setHistoryModal = (
    value: {
      account: SocialAccountRecord;
      entries: StatsHistoryRecord[];
      loading: boolean;
    } | null
  ) => setHistoryState(value ? { ...value, handle: rawHandle } : null);

  // Usernames are the creator identity: @Shonovar, shonovar and a connected
  // platform account all resolve to the same record.
  const requestedUsername = normalizeCreatorUsername(rawHandle);
  const creator =
    creators.find(
      (c) => normalizeCreatorUsername(c.handle) === requestedUsername
    ) ??
    creators.find((c) =>
      c.connections.some(
        (connection) =>
          normalizeCreatorUsername(connection.username) === requestedUsername
      )
    );

  const creatorIdentityAliases = useMemo(
    () =>
      creatorAliases(
        creator?.handle,
        creator?.connections.map((connection) => connection.username)
      ),
    [creator]
  );

  const ownedWorks = useMemo(() => {
    if (!creator) return [];
    const aliases = new Set(creatorIdentityAliases);
    return creations.filter(
      (work) =>
        aliases.has(normalizeCreatorUsername(work.creatorHandle)) ||
        aliases.has(normalizeCreatorUsername(work.creatorUsername))
    );
  }, [creations, creator, creatorIdentityAliases]);

  const discoverFeed = useMemo(() => buildDiscoverFeedFrom(creations), [creations]);

  // Every published Discover work credited to this creator - images,
  // artworks, videos and external posts - matched by canonical username.
  const discoverWorks = useMemo(
    () => discoverPostsForCreator(discoverFeed, creatorIdentityAliases),
    [discoverFeed, creatorIdentityAliases]
  );

  // Creations already represented in the Discover gallery are not repeated in
  // the secondary archive grid below.
  const remainingWorks = useMemo(() => {
    const discoverKeys = new Set(discoverWorks.map(discoverPostKey));
    return ownedWorks.filter((work) => {
      const post = creationToDiscoverPost(work);
      return !post || !discoverKeys.has(discoverPostKey(post));
    });
  }, [ownedWorks, discoverWorks]);

  const creatorWorks = useMemo(() => {
    if (portfolioFilter === 'all') return remainingWorks;
    return remainingWorks.filter((w) =>
      portfolioFilter === 'edit'
        ? w.category === 'edit'
        : w.category === 'design' || w.category === 'art' || w.category === 'merch'
    );
  }, [remainingWorks, portfolioFilter]);

  const portfolioTabs = useMemo(
    () => [
      { id: 'all' as const, label: 'All Works', count: remainingWorks.length },
      {
        id: 'edit' as const,
        label: 'Video Edits',
        count: remainingWorks.filter((w) => w.category === 'edit').length,
      },
      {
        id: 'design' as const,
        label: 'Graphics & Art',
        count: remainingWorks.filter(
          (w) => w.category === 'design' || w.category === 'art' || w.category === 'merch'
        ).length,
      },
    ],
    [remainingWorks]
  );

  // Curated directory identity for handles without a Nathlee registry record.
  const directoryEntry = useMemo(() => {
    if (!requestedUsername) return undefined;
    return buildCreatorDirectory(creators, creations).find((entry) =>
      entryMatchesUsername(entry, rawHandle)
    );
  }, [creators, creations, rawHandle, requestedUsername]);

  const publishedWorksCount = discoverWorks.length + remainingWorks.length;

  const openStatsHistory = async (account: SocialAccountRecord) => {
    if (!creator) return;
    setHistoryModal({ account, entries: [], loading: true });
    try {
      const entries = await fetchAccountStatsHistory(creator.id, account.id);
      setHistoryModal({ account, entries, loading: false });
    } catch {
      setHistoryModal({ account, entries: [], loading: false });
    }
  };

  if (loadingData) {
    return <SkeletonProfileView />;
  }

  if (!creator) {
    if (directoryEntry) {
      return <CuratedCreatorProfile entry={directoryEntry} />;
    }
    return (
      <div className="nathlee-shell py-20">
        <EditorialEmptyState
          eyebrow="Public Registry"
          title="Creator Profile Not Found"
          description={`There is no verified or submitted creator record for @${rawHandle || 'unknown'}. Placeholder profiles have been removed to keep directory records accurate.`}
          icon={<BadgeCheck className="h-5 w-5" />}
          actions={
            <>
              <Link href="/creators" className="nathlee-btn-primary h-11 px-5 text-[11px]">
                Back to Directory
              </Link>
              <button
                type="button"
                onClick={() => setClaimModalOpen(true)}
                className="nathlee-btn-secondary h-11 px-5 text-[11px]"
              >
                Claim This Profile
              </button>
            </>
          }
        />
      </div>
    );
  }

  const isNathLeeVerified = creator.nathleeVerificationStatus === 'nathlee_verified';

  return (
    <div>
      <div className="nathlee-shell flex flex-wrap items-center justify-between gap-3 pt-6">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant"
        >
          <Link
            href="/creators"
            className="transition-colors hover:text-light-accent-text dark:hover:text-accent"
          >
            Creator Directory
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-light-on-surface dark:text-on-surface">@{creator.handle}</span>
        </nav>
        <span className="inline-flex items-center gap-1.5 font-label text-[11px] font-semibold uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-on-surface-variant">
          <Globe className="h-3.5 w-3.5 text-secondary" />
          <span>Public Profile · Open Access</span>
        </span>
      </div>

      <section className="nathlee-shell border-b border-light-outline-variant pb-14 pt-4 dark:border-outline-variant">
        <div className="nathlee-media-frame relative h-56 rounded-[1.75rem] sm:h-72 lg:h-80">
          <ArtworkFrame
            src={creator.bannerUrl}
            alt={`${creator.name} banner`}
            variant={creator.posterVariant}
            imgClassName="object-[center_20%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
          <div className="absolute right-4 top-4 flex flex-wrap gap-2">
            {creator.isDemo && (
              <span className="rounded-full bg-error px-3 py-1 font-label text-[11px] font-semibold uppercase tracking-wider text-on-error">
                DEMO DATA
              </span>
            )}
            {isNathLeeVerified && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3 py-1 font-label text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                <BadgeCheck className="h-4 w-4 text-accent" />
                <span>NathLee Verified</span>
              </span>
            )}
          </div>
          <div className="absolute bottom-4 left-5 hidden items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Artist Passport · Vol. 04
          </div>
        </div>

        <div className="relative -mt-14 flex flex-col justify-between gap-6 px-4 sm:-mt-16 sm:px-8 lg:flex-row lg:items-end">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="h-28 w-28 shrink-0 overflow-hidden rounded-[1.6rem] border-4 border-light-background bg-light-surface-container shadow-[0_24px_50px_-20px_rgba(0,0,0,0.45)] dark:border-background dark:bg-surface-container-low sm:h-36 sm:w-36">
              <ArtworkFrame
                src={creator.avatarUrl}
                alt={creator.name}
                variant={creator.posterVariant}
                monogram={creator.monogram}
                imgClassName="object-top"
              />
            </div>
            <div className="pt-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="font-display text-4xl font-extrabold uppercase leading-[0.95] text-light-on-surface dark:text-on-surface sm:text-5xl lg:text-6xl">
                  {creator.name}
                </h1>
                {isNathLeeVerified ? (
                  <span className="inline-flex items-center gap-1 font-label text-xs font-semibold uppercase tracking-wider text-primary dark:text-secondary">
                    <BadgeCheck className="h-4 w-4" />
                    <span>NathLee Verified</span>
                  </span>
                ) : (
                  <span className="font-label text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-on-surface-variant">
                    {NATHLEE_VERIFICATION_LABELS[creator.nathleeVerificationStatus]}
                  </span>
                )}
                {creator.featured && (
                  <span className="rounded-full bg-light-accent-text/10 px-2.5 py-1 font-label text-[10px] font-semibold uppercase tracking-wider text-light-accent-text dark:bg-accent/15 dark:text-accent">
                    Featured
                  </span>
                )}
              </div>
              <p className="mt-1.5 font-label text-sm font-semibold text-secondary">
                @{creator.handle} · {creator.role}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-light-on-surface-variant dark:text-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>{creator.location}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 shrink-0" />
                  <span>Joined {creator.joinedDate}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <FolderOpen className="h-4 w-4 shrink-0" />
                  <span>
                    {publishedWorksCount} Published{' '}
                    {publishedWorksCount === 1 ? 'Work' : 'Works'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a href="#social-connections" className="nathlee-btn-primary h-11 px-5 text-[11px]">
              <span>Connected Socials</span>
              <ArrowDown className="h-4 w-4" />
            </a>
            <a href="#portfolio" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
              <span>View Portfolio</span>
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-3 rounded-2xl border border-light-outline-variant border-l-2 border-l-primary bg-light-surface/55 p-4 dark:border-white/[0.07] dark:border-l-secondary dark:bg-white/[0.025] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3 sm:items-center">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary dark:text-secondary sm:mt-0" />
            <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              <strong className="text-light-on-surface dark:text-on-surface">
                {NATHLEE_VERIFICATION_LABELS[creator.nathleeVerificationStatus]}:
              </strong>{' '}
              {isNathLeeVerified
                ? `Identity for @${creator.handle} was reviewed by NATHLEE administrators. Platform-level verification badges are tracked separately per connected account.`
                : `This profile has not yet completed NATHLEE identity verification. Matching usernames across platforms are never linked automatically without ownership review.`}
            </p>
          </div>
          <span className="whitespace-nowrap font-label text-[11px] font-semibold uppercase tabular-nums tracking-wider text-light-on-surface-variant dark:text-on-surface-variant">
            Updated: {formatDateDisplay(creator.updatedAt)}
          </span>
        </div>
      </section>

      <SectionReveal>
        <section
          id="social-connections"
          className="nathlee-shell scroll-mt-28 border-b border-light-outline-variant py-14 dark:border-outline-variant"
        >
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="nathlee-eyebrow">
                Connected Social Accounts · Each Source Shown
              </span>
              <h2 className="nathlee-section-title mt-3">Connected Platforms</h2>
            </div>
            <p className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant dark:text-on-surface-variant">
              Source shown individually per account
            </p>
          </div>

          {creator.connections.length === 0 ? (
            <EditorialEmptyState
              eyebrow="External Links"
              title="No Connected Accounts Yet"
              description="No social media accounts have been connected and reviewed for this creator yet."
              icon={<Globe className="h-5 w-5" />}
            />
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {creator.connections.map((conn) => {
                const meta = SOCIAL_PLATFORMS[conn.platform];
                return (
                  <article
                    key={conn.id}
                    className="nathlee-card nathlee-card-hover flex h-full flex-col justify-between gap-4 p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-xs font-semibold uppercase tracking-wider text-light-on-surface dark:text-on-surface">
                          {meta.label}
                        </span>
                        {conn.platformVerificationStatus === 'platform_verified' ? (
                          <span className="inline-flex items-center gap-1 font-label text-[10px] font-semibold uppercase text-primary dark:text-accent">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Platform Verified</span>
                          </span>
                        ) : (
                          <span className="font-label text-[10px] font-semibold uppercase text-light-on-surface-variant dark:text-on-surface-variant">
                            {PLATFORM_VERIFICATION_LABELS[conn.platformVerificationStatus]}
                          </span>
                        )}
                      </div>

                      <p className="mt-1.5 font-label text-xs font-semibold text-secondary">
                        @{conn.username}
                      </p>

                      <p className="mt-3.5 font-display text-3xl font-bold tabular-nums text-light-on-surface dark:text-on-surface">
                        {formatExactFollowerCount(conn.followerCount, conn.platform)}
                      </p>

                      <div className="mt-3 flex flex-col gap-1.5 font-label text-[11px] text-light-on-surface-variant dark:text-on-surface-variant">
                        <span>
                          <strong className="text-light-on-surface dark:text-on-surface">
                            Source:
                          </strong>{' '}
                          {conn.statsSourceLabel}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>
                            Last updated:{' '}
                            {conn.lastStatsUpdatedAt
                              ? formatDateDisplay(conn.lastStatsUpdatedAt)
                              : 'Not yet updated'}
                          </span>
                        </span>
                        <span>
                          <strong className="text-light-on-surface dark:text-on-surface">
                            Ownership:
                          </strong>{' '}
                          {OWNERSHIP_STATUS_LABELS[conn.ownershipStatus]}
                        </span>
                      </div>

                      {conn.note && (
                        <p className="mt-3 text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                          {conn.note}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-3 dark:border-outline-variant">
                      {isSafeExternalHref(conn.profileUrl) && (
                        <a
                          href={conn.profileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="nathlee-btn-primary h-10 w-full px-4 text-[11px]"
                        >
                          <span>View Profile</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void openStatsHistory(conn)}
                        className="nathlee-btn-secondary h-10 w-full px-4 text-[10px]"
                      >
                        <History className="h-3.5 w-3.5" />
                        <span>Statistics History</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </SectionReveal>

      <SectionReveal>
        <section className="nathlee-shell border-b border-light-outline-variant py-14 dark:border-outline-variant">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <span className="nathlee-eyebrow">About the Creator</span>
              <h2 className="nathlee-section-title mt-3">Biography &amp; Direction</h2>
            </div>
            <div className="flex flex-col gap-5 lg:col-span-8">
              <p className="font-editorial text-2xl italic leading-snug text-light-on-surface dark:text-on-surface sm:text-[28px]">
                {creator.bio || 'No biography has been added for this creator yet.'}
              </p>
              {creator.specialtyTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {creator.specialtyTags.map((tag) => (
                    <span key={tag} className="nathlee-chip">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </SectionReveal>

      <SectionReveal>
        <section
          id="portfolio"
          className="nathlee-shell scroll-mt-28 border-b border-light-outline-variant py-14 dark:border-outline-variant"
        >
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="nathlee-eyebrow">Published Works · Discover Archive</span>
              <h2 className="nathlee-section-title mt-3">
                Works by @{creator.handle}
              </h2>
            </div>
            <p className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
              {discoverWorks.length} {discoverWorks.length === 1 ? 'work' : 'works'} · synced from Discover
            </p>
          </div>

          <CreatorWorksGallery
            posts={discoverWorks}
            emptyTitle="No Published Works Yet"
            emptyDescription={`No artwork, image or video by @${creator.handle} has been published in the Discover archive yet.`}
          />
        </section>
      </SectionReveal>

      {remainingWorks.length > 0 && (
        <SectionReveal>
          <section id="other-works" className="nathlee-shell scroll-mt-28 py-14">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="nathlee-eyebrow">Other Archive Entries</span>
                <h2 className="nathlee-section-title mt-3">Creative Works</h2>
              </div>
              <FilterTabs
                tabs={portfolioTabs}
                value={portfolioFilter}
                onChange={setPortfolioFilter}
                ariaLabel="Portfolio filters"
              />
            </div>

            {creatorWorks.length === 0 ? (
              <EditorialEmptyState
                eyebrow="Portfolio"
                title="No Archived Works in This Discipline"
                description={`No other approved works are currently linked to @${creator.handle} in this discipline.`}
                icon={<FolderOpen className="h-5 w-5" />}
              />
            ) : (
              <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
                {creatorWorks.map((work) => (
                  <article
                    key={work.id}
                    onClick={() => setActiveCreation(work)}
                    className="nathlee-card nathlee-card-hover group flex cursor-pointer flex-col justify-between overflow-hidden"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-light-surface-container dark:bg-surface-container-low">
                      <ArtworkFrame
                        src={work.image}
                        alt={work.title}
                        variant={work.posterVariant}
                        code={work.categoryLabel}
                        imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-80" />
                      <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/40 px-2.5 py-1 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur-md">
                        {work.categoryLabel}
                      </span>
                      {work.duration && (
                        <span className="absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 font-label text-[10px] font-semibold tabular-nums text-white backdrop-blur-md">
                          {work.duration}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 p-5">
                      <span className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
                        {work.platform} · {work.categoryLabel}
                      </span>
                      <h3 className="mt-1.5 font-display text-2xl font-bold uppercase leading-[1.02] text-light-on-surface transition-colors group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent">
                        {work.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                        {work.description}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </SectionReveal>
      )}

      <Modal
        open={Boolean(historyModal)}
        onClose={() => setHistoryModal(null)}
        size="lg"
        eyebrow={
          historyModal
            ? `${SOCIAL_PLATFORMS[historyModal.account.platform].label} · @${historyModal.account.username}`
            : undefined
        }
        title="Statistics Update History"
        label="Statistics update history"
      >
        {historyModal && (
          <div className="px-5 py-5 sm:px-7 sm:py-6">
            {historyModal.loading ? (
              <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading statistics history">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="skeleton-shimmer h-16 rounded-xl bg-light-surface-container dark:bg-surface-container-high"
                  />
                ))}
              </div>
            ) : historyModal.entries.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-light-outline bg-light-background text-light-on-surface-variant dark:border-outline dark:bg-surface-container-low dark:text-on-surface-variant">
                  <History className="h-5 w-5" />
                </span>
                <p className="max-w-xs text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  No follower statistics updates have been recorded yet for this account.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-light-outline-variant dark:divide-outline-variant">
                {historyModal.entries.map((entry) => (
                  <li key={entry.id} className="flex flex-col gap-1 py-3.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold tabular-nums text-light-on-surface dark:text-on-surface">
                        {formatExactFollowerCount(entry.followerCount, entry.platform)}
                      </span>
                      <span className="rounded-full bg-light-surface-container px-2.5 py-1 font-label text-[10px] font-semibold uppercase tracking-wider text-secondary dark:bg-white/[0.05]">
                        {STATS_SOURCE_LABELS[entry.statsSource]}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                      {entry.note}
                    </p>
                    <span className="font-label text-[10px] uppercase tabular-nums tracking-wider text-light-on-surface-variant/80 dark:text-on-surface-variant/80">
                      {formatDateDisplay(entry.recordedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
