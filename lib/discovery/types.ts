import { z } from 'zod';
import { detectSocialPost } from '@/lib/fanContent';

export type DiscoveryPlatform = 'x' | 'tiktok' | 'instagram';
export type DiscoverySubject = 'nathlee' | 'nathan' | 'gehlee';
export type DiscoveryModerationStatus = 'pending' | 'approved' | 'rejected';
export type DiscoveryRunStatus = 'idle' | 'running' | 'completed' | 'partial' | 'error';
export type DiscoverySourceEngine = 'bing_rss' | 'duckduckgo_lite' | 'known_creator' | 'manual_url';

export interface DiscoveryKeywordEntry {
  term: string;
  enabled: boolean;
  subjectHint?: DiscoverySubject;
}

export interface DiscoveryKnownCreator {
  platform: DiscoveryPlatform;
  username: string;
  profileUrl: string;
  enabled: boolean;
}

export interface DiscoveryPlatformSettings {
  enabled: boolean;
  maxResultsPerKeyword: number;
}

export interface DiscoveryConfig {
  id: string;
  enabledPlatforms: Record<DiscoveryPlatform, DiscoveryPlatformSettings>;
  keywords: DiscoveryKeywordEntry[];
  knownCreators: DiscoveryKnownCreator[];
  /** Newly discovered posts enter pending approval unless explicitly opted in. */
  autoPublish: boolean;
  /** Interval in minutes between scheduled discovery runs. */
  intervalMinutes: number;
  maxTotalRequestsPerRun: number;
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  nextRunAt: string | null;
  status: DiscoveryRunStatus;
  /** ISO timestamp until which another run must wait (prevents overlapping jobs). */
  lockUntil: string | null;
  lastSummary: DiscoveryRunSummary | null;
  updatedAt: string;
}

export interface DiscoveredCreatorInfo {
  platform: DiscoveryPlatform;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  profileUrl?: string;
  platformAccountId?: string;
  verifiedSource: 'oembed' | 'search_index' | 'url_parse' | 'admin';
}

export interface DiscoveredPostRecord {
  /** Stable key-safe document ID: e.g. tiktok_7123456789 */
  id: string;
  /** Canonical deduplication key: e.g. tiktok:7123456789 */
  externalKey: string;
  platform: DiscoveryPlatform;
  postId: string;
  url: string;
  normalizedUrl: string;
  title: string;
  description: string;
  subject: DiscoverySubject;
  mediaType: 'photo' | 'video';
  thumbnailUrl?: string;
  aspectRatio?: number;
  creator: DiscoveredCreatorInfo;
  discoverySource: DiscoverySourceEngine;
  discoveryKeyword: string;
  sourceUrl?: string;
  embedStatus: 'supported' | 'requires_token' | 'unavailable' | 'unknown';
  metadataStatus: 'enriched' | 'partial' | 'url_only' | 'unavailable';
  availabilityStatus: 'available' | 'unavailable' | 'restricted' | 'unknown';
  status: DiscoveryModerationStatus;
  firstDiscoveredAt: string;
  lastDiscoveredAt: string;
  /** Linked Firestore creations doc ID once approved/published. */
  publishedCreationId?: string;
  /** Linked Firestore creators doc ID once matched/created. */
  linkedCreatorId?: string;
  adminNote?: string;
  lastError?: string;
}

export interface PlatformDiscoveryLog {
  platform: DiscoveryPlatform;
  enabled: boolean;
  status: 'ok' | 'partial' | 'rate_limited' | 'blocked' | 'empty' | 'error' | 'skipped';
  searchEnginesTried: string[];
  candidatesFound: number;
  newPosts: number;
  duplicatesSkipped: number;
  newCreators: number;
  unavailablePosts: number;
  errors: string[];
  durationMs: number;
  limitationsNote?: string;
}

export interface DiscoveryRunSummary {
  id: string;
  trigger: 'manual' | 'scheduled';
  status: DiscoveryRunStatus;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  totalCandidates: number;
  newPosts: number;
  autoPublished: number;
  duplicatesSkipped: number;
  newCreators: number;
  updatedCreators: number;
  unavailablePosts: number;
  failedRequests: number;
  platformLogs: PlatformDiscoveryLog[];
  errors: string[];
}

