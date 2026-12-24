import React from 'react';
import { Upload } from 'lucide-react';
import type { SocialPlatformKey } from '@/lib/fanContent';
import { isSupportedGlyphPlatform, PlatformGlyph } from '@/components/ui/PlatformGlyph';

/**
 * Recognizable platform glyphs drawn inline (no external brand assets).
 * X, TikTok, Instagram and YouTube render as their public marks;
 * community uploads use the upload glyph.
 */
export function PlatformMark({
  platform,
  className = 'h-4 w-4',
}: {
  platform: SocialPlatformKey;
  className?: string;
}) {
  if (isSupportedGlyphPlatform(platform)) {
    return <PlatformGlyph platform={platform} className={className} />;
  }
  return <Upload aria-hidden="true" className={className} />;
}
