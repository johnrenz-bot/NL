import {
  FEATURED_EXTERNAL_STORIES,
  type Creation,
  type Creator,
  type PosterVariant,
} from './data';
import { FAN_ART_CREATORS } from './fanArt';
import {
  archiveDiscoverPosts,
  buildDiscoverFeed,
  CURATED_DISCOVER_POSTS,
  discoveredRecordToDiscoverPost,
  discoverPostsForCreator,
  type DiscoverPost,
  type PublishedDiscoveredPost,
} from './discoverPosts';
import {
  creatorAliases,
  creatorProfileHref,
  normalizeCreatorUsername,
} from './creatorIdentity';
import { CREATORS, getCreatorByUsername, userProfileAvatar } from './creatorData';
import { ARTIST_ACCOUNTS, type NathLeeId } from './nathlee';
import {
  PLATFORM_LIST,
  SOCIAL_PLATFORMS,
  normalizeHandle,
  type NathLeeVerificationStatus,
  type OwnershipStatus,
  type PlatformVerificationStatus,
  type SocialPlatformId,
} from './socialPlatforms';

/**
 * Directory records for /creators.
 *
 * The Nathlee creator registry (Firestore) stays the source of truth. The
 * curated accounts below are assembled only from records that already exist
 * in the project - the Discover credits in lib/data.ts, the artist accounts in
 * lib/nathlee.ts, the fan artists in lib/fanArt.ts, and the requested
 * @lymoo00n public-profile example. Nothing here invents a display name,
 * biography, statistic, or picture.
 */

export interface DetectedCreatorProfile {
  platform: SocialPlatformId;
  username: string;
  profileUrl: string;
}

export interface DirectoryAccount {
  id: string;
  platform: SocialPlatformId;
  username: string;
  profileUrl: string;
  followerCount?: number | null;
  statsSourceLabel?: string;
  lastStatsUpdatedAt?: string | null;
  platformVerificationStatus?: PlatformVerificationStatus;
  ownershipStatus?: OwnershipStatus;
}

export type CreatorDirectorySource =
  | 'nathlee_record'
  | 'featured_archive'
  | 'artist_account'
  | 'fan_artist'
  | 'discover_archive'
  | 'auto_discovered'
  | 'example_profile';

export interface CreatorDirectoryEntry {
  id: string;
  /** Nathlee registry handle, when this entry has a creator record. */
  creatorHandle?: string;
  /** Only a display name that is actually known. */
  name?: string;
  role?: string;
  roleFilter?: Creator['roleFilter'];
  specialtyTags: string[];
  bio?: string;
  nathleeVerificationStatus?: NathLeeVerificationStatus;
  featured: boolean;
  worksCount: number;
  /** Avatar stored on the creator record (not necessarily a platform avatar). */
  avatarUrl?: string;
  posterVariant?: PosterVariant;
  monogram?: string;
  accounts: DirectoryAccount[];
  primaryAccountId?: string;
  source: CreatorDirectorySource;
  sourceLabel: string;
  /** Tag of an existing featured work, reused verbatim from Discover records. */
  featuredWorkTag?: string;
  relatedStoryIds: string[];
  /** Editorial royal framing used by the NathLee artist cards. */
  royalTitle?: 'king' | 'queen';
  /** Lower numbers are pinned first in the Featured Creators lists. */
  featuredRank?: number;
}

interface CuratedCreatorAccount extends DetectedCreatorProfile {
  id: string;
  source: 'featured_archive' | 'artist_account' | 'fan_artist' | 'example_profile';
  sourceLabel: string;
  featuredWorkTags: string[];
  relatedStoryIds: string[];
  name?: string;
  role?: string;
  roleFilter?: Creator['roleFilter'];
  specialtyTags?: string[];
  bio?: string;
  nathleeVerificationStatus?: NathLeeVerificationStatus;
  featured?: boolean;
  avatarUrl?: string;
  posterVariant?: PosterVariant;
  monogram?: string;
  royalTitle?: 'king' | 'queen';
  featuredRank?: number;
}

