'use client';

import React, { useMemo, useState } from 'react';
import { FolderOpen } from 'lucide-react';
import { DiscoverPostCard } from '@/components/discover/DiscoverPostCard';
import { DiscoverPostPreview } from '@/components/discover/DiscoverPostPreview';
import { EditorialEmptyState } from '@/components/EditorialMotion';
import { FilterTabs } from '@/components/ui/FilterTabs';
import type { DiscoverPost } from '@/lib/discoverPosts';

type MediaFilter = 'all' | 'image' | 'video';

interface CreatorWorksGalleryProps {
  posts: DiscoverPost[];
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * Published-works gallery for one creator, built from the same Discover feed
 * /discover renders. Images, artworks and videos share one responsive
 * masonry, and every tile opens the existing Discover preview modal - so the
 * creator's gallery can never drift from the archive.
 */
export function CreatorWorksGallery({
  posts,
  emptyTitle = 'No Published Works Yet',
  emptyDescription = 'No artwork, image or video from this creator has been published in the Discover archive yet.',
}: CreatorWorksGalleryProps) {
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [activePost, setActivePost] = useState<DiscoverPost | null>(null);

  const counts = useMemo(
    () => ({
      all: posts.length,
      image: posts.filter((post) => post.mediaType !== 'video').length,
      video: posts.filter((post) => post.mediaType === 'video').length,
    }),
    [posts]
  );

  const filtered = useMemo(
    () =>
      filter === 'all'
        ? posts
        : posts.filter((post) =>
            filter === 'video' ? post.mediaType === 'video' : post.mediaType !== 'video'
          ),
    [posts, filter]
  );

  if (posts.length === 0) {
    return (
      <EditorialEmptyState
        eyebrow="Published Works"
        title={emptyTitle}
        description={emptyDescription}
        icon={<FolderOpen className="h-5 w-5" />}
      />
    );
  }

  const tabs: ReadonlyArray<{ id: MediaFilter; label: string; count: number }> = [
    { id: 'all', label: 'All Works', count: counts.all },
    { id: 'image', label: 'Images & Art', count: counts.image },
    { id: 'video', label: 'Videos', count: counts.video },
  ];

  return (
    <div>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <FilterTabs
          tabs={tabs}
          value={filter}
          onChange={setFilter}
          ariaLabel="Filter published works by media type"
        />
        <p className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant">
          {filtered.length} {filtered.length === 1 ? 'work' : 'works'} shown
        </p>
      </div>

      <div className="mt-6 columns-1 gap-4 sm:columns-2 sm:gap-5 lg:columns-3">
        {filtered.map((post) => (
          <DiscoverPostCard key={post.id} post={post} onOpen={setActivePost} />
        ))}
      </div>

      <DiscoverPostPreview
        post={activePost}
        posts={filtered}
        onSelectPost={setActivePost}
        onClose={() => setActivePost(null)}
      />
    </div>
  );
}
