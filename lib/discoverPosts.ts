import {
  SOCIAL_PLATFORM_LABELS,
  detectSocialPost,
  fanCategoryLabel,
  isSafeHttpUrl,
  mediaKindOf,
  platformKeyOf,
} from '@/lib/fanContent';
import {
  FAN_ARTWORKS,
  fanArtCreatorProfileUrl,
  type FanArtwork,
} from '@/lib/fanArt';
import {
  creatorAliases,
  creatorMatches,
  creatorProfileHref,
  normalizeCreatorUsername,
} from '@/lib/creatorIdentity';
import { creatorIdForUsername, userProfileAvatar } from '@/lib/creatorData';
import {
  FEATURED_EXTERNAL_STORIES,
  type Creation,
  type FeaturedExternalStory,
} from '@/lib/data';

/** Platforms the Discover social feed is limited to. */
export type DiscoverPlatform = 'x' | 'tiktok' | 'instagram';

export type DiscoverSubject = 'nathlee' | 'nathan' | 'gehlee';

/** Shape returned by public GET /api/discovery/published. */
export interface PublishedDiscoveredPost {
  id: string;
  externalKey: string;
  platform: DiscoverPlatform;
  postId: string;
  url: string;
  title: string;
  description: string;
  subject: DiscoverSubject;
  mediaType: 'photo' | 'video';
  thumbnailUrl?: string;
  aspectRatio?: number;
  creator: {
    platform: DiscoverPlatform;
    username: string;
    displayName?: string;
    avatarUrl?: string;
    profileUrl?: string;
  };
  discoveryKeyword?: string;
  firstDiscoveredAt?: string;
  lastDiscoveredAt?: string;
}

/** One real, attributed post rendered on Discover. */
export interface DiscoverPost {
  id: string;
  platform: DiscoverPlatform;
  platformLabel: string;
  /** Platform post id parsed from the original URL (never invented). */
  postId: string | null;
  /** Exact original post URL. */
  url: string;
  /** Stable creator id from the shared creator registry/directory, when known. */
  creatorId?: string;
  creatorHandle: string;
  /** Only set when the platform or curator supplies a real display name. */
  creatorDisplayName?: string;
  /** Only set when a real avatar URL is known - never a generated stand-in. */
  creatorAvatarUrl?: string;
  creatorProfileUrl?: string;
  title: string;
  description: string;
  tag: string;
  fanCategory?: string;
  source: 'curated' | 'archive' | 'discovered';
  subject?: DiscoverSubject;
  discoveryKeyword?: string;
  createdAt?: string;
  firstDiscoveredAt?: string;
  lastDiscoveredAt?: string;
  /** Grounded media kind for the card badge - derived from stored data only. */
  mediaType: 'photo' | 'video';
  /** Real stored duration (e.g. "01:42"); never estimated. */
  duration?: string;
  /** Curated local artwork used as the card image instead of a remote lookup. */
  thumbnailUrl?: string;
  /** Natural pixel dimensions when known from local assets. */
  width?: number;
  height?: number;
  /** Internal Nathlee creator profile, when the creator has one. */
  creatorProfileHref?: string;
}

export type DiscoverGalleryCategory = 'all' | 'fan-art' | 'edits' | 'videos' | 'au';

const GALLERY_CATEGORY_ALIASES: Record<string, DiscoverGalleryCategory> = {
  all: 'all',
  'fan-art': 'fan-art',
  fanart: 'fan-art',
  art: 'fan-art',
  poster: 'fan-art',
  illustration: 'fan-art',
  photo: 'fan-art',
  edits: 'edits',
  edit: 'edits',
  'motion-edit': 'edits',
  'video-edit': 'edits',
  videos: 'videos',
  video: 'videos',
  'video-reel': 'videos',
  'fan-video': 'videos',
  'x-video': 'videos',
  'tiktok-video': 'videos',
  'instagram-reel': 'videos',
  au: 'au',
  'video-au': 'au',
  'fan-au': 'au',
  'fan-story': 'au',
  'fan-fiction': 'au',
};

export function normalizeDiscoverCategory(raw: string | null | undefined): DiscoverGalleryCategory {
  if (!raw) return 'all';
  return GALLERY_CATEGORY_ALIASES[raw.trim().toLowerCase()] ?? 'all';
}

