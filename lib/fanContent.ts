import type { Creation, CreationCategory } from '@/lib/data';
import { approvedNathLeeMediaFor } from '@/lib/nathleeMedia';

export type SocialPlatformKey = 'x' | 'tiktok' | 'instagram' | 'youtube' | 'other';

/** Social platforms supported by the media archive (community uploads are separate). */
export const ARCHIVE_SOCIAL_PLATFORMS: ReadonlyArray<SocialPlatformKey> = [
  'tiktok',
  'instagram',
  'x',
];

export function isArchivePlatform(platform: SocialPlatformKey): boolean {
  return ARCHIVE_SOCIAL_PLATFORMS.includes(platform);
}

/** The two media families the Discover archive is organized around. */
export type ArchiveMediaFamily = 'video' | 'image';

/**
 * Supported archive content types. Every entry resolves to exactly one of
 * these, so archive filters never overlap.
 */
export type ArchiveContentType =
  | 'video-reel'
  | 'video-au'
  | 'fan-video'
  | 'motion-edit'
  | 'fan-art'
  | 'poster'
  | 'illustration'
  | 'photo';

export interface ArchiveContentTypeMeta {
  id: ArchiveContentType;
  label: string;
  family: ArchiveMediaFamily;
}

export const ARCHIVE_CONTENT_TYPES: ArchiveContentTypeMeta[] = [
  { id: 'video-reel', label: 'Video Reels', family: 'video' },
  { id: 'video-au', label: 'Video AUs', family: 'video' },
  { id: 'fan-video', label: 'Fan Videos', family: 'video' },
  { id: 'motion-edit', label: 'Motion Edits', family: 'video' },
  { id: 'fan-art', label: 'Fan Art', family: 'image' },
  { id: 'poster', label: 'Posters', family: 'image' },
  { id: 'illustration', label: 'Illustrations', family: 'image' },
  { id: 'photo', label: 'Photos and Images', family: 'image' },
];

export interface DetectedSocialPost {
  platform: SocialPlatformKey;
  platformLabel: string;
  postId: string | null;
  embedUrl: string | null;
  profileUrl: string | null;
  username: string | null;
  mediaKind: 'video' | 'post' | 'unknown';
  canEmbed: boolean;
}

/** Normalized result of a server-side official oEmbed lookup. */
export type SocialOEmbedStatus = 'ok' | 'unavailable' | 'blocked' | 'unsupported' | 'error';

export interface SocialOEmbedResult {
  platform: SocialPlatformKey;
  postId: string | null;
  status: SocialOEmbedStatus;
  /** Safe, human-readable explanation - never raw platform payloads. */
  reason?: string;
  title?: string;
  caption?: string;
  authorName?: string;
  authorUsername?: string;
  authorUrl?: string;
  thumbnailUrl?: string;
  aspectRatio?: number;
  provider?: string;
  fetchedAt: string;
}

export const SOCIAL_PLATFORM_LABELS: Record<SocialPlatformKey, string> = {
  x: 'X / Twitter',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube',
  other: 'Other',
};

/** Accept only http(s) links for user-provided URLs. */
export function isSafeHttpUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Detect the platform from a pasted post URL and derive the official
 * public embed URL. No API keys, no scraping - only the IDs that are
 * already visible in the URL.
 */