/**
 * Presentation-only identity for the two NathLee artist accounts. Names,
 * roles, bios, tags, local portraits and profile URLs come from the shared
 * creator registry (lib/creatorData.ts) - nothing is re-declared here except
 * poster styling and featured rank.
 */
interface ArtistDirectoryIdentity {
  posterVariant: PosterVariant;
  monogram: string;
  featuredRank: number;
  royalTitle: 'king' | 'queen';
}

const ARTIST_DIRECTORY_VISUALS: Record<NathLeeId, ArtistDirectoryIdentity> = {
  nath: {
    monogram: 'N',
    posterVariant: 'swiss-green',
    featuredRank: 2,
    royalTitle: 'king',
  },
  lee: {
    monogram: 'G',
    posterVariant: 'halftone-pink',
    featuredRank: 1,
    royalTitle: 'queen',
  },
};

/**
 * The requested public-profile example. These three values are preserved
 * exactly; the platform and username are still re-derived from profileUrl
 * when the directory is built.
 */
export const LYMOO00N_EXAMPLE_ACCOUNT = {
  platform: 'tiktok',
  username: 'lymoo00n',
  profileUrl: 'https://www.tiktok.com/@lymoo00n',
} as const;

const RESERVED_PROFILE_SEGMENTS: Record<string, ReadonlySet<string>> = {
  x: new Set([
    'i',
    'home',
    'explore',
    'search',
    'hashtag',
    'intent',
    'share',
    'status',
    'settings',
    'login',
    'logout',
    'signup',
    'notifications',
    'messages',
    'compose',
  ]),
  instagram: new Set([
    'p',
    'reel',
    'reels',
    'tv',
    'explore',
    'accounts',
    'direct',
    'stories',
    'about',
    'developer',
    'legal',
  ]),
  facebook: new Set([
    'watch',
    'reel',
    'reels',
    'groups',
    'pages',
    'events',
    'marketplace',
    'photo',
    'video',
    'stories',
    'share',
    'login',
    'privacy',
    'profile.php',
  ]),
  pinterest: new Set(['pin', 'ideas', 'search', 'today', 'explore']),
  tumblr: new Set(['dashboard', 'explore', 'search', 'tagged', 'login', 'settings']),
};

/**
 * Identify a platform and its exact username from an existing profile URL.
 * Pure URL parsing - no network request and no guessing.
 */
export function detectSocialProfile(rawUrl: string): DetectedCreatorProfile | null {
  if (!rawUrl) return null;

  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  const platformMeta = PLATFORM_LIST.find((meta) =>
    meta.allowedHosts.some((allowed) => {
      const normalized = allowed.replace(/^www\./i, '').toLowerCase();
      return host === normalized || host.endsWith(`.${normalized}`);
    })
  );
  if (!platformMeta) return null;
  const platform = platformMeta.id;

  let parts: string[] = [];
  try {
    parts = url.pathname
      .split('/')
      .filter(Boolean)
      .map((part) => decodeURIComponent(part));
  } catch {
    parts = url.pathname.split('/').filter(Boolean);
  }

  let username = '';

  if (platform === 'tiktok') {
    const handleSegment = parts.find((part) => part.startsWith('@'));
    username = handleSegment ? handleSegment.slice(1) : '';
  } else if (platform === 'youtube') {
    if (parts[0]?.startsWith('@')) username = parts[0].slice(1);
    else if (['channel', 'c', 'user'].includes(parts[0] || '') && parts[1]) username = parts[1];
  } else if (platform === 'tumblr' && host.endsWith('.tumblr.com')) {
    username = host.slice(0, -'.tumblr.com'.length);
  } else {
    const reserved = RESERVED_PROFILE_SEGMENTS[platform];
    const first = parts[0] || '';
    username =
      first && !first.startsWith('@') && (!reserved || !reserved.has(first.toLowerCase()))
        ? first
        : '';
  }

  username = normalizeHandle(username);
  if (!username || !/^[a-zA-Z0-9._-]{1,100}$/.test(username)) return null;

  return {
    platform,
    username,
    profileUrl: rawUrl.trim(),
  };
}

