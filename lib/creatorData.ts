/**
 * One shared Creator / CreatorPost model used by `/`, `/creators` and
 * `/discover`. Creator identity comes from this registry; every post points
 * back to its creator by the stable `creatorId` and canonical username.
 *
 * To add a creator:
 *   1. Register the real source account (for example a fan artwork in
 *      lib/fanArt.ts, a featured credit in lib/data.ts, or an artist account
 *      in lib/nathlee.ts). Never invent a username, display name, bio or URL.
 *   2. If a local profile image exists at
 *      public/images/Fanart/user-profile/@<Username>.png, map its LOWERCASE
 *      canonical username to the exact case-sensitive file path in
 *      USER_PROFILE_IMAGES below.
 *   3. buildCreators()/CREATORS picks the account up automatically - there is
 *      no second hardcoded creator list.
 *
 * To add a post: add it to the Discover sources (lib/fanArt.ts, curated
 * featured stories in lib/data.ts, or the Firestore creations/Discover
 * collections). postsToCreatorPosts() / DiscoverPostPreview map it to the
 * shared CreatorPost shape automatically; no separate post array is needed.
 */

import type { SocialPlatformId } from '@/lib/socialPlatforms';
import { SOCIAL_PLATFORMS } from '@/lib/socialPlatforms';
import { ARTIST_ACCOUNTS } from '@/lib/nathlee';
import { FAN_ART_CREATORS, fanArtCreatorProfileUrl } from '@/lib/fanArt';
import { FEATURED_EXTERNAL_STORIES } from '@/lib/data';
import { normalizeCreatorUsername } from '@/lib/creatorIdentity';
import type { DiscoverPost } from '@/lib/discoverPosts';

/** ------------------------------------------------------------------ */
/*  Types                                                             */
/** ------------------------------------------------------------------ */

export interface Creator {
  /** Stable creator id derived from the canonical username. */
  id: string;
  name: string;
  /** Real username without the leading @ (display casing preserved). */
  username: string;
  avatar?: string;
  platform: SocialPlatformId;
  profileUrl?: string;
  bio?: string;
  title?: string;
  badges?: string[];
  tags?: string[];
}

export interface CreatorPost {
  id: string;
  creatorId: string;
  creatorName: string;
  /** Canonical normalized username (no @, lowercase). */
  username: string;
  avatar?: string;
  platform: SocialPlatformId;
  profileUrl?: string;
  originalPostUrl?: string;
  title: string;
  type: string;
  thumbnail: string;
  createdAt?: string;
}

/**
 * Deterministic id for a creator, keyed only by the canonical username so the
 * same account keeps one id across `/`, `/creators`, `/discover` and posts.
 */
export function creatorIdForUsername(username: string | null | undefined): string | undefined {
  const key = normalizeCreatorUsername(username);
  return key ? `creator-${key}` : undefined;
}

/** ------------------------------------------------------------------ */
/*  Local profile images                                              */
/** ------------------------------------------------------------------ */

/**
 * Exact filenames (case-sensitive) in public/images/Fanart/user-profile/.
 * Keys are canonical normalized usernames (lowercase, no @) so lookups always
 * match regardless of how a platform or post cased the handle. Values are the
 * real public paths. Nothing here is renamed, duplicated, or moved.
 */
