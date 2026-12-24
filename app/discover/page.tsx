'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowDownUp, ArrowUpRight, ChevronDown, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { DiscoverCarousel } from '@/components/discover/DiscoverCarousel';
import { DiscoverHero } from '@/components/discover/DiscoverHero';
import { DiscoverPostCard } from '@/components/discover/DiscoverPostCard';
import { DiscoverPostPreview } from '@/components/discover/DiscoverPostPreview';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import { FilterTabs } from '@/components/ui/FilterTabs';
import { SectionReveal, SkeletonCardGrid } from '@/components/EditorialMotion';
import { fetchPublishedDiscoveredPosts } from '@/lib/discovery/publishedClient';
import styles from './discover.module.css';
import {
  buildDiscoverFeed,
  discoverPostCategory,
  discoverPostSubject,
  discoveredRecordToDiscoverPost,
  normalizeDiscoverCategory,
  archiveDiscoverPosts,
  CURATED_DISCOVER_POSTS,
  type DiscoverGalleryCategory,
  type DiscoverPlatform,
  type DiscoverPost,
  type DiscoverSubject,
  type PublishedDiscoveredPost,
} from '@/lib/discoverPosts';

type PlatformFilter = 'all' | DiscoverPlatform;
type SubjectFilter = 'all' | DiscoverSubject;
type SortOrder = 'newest' | 'oldest';

const INITIAL_VISIBLE_COUNT = 24;

function normalizePlatformFilter(raw: string | null): PlatformFilter {
  return raw === 'x' || raw === 'tiktok' || raw === 'instagram' ? raw : 'all';
}

function normalizeSubjectFilter(raw: string | null): SubjectFilter {
  return raw === 'nathlee' || raw === 'nathan' || raw === 'gehlee' ? raw : 'all';
}

function normalizeSortOrder(raw: string | null): SortOrder {
  return raw === 'oldest' ? 'oldest' : 'newest';
}