export function detectSocialPost(rawUrl: string): DetectedSocialPost | null {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);

  // X / Twitter
  if (host === 'x.com' || host === 'twitter.com' || host === 'mobile.x.com' || host === 'mobile.twitter.com') {
    const statusIndex = parts.indexOf('status');
    const postId = statusIndex >= 0 ? (parts[statusIndex + 1] || '').split('?')[0] : '';
    const username = statusIndex > 0 ? parts[0] : null;
    const validId = /^\d{5,30}$/.test(postId);
    return {
      platform: 'x',
      platformLabel: SOCIAL_PLATFORM_LABELS.x,
      postId: validId ? postId : null,
      embedUrl: validId
        ? `https://platform.twitter.com/embed/Tweet.html?id=${postId}&dnt=true&theme=dark&lang=en`
        : null,
      profileUrl: username ? `https://x.com/${username}` : null,
      username,
      mediaKind: 'post',
      canEmbed: validId,
    };
  }

  // TikTok. The official player handles both /video/ and /photo/ posts, so
  // photo carousels are embeddable even though tiktok.com/oembed rejects them.
  if (host === 'tiktok.com' || host === 'm.tiktok.com' || host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    const mediaIndex = parts.findIndex((part) => part === 'video' || part === 'photo');
    const postId = mediaIndex >= 0 ? (parts[mediaIndex + 1] || '').split('?')[0] : '';
    const username = parts[0]?.startsWith('@') ? parts[0].slice(1) : null;
    const validId = /^\d{5,30}$/.test(postId);
    const isPhoto = mediaIndex >= 0 && parts[mediaIndex] === 'photo';
    return {
      platform: 'tiktok',
      platformLabel: SOCIAL_PLATFORM_LABELS.tiktok,
      postId: validId ? postId : null,
      embedUrl: validId ? buildTikTokEmbedUrl(postId) : null,
      profileUrl: username ? `https://www.tiktok.com/@${username}` : null,
      username,
      mediaKind: isPhoto ? 'post' : 'video',
      canEmbed: validId,
    };
  }

  // Instagram
  if (host === 'instagram.com' || host === 'm.instagram.com') {
    const kindIndex = parts.findIndex((part) => part === 'p' || part === 'reel' || part === 'tv');
    const kind = kindIndex >= 0 ? parts[kindIndex] : null;
    const postId = kindIndex >= 0 ? (parts[kindIndex + 1] || '').split('?')[0] : '';
    const validId = Boolean(kind && /^[A-Za-z0-9_-]{5,40}$/.test(postId));
    return {
      platform: 'instagram',
      platformLabel: SOCIAL_PLATFORM_LABELS.instagram,
      postId: validId ? postId : null,
      embedUrl: validId ? `https://www.instagram.com/${kind}/${postId}/embed/` : null,
      profileUrl: null,
      username: null,
      mediaKind: kind === 'p' ? 'post' : 'video',
      canEmbed: validId,
    };
  }

  // YouTube (existing archive platform, standard public embed)
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
    let postId = '';
    if (host === 'youtu.be') postId = parts[0] || '';
    else if (parts[0] === 'shorts') postId = parts[1] || '';
    else postId = url.searchParams.get('v') || '';
    const validId = /^[A-Za-z0-9_-]{6,20}$/.test(postId);
    return {
      platform: 'youtube',
      platformLabel: SOCIAL_PLATFORM_LABELS.youtube,
      postId: validId ? postId : null,
      embedUrl: validId ? `https://www.youtube.com/embed/${postId}` : null,
      profileUrl: null,
      username: null,
      mediaKind: 'video',
      canEmbed: validId,
    };
  }

  return {
    platform: 'other',
    platformLabel: host,
    postId: null,
    embedUrl: null,
    profileUrl: null,
    username: null,
    mediaKind: 'unknown',
    canEmbed: false,
  };
}

/**
 * Official TikTok player URL. Documented at
 * https://developers.tiktok.com/doc/embed-player - the same player serves
 * video posts and image (photo carousel) posts.
 *
 * Autoplay is intentionally omitted: it is a video-only option, can fail
 * under browser autoplay policies, and would make every card on the page play
 * at once.
 */
export function buildTikTokEmbedUrl(postId: string): string {
  // `muted=1` asks the player to start with sound off; `description=0` and
  // `music_info=0` hide the player's text overlays (caption and music strip)
  // so the embedded post stays a clean visual surface.
  return `https://www.tiktok.com/player/v1/${postId}?muted=1&description=0&music_info=0&controls=1`;
}

/** Stable de-duplication key for an external post. */
export function buildExternalKey(platform: string, postId: string): string {
  return `${platform}:${postId}`.toLowerCase();
}

/** Resolve the platform of a stored creation, preferring explicit metadata. */
export function platformKeyOf(creation: Creation): SocialPlatformKey {
  const stored = creation.platformId as SocialPlatformKey | undefined;
  if (stored && stored in SOCIAL_PLATFORM_LABELS) return stored;
  return detectSocialPost(creation.platformUrl)?.platform ?? 'other';
}