export const USER_PROFILE_IMAGES: Readonly<Record<string, string>> = {
  _yuchaner: '/images/Fanart/user-profile/@_yuchaner.png',
  '653___o': '/images/Fanart/user-profile/@653___o.png',
  a_1_6_3_4: '/images/Fanart/user-profile/@A_1_6_3_4.png',
  alipin_24: '/images/Fanart/user-profile/@alipin_24.png',
  anniee940027: '/images/Fanart/user-profile/@anniee940027.png',
  borgiryumyumm: '/images/Fanart/user-profile/@borgiryumyumm.png',
  dinotthaur: '/images/Fanart/user-profile/@dinotthaur.png',
  dnehanyjdj01004: '/images/Fanart/user-profile/@dnehanyjdj01004.png',
  lopsidedjooya: '/images/Fanart/user-profile/@lopsidedjooya.png',
  lovstunned: '/images/Fanart/user-profile/@lovstunned.png',
  mystrwbrrycggrt: '/images/Fanart/user-profile/@mystrwbrrycggrt.png',
  // The file on disk is NATAdecocoo.png while the stored username is
  // natadecocoo. The key is the canonical normalized username and the value
  // keeps the exact filename so the image loads on case-sensitive hosts.
  natadecocoo: '/images/Fanart/user-profile/@NATAdecocoo.png',
  parcsides: '/images/Fanart/user-profile/@parcsides.png',
  parkhandaily: '/images/Fanart/user-profile/@parkhandaily.png',
  shonovar: '/images/Fanart/user-profile/@shonovar.png',
  sjsjkdsv: '/images/Fanart/user-profile/@sjsjkdsv.png',
  // Canonical lowercase key for the real username `spiderIiIielies`.
  spideriiiielies: '/images/Fanart/user-profile/@spiderIiIielies.png',
  reiinyourhms: '/images/Fanart/user-profile/@reiinyourhms.png',
  streetflwxr: '/images/Fanart/user-profile/@streetflwxr.png',
} as const;

export function userProfileAvatar(username: string | null | undefined): string | undefined {
  const key = normalizeCreatorUsername(username);
  return key ? USER_PROFILE_IMAGES[key] : undefined;
}

/** ------------------------------------------------------------------ */
/*  Creator registry                                                  */
/** ------------------------------------------------------------------ */

const NATHLEE_PLATFORM: SocialPlatformId = 'instagram';

/**
 * Build the canonical creator list from existing sources only.
 *
 * Priority: NathLee artist records (names known), then fan artists
 * (usernames known from the artwork registry), then featured external
 * stories not already represented. Entries are deduplicated by username.
 */
export function buildCreators(): Creator[] {
  const byUsername = new Map<string, Creator>();

  // 1. NathLee artist accounts - names, handles and profile links come from
  // lib/nathlee.ts; avatars are the existing local artist portraits.
  for (const artist of ARTIST_ACCOUNTS) {
    const username = normalizeCreatorUsername(artist.handle);
    if (!username || byUsername.has(username)) continue;
    const person = artist.person;
    const name =
      person === 'nath' ? 'Nathan Garcia' : person === 'lee' ? 'Gehlee Dangca' : undefined;
    const title =
      person === 'nath'
        ? 'King · Hustling Swag Stunner'
        : person === 'lee'
          ? 'Queen · Darling K-pop Idol'
          : undefined;
    const tags = person === 'nath' ? ['Hip-Hop', 'Dance', 'Streetwear'] : ['K-Pop', 'Vocals', 'Performance'];
    const bio =
      person === 'nath'
        ? 'Cebu-born dancer, streetwear model, and Star Magic actor - the Hustling Swag Stunner, crowned NathLee\'s king.'
        : person === 'lee'
          ? 'Las Piñas-born K-pop performer and pageant-trained artist - the Darling K-pop Idol, crowned NathLee\'s queen.'
          : undefined;
    const avatar =
      person === 'nath' ? '/images/Nathan/nathanhouse.png' : '/images/Gehlee/Gehleehouse.png';

    byUsername.set(username, {
      id: creatorIdForUsername(username) || `artist-${person}`,
      name: name || `@${username}`,
      username,
      avatar,
      platform: NATHLEE_PLATFORM,
      profileUrl: artist.url,
      bio,
      title,
      badges: ['NathLee Verified'],
      tags,
    });
  }

  // 2. Fan artists from the artwork registry (lib/fanArt.ts). Usernames and
  // profile URLs are real; local user-profile images are matched by username.
  for (const fanArtist of FAN_ART_CREATORS) {
    const username = normalizeCreatorUsername(fanArtist.username);
    if (!username || byUsername.has(username)) continue;
    byUsername.set(username, {
      id: creatorIdForUsername(username) || `fan-${username}`,
      name: `@${username}`,
      username,
      avatar: userProfileAvatar(fanArtist.username),
      platform: 'x',
      profileUrl: fanArtCreatorProfileUrl(fanArtist.username),
      title: 'Fan Artist · X',
      tags: ['Fan Art'],
    });
  }

  // 3. Featured external stories not already represented above.
  for (const story of FEATURED_EXTERNAL_STORIES) {
    if (!story.creatorProfileUrl) continue;
    const username = normalizeCreatorUsername(story.creatorHandle);
    if (!username || byUsername.has(username)) continue;
    // Map the stored platform string to a SocialPlatformId when possible.
    let platform: SocialPlatformId = 'x';
    const pid = story.platformId;
    if (pid === 'tiktok') platform = 'tiktok';
    else if (pid === 'instagram') platform = 'instagram';
    else if (pid === 'youtube') platform = 'youtube';

    byUsername.set(username, {
      id: creatorIdForUsername(username) || `story-${story.id}`,
      name: story.creatorDisplayName || `@${username}`,
      username,
      avatar: userProfileAvatar(story.creatorHandle),
      platform,
      profileUrl: story.creatorProfileUrl,
      title: story.platform,
      tags: [story.tag],
    });
  }

  return Array.from(byUsername.values());
}

