/**
 * Registry for local NathLee-related social media files.
 *
 * Files live in `public/media/nathlee/` and are named with the real post ID
 * (`<postId>.<ext>`). A file is only ever displayed when its exact entry here
 * has `permissionConfirmed: true` - a matching filename alone never approves
 * media. Newly identified entries always start unconfirmed, and posts without
 * approved media keep their official platform embed.
 *
 * This module is intentionally dependency-free so both the archive helpers
 * and the Discover feed can read it without an import cycle.
 */

export type NathLeeMediaPlatform = 'x' | 'tiktok' | 'instagram';
export type NathLeeMediaKind = 'image' | 'video';

export interface NathLeeLocalMediaEntry {
  /** The original post ID, taken from the real post URL. */
  postId: string;
  platform: NathLeeMediaPlatform;
  /** The original creator's username, as it appears on the post. */
  creatorUsername: string;
  /** Site-relative path of the file the user provides. */
  mediaPath: string;
  mediaKind: NathLeeMediaKind;
  /** Human description of what the post actually contains. */
  mediaTypeLabel: string;
  /** Only an explicit confirmation for this exact file may flip this. */
  permissionConfirmed: boolean;
}

export const NATHLEE_MEDIA_DIRECTORY = '/media/nathlee';

/**
 * Every real NathLee-related post found in project data that can carry a
 * local media file. All entries are pending - nothing is approved yet.
 */
export const NATHLEE_LOCAL_MEDIA: NathLeeLocalMediaEntry[] = [
  {
    postId: '2131812070345920767',
    platform: 'x',
    creatorUsername: 'dnehanyjdj01004',
    mediaPath: `${NATHLEE_MEDIA_DIRECTORY}/2131812070345920767.jpg`,
    mediaKind: 'image',
    mediaTypeLabel: 'Photo post',
    permissionConfirmed: false,
  },
  {
    postId: '7715418716392983828',
    platform: 'tiktok',
    creatorUsername: 'syloreah',
    mediaPath: `${NATHLEE_MEDIA_DIRECTORY}/7715418716392983828.jpg`,
    mediaKind: 'image',
    mediaTypeLabel: 'Photo carousel (cover frame)',
    permissionConfirmed: false,
  },
  {
    postId: '7706505292145544456',
    platform: 'tiktok',
    creatorUsername: 'rnnrnjl',
    mediaPath: `${NATHLEE_MEDIA_DIRECTORY}/7706505292145544456.jpg`,
    mediaKind: 'image',
    mediaTypeLabel: 'Photo carousel (cover frame)',
    permissionConfirmed: false,
  },
  {
    postId: '7717534525953281300',
    platform: 'tiktok',
    creatorUsername: 'dollfacew.x',
    mediaPath: `${NATHLEE_MEDIA_DIRECTORY}/7717534525953281300.jpg`,
    mediaKind: 'image',
    mediaTypeLabel: 'Photo carousel (cover frame)',
    permissionConfirmed: false,
  },
];

export interface NathLeeApprovedMedia {
  url: string;
  type: 'image' | 'video';
}

/** Find the registered entry for a post, if any. */
export function nathleeLocalMediaEntryFor(
  postId: string | null | undefined
): NathLeeLocalMediaEntry | null {
  if (!postId) return null;
  return NATHLEE_LOCAL_MEDIA.find((entry) => entry.postId === postId) ?? null;
}

/**
 * Approved local media for a post. Returns null unless that exact entry has
 * been explicitly confirmed, so unconfirmed files are never displayed.
 */
export function approvedNathLeeMediaFor(
  postId: string | null | undefined
): NathLeeApprovedMedia | null {
  const entry = nathleeLocalMediaEntryFor(postId);
  if (!entry || entry.permissionConfirmed !== true) return null;
  return { url: entry.mediaPath, type: entry.mediaKind };
}