/** Official public embed URL for a stored creation, when the platform supports it. */
export function embedUrlOf(creation: Creation): string | null {
  const detected = detectSocialPost(creation.platformUrl);
  if (detected?.embedUrl) return detected.embedUrl;
  const platform = platformKeyOf(creation);
  if (!creation.externalPostId) return null;
  if (platform === 'x') {
    return `https://platform.twitter.com/embed/Tweet.html?id=${creation.externalPostId}&dnt=true&theme=dark&lang=en`;
  }
  if (platform === 'tiktok') return buildTikTokEmbedUrl(creation.externalPostId);
  if (platform === 'youtube') return `https://www.youtube.com/embed/${creation.externalPostId}`;
  return null;
}

/** True when a creation carries fan-showcase media rather than a plain archive dossier. */
export function isFanContentCreation(creation: Creation): boolean {
  return Boolean(
    creation.sourceType ||
      creation.platformId ||
      creation.externalPostId ||
      creation.mediaUrl ||
      creation.externalKey
  );
}

const VIDEO_FILE_RE = /\.(mp4|webm|ogv|ogg|mov|m4v)([?#]|$)/i;
const IMAGE_FILE_RE = /\.(png|jpe?g|gif|webp|avif|svg)([?#]|$)/i;

/**
 * Resolve how a creation's media should be rendered. Stored `mediaKind` wins,
 * then the media URL extension, then the presence of an embeddable post.
 * A video URL is never allowed to fall through to the image renderer.
 */
export function mediaKindOf(creation: Creation): Creation['mediaKind'] {
  if (creation.mediaKind) return creation.mediaKind;
  const url = creation.mediaUrl || creation.image || '';
  if (VIDEO_FILE_RE.test(url)) return 'video';
  if (IMAGE_FILE_RE.test(url)) return 'image';
  if (creation.externalPostId || creation.platformUrl) return 'embed';
  if (creation.category === 'story' || creation.category === 'wattpad') return 'text';
  return url ? 'image' : 'text';
}

export interface PermittedMedia {
  url: string;
  type: 'image' | 'video';
  /** Poster image for a video, only when a separate stored poster exists. */
  poster?: string;
}

/** Media sources may be absolute http(s) URLs or site-relative files. */
function isUsableMediaUrl(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  return isSafeHttpUrl(trimmed);
}

/**
 * Resolve the clean-tile media for a record.
 *
 * A tile is only allowed when the record carries a media file the creator
 * uploaded or confirmed permission for: an explicit `mediaUrl`, a file kind
 * of `image` or `video`, and `permissionConfirmed === true`. External posts
 * without a permitted file return `null`, so their official embed stays the
 * only surface - media is never extracted, scraped or screenshotted from an
 * embed.
 */
export function permittedMediaOf(creation: Creation): PermittedMedia | null {
  if (creation.permissionConfirmed === true) {
    const kind = mediaKindOf(creation);
    if (kind === 'image' || kind === 'video') {
      const url = (creation.mediaUrl || '').trim();
      if (isUsableMediaUrl(url)) {
        const poster =
          kind === 'video' &&
          creation.image &&
          creation.image.trim() !== url &&
          isUsableMediaUrl(creation.image)
            ? creation.image.trim()
            : undefined;
        return { url, type: kind, poster };
      }
    }
  }

  // Media the user supplied locally is approved per exact post ID in
  // lib/nathleeMedia.ts - never by filename alone.
  const postId =
    creation.externalPostId || detectSocialPost(creation.platformUrl)?.postId || null;
  return approvedNathLeeMediaFor(postId);
}

/**
 * Legacy and current fan-category ids mapped onto the supported archive
 * types. Old Firestore records keep their stored ids - nothing is migrated
 * or deleted - and are resolved here at read time.
 */
const FAN_CATEGORY_CONTENT_TYPES: Record<string, ArchiveContentType> = {
  'video-reel': 'video-reel',
  'tiktok-video': 'video-reel',
  'instagram-reel': 'video-reel',
  'video-au': 'video-au',
  'fan-au': 'video-au',
  'fan-fiction': 'video-au',
  'fan-story': 'video-au',
  'fan-video': 'fan-video',
  'x-video': 'fan-video',
  'motion-edit': 'motion-edit',
  'video-edit': 'motion-edit',
  'fan-art': 'fan-art',
  poster: 'poster',
  'fan-poster': 'poster',
  'promo-poster': 'poster',
  wallpaper: 'poster',
  'graphic-design': 'poster',
  illustration: 'illustration',
  'digital-illustration': 'illustration',
  image: 'photo',
  other: 'photo',
};

/** True when an archive entry is video-led (for the Videos-only archive view). */
export function isVideoCreation(creation: Creation): boolean {
  return contentTypeFamily(creation) === 'video';
}

/** The media family (video/image) of a stored record. */
export function contentTypeFamily(creation: Creation): ArchiveMediaFamily {
  return ARCHIVE_CONTENT_TYPES.find((type) => type.id === contentTypeOf(creation))?.family ?? 'image';
}

/**
 * Map a stored record onto one supported archive content type. Explicit
 * fan-category metadata wins, then the legacy `category`, then the platform
 * and media kind - so old records keep resolving without a schema migration.
 */
export function contentTypeOf(creation: Creation): ArchiveContentType {
  const explicit = creation.fanCategory
    ? FAN_CATEGORY_CONTENT_TYPES[creation.fanCategory]
    : undefined;
  if (explicit) return explicit;

  switch (creation.category) {
    case 'story':
    case 'wattpad':
      return 'video-au';
    case 'edit':
      return 'motion-edit';
    case 'design':
    case 'merch':
      return 'poster';
    case 'art':
      return 'fan-art';
    case 'photo':
      return 'photo';
    default:
      break;
  }

  const platform = platformKeyOf(creation);
  const isExternal = creation.sourceType === 'external' || Boolean(creation.externalPostId);
  if (isExternal) {
    if (platform === 'tiktok' || platform === 'instagram') return 'video-reel';
    if (platform === 'x') return 'fan-video';
  }
  if (mediaKindOf(creation) === 'video') return 'fan-video';
  return 'photo';
}

export function contentTypeLabel(creation: Creation): string {
  return (
    ARCHIVE_CONTENT_TYPES.find((type) => type.id === contentTypeOf(creation))?.label ||
    creation.categoryLabel
  );
}

export interface FanContentCategoryOption {
  id: string;
  label: string;
  creationCategory: CreationCategory;
}

export const FAN_CONTENT_CATEGORIES: FanContentCategoryOption[] = [
  { id: 'video-reel', label: 'Video Reels', creationCategory: 'edit' },
  { id: 'video-au', label: 'Video AUs', creationCategory: 'story' },
  { id: 'fan-video', label: 'Fan Videos', creationCategory: 'edit' },
  { id: 'fan-art', label: 'Fan Art', creationCategory: 'art' },
  { id: 'poster', label: 'Posters', creationCategory: 'design' },
  { id: 'image', label: 'Images', creationCategory: 'photo' },
];

/** Display labels for category ids that predate the consolidated taxonomy. */
const LEGACY_FAN_CATEGORY_LABELS: Record<string, string> = {
  'video-edit': 'Video Edits',
  'tiktok-video': 'TikTok Videos',
  'instagram-reel': 'Instagram Reels',
  'x-video': 'X / Twitter Videos',
  'fan-au': 'Fan AU / Alternate Universe',
  'fan-fiction': 'Fan Fiction',
  'fan-story': 'Fan Stories',
  'graphic-design': 'Graphic Design',
  'fan-poster': 'Fan Posters',
  'promo-poster': 'Promotional Posters',
  wallpaper: 'Wallpapers',
  'digital-illustration': 'Digital Illustrations',
  other: 'Other Fan Creations',
};

export function fanCategoryLabel(id: string | undefined, fallback: string): string {
  if (!id) return fallback;
  return (
    FAN_CONTENT_CATEGORIES.find((category) => category.id === id)?.label ||
    LEGACY_FAN_CATEGORY_LABELS[id] ||
    fallback
  );
}