function curatedAccountsFromExistingData(): CuratedCreatorAccount[] {
  const byKey = new Map<string, CuratedCreatorAccount>();

  for (const story of FEATURED_EXTERNAL_STORIES) {
    const detected = detectSocialProfile(story.creatorProfileUrl);
    if (!detected) continue;
    const key = `${detected.platform}:${detected.username.toLowerCase()}`;
    const existing = byKey.get(key);
    if (existing) {
      if (!existing.featuredWorkTags.includes(story.tag)) existing.featuredWorkTags.push(story.tag);
      if (!existing.relatedStoryIds.includes(story.id)) existing.relatedStoryIds.push(story.id);
      continue;
    }
    byKey.set(key, {
      ...detected,
      id: `curated-${key.replace(/[^a-z0-9]+/g, '-')}`,
      source: 'featured_archive',
      sourceLabel: 'Featured in Discover',
      featuredWorkTags: [story.tag],
      relatedStoryIds: [story.id],
    });
  }

  // Artist accounts already recorded in lib/nathlee.ts (handle + profile URL).
  for (const artist of ARTIST_ACCOUNTS) {
    const detected = detectSocialProfile(artist.url);
    if (!detected) continue;
    const key = `${detected.platform}:${detected.username.toLowerCase()}`;
    if (byKey.has(key)) continue;
    const visual = ARTIST_DIRECTORY_VISUALS[artist.person];
    const creator = getCreatorByUsername(CREATORS, detected.username);
    byKey.set(key, {
      ...detected,
      id: `curated-${key.replace(/[^a-z0-9]+/g, '-')}`,
      source: 'artist_account',
      sourceLabel: 'NathLee artist account',
      featuredWorkTags: [],
      relatedStoryIds: [],
      name: creator?.name,
      role: creator?.title,
      roleFilter: 'artist',
      specialtyTags: creator?.tags ?? [],
      bio: creator?.bio,
      nathleeVerificationStatus: visual ? 'nathlee_verified' : undefined,
      featured: Boolean(visual),
      avatarUrl: creator?.avatar,
      posterVariant: visual?.posterVariant,
      monogram: visual?.monogram,
      royalTitle: visual?.royalTitle,
      featuredRank: visual?.featuredRank,
    });
  }

  // Fan artists are derived from the artwork registry (lib/fanArt.ts).
  for (const fanArtist of FAN_ART_CREATORS) {
    const key = `x:${fanArtist.username.toLowerCase()}`;
    if (byKey.has(key)) continue;
    byKey.set(key, {
      platform: 'x',
      username: fanArtist.username,
      profileUrl: fanArtist.profileUrl,
      id: `curated-${key.replace(/[^a-z0-9]+/g, '-')}`,
      source: 'fan_artist',
      sourceLabel: 'Fan artist · X',
      featuredWorkTags: [],
      relatedStoryIds: [],
      avatarUrl: userProfileAvatar(fanArtist.username),
    });
  }

  // The example is added only if the exact account is not already credited.
  const exampleDetected =
    detectSocialProfile(LYMOO00N_EXAMPLE_ACCOUNT.profileUrl) ?? LYMOO00N_EXAMPLE_ACCOUNT;
  const exampleKey = `${exampleDetected.platform}:${exampleDetected.username.toLowerCase()}`;
  if (!byKey.has(exampleKey)) {
    byKey.set(exampleKey, {
      id: `curated-${exampleKey.replace(/[^a-z0-9]+/g, '-')}`,
      platform: exampleDetected.platform,
      username: exampleDetected.username,
      profileUrl: LYMOO00N_EXAMPLE_ACCOUNT.profileUrl,
      source: 'example_profile',
      sourceLabel: 'Public profile',
      featuredWorkTags: [],
      relatedStoryIds: [],
    });
  }

  return Array.from(byKey.values());
}

/** Deterministic list assembled from existing credits - never duplicated. */
export const CURATED_CREATOR_ACCOUNTS: ReadonlyArray<CuratedCreatorAccount> =
  curatedAccountsFromExistingData();

