import type { DiscoverPlatform } from '@/lib/discoverPosts';
import { NATHLEE_LOCAL_MEDIA, approvedNathLeeMediaFor } from '@/lib/nathleeMedia';

/**
 * Local media mapping for real Discover posts.
 *
 * The registry of prepared files lives in `lib/nathleeMedia.ts` so the
 * Discover feed and the shared archive media surfaces agree on one source of
 * truth. A file only proves that a file exists. `permissionConfirmed` records
 * the separate, explicit permission of the original creator, so it starts
 * (and stays) `false` until that permission is confirmed. Nothing in this
 * module ever flips it automatically, and a matching post id in the filename
 * is not treated as permission.
 */
export interface DiscoverLocalMedia {
  postId: string;
  platform: DiscoverPlatform;
  /** Site-relative path: /media/nathlee/POST_ID.{jpg,png,webp,mp4,webm} */
  mediaPath: string;
  permissionConfirmed: boolean;
}

export type DiscoverMediaType = 'image' | 'video';

export interface ApprovedDiscoverMedia extends DiscoverLocalMedia {
  mediaType: DiscoverMediaType;
}

/**
 * Prepared media slots for the real posts currently in the Discover feed.
 * Every entry is unpermitted until the creator explicitly approves reuse.
 */
export const DISCOVER_LOCAL_MEDIA: DiscoverLocalMedia[] = NATHLEE_LOCAL_MEDIA.map(
  (entry) => ({
    postId: entry.postId,
    platform: entry.platform,
    mediaPath: entry.mediaPath,
    permissionConfirmed: entry.permissionConfirmed,
  })
);

/** The prepared slot for a post, whether or not it is permitted. */
export function localMediaForPost(
  platform: DiscoverPlatform,
  postId: string | null | undefined
): DiscoverLocalMedia | null {
  if (!postId) return null;
  return (
    DISCOVER_LOCAL_MEDIA.find(
      (entry) => entry.platform === platform && entry.postId === postId
    ) ?? null
  );
}

/**
 * The only way local media reaches the page: an exact platform + post id
 * match whose mapping entry has `permissionConfirmed === true`.
 */
export function approvedLocalMediaForPost(
  platform: DiscoverPlatform,
  postId: string | null | undefined
): ApprovedDiscoverMedia | null {
  const entry = localMediaForPost(platform, postId);
  if (!entry) return null;
  // The permission gate itself is shared with the archive media helpers.
  const approved = approvedNathLeeMediaFor(postId);
  if (!approved) return null;
  if (!entry.mediaPath.startsWith('/media/nathlee/')) return null;
  return { ...entry, mediaType: approved.type };
}
