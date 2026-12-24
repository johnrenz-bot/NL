import { NextRequest, NextResponse } from 'next/server';
import {
  fallbackAvatarResolution,
  platformDisplayLabel,
  type CreatorAvatarResolution,
} from '@/lib/creatorAvatars';
import {
  SOCIAL_PLATFORMS,
  isValidPlatformUrl,
  normalizeHandle,
  type SocialPlatformId,
} from '@/lib/socialPlatforms';

export const runtime = 'nodejs';

/**
 * Free-first creator avatar resolution.
 *
 * Only official, public, permitted metadata is read:
 * - TikTok: the official profile oEmbed (display name), the public profile
 *   page's own avatarLarger metadata, and the official profile embed page as
 *   a lower-resolution fallback.
 * - YouTube: the public channel page's own channel metadata.
 * - Instagram: the public profile page's own Open Graph metadata
 *   (og:image / og:url / og:title). The image is accepted only when the
 *   canonical URL and title both identify the exact requested account.
 * - X / Facebook / Pinterest / Tumblr: no public unauthenticated
 *   profile-image endpoint exists (X serves preview metadata only to its
 *   allowlisted crawler user agents), so the Nathlee fallback is returned
 *   instead of guessing or bypassing access controls.
 *
 * Successful lookups are cached in-process and on the platform fetch so the
 * same profile is not resolved repeatedly.
 */

const FETCH_TIMEOUT_MS = 8000;
const SUCCESS_TTL_MS = 6 * 60 * 60 * 1000;
const FAILURE_TTL_MS = 15 * 60 * 1000;
const PLATFORM_REVALIDATE_SECONDS = 21_600;

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

/**
 * Honest product token used where a site renders public metadata for
 * non-browser clients. It never impersonates a crawler or another service.
 */
const PUBLIC_METADATA_USER_AGENT = 'NathleeAvatarResolver/1.0';

interface CacheEntry {
  expiresAt: number;
  value: CreatorAvatarResolution;
}

const resolutionCache = new Map<string, CacheEntry>();

const PLATFORM_LIMITATIONS: Partial<Record<SocialPlatformId, string>> = {
  x: 'X only serves profile preview metadata to its allowlisted crawler user agents, so a profile image requires authenticated API access.',
  facebook: 'Facebook profile images require an authorized Graph API token.',
  pinterest: 'Pinterest profile images require authorized API access.',
  tumblr: 'Tumblr profile images require blog-owner authorization.',
};

function cleanText(value: unknown, max = 120): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, max) : undefined;
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

async function fetchText(
  url: string,
  accept: string,
  userAgent: string = BROWSER_USER_AGENT
): Promise<{ ok: boolean; status: number; text: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': userAgent,
        Accept: accept,
        'Accept-Language': 'en-US,en;q=0.9',
      },
      next: { revalidate: PLATFORM_REVALIDATE_SECONDS },
    });
    const text = response.ok ? await response.text() : '';
    return { ok: response.ok, status: response.status, text };
  } catch {
    return { ok: false, status: 0, text: '' };
  } finally {
    clearTimeout(timer);
  }
}

function imgTagContaining(html: string, marker: string): string | null {
  let index = html.indexOf(marker);
  while (index !== -1) {
    const start = html.lastIndexOf('<img', index);
    const end = html.indexOf('>', index);
    if (start !== -1 && end !== -1) return html.slice(start, end + 1);
    index = html.indexOf(marker, index + marker.length);
  }
  return null;
}

function attributeFromTag(tag: string, attribute: string): string | null {
  const match = tag.match(new RegExp(`\\b${attribute}\\s*=\\s*"([^"]*)"`, 'i'));
  return match?.[1] ?? null;
}

function sanitizeTikTokAvatarUrl(raw: string | null): string | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(decodeHtmlEntities(raw));
    if (url.protocol !== 'https:') return undefined;
    const host = url.hostname.toLowerCase();
    const allowed =
      host === 'tiktokcdn.com' ||
      host.endsWith('.tiktokcdn.com') ||
      host.endsWith('.tiktokcdn-us.com');
    return allowed ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function sanitizeYouTubeAvatarUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw.replace(/\\u0026/g, '&').replace(/\\\//g, '/'));
    if (url.protocol !== 'https:') return undefined;
    const host = url.hostname.toLowerCase();
    return host === 'yt3.googleusercontent.com' || host === 'yt3.ggpht.com'
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

function isSameTikTokProfile(authorUrl: string, username: string): boolean {
  try {
    const url = new URL(authorUrl);
    if (!url.hostname.toLowerCase().endsWith('tiktok.com')) return false;
    const segment = url.pathname.split('/').filter(Boolean)[0] || '';
    return segment.replace(/^@/, '').toLowerCase() === username.toLowerCase();
  } catch {
    return false;
  }
}

function decodeJsonString(value: string): string {
  try {
    return JSON.parse(`"${value}"`) as string;
  } catch {
    return value.replace(/\\u002F/gi, '/').replace(/\\\//g, '/');
  }
}

function avatarLargerFromTikTokProfile(html: string): string | undefined {
  const match = html.match(/"avatarLarger"\s*:\s*"((?:\\.|[^"\\])*)"/);
  if (!match?.[1]) return undefined;
  return sanitizeTikTokAvatarUrl(decodeJsonString(match[1]));
}