function entryFromCreator(creator: Creator): CreatorDirectoryEntry {
  const accounts: DirectoryAccount[] = creator.connections.map((connection) => ({
    id: connection.id,
    platform: connection.platform,
    username: connection.username,
    profileUrl: connection.profileUrl,
    followerCount: connection.followerCount,
    statsSourceLabel: connection.statsSourceLabel,
    lastStatsUpdatedAt: connection.lastStatsUpdatedAt,
    platformVerificationStatus: connection.platformVerificationStatus,
    ownershipStatus: connection.ownershipStatus,
  }));

  const primary =
    accounts.find((account) => typeof account.followerCount === 'number') || accounts[0];

  return {
    id: `record-${creator.id}`,
    creatorHandle: creator.handle,
    name: creator.name || undefined,
    role: creator.role || undefined,
    roleFilter: creator.roleFilter,
    specialtyTags: creator.specialtyTags,
    bio: creator.bio || undefined,
    nathleeVerificationStatus: creator.nathleeVerificationStatus,
    featured: creator.featured,
    worksCount: creator.worksCount,
    avatarUrl: creator.avatarUrl,
    posterVariant: creator.posterVariant,
    monogram: creator.monogram,
    accounts,
    primaryAccountId: primary?.id,
    source: 'nathlee_record',
    sourceLabel: 'Nathlee creator record',
    relatedStoryIds: [],
  };
}

function entryFromCurated(curated: CuratedCreatorAccount): CreatorDirectoryEntry {
  const account: DirectoryAccount = {
    id: `account-${curated.id}`,
    platform: curated.platform,
    username: curated.username,
    profileUrl: curated.profileUrl,
  };

  return {
    id: curated.id,
    name: curated.name,
    role: curated.role,
    roleFilter: curated.roleFilter,
    specialtyTags: curated.specialtyTags ?? [],
    bio: curated.bio,
    nathleeVerificationStatus: curated.nathleeVerificationStatus,
    featured: curated.featured ?? false,
    worksCount: 0,
    // Local profile images are attached by real username only; missing ones
    // stay undefined so the card shows the honest initials fallback.
    avatarUrl: curated.avatarUrl || userProfileAvatar(curated.username),
    posterVariant: curated.posterVariant,
    monogram: curated.monogram,
    accounts: [account],
    primaryAccountId: account.id,
    source: curated.source,
    sourceLabel: curated.sourceLabel,
    featuredWorkTag: curated.featuredWorkTags[0],
    relatedStoryIds: curated.relatedStoryIds,
    royalTitle: curated.royalTitle,
    featuredRank: curated.featuredRank,
  };
}

/** Existing-record priority when entries describe the same creator. */
const CREATOR_SOURCE_PRIORITY: Record<CreatorDirectorySource, number> = {
  nathlee_record: 0,
  artist_account: 1,
  featured_archive: 2,
  fan_artist: 3,
  discover_archive: 4,
  auto_discovered: 5,
  example_profile: 6,
};

/** Canonical usernames that identify one directory entry. */
export function entryCreatorAliases(entry: CreatorDirectoryEntry): string[] {
  return creatorAliases(
    entry.creatorHandle,
    entry.accounts.map((account) => account.username)
  );
}

export function entryMatchesUsername(
  entry: CreatorDirectoryEntry,
  raw: string | null | undefined
): boolean {
  return creatorAliases(raw).some((alias) =>
    entryCreatorAliases(entry).includes(alias)
  );
}

/**
 * Merge one entry into another. The receiver keeps its higher-priority
 * editorial identity; missing fields and every platform account are filled
 * from the incoming record. Accounts are deduplicated by platform + username.
 */
