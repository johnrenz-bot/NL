import {
  NathLeeVerificationStatus,
  OwnershipStatus,
  PlatformVerificationStatus,
  SocialPlatformId,
  StatsSource,
  SyncStatus,
} from './socialPlatforms';

export type CreationCategory =
  | 'design'
  | 'edit'
  | 'story'
  | 'art'
  | 'photo'
  | 'merch'
  | 'project'
  | 'wattpad';

export type PosterVariant =
  | 'halftone-pink'
  | 'swiss-green'
  | 'monograph-noir'
  | 'polaroid-amber'
  | 'zine-cobalt'
  | 'acoustic-sage';

/** Where a showcase entry came from. */
export type FanContentSourceType = 'external' | 'upload' | 'curated';
/** Moderation state for showcase entries. */
export type FanContentStatus = 'pending' | 'approved' | 'rejected' | 'needs_correction';
export type FanMediaKind = 'embed' | 'image' | 'video' | 'text';

export interface Creation {
  id: string;
  title: string;
  creatorHandle: string;
  creatorName: string;
  category: CreationCategory;
  categoryLabel: string;
  platform: string;
  platformUrl: string;
  fandom: string;
  description: string;
  savesCount: number;
  viewsCount: number;
  featured?: boolean;
  trendingRank?: number;
  trendingMetric?: string;
  addedAgo: string;
  createdAt: string;
  image?: string;
  posterVariant?: PosterVariant;
  posterCode?: string;
  duration?: string;
  editType?: 'FMV' | 'Velocity' | '4K Stage';
  storyTags?: Array<'campus' | 'slowburn' | 'completed'>;
  storyStatus?: 'COMPLETED' | 'ONGOING';
  storySubgenre?: string;
  language?: string;
  chapters?: number;

  /* --- Fan Creation Showcase (optional; older records omit these) --- */
  sourceType?: FanContentSourceType;
  fanCategory?: string;
  platformId?: string;
  externalPostId?: string;
  externalKey?: string;
  creatorUsername?: string;
  creatorDisplayName?: string;
  creatorAvatarUrl?: string;
  creatorProfileUrl?: string;
  mediaUrl?: string;
  mediaKind?: FanMediaKind;
  status?: FanContentStatus;
  published?: boolean;
  curatedByAdmin?: boolean;
  submittedByUid?: string;
  submittedByHandle?: string;
  permissionConfirmed?: boolean;

  /* --- Automated Discovery metadata (optional; older records omit these) --- */
  discoverySource?: 'manual' | 'automated';
  subject?: 'nathlee' | 'nathan' | 'gehlee';
  firstDiscoveredAt?: string;
  lastDiscoveredAt?: string;
  discoveryKeyword?: string;
}

export interface SocialAccountRecord {
  id: string;
  creatorId: string;
  platform: SocialPlatformId;
  platformAccountId: string;
  username: string;
  profileUrl: string;
  followerCount: number | null;
  statsSource: StatsSource;
  statsSourceLabel: string;
  platformVerificationStatus: PlatformVerificationStatus;
  ownershipStatus: OwnershipStatus;
  syncStatus: SyncStatus;
  syncMessage: string;
  note?: string;
  lastStatsUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StatsHistoryRecord {
  id: string;
  creatorId: string;
  accountId: string;
  platform: SocialPlatformId;
  followerCount: number | null;
  previousFollowerCount: number | null;
  statsSource: StatsSource;
  note: string;
  recordedAt: string;
}

export interface VerificationAuditRecord {
  id: string;
  creatorId: string;
  accountId?: string;
  scope: 'creator_identity' | 'social_ownership' | 'stats_correction';
  decision: 'nathlee_verified' | 'verified' | 'pending' | 'rejected' | 'unverified' | 'updated';
  reviewerUid: string;
  evidenceNote: string;
  createdAt: string;
}

export interface Creator {
  id: string;
  handle: string;
  name: string;
  role: string;
  roleFilter: 'director' | 'editor' | 'designer' | 'writer' | 'artist';
  specialtyTags: string[];
  bio: string;
  location: string;
  joinedDate: string;
  nathleeVerificationStatus: NathLeeVerificationStatus;
  featured: boolean;
  worksCount: number;
  avatarUrl?: string;
  bannerUrl?: string;
  posterVariant: PosterVariant;
  monogram: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
  connections: SocialAccountRecord[];
}

export interface CollectionItem {
  id: string;
  title: string;
  curatorHandle: string;
  description: string;
  worksCount: number;
  contributorsCount: number;
  image?: string;
  creationIds: string[];
  era: string;
  createdAt: string;
}

export interface CollabPost {
  id: string;
  lookingFor: string;
  title: string;
  authorHandle: string;
  authorUid: string;
  details: string;
  createdAt: string;
}

export interface PendingSubmission {
  id: string;
  title: string;
  creatorHandle: string;
  category: CreationCategory;
  platform: string;
  platformUrl: string;
  description: string;
  submittedByUid: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected' | 'needs_correction';