export const DISCOVERY_PLATFORMS: ReadonlyArray<DiscoveryPlatform> = [
  'tiktok',
  'x',
  'instagram',
];

export const DEFAULT_DISCOVERY_KEYWORDS: DiscoveryKeywordEntry[] = [
  { term: 'NathLee', enabled: true, subjectHint: 'nathlee' },
  { term: 'Nathan and Gehlee', enabled: true, subjectHint: 'nathlee' },
  { term: 'Nathan Gehlee', enabled: true, subjectHint: 'nathlee' },
  { term: 'NathLee moments', enabled: true, subjectHint: 'nathlee' },
  { term: 'NathLee edits', enabled: true, subjectHint: 'nathlee' },
  { term: 'Nathan Garcia', enabled: true, subjectHint: 'nathan' },
  { term: 'Nathan edits', enabled: true, subjectHint: 'nathan' },
  { term: 'Gehlee', enabled: true, subjectHint: 'gehlee' },
  { term: 'Gehlee edits', enabled: true, subjectHint: 'gehlee' },
  { term: '#nathlee', enabled: true, subjectHint: 'nathlee' },
];

export const DEFAULT_KNOWN_CREATORS: DiscoveryKnownCreator[] = [
  {
    platform: 'tiktok',
    username: 'nathangarcia',
    profileUrl: 'https://www.tiktok.com/@nathangarcia',
    enabled: false,
  },
  {
    platform: 'tiktok',
    username: 'gehleedangca',
    profileUrl: 'https://www.tiktok.com/@gehleedangca',
    enabled: false,
  },
];

export function createDefaultDiscoveryConfig(): DiscoveryConfig {
  const now = new Date().toISOString();
  return {
    id: 'default',
    enabledPlatforms: {
      tiktok: { enabled: true, maxResultsPerKeyword: 8 },
      x: { enabled: true, maxResultsPerKeyword: 8 },
      instagram: { enabled: true, maxResultsPerKeyword: 6 },
    },
    keywords: DEFAULT_DISCOVERY_KEYWORDS,
    knownCreators: DEFAULT_KNOWN_CREATORS,
    autoPublish: false,
    intervalMinutes: 360, // every 6 hours
    maxTotalRequestsPerRun: 30,
    lastRunAt: null,
    lastSuccessAt: null,
    nextRunAt: null,
    status: 'idle',
    lockUntil: null,
    lastSummary: null,
    updatedAt: now,
  };
}

/**
 * Canonicalize a social media post URL and extract platform + postId.
 * Removes tracking query parameters and normalizes mobile/legacy domains.
 */