function mergeDirectoryEntry(
  base: CreatorDirectoryEntry,
  incoming: CreatorDirectoryEntry
): void {
  const seenAccounts = new Set(
    base.accounts.map(
      (account) => `${account.platform}:${normalizeCreatorUsername(account.username)}`
    )
  );
  for (const account of incoming.accounts) {
    const key = `${account.platform}:${normalizeCreatorUsername(account.username)}`;
    if (seenAccounts.has(key)) continue;
    seenAccounts.add(key);
    base.accounts.push(account);
  }

  if (
    !base.primaryAccountId ||
    !base.accounts.some((account) => account.id === base.primaryAccountId)
  ) {
    base.primaryAccountId =
      incoming.primaryAccountId &&
      base.accounts.some((account) => account.id === incoming.primaryAccountId)
        ? incoming.primaryAccountId
        : base.accounts[0]?.id;
  }

  base.creatorHandle = base.creatorHandle || incoming.creatorHandle;
  base.name = base.name || incoming.name;
  base.role = base.role || incoming.role;
  base.roleFilter = base.roleFilter || incoming.roleFilter;
  base.bio = base.bio || incoming.bio;
  base.avatarUrl =
    base.avatarUrl ||
    incoming.avatarUrl ||
    entryCreatorAliases(base)
      .map((alias) => userProfileAvatar(alias))
      .find((avatar): avatar is string => Boolean(avatar));
  base.posterVariant = base.posterVariant || incoming.posterVariant;
  base.monogram = base.monogram || incoming.monogram;
  base.nathleeVerificationStatus =
    base.nathleeVerificationStatus || incoming.nathleeVerificationStatus;
  base.royalTitle = base.royalTitle || incoming.royalTitle;
  base.featuredWorkTag = base.featuredWorkTag || incoming.featuredWorkTag;
  base.featured = base.featured || incoming.featured;
  base.worksCount = Math.max(base.worksCount, incoming.worksCount);

  if (base.specialtyTags.length === 0) base.specialtyTags = incoming.specialtyTags;

  base.relatedStoryIds = Array.from(
    new Set([...base.relatedStoryIds, ...incoming.relatedStoryIds])
  );

  const ranks = [base.featuredRank, incoming.featuredRank].filter(
    (rank): rank is number => typeof rank === 'number'
  );
  base.featuredRank = ranks.length > 0 ? Math.min(...ranks) : undefined;
}

function entriesShareVerifiedAccount(
  a: CreatorDirectoryEntry,
  b: CreatorDirectoryEntry
): boolean {
  const aKeys = new Set(
    a.accounts.map(
      (account) => `${account.platform}:${normalizeCreatorUsername(account.username)}`
    )
  );
  return b.accounts.some((account) =>
    aKeys.has(`${account.platform}:${normalizeCreatorUsername(account.username)}`)
  );
}

/**
 * Collapse entries that share any canonical username. Two records are merged
 * only when an actual username matches - similar display names never merge
 * different people. Auto-discovered accounts are strictly matched on both
 * platform and username so different platforms are never merged automatically.
 */
function mergeDirectoryEntries(
  entries: CreatorDirectoryEntry[]
): CreatorDirectoryEntry[] {
  const sorted = [...entries].sort(
    (a, b) =>
      CREATOR_SOURCE_PRIORITY[a.source] - CREATOR_SOURCE_PRIORITY[b.source] ||
      a.id.localeCompare(b.id)
  );
  const merged: CreatorDirectoryEntry[] = [];

  for (const entry of sorted) {
    const isAuto = entry.source === 'auto_discovered';
    const keys = new Set(entryCreatorAliases(entry));
    const target = merged.find((existing) => {
      if (isAuto || existing.source === 'auto_discovered') {
        return entriesShareVerifiedAccount(existing, entry);
      }
      return entryCreatorAliases(existing).some((key) => keys.has(key));
    });

    if (!target) {
      merged.push(entry);
      continue;
    }

    mergeDirectoryEntry(target, entry);

    // An incoming record can bridge two identities that were previously
    // separate (for example a creator record listing two platform accounts).
    if (!isAuto && target.source !== 'auto_discovered') {
      for (let index = merged.length - 1; index >= 0; index -= 1) {
        const other = merged[index];
        if (other === target || other.source === 'auto_discovered') continue;
        const targetKeys = new Set(entryCreatorAliases(target));
        if (!entryCreatorAliases(other).some((key) => targetKeys.has(key))) continue;
        mergeDirectoryEntry(target, other);
        merged.splice(index, 1);
      }
    }
  }

  return merged;
}

