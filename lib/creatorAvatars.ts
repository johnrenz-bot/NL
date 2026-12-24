import type { PosterVariant } from './data';
import { SOCIAL_PLATFORMS, type SocialPlatformId } from './socialPlatforms';

/**
 * Shared vocabulary for creator profile images.
 *
 * The priority order is deliberate and enforced by the callers:
 *   1. avatar already stored on the creator record
 *   2. approved local image (explicit manifest entry below)
 *   3. public, permitted platform metadata (official embeds / public pages)
 *   4. Nathlee fallback (initials + platform mark, never a guessed photo)
 *
 * No step ever invents a person's picture. When a platform does not expose
 * public profile images, the card says so and shows the fallback.
 */

export type CreatorAvatarSource =
  | 'creator_record'
  | 'approved_local'
  | 'official_metadata'
  | 'nathlee_fallback';

export interface CreatorAvatarResolution {
  status: 'pending' | 'resolved' | 'unavailable' | 'error';
  avatarUrl?: string;
  /** Official display name, only when the platform itself returned it. */
  displayName?: string;
  source: CreatorAvatarSource;
  sourceLabel: string;
  /** True only when the image is tied to this exact account by an official source. */
  verifiedForAccount: boolean;
  reason?: string;
  fetchedAt?: string;
}

export const CREATOR_AVATAR_SOURCE_LABELS: Record<CreatorAvatarSource, string> = {
  creator_record: 'Creator record',
  approved_local: 'Approved local image',
  official_metadata: 'Official platform metadata',
  nathlee_fallback: 'Nathlee fallback',
};

/**
 * Local images that a human explicitly approved for a specific account.
 * Keys use `platform:username` (lowercase). Nothing is approved by default -
 * a matching filename alone must never be treated as approval.
 */
export const APPROVED_LOCAL_CREATOR_AVATARS: Readonly<Record<string, string>> = {
  // TikTok avatarLarger images saved locally before the signed CDN URLs expire.
  'tiktok:lymoo00n': '/images/creators/lymoo00n-tiktok.jpg',
  'tiktok:syloreah': '/images/creators/syloreah-tiktok.jpg',
  'tiktok:rnnrnjl': '/images/creators/rnnrnjl-tiktok.jpg',
  'tiktok:dollfacew.x': '/images/creators/dollfacew.x-tiktok.jpg',
};

/**
 * Platforms whose public pages can expose a profile image without an API key.
 * X is intentionally absent: it only serves preview metadata to allowlisted
 * crawler user agents, so resolving it would require impersonation or auth.
 */
export const PUBLIC_AVATAR_RESOLUTION_PLATFORMS: ReadonlyArray<SocialPlatformId> = [
  'tiktok',
  'youtube',
  'instagram',
];

export function creatorAccountKey(platform: string, username: string): string {
  return `${platform}:${username.trim().replace(/^@+/, '').toLowerCase()}`;
}

export function getApprovedLocalCreatorAvatar(
  platform: SocialPlatformId,
  username: string
): string | undefined {
  return APPROVED_LOCAL_CREATOR_AVATARS[creatorAccountKey(platform, username)];
}

export function platformDisplayLabel(platform: SocialPlatformId): string {
  return SOCIAL_PLATFORMS[platform].label;
}

/** Initials used by the Nathlee fallback - never a synthetic face. */
export function creatorMonogram(name?: string, username?: string): string {
  const cleanName = (name || '').trim();
  if (cleanName) {
    const parts = cleanName.split(/\s+/).filter(Boolean);
    const chars = (parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '');
    return chars.toUpperCase().slice(0, 3) || 'NL';
  }
  const handle = (username || '').replace(/[^a-zA-Z0-9]/g, '');
  return (handle.slice(0, 2) || 'NL').toUpperCase();
}

const FALLBACK_VARIANTS: ReadonlyArray<PosterVariant> = [
  'halftone-pink',
  'swiss-green',
  'monograph-noir',
  'polaroid-amber',
  'zine-cobalt',
  'acoustic-sage',
];

/** Deterministic decorative variant for the fallback card (not random per render). */
export function fallbackPosterVariant(seed: string): PosterVariant {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_VARIANTS[hash % FALLBACK_VARIANTS.length];
}

export function pendingAvatarResolution(): CreatorAvatarResolution {
  return {
    status: 'pending',
    source: 'nathlee_fallback',
    sourceLabel: 'Resolving image…',
    verifiedForAccount: false,
  };
}

export function fallbackAvatarResolution(reason?: string): CreatorAvatarResolution {
  return {
    status: 'unavailable',
    source: 'nathlee_fallback',
    sourceLabel: CREATOR_AVATAR_SOURCE_LABELS.nathlee_fallback,
    verifiedForAccount: false,
    reason,
  };
}

export function recordAvatarResolution(avatarUrl: string): CreatorAvatarResolution {
  return {
    status: 'resolved',
    avatarUrl,
    source: 'creator_record',
    sourceLabel: CREATOR_AVATAR_SOURCE_LABELS.creator_record,
    verifiedForAccount: false,
  };
}

export function localAvatarResolution(avatarUrl: string): CreatorAvatarResolution {
  return {
    status: 'resolved',
    avatarUrl,
    source: 'approved_local',
    sourceLabel: CREATOR_AVATAR_SOURCE_LABELS.approved_local,
    verifiedForAccount: true,
  };
}