export function normalizeSocialPostUrl(rawUrl: string): {
  platform: DiscoveryPlatform;
  postId: string;
  normalizedUrl: string;
  externalKey: string;
  docId: string;
  username: string | null;
  profileUrl: string | null;
  mediaType: 'photo' | 'video';
} | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
    return null;
  }

  const httpsUrl = trimmed.replace(/^http:\/\//i, 'https://');
  const detected = detectSocialPost(httpsUrl);
  if (
    !detected ||
    !detected.postId ||
    (detected.platform !== 'x' &&
      detected.platform !== 'tiktok' &&
      detected.platform !== 'instagram')
  ) {
    return null;
  }

  const platform = detected.platform;
  const postId = detected.postId;
  const username = detected.username ? detected.username.replace(/^@+/, '').trim() : null;

  let normalizedUrl = httpsUrl;
  let profileUrl = detected.profileUrl;
  let mediaType: 'photo' | 'video' = detected.mediaKind === 'video' ? 'video' : 'photo';

  try {
    const parsed = new URL(httpsUrl);
    const parts = parsed.pathname.split('/').filter(Boolean);

    if (platform === 'x') {
      const userPart = username || parts[0] || 'i';
      normalizedUrl = `https://x.com/${userPart}/status/${postId}`;
      profileUrl = userPart !== 'i' ? `https://x.com/${userPart}` : null;
      mediaType = 'photo';
    } else if (platform === 'tiktok') {
      const isPhoto = parts.includes('photo');
      mediaType = isPhoto ? 'photo' : 'video';
      const userPart = username ? `@${username}` : '@_';
      normalizedUrl = `https://www.tiktok.com/${userPart}/${isPhoto ? 'photo' : 'video'}/${postId}`;
      profileUrl = username ? `https://www.tiktok.com/@${username}` : null;
    } else if (platform === 'instagram') {
      const kind = parts.find((p) => p === 'reel' || p === 'tv' || p === 'p') || 'p';
      mediaType = kind === 'p' ? 'photo' : 'video';
      normalizedUrl = `https://www.instagram.com/${kind}/${postId}/`;
      profileUrl = null;
    }
  } catch {
    return null;
  }

  const externalKey = `${platform}:${postId}`.toLowerCase();
  const docId = `${platform}_${postId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);

  return {
    platform,
    postId,
    normalizedUrl,
    externalKey,
    docId,
    username,
    profileUrl,
    mediaType,
  };
}

/**
 * Determine whether a discovered post is primarily about NathLee, Nathan, or Gehlee.
 * Falls back to the keyword's hint or 'nathlee'.
 */
export function classifySubject(
  text: string,
  hint?: DiscoverySubject
): DiscoverySubject {
  const lower = (text || '').toLowerCase();
  const hasNathLee = /\bnath\s*lee\b|#nathlee/.test(lower);
  const hasNathan = /\bnathan\b|\bgarcia\b|\bnath\b/.test(lower);
  const hasGehlee = /\bgehlee\b|\bdangca\b/.test(lower);

  if (hasNathLee || (hasNathan && hasGehlee)) return 'nathlee';
  if (hasNathan && !hasGehlee) return 'nathan';
  if (hasGehlee && !hasNathan) return 'gehlee';
  return hint || 'nathlee';
}

export function subjectLabel(subject: DiscoverySubject | undefined): string {
  if (subject === 'nathan') return 'Nathan';
  if (subject === 'gehlee') return 'Gehlee';
  return 'NathLee';
}

export function buildDiscoveryDocId(platform: DiscoveryPlatform, postId: string): string {
  return `${platform}_${postId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export const DiscoveryConfigUpdateSchema = z.object({
  enabledPlatforms: z
    .object({
      tiktok: z.object({ enabled: z.boolean(), maxResultsPerKeyword: z.number().int().min(1).max(20) }),
      x: z.object({ enabled: z.boolean(), maxResultsPerKeyword: z.number().int().min(1).max(20) }),
      instagram: z.object({ enabled: z.boolean(), maxResultsPerKeyword: z.number().int().min(1).max(20) }),
    })
    .optional(),
  keywords: z
    .array(
      z.object({
        term: z.string().trim().min(2).max(80),
        enabled: z.boolean(),
        subjectHint: z.enum(['nathlee', 'nathan', 'gehlee']).optional(),
      })
    )
    .max(50)
    .optional(),
  knownCreators: z
    .array(
      z.object({
        platform: z.enum(['x', 'tiktok', 'instagram']),
        username: z.string().trim().min(1).max(100),
        profileUrl: z.string().trim().url().max(300),
        enabled: z.boolean(),
      })
    )
    .max(50)
    .optional(),
  autoPublish: z.boolean().optional(),
  intervalMinutes: z.number().int().min(30).max(10080).optional(),
  maxTotalRequestsPerRun: z.number().int().min(5).max(80).optional(),
});

export const DiscoveredPostPatchSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  subject: z.enum(['nathlee', 'nathan', 'gehlee']).optional(),
  creatorUsername: z.string().trim().max(60).optional(),
  creatorDisplayName: z.string().trim().max(80).optional(),
  creatorProfileUrl: z.string().trim().max(500).optional(),
  adminNote: z.string().trim().max(500).optional(),
});
