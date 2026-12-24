'use client';

import React from 'react';
import { LivingPosterCard } from '@/components/creators/LivingPosterCard';
import type { CreatorDirectoryEntry } from '@/lib/creatorDirectory';

/**
 * Reuses the shared LivingPosterCard component so Featured Creators on the
 * homepage and Creator Files on `/creators` share identical hover/focus/touch
 * behavior and the same Living Poster visual system.
 */
export function HomeCreatorCard({
  entry,
  className = '',
  index = 0,
}: {
  entry: CreatorDirectoryEntry;
  className?: string;
  index?: number;
}) {
  return (
    <LivingPosterCard entry={entry} activePlatform="all" className={className} index={index} />
  );
}