function parseTimestamp(value: string | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function DiscoverContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const searchParamCategory = normalizeDiscoverCategory(searchParams.get('category'));
  const searchParamPlatform = normalizePlatformFilter(searchParams.get('platform'));
  const searchParamSubject = normalizeSubjectFilter(searchParams.get('subject'));
  const searchParamQuery = searchParams.get('q') || '';
  const searchParamSort = normalizeSortOrder(searchParams.get('sort'));
  const searchParamItem = searchParams.get('item') || '';

  const { creations, loadingData, setSubmitModalOpen } = useUniverse();

  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>(searchParamSubject);
  const [prevSearchSubject, setPrevSearchSubject] = useState(searchParamSubject);
  if (prevSearchSubject !== searchParamSubject) {
    setPrevSearchSubject(searchParamSubject);
    setSubjectFilter(searchParamSubject);
  }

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

  const [categoryFilter, setCategoryFilter] =
    useState<DiscoverGalleryCategory>(searchParamCategory);
  const [prevSearchCategory, setPrevSearchCategory] = useState(searchParamCategory);
  if (prevSearchCategory !== searchParamCategory) {
    setPrevSearchCategory(searchParamCategory);
    setCategoryFilter(searchParamCategory);
  }

  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>(searchParamPlatform);
  const [prevSearchPlatform, setPrevSearchPlatform] = useState(searchParamPlatform);
  if (prevSearchPlatform !== searchParamPlatform) {
    setPrevSearchPlatform(searchParamPlatform);
    setPlatformFilter(searchParamPlatform);
  }

  const [query, setQuery] = useState(searchParamQuery);
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchParamQuery);
  if (prevSearchQuery !== searchParamQuery) {
    setPrevSearchQuery(searchParamQuery);
    setQuery(searchParamQuery);
  }

  const [sortOrder, setSortOrder] = useState<SortOrder>(searchParamSort);
  const [prevSearchSort, setPrevSearchSort] = useState(searchParamSort);
  if (prevSearchSort !== searchParamSort) {
    setPrevSearchSort(searchParamSort);
    setSortOrder(searchParamSort);
  }

  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [isStuck, setIsStuck] = useState(false);
  const filterSentinelRef = useRef<HTMLDivElement>(null);

  // Tracks whether the compact filter bar is pinned under the navbar, so the
  // page-colored backdrop only paints while it is stuck.
  useEffect(() => {
    const sentinel = filterSentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsStuck(!entry.isIntersecting),
      { rootMargin: '-72px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // Archive records join the gallery only when they are real X/TikTok/Instagram
  // posts; the same post is never listed twice.
  const archivePosts = useMemo(
    () => archiveDiscoverPosts(creations),
    [creations]
  );

  const discoveredPosts = useMemo(
    () =>
      discoveredRecords
        .map(discoveredRecordToDiscoverPost)
        .filter((post): post is DiscoverPost => post !== null),
    [discoveredRecords]
  );

  const posts = useMemo(
    () => buildDiscoverFeed(CURATED_DISCOVER_POSTS, archivePosts, discoveredPosts),
    [archivePosts, discoveredPosts]
  );

  // The only surface that mounts an official embed; derived from ?item=.
  const activePost = useMemo(
    () =>
      searchParamItem
        ? posts.find((post) => post.id === searchParamItem) ?? null
        : null,
    [searchParamItem, posts]
  );

  const updateUrlParams = useCallback(
    (updates: Record<string, string | null>, mode: 'replace' | 'push' = 'replace') => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const qs = next.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      if (mode === 'push') {
        router.push(target, { scroll: false });
      } else {
        router.replace(target, { scroll: false });
      }
    },
    [pathname, router, searchParams]
  );

  const handleCategoryChange = (nextCategory: DiscoverGalleryCategory) => {
    setCategoryFilter(nextCategory);
    setVisibleCount(INITIAL_VISIBLE_COUNT);
    updateUrlParams({ category: nextCategory === 'all' ? null : nextCategory });
  };

  const handlePlatformChange = (nextPlatform: PlatformFilter) => {
    setPlatformFilter(nextPlatform);
    setVisibleCount(INITIAL_VISIBLE_COUNT);
    updateUrlParams({ platform: nextPlatform === 'all' ? null : nextPlatform });
  };

  const handleSubjectChange = (nextSubject: SubjectFilter) => {
    setSubjectFilter(nextSubject);
    setVisibleCount(INITIAL_VISIBLE_COUNT);
    updateUrlParams({ subject: nextSubject === 'all' ? null : nextSubject });
  };

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setVisibleCount(INITIAL_VISIBLE_COUNT);
    updateUrlParams({ q: nextQuery.trim() ? nextQuery : null });
  };

  const handleSortChange = (nextSort: SortOrder) => {
    setSortOrder(nextSort);
    updateUrlParams({ sort: nextSort === 'newest' ? null : nextSort });
  };

  const openedViaModalPushRef = useRef(false);

  const handleOpenPost = useCallback(
    (post: DiscoverPost) => {
      openedViaModalPushRef.current = true;
      updateUrlParams({ item: post.id }, 'push');
    },
    [updateUrlParams]
  );

  const handleSelectPost = useCallback(
    (post: DiscoverPost) => {
      updateUrlParams({ item: post.id }, 'replace');
    },
    [updateUrlParams]
  );

  const handleClosePost = useCallback(() => {
    if (openedViaModalPushRef.current) {
      openedViaModalPushRef.current = false;
      router.back();
      return;
    }
    updateUrlParams({ item: null }, 'replace');
  }, [router, updateUrlParams]);

  const platformCounts = useMemo(() => {
    const counts: Record<PlatformFilter, number> = {
      all: posts.length,
      x: 0,
      tiktok: 0,
      instagram: 0,
    };
    for (const post of posts) {
      counts[post.platform] += 1;
    }
    return counts;
  }, [posts]);

  const platformTabs: ReadonlyArray<{
    id: PlatformFilter;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: 'All Works', count: platformCounts.all },
    { id: 'x', label: 'X', count: platformCounts.x },
    { id: 'tiktok', label: 'TikTok', count: platformCounts.tiktok },
    { id: 'instagram', label: 'Instagram', count: platformCounts.instagram },
  ];

  const categoryCounts = useMemo(() => {
    const countsByCat: Record<DiscoverGalleryCategory, number> = {
      all: posts.length,
      'fan-art': 0,
      edits: 0,
      videos: 0,
      au: 0,
    };
    for (const post of posts) {
      countsByCat[discoverPostCategory(post)] += 1;
    }
    return countsByCat;
  }, [posts]);

  const featuredArtworks = useMemo(
    () => posts.filter((post) => Boolean(post.thumbnailUrl)),
    [posts]
  );

  const scrollToGallery = useCallback(() => {
    const el = document.getElementById('discover-gallery');
    if (!el) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }, []);

  const hasUsableDates = useMemo(
    () => posts.filter((post) => parseTimestamp(post.createdAt) !== null).length >= 2,
    [posts]
  );

  const categoryTabs: ReadonlyArray<{
    id: DiscoverGalleryCategory;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: 'All', count: categoryCounts.all },
    { id: 'fan-art', label: 'Fan Art', count: categoryCounts['fan-art'] },
    { id: 'edits', label: 'Edits', count: categoryCounts.edits },
    { id: 'videos', label: 'Videos', count: categoryCounts.videos },
    { id: 'au', label: 'AU', count: categoryCounts.au },
  ];

  const subjectCounts = useMemo(() => {
    const counts: Record<SubjectFilter, number> = {
      all: posts.length,
      nathlee: 0,
      nathan: 0,
      gehlee: 0,
    };
    for (const post of posts) {
      counts[discoverPostSubject(post)] += 1;
    }
    return counts;
  }, [posts]);

  const subjectTabs: ReadonlyArray<{
    id: SubjectFilter;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: 'All Subjects', count: subjectCounts.all },
    { id: 'nathlee', label: 'NathLee', count: subjectCounts.nathlee },
    { id: 'nathan', label: 'Nathan', count: subjectCounts.nathan },
    { id: 'gehlee', label: 'Gehlee', count: subjectCounts.gehlee },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = posts.filter((post) => {
      if (categoryFilter !== 'all' && discoverPostCategory(post) !== categoryFilter) {
        return false;
      }
      if (platformFilter !== 'all' && post.platform !== platformFilter) return false;
      if (subjectFilter !== 'all' && discoverPostSubject(post) !== subjectFilter) return false;
      if (!q) return true;
      return [
        post.title,
        post.description,
        post.tag,
        post.fanCategory || '',
        post.creatorHandle,
        post.creatorHandle ? `@${post.creatorHandle}` : '',
        post.creatorDisplayName || '',
        post.platformLabel,
        post.discoveryKeyword || '',
      ].some((value) => value.toLowerCase().includes(q));
    });

    if (!hasUsableDates) return matched;

    return [...matched].sort((a, b) => {
      const aTime = parseTimestamp(a.createdAt);
      const bTime = parseTimestamp(b.createdAt);
      if (aTime === null && bTime === null) return 0;
      if (aTime === null) return 1;
      if (bTime === null) return -1;
      return sortOrder === 'oldest' ? aTime - bTime : bTime - aTime;
    });
  }, [posts, categoryFilter, platformFilter, subjectFilter, query, hasUsableDates, sortOrder]);

  const visiblePosts = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );
  const remainingCount = Math.max(0, filtered.length - visiblePosts.length);

  const emptyTitle =
    query.trim().length > 0
      ? 'No matching works'
      : categoryFilter !== 'all'
        ? 'No works in this category yet'
        : 'No works here yet';

  // Keep a selected option visible even when its count drops to zero.
  const platformTabsShown = platformTabs.filter(
    (tab) => tab.count > 0 || tab.id === platformFilter
  );
  const typeOptions = categoryTabs.filter(
    (tab) => tab.count > 0 || tab.id === categoryFilter
  );
  const subjectOptions = subjectTabs.filter(
    (tab) => tab.count > 0 || tab.id === subjectFilter
  );
  const activeFilterCount =
    (platformFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0) +
    (subjectFilter !== 'all' ? 1 : 0);

  const typeField = (
    <label
      className={`${styles.filterField} ${categoryFilter !== 'all' ? styles.filterFieldActive : ''}`}
    >
      <span className={styles.filterFieldLabel}>Type</span>
      <select
        value={categoryFilter}
        onChange={(event) =>
          handleCategoryChange(event.target.value as DiscoverGalleryCategory)
        }
        aria-label="Filter by type"
        className={styles.filterSelect}
      >
        {typeOptions.map((tab) => (
          <option key={tab.id} value={tab.id}>
            {tab.label}
          </option>
        ))}
      </select>
      <ChevronDown className={styles.filterFieldChevron} aria-hidden="true" />
    </label>
  );

  const subjectField = (
    <label
      className={`${styles.filterField} ${subjectFilter !== 'all' ? styles.filterFieldActive : ''}`}
    >
      <span className={styles.filterFieldLabel}>Subject</span>
      <select
        value={subjectFilter}
        onChange={(event) => handleSubjectChange(event.target.value as SubjectFilter)}
        aria-label="Filter by subject"
        className={styles.filterSelect}
      >
        {subjectOptions.map((tab) => (
          <option key={tab.id} value={tab.id}>
            {tab.label}
          </option>
        ))}
      </select>
      <ChevronDown className={styles.filterFieldChevron} aria-hidden="true" />
    </label>
  );

  const sortButton = hasUsableDates ? (
    <button
      type="button"
      onClick={() => handleSortChange(sortOrder === 'newest' ? 'oldest' : 'newest')}
      aria-label={`Sort order: ${sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}`}
      className={styles.filterSort}
    >
      <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{sortOrder === 'newest' ? 'Newest' : 'Oldest'}</span>
    </button>
  ) : null;

  const platformTabsNode = (
    <FilterTabs
      tabs={platformTabsShown}
      value={platformFilter}
      onChange={handlePlatformChange}
      ariaLabel="Filter gallery by platform"
      className={styles.filterPlatformTabs}
    />
  );

  return (
    <div className="bg-light-background dark:bg-[#0A0A0A]">
      {/* Curated editorial hero */}
      <DiscoverHero
        artworks={featuredArtworks}
        onOpenPost={handleOpenPost}
        onExplore={scrollToGallery}
        onSubmit={() => setSubmitModalOpen(true)}
      />

      {/* Featured horizontal artwork carousel */}
      <DiscoverCarousel artworks={featuredArtworks} onOpenPost={handleOpenPost} />

      {isStuck && <div aria-hidden="true" className={styles.filterBackdrop} />}

      {/* Compact gallery filter bar */}
      <div ref={filterSentinelRef} aria-hidden="true" className="h-px w-full" />
      <div id="discover-gallery" className={styles.filterSticky}>
        <div className={styles.filterBar}>
          <div className={styles.filterDesktop}>
            {platformTabsNode}
            <span className={styles.filterDivider} aria-hidden="true" />
            {typeField}
            {subjectField}
            {sortButton}
          </div>

          <div className={styles.filterSearch}>
            <Search className={styles.filterSearchIcon} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder="Search creator, title, or tag…"
              aria-label="Search gallery by creator username, title, caption, or tag"
              className={styles.filterSearchInput}
            />
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            aria-controls="discover-filter-panel"
            className={`${styles.filterToggle} ${activeFilterCount > 0 ? styles.filterToggleActive : ''}`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && (
              <span className={styles.filterBadge}>{activeFilterCount}</span>
            )}
          </button>

          <span className={styles.filterCount} aria-live="polite">
            {loadingData ? 'Loading…' : `${filtered.length} of ${posts.length}`}
          </span>

          {filtersOpen && (
            <div id="discover-filter-panel" className={styles.filterPanel}>
              <div>
                <span className={styles.filterPanelLabel}>Platform</span>
                <div className="mt-1.5">{platformTabsNode}</div>
              </div>
              <div className={styles.filterPanelRow}>
                <span className={styles.filterPanelLabel}>Type</span>
                {typeField}
              </div>
              <div className={styles.filterPanelRow}>
                <span className={styles.filterPanelLabel}>Subject</span>
                {subjectField}
              </div>
              {sortButton && <div className={styles.filterPanelRow}>{sortButton}</div>}
            </div>
          )}
        </div>
      </div>

      {/* Gallery */}
      <section className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 xl:px-8">
        <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-light-outline-variant/60 pb-3 dark:border-white/[0.06]">
          <h2 className="font-display text-xl font-bold uppercase tracking-tight text-light-on-surface dark:text-white sm:text-2xl">
            Archive{' '}
            <span className="font-editorial font-semibold italic normal-case text-primary">
              collection
            </span>
          </h2>
          <span className="font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
            {filtered.length} {filtered.length === 1 ? 'work' : 'works'}
          </span>
        </div>

        <div className="relative w-full">
          {loadingData && posts.length === 0 ? (
            <SkeletonCardGrid
              count={6}
              columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
              aspect="aspect-[4/5]"
            />
          ) : filtered.length === 0 ? (
            <div className="nathlee-card flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full border border-light-outline bg-light-surface-container text-light-on-surface dark:border-white/10 dark:bg-white/[0.04] dark:text-on-surface">
                <PlatformMark
                  platform={platformFilter === 'all' ? 'other' : platformFilter}
                  className="h-5 w-5"
                />
              </span>
              <h2 className="font-display text-2xl font-bold uppercase leading-none text-light-on-surface dark:text-on-surface">
                {emptyTitle}
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                Nothing is invented to fill this space. Real NathLee works appear here as they are
                published and credited.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {categoryFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('all')}
                    className="nathlee-btn-secondary h-10 px-4 text-[10px]"
                  >
                    Show all works
                  </button>
                )}
                {query.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleQueryChange('')}
                    className="nathlee-btn-secondary h-10 px-4 text-[10px]"
                  >
                    Clear search
                  </button>
                )}
                {platformFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPlatformFilter('all');
                      updateUrlParams({ platform: null });
                    }}
                    className="nathlee-btn-secondary h-10 px-4 text-[10px]"
                  >
                    All platforms
                  </button>
                )}
              </div>
            </div>
          ) : (
            <SectionReveal>
              <div
                data-lightbox-gallery="discover-gallery"
                className="columns-1 gap-4 sm:columns-2 sm:gap-5 lg:columns-3"
              >
                {visiblePosts.map((post) => (
                  <DiscoverPostCard
                    key={post.id}
                    post={post}
                    onOpen={handleOpenPost}
                  />
                ))}
              </div>

              {remainingCount > 0 && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) => prev + INITIAL_VISIBLE_COUNT)
                    }
                    className="nathlee-btn-secondary h-11 px-6 text-[11px]"
                  >
                    Load more ({remainingCount} remaining)
                  </button>
                </div>
              )}
            </SectionReveal>
          )}

          <div className="mt-8 grid gap-5 border-t border-light-outline-variant pt-7 dark:border-outline-variant sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-light-accent-text dark:text-accent"
                aria-hidden="true"
              />
              <p className="max-w-2xl text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                Every work is credited to its creator. Official X, TikTok and Instagram posts open in
                a preview powered by the platform&apos;s own player, shown untouched and fully
                interactive. A matching filename is never treated as permission.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href="/fan-art" className="nathlee-arrow-link">
                Fan art gallery
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href="/creators" className="nathlee-arrow-link">
                Explore creators
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* One shared ImagePreview powers this viewer; the page keeps ownership
          of the ?item= deep link and the surrounding data. */}
      <DiscoverPostPreview
        post={activePost}
        posts={filtered}
        morePosts={posts}
        discoveredRecords={discoveredRecords}
        onSelectPost={handleSelectPost}
        onClose={handleClosePost}
      />
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense
      fallback={
        <div className="nathlee-shell py-16">
          <SkeletonCardGrid
            count={6}
            columns="grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
            aspect="aspect-[4/3]"
          />
        </div>
      }
    >
      <DiscoverContent />
    </Suspense>
  );
}