async function resolveTikTok(username: string): Promise<CreatorAvatarResolution> {
  const profileUrl = `https://www.tiktok.com/@${username}`;
  const [oembed, embedPage, profilePage] = await Promise.all([
    fetchText(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(profileUrl)}`,
      'application/json'
    ),
    fetchText(`https://www.tiktok.com/embed/@${encodeURIComponent(username)}`, 'text/html'),
    fetchText(profileUrl, 'text/html'),
  ]);

  let displayName: string | undefined;
  if (oembed.ok) {
    try {
      const json = JSON.parse(oembed.text) as Record<string, unknown>;
      const authorUrl = typeof json.author_url === 'string' ? json.author_url : '';
      if (authorUrl && isSameTikTokProfile(authorUrl, username)) {
        displayName = cleanText(json.author_name, 80);
      }
    } catch {
      // Unreadable metadata is ignored - never guessed.
    }
  }

  let avatarUrl = profilePage.ok ? avatarLargerFromTikTokProfile(profilePage.text) : undefined;
  let avatarSourceLabel = 'TikTok public profile metadata';
  if (!avatarUrl && embedPage.ok) {
    const tag = imgTagContaining(embedPage.text, 'creator-profile-userInfo-Avatar');
    avatarUrl = sanitizeTikTokAvatarUrl(tag ? attributeFromTag(tag, 'src') : null);
    if (avatarUrl) avatarSourceLabel = 'TikTok official embed';
  }

  if (avatarUrl) {
    return {
      status: 'resolved',
      avatarUrl,
      displayName,
      source: 'official_metadata',
      sourceLabel: avatarSourceLabel,
      verifiedForAccount: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  return {
    ...fallbackAvatarResolution(
      'TikTok did not expose a public profile image for this account.'
    ),
    displayName,
    fetchedAt: new Date().toISOString(),
  };
}

function youtubeUsernameFromPath(url: URL): string | null {
  let parts: string[];
  try {
    parts = url.pathname
      .split('/')
      .filter(Boolean)
      .map((part) => decodeURIComponent(part));
  } catch {
    parts = url.pathname.split('/').filter(Boolean);
  }
  if (!parts.length) return null;
  if (parts[0].startsWith('@')) return parts[0].slice(1);
  if (['channel', 'c', 'user'].includes(parts[0]) && parts[1]) return parts[1];
  return null;
}

async function resolveYouTube(
  profileUrl: string,
  username: string
): Promise<CreatorAvatarResolution> {
  let url: URL;
  try {
    url = new URL(profileUrl);
  } catch {
    return fallbackAvatarResolution('The YouTube profile link could not be read.');
  }

  if (!url.hostname.replace(/^www\./i, '').toLowerCase().endsWith('youtube.com')) {
    return fallbackAvatarResolution('The YouTube profile link is not a channel page.');
  }

  const pathUsername = youtubeUsernameFromPath(url);
  if (!pathUsername) {
    return fallbackAvatarResolution('The YouTube link is not a channel profile.');
  }
  if (pathUsername.toLowerCase() !== username.toLowerCase()) {
    return fallbackAvatarResolution(
      'The YouTube profile link does not match the requested username.'
    );
  }

  const page = await fetchText(url.toString(), 'text/html');
  if (!page.ok) {
    return fallbackAvatarResolution('YouTube did not return the public channel page.');
  }

  const avatarMatch =
    page.text.match(/"avatar"\s*:\s*\{\s*"thumbnails"\s*:\s*\[\s*\{\s*"url"\s*:\s*"([^"]+)"/) ||
    null;
  const avatarUrl = sanitizeYouTubeAvatarUrl(avatarMatch?.[1]);

  const titleMatch =
    page.text.match(/<meta[^>]+property="og:title"[^>]+content="([^"]*)"/i) ||
    page.text.match(/<meta[^>]+content="([^"]*)"[^>]+property="og:title"/i);
  const displayName = cleanText(
    decodeHtmlEntities(titleMatch?.[1] || '').replace(/\s*-\s*YouTube$/i, ''),
    80
  );

  if (avatarUrl) {
    return {
      status: 'resolved',
      avatarUrl,
      displayName,
      source: 'official_metadata',
      sourceLabel: 'YouTube public channel page',
      verifiedForAccount: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  return {
    ...fallbackAvatarResolution('YouTube did not expose a public channel image.'),
    displayName,
    fetchedAt: new Date().toISOString(),
  };
}

/* ---------------------------------------------------------------------------
 * Instagram
 * Only the public profile page's own Open Graph metadata is read. The image is
 * used only when og:url and og:title both identify the exact requested account.
 * ------------------------------------------------------------------------- */

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function codePointToString(code: number): string {
  if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return '';
  try {
    return String.fromCodePoint(code);
  } catch {
    return '';
  }
}

/** Decode the numeric entities Instagram emits (e.g. &#064; for @). */
function decodeMetadataEntities(value: string): string {
  return decodeHtmlEntities(
    value
      .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
        codePointToString(parseInt(hex, 16))
      )
      .replace(/&#(\d+);/g, (_, dec: string) => codePointToString(parseInt(dec, 10)))
  );
}

/** Read one <meta property|name="..." content="..."> value, in either order. */
function metaContent(html: string, property: string): string | null {
  const name = escapeRegExp(property);
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)\\s*=\\s*["']${name}["'][^>]+content\\s*=\\s*"([^"]*)"`,
      'i'
    ),
    new RegExp(
      `<meta[^>]+content\\s*=\\s*"([^"]*)"[^>]+(?:property|name)\\s*=\\s*["']${name}["']`,
      'i'
    ),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeMetadataEntities(match[1]);
  }
  return null;
}

function instagramUsernameFromUrl(url: URL): string | null {
  let parts: string[];
  try {
    parts = url.pathname
      .split('/')
      .filter(Boolean)
      .map((part) => decodeURIComponent(part));
  } catch {
    parts = url.pathname.split('/').filter(Boolean);
  }
  return parts[0]?.replace(/^@/, '') || null;
}

function sanitizeInstagramAvatarUrl(raw: string | null): string | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return undefined;
    const host = url.hostname.toLowerCase();
    const allowedInstagramCdn = host === 'cdninstagram.com' || host.endsWith('.cdninstagram.com');
    const allowedFacebookCdn =
      host.endsWith('.fbcdn.net') && (host.startsWith('scontent') || host.includes('instagram'));
    return allowedInstagramCdn || allowedFacebookCdn ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Instagram CDN links are signed and carry an `oe` expiry (hex seconds).
 * Returns the expiry in ms only for Instagram/Facebook CDN hosts.
 */
function instagramSignedUrlExpiryMs(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    if (!host.endsWith('.cdninstagram.com') && !host.endsWith('.fbcdn.net')) {
      return undefined;
    }
    const oe = url.searchParams.get('oe');
    if (!oe || !/^[0-9a-f]{1,12}$/i.test(oe)) return undefined;
    const ms = parseInt(oe, 16) * 1000;
    return Number.isFinite(ms) && ms > Date.now() ? ms : undefined;
  } catch {
    return undefined;
  }
}

/** Never keep a signed image URL past its own expiry. */
function successCacheTtlMs(avatarUrl: string | undefined): number {
  const expiry = instagramSignedUrlExpiryMs(avatarUrl);
  if (!expiry) return SUCCESS_TTL_MS;
  return Math.max(
    5 * 60 * 1000,
    Math.min(SUCCESS_TTL_MS, expiry - Date.now() - 5 * 60 * 1000)
  );
}

function resolvedCacheControl(avatarUrl: string | undefined): string {
  const expiry = instagramSignedUrlExpiryMs(avatarUrl);
  if (!expiry) {
    return 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400';
  }
  const remaining = Math.max(60, Math.floor((expiry - Date.now()) / 1000) - 300);
  const maxAge = Math.min(3600, remaining);
  const sMaxAge = Math.min(21600, remaining);
  const stale = Math.min(86400, Math.max(0, remaining - sMaxAge));
  return `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${stale}`;
}

async function resolveInstagram(
  profileUrl: string,
  username: string
): Promise<CreatorAvatarResolution> {
  let url: URL;
  try {
    url = new URL(profileUrl);
  } catch {
    return fallbackAvatarResolution('The Instagram profile link could not be read.');
  }

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  if (host !== 'instagram.com' && !host.endsWith('.instagram.com')) {
    return fallbackAvatarResolution('The Instagram profile link is not an Instagram page.');
  }

  const linkUsername = instagramUsernameFromUrl(url);
  if (!linkUsername || linkUsername.toLowerCase() !== username.toLowerCase()) {
    return fallbackAvatarResolution(
      'The Instagram profile link does not match the requested username.'
    );
  }

  const page = await fetchText(
    `https://www.instagram.com/${encodeURIComponent(username)}/`,
    'text/html',
    PUBLIC_METADATA_USER_AGENT
  );
  if (!page.ok) {
    return {
      ...fallbackAvatarResolution('Instagram did not return the public profile page.'),
      fetchedAt: new Date().toISOString(),
    };
  }

  const canonicalRaw = metaContent(page.text, 'og:url');
  const title = metaContent(page.text, 'og:title');
  const avatarUrl = sanitizeInstagramAvatarUrl(metaContent(page.text, 'og:image'));

  let canonicalUsername: string | null = null;
  if (canonicalRaw) {
    try {
      canonicalUsername = instagramUsernameFromUrl(new URL(canonicalRaw));
    } catch {
      canonicalUsername = null;
    }
  }

  // Both the canonical URL and the title must name this exact account.
  const matchesAccount = Boolean(
    canonicalUsername &&
      canonicalUsername.toLowerCase() === username.toLowerCase() &&
      title &&
      new RegExp(`\\(@${escapeRegExp(username)}\\)`, 'i').test(title)
  );

  const displayName = matchesAccount
    ? cleanText(title?.split(/\s*\(@/)[0], 80)
    : undefined;

  if (avatarUrl && matchesAccount) {
    return {
      status: 'resolved',
      avatarUrl,
      displayName,
      source: 'official_metadata',
      sourceLabel: 'Instagram public profile metadata',
      verifiedForAccount: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  return {
    ...fallbackAvatarResolution(
      'Instagram did not expose a public profile image for this account.'
    ),
    displayName,
    fetchedAt: new Date().toISOString(),
  };
}

function badRequest(reason: string): NextResponse {
  return NextResponse.json(
    { ...fallbackAvatarResolution(reason), fetchedAt: new Date().toISOString() },
    { status: 400, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const platformRaw = (searchParams.get('platform') || '').trim().toLowerCase();
  const username = normalizeHandle(searchParams.get('username') || '').slice(0, 100);
  const profileUrl = (searchParams.get('profileUrl') || '').trim().slice(0, 500);

  if (!(platformRaw in SOCIAL_PLATFORMS)) {
    return badRequest('Unknown social platform.');
  }
  const platform = platformRaw as SocialPlatformId;

  if (!username || !/^[a-zA-Z0-9._-]{1,100}$/.test(username)) {
    return badRequest('A valid platform username is required.');
  }
  if (!profileUrl || !isValidPlatformUrl(platform, profileUrl)) {
    return badRequest(`The profile URL must be a valid https:// link on ${SOCIAL_PLATFORMS[platform].label}.`);
  }

  const cacheKey = `${platform}:${username.toLowerCase()}`;
  const cached = resolutionCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.value, {
      headers: {
        'Cache-Control':
          cached.value.status === 'resolved'
            ? resolvedCacheControl(cached.value.avatarUrl)
            : 'public, max-age=300, s-maxage=900',
      },
    });
  }

  let resolution: CreatorAvatarResolution;
  if (platform === 'tiktok') {
    resolution = await resolveTikTok(username);
  } else if (platform === 'youtube') {
    resolution = await resolveYouTube(profileUrl, username);
  } else if (platform === 'instagram') {
    resolution = await resolveInstagram(profileUrl, username);
  } else {
    resolution = {
      ...fallbackAvatarResolution(
        PLATFORM_LIMITATIONS[platform] ||
          `${platformDisplayLabel(platform)} does not expose public profile images.`
      ),
      fetchedAt: new Date().toISOString(),
    };
  }

  resolutionCache.set(cacheKey, {
    expiresAt:
      Date.now() +
      (resolution.status === 'resolved'
        ? successCacheTtlMs(resolution.avatarUrl)
        : FAILURE_TTL_MS),
    value: resolution,
  });

  return NextResponse.json(resolution, {
    headers: {
      'Cache-Control':
        resolution.status === 'resolved'
          ? resolvedCacheControl(resolution.avatarUrl)
          : 'public, max-age=300, s-maxage=900',
    },
  });
}