export const CREATORS: ReadonlyArray<Creator> = buildCreators();

/**
 * Find a creator by canonical username. Returns undefined when no match.
 */
export function getCreatorByUsername(
  creators: ReadonlyArray<Creator>,
  username: string | null | undefined
): Creator | undefined {
  if (!username) return undefined;
  const key = normalizeCreatorUsername(username);
  return creators.find((creator) => normalizeCreatorUsername(creator.username) === key);
}

/** ------------------------------------------------------------------ */
/*  Creator posts                                                     */
/** ------------------------------------------------------------------ */

/**
 * Convert Discover posts into CreatorPost records. The avatar/profile fields
 * are resolved through the shared creator registry so every post carries the
 * same creator identity used on /creators and the homepage.
 *
 * No posts are invented here - only existing Discover entries are converted.
 */
export function creatorPostFromDiscoverPost(
  post: DiscoverPost,
  creators: ReadonlyArray<Creator> = CREATORS
): CreatorPost {
  const creator = getCreatorByUsername(creators, post.creatorHandle);
  const username = normalizeCreatorUsername(post.creatorHandle);
  return {
    id: post.id,
    creatorId:
      creator?.id ??
      creatorIdForUsername(post.creatorHandle) ??
      `post-${post.id}`,
    creatorName:
      creator?.name || post.creatorDisplayName || `@${username || 'creator'}`,
    username: username || post.creatorHandle,
    avatar:
      creator?.avatar ||
      userProfileAvatar(post.creatorHandle) ||
      post.creatorAvatarUrl,
    platform: post.platform,
    profileUrl: creator?.profileUrl || post.creatorProfileUrl,
    originalPostUrl: post.url,
    title: post.title,
    type: post.platformLabel || post.platform,
    thumbnail: post.thumbnailUrl || '',
    createdAt: post.createdAt,
  };
}

export function postsToCreatorPosts(
  posts: DiscoverPost[],
  creators: ReadonlyArray<Creator> = CREATORS
): CreatorPost[] {
  return posts.map((post) => creatorPostFromDiscoverPost(post, creators));
}

/**
 * Return every post credited to a creator, excluding one post id when given.
 * Matched by canonical username so the same account is never split.
 */
export function getPostsByCreator(
  posts: CreatorPost[],
  username: string | null | undefined,
  excludeId?: string
): CreatorPost[] {
  if (!username) return [];
  const key = normalizeCreatorUsername(username);
  return posts.filter(
    (post) =>
      normalizeCreatorUsername(post.username) === key &&
      post.id !== excludeId
  );
}

/**
 * Format a creator's display name, falling back to @username.
 */
export function creatorDisplayName(creator: Creator | null | undefined): string {
  if (!creator) return 'Creator';
  return creator.name || `@${creator.username}`;
}

/**
 * Platform label with the correct short name for badges.
 */
export function platformBadgeLabel(platform: string): string {
  const meta = (SOCIAL_PLATFORMS as Record<string, { label: string }>)[platform];
  return meta ? meta.label : platform;
}