export function discoverPostCategory(
  post: DiscoverPost
): Exclude<DiscoverGalleryCategory, 'all'> {
  const cat = (post.fanCategory || '').trim().toLowerCase();
  const tag = (post.tag || '').trim().toLowerCase();
  if (
    cat === 'fan-au' ||
    cat === 'video-au' ||
    cat === 'fan-story' ||
    cat === 'fan-fiction' ||
    tag.includes('au')
  ) {
    return 'au';
  }
  if (
    cat === 'motion-edit' ||
    cat === 'video-edit' ||
    cat === 'edit' ||
    cat === 'edits' ||
    tag.includes('edit')
  ) {
    return 'edits';
  }
  if (
    post.mediaType === 'video' ||
    cat === 'video-reel' ||
    cat === 'fan-video' ||
    cat === 'x-video' ||
    cat === 'tiktok-video' ||
    cat === 'instagram-reel'
  ) {
    return 'videos';
  }
  return 'fan-art';
}

export function isDiscoverPlatform(value: string | null | undefined): value is DiscoverPlatform {
  return value === 'x' || value === 'tiktok' || value === 'instagram';
}

export function discoverPlatformLabel(platform: DiscoverPlatform): string {
  return SOCIAL_PLATFORM_LABELS[platform];
}

/** Stored categories that describe a video work. */
const VIDEO_FAN_CATEGORIES = new Set([
  'video-reel',
  'tiktok-video',
  'instagram-reel',
  'fan-video',
  'motion-edit',
  'video-edit',
  'x-video',
  'video-au',
  'fan-au',
  'fan-fiction',
  'fan-story',
]);

/**
 * Grounded media kind, in priority order: an explicit stored media kind, a
 * stored video category, then the platform URL shape. X posts without
 * explicit video metadata stay photos - the kind is never guessed.
 */
function mediaTypeOf(input: {
  url: string;
  mediaKind?: string;
  fanCategory?: string;
}): 'photo' | 'video' {
  if (input.mediaKind === 'video') return 'video';
  if (input.mediaKind === 'image') return 'photo';
  if (input.fanCategory && VIDEO_FAN_CATEGORIES.has(input.fanCategory)) return 'video';
  const detected = detectSocialPost(input.url);
  if (detected?.platform === 'tiktok' || detected?.platform === 'instagram') {
    return detected.mediaKind === 'video' ? 'video' : 'photo';
  }
  return 'photo';
}

function cleanHandle(value: string | undefined): string {
  // Keep the creator's real casing for display, but drop an optional @ and
  // accidental whitespace so the same account is never split in two.
  return (value || '').trim().replace(/^@+/, '').replace(/\s+/g, '');
}

/**
 * A stored image reference that is safe to render: an absolute https URL or a
 * site-relative asset. Video files are never accepted as images.
 */
function storedImageUrl(value: string | undefined): string | undefined {
  const url = (value || '').trim();
  if (!url) return undefined;
  if (url.startsWith('/')) return url;
  return isSafeHttpUrl(url) ? url : undefined;
}

/**
 * Pick the first real display name that is not merely the handle repeated.
 * Nothing is generated when every candidate is missing.
 */
function realDisplayName(
  handle: string,
  ...candidates: Array<string | undefined>
): string | undefined {
  const normalizedHandle = cleanHandle(handle).toLowerCase();
  for (const candidate of candidates) {
    const value = (candidate || '').trim();
    if (!value) continue;
    const normalized = value.replace(/^@+/, '').trim().toLowerCase();
    if (normalizedHandle && normalized === normalizedHandle) continue;
    return value;
  }
  return undefined;
}

