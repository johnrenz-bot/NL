import React from 'react';
import { SocialEmbed } from '@/components/fancontent/SocialEmbed';
import type { FeaturedExternalStory } from '@/lib/data';

/**
 * One curated external post on the Stories page. The official embed supplies
 * the author header and the single "Open original" link - no second creator
 * row, no invented avatar or display name.
 */
export function FeaturedStoryCard({ feature }: { feature: FeaturedExternalStory }) {
  return (
    <article className="group w-full max-w-[325px]">
      <SocialEmbed
        platform={feature.platformId}
        postUrl={feature.url}
        creatorLabel={feature.creatorDisplayName || `@${feature.creatorHandle}`}
        autoLoad
      />
      <div className="mt-2 flex items-center justify-between gap-2 px-1 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-white/40">
        <span>{feature.platform}</span>
        <span>{feature.tag}</span>
      </div>
    </article>
  );
}