  /* --- Fan Creation Showcase (optional) --- */
  fanCategory?: string;
  sourceType?: FanContentSourceType;
  platformId?: string;
  externalPostId?: string;
  externalKey?: string;
  creatorDisplayName?: string;
  creatorAvatarUrl?: string;
  creatorProfileUrl?: string;
  mediaUrl?: string;
  mediaKind?: FanMediaKind;
  permissionConfirmed?: boolean;
  submittedByHandle?: string;
  correctionNote?: string;
}

export interface CreatorClaimRecord {
  id: string;
  displayName: string;
  requestedHandle: string;
  role: string;
  platform: SocialPlatformId;
  platformUsername: string;
  profileUrl: string;
  evidenceNote: string;
  submittedByUid: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface FeaturedExternalStory {
  id: string;
  title: string;
  creatorHandle: string;
  /** Only set when an official display name is known - never invented. */
  creatorDisplayName?: string;
  /** Only set when an official profile image URL is known - never invented. */
  creatorAvatarUrl?: string;
  creatorProfileUrl: string;
  platform: string;
  platformId: 'tiktok' | 'x' | 'instagram' | 'youtube';
  url: string;
  description: string;
  tag: string;
  /** Fine-grained showcase category, e.g. 'x-video', 'fan-au'. */
  fanCategory?: string;
  /** Optional curated local cover/preview image. */
  thumbnailUrl?: string;
  /** Natural dimensions of the local cover image when known. */
  width?: number;
  height?: number;
}

/**
 * Curated external posts shown in the Discover archive. These are real
 * public posts rendered with official embeds - never stored as NathLee-owned
 * content.
 *
 * `thumbnailUrl` covers are the public preview images those posts expose
 * through their own official embed surfaces (X embed media, TikTok player
 * cover), kept locally so a card never depends on an expiring CDN signature.
 * Width/height are the real pixel dimensions of each cover file.
 */
export const FEATURED_EXTERNAL_STORIES: FeaturedExternalStory[] = [
  {
    id: 'dnehanyjdj01004-x-photo',
    title: 'Fan art · X photo post',
    creatorHandle: 'dnehanyjdj01004',
    creatorProfileUrl: 'https://x.com/dnehanyjdj01004',
    platform: 'X / Twitter',
    platformId: 'x',
    url: 'https://x.com/dnehanyjdj01004/status/2131812070345920767/photo/1',
    description:
      'Fan art shared as a photo post on X. Every image and credit belongs to @dnehanyjdj01004 - open the original to view it in full.',
    tag: 'Fan Art',
    fanCategory: 'fan-art',
    thumbnailUrl: '/images/DiscoverCovers/x-2131812070345920767.jpg',
    width: 2048,
    height: 1448,
  },
  {
    id: 'syloreah-nathlee-au',
    title: 'NathLee AU · photo story',
    creatorHandle: 'syloreah',
    creatorProfileUrl: 'https://www.tiktok.com/@syloreah',
    platform: 'TikTok',
    platformId: 'tiktok',
    url: 'https://www.tiktok.com/@syloreah/photo/7715418716392983828',
    description:
      'A NathLee AU told as a TikTok photo post. Open the original to read every frame and caption - the work and its credit belong to @syloreah.',
    tag: 'AU / Fan Story',
    thumbnailUrl: '/images/UniverseCover/AUS(@syloreah).png',
    width: 992,
    height: 1019,
  },
  {
    id: 'rnnrnjl-nathlee-au',
    title: 'NathLee AU · photo story',
    creatorHandle: 'rnnrnjl',
    creatorProfileUrl: 'https://www.tiktok.com/@rnnrnjl',
    platform: 'TikTok',
    platformId: 'tiktok',
    url: 'https://www.tiktok.com/@rnnrnjl/photo/7706505292145544456',
    description:
      'A NathLee AU shared as a TikTok photo post. Every frame and caption belongs to @rnnrnjl - open the original to read it in full.',
    tag: 'AU / Fan Story',
    thumbnailUrl: '/images/DiscoverCovers/tiktok-7706505292145544456.jpg',
    width: 1332,
    height: 1778,
  },
  {
    id: 'dollfacewx-nathlee-au',
    title: 'NathLee AU · photo story',
    creatorHandle: 'dollfacew.x',
    creatorProfileUrl: 'https://www.tiktok.com/@dollfacew.x',
    platform: 'TikTok',
    platformId: 'tiktok',
    url: 'https://www.tiktok.com/@dollfacew.x/photo/7717534525953281300',
    description:
      'A NathLee AU shared as a TikTok photo post. Every frame and caption belongs to @dollfacew.x - open the original to read it in full.',
    tag: 'AU / Fan Story',
    thumbnailUrl: '/images/DiscoverCovers/tiktok-7717534525953281300.jpg',
    width: 1560,
    height: 2084,
  },
];

export const ARCHIVE_DISCIPLINES = [
  {
    title: 'Video Reels',
    contentType: 'video-reel',
    href: '/discover?category=video-reel',
    icon: 'film',
    accent: 'sage' as const,
  },
  {
    title: 'Video AUs',
    contentType: 'video-au',
    href: '/discover?category=video-au',
    icon: 'book',
    accent: 'pink' as const,
  },
  {
    title: 'Fan Videos',
    contentType: 'fan-video',
    href: '/discover?category=fan-video',
    icon: 'layers',
    accent: 'sage' as const,
  },
  {
    title: 'Motion Edits',
    contentType: 'motion-edit',
    href: '/discover?category=motion-edit',
    icon: 'disc',
    accent: 'pink' as const,
  },
  {
    title: 'Fan Art',
    contentType: 'fan-art',
    href: '/discover?category=fan-art',
    icon: 'palette',
    accent: 'pink' as const,
  },
  {
    title: 'Posters',
    contentType: 'poster',
    href: '/discover?category=poster',
    icon: 'camera',
    accent: 'sage' as const,
  },
];