/** Convert one curated external post into a feed entry. */
export function featuredStoryToDiscoverPost(story: FeaturedExternalStory): DiscoverPost | null {
  if (!isDiscoverPlatform(story.platformId)) return null;
  if (!isSafeHttpUrl(story.url)) return null;
  const detected = detectSocialPost(story.url);
  const creatorHandle = cleanHandle(story.creatorHandle);
  return {
    id: `curated-${story.id}`,
    platform: story.platformId,
    platformLabel: story.platform || SOCIAL_PLATFORM_LABELS[story.platformId],
    postId: detected?.postId ?? null,
    url: story.url.trim(),
    creatorId: creatorIdForUsername(creatorHandle),
    creatorHandle,
    creatorDisplayName: realDisplayName(creatorHandle, story.creatorDisplayName),
    creatorAvatarUrl:
      story.creatorAvatarUrl?.trim() || userProfileAvatar(creatorHandle),
    creatorProfileUrl: story.creatorProfileUrl?.trim() || undefined,
    creatorProfileHref: creatorProfileHref(creatorHandle),
    title: story.title,
    description: story.description,
    tag: story.tag,
    fanCategory:
      story.fanCategory ??
      (story.tag.toLowerCase().includes('au') ? 'fan-au' : undefined),
    source: 'curated',
    mediaType: mediaTypeOf({ url: story.url, fanCategory: story.fanCategory }),
    thumbnailUrl: story.thumbnailUrl,
    width: story.width,
    height: story.height,
  };
}

/**
 * Convert an archive record into a feed entry, but only when it is a real
 * external post on X, TikTok or Instagram with a safe original URL.
 */
export function creationToDiscoverPost(creation: Creation): DiscoverPost | null {
  const platform = platformKeyOf(creation);
  if (!isDiscoverPlatform(platform)) return null;
  if (!creation.platformUrl || !isSafeHttpUrl(creation.platformUrl)) return null;

  const detected = detectSocialPost(creation.platformUrl);
  const postId = detected?.postId ?? creation.externalPostId ?? null;
  if (!postId) return null;

  const creatorHandle = cleanHandle(creation.creatorUsername || creation.creatorHandle);
  const storedKind = mediaKindOf(creation);
  const storedImage = storedImageUrl(creation.image);
  const storedMedia = storedImageUrl(creation.mediaUrl);
  // A real stored preview already attached to the record is reused: the image
  // itself for image posts, and the stored poster for video posts.
  const thumbnailUrl =
    storedKind === 'image' ? storedMedia || storedImage : storedImage;
  return {
    id: `archive-${creation.id}`,
    platform,
    platformLabel: creation.platform || SOCIAL_PLATFORM_LABELS[platform],
    postId,
    url: creation.platformUrl.trim(),
    creatorId: creatorIdForUsername(creatorHandle),
    creatorHandle,
    creatorDisplayName: realDisplayName(
      creatorHandle,
      creation.creatorDisplayName,
      creation.creatorName
    ),
    creatorAvatarUrl:
      creation.creatorAvatarUrl?.trim() || userProfileAvatar(creatorHandle),
    creatorProfileUrl:
      creation.creatorProfileUrl?.trim() || detected?.profileUrl || undefined,
    creatorProfileHref: creatorProfileHref(creatorHandle),
    title: creation.title,
    description: creation.description,
    tag: fanCategoryLabel(creation.fanCategory, creation.categoryLabel || 'Archive'),
    fanCategory: creation.fanCategory,
    source: 'archive',
    createdAt: creation.createdAt,
    mediaType: mediaTypeOf({
      url: creation.platformUrl,
      mediaKind:
        storedKind === 'video' || storedKind === 'image' ? storedKind : creation.mediaKind,
      fanCategory: creation.fanCategory,
    }),
    duration: creation.duration?.trim() || undefined,
    thumbnailUrl,
  };
}

/**
 * Convert one archived fan artwork into a Discover entry. The local image is
 * the card thumbnail; the original X post stays the canonical source link.
 */
