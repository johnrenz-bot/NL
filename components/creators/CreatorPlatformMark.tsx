import React from 'react';
import { Globe } from 'lucide-react';
import type { SocialPlatformId } from '@/lib/socialPlatforms';
import { isSupportedGlyphPlatform, PlatformGlyph } from '@/components/ui/PlatformGlyph';

/**
 * Recognizable platform glyphs for creator cards, drawn inline.
 * The five requested platforms get their public marks; other supported
 * platforms fall back to a neutral globe rather than an invented logo.
 */
export function CreatorPlatformMark({
  platform,
  className = 'h-4 w-4',
}: {
  platform: SocialPlatformId | null;
  className?: string;
}) {
  if (isSupportedGlyphPlatform(platform)) {
    return <PlatformGlyph platform={platform} className={className} />;
  }
  return <Globe aria-hidden="true" className={className} />;
}