/** Minimal directory identity for a creator that only exists in Discover. */
function entryFromDiscoverPost(post: DiscoverPost): CreatorDirectoryEntry | null {
  const username = (post.creatorHandle || '').trim().replace(/^@+/, '');
  const key = normalizeCreatorUsername(username);
  if (!key) return null;

  const account: DirectoryAccount = {
    id: `discover-${post.platform}-${key}`,
    platform: post.platform,
    username,
    profileUrl: post.creatorProfileUrl || '',
  };

  return {
    id: `discover-${key}`,
    name: post.creatorDisplayName,
    specialtyTags: [],
    featured: false,
    worksCount: 0,
    avatarUrl: post.creatorAvatarUrl || userProfileAvatar(username),
    accounts: [account],
    primaryAccountId: account.id,
    source: 'discover_archive',
    sourceLabel: 'Published on Discover',
    relatedStoryIds: [],
  };
}

function entryFromAutoDiscovered(post: DiscoverPost): CreatorDirectoryEntry | null {
  const username = (post.creatorHandle || '').trim();
  const key = normalizeCreatorUsername(username);
  if (!key || key === 'unknown') return null;

  const account: DirectoryAccount = {
    id: `auto-${post.platform}-${key}`,
    platform: post.platform,
    username,
    profileUrl: post.creatorProfileUrl || '',
  };

  return {
    id: `auto-${post.platform}-${key}`,
    name: post.creatorDisplayName,
    specialtyTags: [],
    featured: false,
    worksCount: 0,
    avatarUrl: post.creatorAvatarUrl || userProfileAvatar(username),
    accounts: [account],
    primaryAccountId: account.id,
    source: 'auto_discovered',
    sourceLabel: 'Auto-discovered',
    relatedStoryIds: [],
  };
}

/**
 * Merge registry creators, curated existing credits, published archive
 * creators, and verified auto-discovered creators.
 *
 * Existing records stay untouched. Auto-discovered creator entries are scoped
 * per platform (never merged across different platforms without verification)
 * and their collected post count reflects the real deduplicated Discover feed.
 */
export function buildCreatorDirectory(
  creators: Creator[],
  creations: Creation[] = [],
  discoveredRecords: PublishedDiscoveredPost[] = []
): CreatorDirectoryEntry[] {
  const rawEntries: CreatorDirectoryEntry[] = creators.map(entryFromCreator);

  for (const curated of CURATED_CREATOR_ACCOUNTS) {
    rawEntries.push(entryFromCurated(curated));
  }

  const archivePosts = archiveDiscoverPosts(creations);
  for (const post of archivePosts) {
    const entry = entryFromDiscoverPost(post);
    if (entry) rawEntries.push(entry);
  }

  const discoveredPosts = discoveredRecords
    .map(discoveredRecordToDiscoverPost)
    .filter((post): post is DiscoverPost => post !== null);

  for (const post of discoveredPosts) {
    const entry = entryFromAutoDiscovered(post);
    if (entry) rawEntries.push(entry);
  }

  const merged = mergeDirectoryEntries(rawEntries);
  const discoverFeed = buildDiscoverFeed(
    CURATED_DISCOVER_POSTS,
    archivePosts,
    discoveredPosts
  );

  for (const entry of merged) {
    if (entry.source === 'auto_discovered') {
      const account = primaryAccountFor(entry);
      const count = discoverFeed.filter(
        (post) =>
          (!account || post.platform === account.platform) &&
          normalizeCreatorUsername(post.creatorHandle) ===
            normalizeCreatorUsername(account?.username || entry.creatorHandle)
      ).length;
      entry.worksCount = Math.max(entry.worksCount, count);
    } else {
      const aliases = entryCreatorAliases(entry);
      entry.worksCount = Math.max(
        entry.worksCount,
        discoverPostsForCreator(discoverFeed, aliases).length
      );
    }
  }

  return merged;
}

export function primaryAccountFor(entry: CreatorDirectoryEntry): DirectoryAccount | undefined {
  if (!entry.accounts.length) return undefined;
  return (
    entry.accounts.find((account) => account.id === entry.primaryAccountId) || entry.accounts[0]
  );
}