export function fanArtworkToDiscoverPost(artwork: FanArtwork): DiscoverPost | null {
  if (!isSafeHttpUrl(artwork.sourceUrl)) return null;
  const detected = detectSocialPost(artwork.sourceUrl);
  return {
    id: `fanart-${artwork.id}`,
    platform: 'x',
    platformLabel: SOCIAL_PLATFORM_LABELS.x,
    postId: detected?.postId ?? null,
    url: artwork.sourceUrl,
    creatorId: creatorIdForUsername(artwork.creatorUsername),
    creatorHandle: artwork.creatorUsername,
    creatorAvatarUrl: userProfileAvatar(artwork.creatorUsername),
    creatorProfileUrl: fanArtCreatorProfileUrl(artwork.creatorUsername),
    creatorProfileHref: creatorProfileHref(artwork.creatorUsername),
    title: `Fan Art · ${artwork.subject}`,
    description: `Fan artwork by @${artwork.creatorUsername}, archived in the Nathlee fan art gallery.`,
    tag: artwork.category,
    fanCategory: 'fan-art',
    source: 'curated',
    mediaType: 'photo',
    thumbnailUrl: artwork.image,
    width: artwork.width,
    height: artwork.height,
  };
}

/** Stable identity for de-duplicating the same post across sources. */
export function discoverPostKey(post: DiscoverPost): string {
  return post.postId
    ? `${post.platform}:${post.postId}`.toLowerCase()
    : post.url.trim().toLowerCase();
}

export function discoverPostSubject(post: DiscoverPost): DiscoverSubject {
  if (post.subject === 'nathlee' || post.subject === 'nathan' || post.subject === 'gehlee') {
    return post.subject;
  }
  const text = `${post.title} ${post.description} ${post.tag} ${post.discoveryKeyword || ''}`.toLowerCase();
  const hasNathLee = /\bnath\s*lee\b|#nathlee/.test(text);
  const hasNathan = /\bnathan\b|\bgarcia\b|\bnath\b/.test(text);
  const hasGehlee = /\bgehlee\b|\bdangca\b/.test(text);
  if (hasNathLee || (hasNathan && hasGehlee)) return 'nathlee';
  if (hasNathan && !hasGehlee) return 'nathan';
  if (hasGehlee && !hasNathan) return 'gehlee';
  return 'nathlee';
}

/** Convert an approved auto-discovered post into a Discover feed entry. */
export function discoveredRecordToDiscoverPost(
  record: PublishedDiscoveredPost
): DiscoverPost | null {
  if (!isDiscoverPlatform(record.platform)) return null;
  if (!isSafeHttpUrl(record.url)) return null;
  const creatorHandle = cleanHandle(record.creator?.username);
  return {
    id: `discovered-${record.id}`,
    platform: record.platform,
    platformLabel: SOCIAL_PLATFORM_LABELS[record.platform],
    postId: record.postId || null,
    url: record.url.trim(),
    creatorId: creatorIdForUsername(creatorHandle),
    creatorHandle,
    creatorDisplayName: realDisplayName(creatorHandle, record.creator?.displayName),
    creatorAvatarUrl:
      storedImageUrl(record.creator?.avatarUrl) ||
      userProfileAvatar(creatorHandle),
    creatorProfileUrl: storedImageUrl(record.creator?.profileUrl),
    creatorProfileHref:
      creatorHandle && creatorHandle.toLowerCase() !== 'unknown'
        ? creatorProfileHref(creatorHandle)
        : undefined,
    title: record.title || `Post by @${creatorHandle || 'creator'}`,
    description: record.description || '',
    tag:
      record.subject === 'nathan'
        ? 'Nathan'
        : record.subject === 'gehlee'
          ? 'Gehlee'
          : 'NathLee',
    fanCategory: record.mediaType === 'video' ? 'video-reel' : 'fan-art',
    source: 'discovered',
    subject: record.subject || 'nathlee',
    discoveryKeyword: record.discoveryKeyword,
    createdAt: record.firstDiscoveredAt || record.lastDiscoveredAt,
    firstDiscoveredAt: record.firstDiscoveredAt,
    lastDiscoveredAt: record.lastDiscoveredAt,
    mediaType: record.mediaType === 'video' ? 'video' : 'photo',
    thumbnailUrl: storedImageUrl(record.thumbnailUrl),
  };
}

/**
 * Curated posts keep their editorial order; archive posts follow, newest
 * first (the archive context already sorts them), then approved auto-discovered
 * posts. A post is never shown twice.
 */
export function buildDiscoverFeed(
  curated: DiscoverPost[],
  archive: DiscoverPost[],
  discovered: DiscoverPost[] = []
): DiscoverPost[] {
  const seen = new Set<string>();
  const feed: DiscoverPost[] = [];
  for (const post of [...curated, ...archive, ...discovered]) {
    const key = discoverPostKey(post);
    if (seen.has(key)) continue;
    seen.add(key);
    feed.push(post);
  }
  return feed;
}

/**
 * Every Discover entry credited to a creator, matched by canonical username.
 *
 * The same helper powers /discover previews, /creators profiles and the
 * landing page, so a creator's gallery is always the real Discover feed -
 * never a separately maintained list. Pass every known alias (site handle and
 * connected platform usernames) so one creator is never split across records.
 */
export function discoverPostsForCreator(
  posts: DiscoverPost[],
  aliases: string | Array<string | null | undefined> | null | undefined
): DiscoverPost[] {
  const keys = new Set(
    creatorAliases(Array.isArray(aliases) ? aliases : [aliases])
  );
  if (keys.size === 0) return [];
  return posts.filter((post) => keys.has(normalizeCreatorUsername(post.creatorHandle)));
}

/** True when a Discover entry is credited to this exact creator identity. */
export function discoverPostMatchesCreator(
  post: DiscoverPost,
  alias: string | null | undefined
): boolean {
  return creatorMatches(post.creatorHandle, alias);
}

/**
 * The static Discover entries (curated external posts + archived fan art)
 * shared by /discover and the landing page. Computed once from the existing
 * registries - never a second dataset.
 */
export const CURATED_DISCOVER_POSTS: DiscoverPost[] = [
  ...FEATURED_EXTERNAL_STORIES.map(featuredStoryToDiscoverPost),
  ...FAN_ARTWORKS.map(fanArtworkToDiscoverPost),
].filter((post): post is DiscoverPost => post !== null);

/** Live archive entries derived from the published creation records. */
export function archiveDiscoverPosts(creations: Creation[]): DiscoverPost[] {
  return creations
    .map(creationToDiscoverPost)
    .filter((post): post is DiscoverPost => post !== null);
}

/** Complete Discover feed: curated entries, then live archive, deduplicated. */
export function buildDiscoverFeedFrom(creations: Creation[]): DiscoverPost[] {
  return buildDiscoverFeed(CURATED_DISCOVER_POSTS, archiveDiscoverPosts(creations));
}

/**
 * Pick an editorial exhibition subset from the Discover feed.
 *
 * Entries with actual media are preferred; the rest of the pool is walked in
 * round-robin buckets of platform + media kind so one platform never fills the
 * whole wall. The bucket offset is derived from the pool size, so adding a new
 * Discover entry rotates the selection automatically - no second curation list.
 */
export function selectExhibitionPosts(
  posts: DiscoverPost[],
  limit = 7
): DiscoverPost[] {
  if (limit <= 0 || posts.length === 0) return [];

  // Media-backed entries lead, but unbacked entries stay in the pool so a
  // brand-new archive record can still surface before its preview resolves.
  const withMedia = posts.filter((post) => Boolean(post.thumbnailUrl));
  const withoutMedia = posts.filter((post) => !post.thumbnailUrl);
  const pool =
    withMedia.length >= Math.min(limit, 3) ? [...withMedia, ...withoutMedia] : posts;

  const buckets = new Map<string, DiscoverPost[]>();
  for (const post of pool) {
    const key = `${post.platform}:${post.mediaType}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(post);
    else buckets.set(key, [post]);
  }

  const order = Array.from(buckets.values());
  const start = pool.length % order.length;
  const selected: DiscoverPost[] = [];

  for (let round = 0; selected.length < limit; round += 1) {
    let added = false;
    for (let index = 0; index < order.length && selected.length < limit; index += 1) {
      const bucket = order[(index + start) % order.length];
      const post = bucket[round];
      if (!post) continue;
      selected.push(post);
      added = true;
    }
    if (!added) break;
  }

  // The newest archive record (the archive context is newest-first) is always
  // represented, so a newly added Discover entry appears without a redeploy.
  const newestArchive = posts.find((post) => post.source === 'archive');
  if (newestArchive && !selected.some((post) => post.id === newestArchive.id)) {
    if (selected.length >= limit) selected.pop();
    selected.push(newestArchive);
  }

  return selected;
}