/**
 * Canonical on-site profile for a directory entry, derived from the same
 * normalized username the creator is matched by everywhere else.
 */
export function entryProfileHref(entry: CreatorDirectoryEntry): string | undefined {
  return creatorProfileHref(
    entry.creatorHandle || primaryAccountFor(entry)?.username
  );
}

export function entryDisplayName(entry: CreatorDirectoryEntry): string {
  return entry.name || primaryAccountFor(entry)?.username || entry.creatorHandle || 'Creator';
}

export function entryMatchesPlatform(
  entry: CreatorDirectoryEntry,
  platform: SocialPlatformId
): boolean {
  return entry.accounts.some((account) => account.platform === platform);
}

export function entryPlatformList(entry: CreatorDirectoryEntry): SocialPlatformId[] {
  const seen = new Set<SocialPlatformId>();
  const list: SocialPlatformId[] = [];
  for (const account of entry.accounts) {
    if (seen.has(account.platform)) continue;
    seen.add(account.platform);
    list.push(account.platform);
  }
  return list;
}

export function entrySearchText(entry: CreatorDirectoryEntry): string {
  return [
    entry.name,
    entry.creatorHandle,
    entry.creatorHandle ? `@${entry.creatorHandle}` : undefined,
    entry.role,
    entry.bio,
    entry.sourceLabel,
    entry.featuredWorkTag,
    ...entry.specialtyTags,
    ...entry.accounts.flatMap((account) => [
      account.username,
      `@${account.username}`,
      normalizeCreatorUsername(account.username),
      SOCIAL_PLATFORMS[account.platform].label,
      SOCIAL_PLATFORMS[account.platform].shortLabel,
    ]),
  ]
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .join(' ')
    .toLowerCase();
}

/**
 * Pick the landing-page creator subset from the same directory /creators
 * renders. Real featured & verified records win, then avatar/bio/story
 * completeness, then platform variety - no separate curation list.
 * New records surface automatically through the existing flags and fields.
 */
export function selectFeaturedCreators(
  entries: CreatorDirectoryEntry[],
  limit = 6
): CreatorDirectoryEntry[] {
  if (limit <= 0 || entries.length === 0) return [];

  const ranked = [...entries].sort((a, b) => {
    return (
      Number(b.featured) - Number(a.featured) ||
      Number(b.nathleeVerificationStatus === 'nathlee_verified') -
        Number(a.nathleeVerificationStatus === 'nathlee_verified') ||
      Number(Boolean(b.avatarUrl)) - Number(Boolean(a.avatarUrl)) ||
      Number(Boolean(b.bio)) - Number(Boolean(a.bio)) ||
      b.relatedStoryIds.length - a.relatedStoryIds.length ||
      b.worksCount - a.worksCount ||
      CREATOR_SOURCE_PRIORITY[a.source] - CREATOR_SOURCE_PRIORITY[b.source] ||
      entryDisplayName(a).localeCompare(entryDisplayName(b))
    );
  });

  const pinned = ranked
    .filter((entry) => typeof entry.featuredRank === 'number')
    .sort((a, b) => (a.featuredRank as number) - (b.featuredRank as number));
  const pinnedIds = new Set(pinned.map((entry) => entry.id));
  const remainingSlots = Math.max(0, limit - pinned.length);

  const buckets = new Map<string, CreatorDirectoryEntry[]>();
  for (const entry of ranked) {
    if (pinnedIds.has(entry.id)) continue;
    const key = primaryAccountFor(entry)?.platform ?? 'none';
    const bucket = buckets.get(key);
    if (bucket) bucket.push(entry);
    else buckets.set(key, [entry]);
  }

  const order = Array.from(buckets.values());
  const selected: CreatorDirectoryEntry[] = [];
  for (let round = 0; selected.length < remainingSlots; round += 1) {
    let added = false;
    for (const bucket of order) {
      if (selected.length >= remainingSlots) break;
      const entry = bucket[round];
      if (!entry) continue;
      selected.push(entry);
      added = true;
    }
    if (!added) break;
  }

  return [...pinned, ...selected].slice(0, limit);
}
