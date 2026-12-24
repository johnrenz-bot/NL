import 'server-only';

import { detectSocialPost, type SocialPlatformKey } from '@/lib/fanContent';
import { fetchSocialOEmbed } from '@/lib/socialOEmbed';
import { localVideoPosterFor } from '@/lib/localVideoPoster';

/**
 * Free, API-key-first thumbnail resolution for Discover posts.
 *
 * Only documented, publicly accessible metadata is used, in this order:
 * 1. an approved local video (FFmpeg poster - authorized local media),
 * 2. the platform's official oEmbed endpoint (no key for X / TikTok),
 * 3. Open Graph / Twitter card image tags published on the public post page,
 * 4. Instagram's own embed page cover, when it is served from its media CDN.
 *
 * No page is fetched with credentials, no login or bot check is bypassed, no
 * media is downloaded or rehosted, and no unofficial download service is
 * involved. A candidate image URL is only accepted after a HEAD (or ranged
 * GET) proves it is a real image, and only when the post page did not redirect
 * away from the original post (which would hand back a login-page logo).
 *
 * Successful and failed resolutions are cached in memory with a short TTL so
 * a card never hammers a platform, and every failure is logged with its reason.
 */

export type ThumbnailSource = 'local_ffmpeg' | 'oembed' | 'open_graph';

export interface DiscoverThumbnailResolution {
  platform: SocialPlatformKey;
  postId: string | null;
  status: 'ok' | 'unavailable' | 'unsupported';
  thumbnailUrl?: string;
  /** Natural aspect ratio when the platform metadata reports it. */
  aspectRatio?: number;
  source?: ThumbnailSource;
  reason?: string;
  resolvedAt: string;
}

const SUCCESS_TTL_MS = 10 * 60 * 1000;
const MISS_TTL_MS = 2 * 60 * 1000;
const PAGE_TIMEOUT_MS = 7000;
const IMAGE_TIMEOUT_MS = 5000;

const cache = new Map<string, { expires: number; value: DiscoverThumbnailResolution }>();
const inFlight = new Map<string, Promise<DiscoverThumbnailResolution>>();

function resolution(
  platform: SocialPlatformKey,
  postId: string | null,
  status: DiscoverThumbnailResolution['status'],
  extra: Partial<DiscoverThumbnailResolution> = {}
): DiscoverThumbnailResolution {
  return { platform, postId, status, resolvedAt: new Date().toISOString(), ...extra };
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

/** Content of a <meta property|name="key" content="…"> tag, any attribute order. */
function metaContent(html: string, key: string): string | undefined {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const name = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag);
    if (!name || name[1].trim().toLowerCase() !== key) continue;
    const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag);
    if (content?.[1]) return decodeEntities(content[1]).trim();
  }
  return undefined;
}

/**
 * Read the public Open Graph image of a post page. The page must still be the
 * original post after redirects - otherwise a login/landing page's logo could
 * be mistaken for the post's thumbnail.
 */
async function readOpenGraphImage(
  postUrl: string,
  postId: string
): Promise<{ image?: string; reason?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PAGE_TIMEOUT_MS);
  try {
    const response = await fetch(postUrl, {
      signal: controller.signal,
      redirect: 'follow',
      cache: 'no-store',
      headers: {
        // Honest identification; no cookie, token or browser session is sent.
        'user-agent': 'NathLeeGalleryThumbnail/1.0 (+https://nathlee.com; metadata preview)',
        accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!response.ok) return { reason: `The post page answered HTTP ${response.status}.` };
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) {
      return { reason: 'The post page did not return HTML.' };
    }
    const finalUrl = new URL(response.url);
    const originalUrl = new URL(postUrl);
    if (
      finalUrl.hostname.replace(/^www\./i, '') !== originalUrl.hostname.replace(/^www\./i, '') ||
      !finalUrl.pathname.includes(postId)
    ) {
      return { reason: 'The post page redirected away from the original post.' };
    }

    // Bounded read: only the head of the document is needed for metadata.
    const html = (await response.text()).slice(0, 750_000);
    const candidate =
      metaContent(html, 'og:image:secure_url') ||
      metaContent(html, 'og:image') ||
      metaContent(html, 'og:image:url') ||
      metaContent(html, 'twitter:image') ||
      metaContent(html, 'twitter:image:src');
    if (!candidate) return { reason: 'The post page publishes no Open Graph image.' };

    try {
      const resolved = new URL(candidate, finalUrl);
      if (resolved.protocol !== 'https:') {
        return { reason: 'The Open Graph image URL was not HTTPS.' };
      }
      return { image: resolved.toString() };
    } catch {
      return { reason: 'The Open Graph image URL was invalid.' };
    }
  } catch {
    return {
      reason: controller.signal.aborted
        ? 'The post page did not answer in time.'
        : 'The post page could not be reached.',
    };
  } finally {
    clearTimeout(timer);
  }
}

/** Confirm a candidate URL really serves an image - without saving any bytes. */
async function isUsableImageUrl(rawUrl: string): Promise<boolean> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), IMAGE_TIMEOUT_MS);
  const headers = { 'user-agent': 'NathLeeGalleryThumbnail/1.0', accept: 'image/*' };
  try {
    let response = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      redirect: 'follow',
      cache: 'no-store',
      headers,
    });
    if (!response.ok) {
      // Some CDNs reject HEAD; ask for a single byte instead.
      response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        redirect: 'follow',
        cache: 'no-store',
        headers: { ...headers, range: 'bytes=0-0' },
      });
    }
    if (!response.ok) return false;
    const contentType = response.headers.get('content-type') || '';
    return contentType.toLowerCase().startsWith('image/');
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Instagram publishes the post cover on its own embed page. Only an image
 * served from Instagram's media CDN is accepted - never the app icon or a
 * profile placeholder.
 */
async function readInstagramEmbedImage(
  postId: string,
  postUrl: string
): Promise<{ image?: string; reason?: string }> {
  const kind = /\/reel\//i.test(postUrl) ? 'reel' : /\/tv\//i.test(postUrl) ? 'tv' : 'p';
  const embedUrl = `https://www.instagram.com/${kind}/${postId}/embed/`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PAGE_TIMEOUT_MS);
  try {
    const response = await fetch(embedUrl, {
      signal: controller.signal,
      redirect: 'follow',
      cache: 'no-store',
      headers: {
        'user-agent': 'NathLeeGalleryThumbnail/1.0 (+https://nathlee.com; metadata preview)',
        accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!response.ok) return { reason: `The Instagram embed page answered HTTP ${response.status}.` };
    const html = (await response.text()).slice(0, 750_000);
    const candidate =
      metaContent(html, 'og:image') ||
      metaContent(html, 'og:image:secure_url') ||
      metaContent(html, 'twitter:image');
    if (!candidate) return { reason: 'The Instagram embed page publishes no cover image.' };

    const resolved = new URL(candidate, response.url);
    if (resolved.protocol !== 'https:') {
      return { reason: 'The Instagram cover URL was not HTTPS.' };
    }
    const host = resolved.hostname.toLowerCase();
    if (!host.includes('cdninstagram') && !host.includes('fbcdn')) {
      return { reason: 'The Instagram cover URL was not served from its media CDN.' };
    }
    return { image: resolved.toString() };
  } catch {
    return {
      reason: controller.signal.aborted
        ? 'The Instagram embed page did not answer in time.'
        : 'The Instagram embed page could not be reached.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function resolveUncached(
  postUrl: string,
  platform: SocialPlatformKey,
  postId: string
): Promise<DiscoverThumbnailResolution> {
  const reasons: string[] = [];

  // 1. Approved local video: FFmpeg poster from authorized local media.
  const local = await localVideoPosterFor(postId);
  if (local.poster) {
    return resolution(platform, postId, 'ok', {
      thumbnailUrl: local.poster,
      source: 'local_ffmpeg',
    });
  }
  if (local.reason) reasons.push(local.reason);

  // 2. Official oEmbed metadata (free, no key for X/TikTok).
  const oembed = await fetchSocialOEmbed(
    platform as 'x' | 'tiktok' | 'instagram',
    postUrl,
    postId
  );
  if (oembed.thumbnailUrl) {
    if (oembed.thumbnailUrl.startsWith('https://')) {
      return resolution(platform, postId, 'ok', {
        thumbnailUrl: oembed.thumbnailUrl,
        aspectRatio: oembed.aspectRatio,
        source: 'oembed',
      });
    }
    reasons.push('The oEmbed thumbnail URL was not HTTPS.');
  } else {
    reasons.push(oembed.reason || `The platform oEmbed returned no thumbnail (${oembed.status}).`);
  }

  // 3. Public Open Graph / Twitter card metadata.
  const og = await readOpenGraphImage(postUrl, postId);
  if (og.image) {
    if (await isUsableImageUrl(og.image)) {
      return resolution(platform, postId, 'ok', {
        thumbnailUrl: og.image,
        source: 'open_graph',
      });
    }
    reasons.push('The Open Graph image URL did not serve an image.');
  } else {
    reasons.push(og.reason || 'No Open Graph image was published.');
  }

  // 4. Instagram's own embed page carries the post cover.
  if (platform === 'instagram') {
    const embed = await readInstagramEmbedImage(postId, postUrl);
    if (embed.image) {
      if (await isUsableImageUrl(embed.image)) {
        return resolution(platform, postId, 'ok', {
          thumbnailUrl: embed.image,
          source: 'open_graph',
        });
      }
      reasons.push('The Instagram cover URL did not serve an image.');
    } else {
      reasons.push(embed.reason || 'No Instagram cover was available.');
    }
  }

  const reason = reasons.join(' ');
  console.info(`[discover-thumbnail] ${platform}:${postId} unavailable - ${reason}`);
  return resolution(platform, postId, 'unavailable', { reason });
}

/** Resolve (and cache) the thumbnail for one social post URL. */
export async function resolveDiscoverThumbnail(
  postUrl: string
): Promise<DiscoverThumbnailResolution> {
  const detected = detectSocialPost(postUrl);
  const platform = detected?.platform ?? 'other';
  const postId = detected?.postId ?? null;

  if (
    !detected ||
    !postId ||
    (platform !== 'x' && platform !== 'tiktok' && platform !== 'instagram')
  ) {
    return resolution(platform, postId, 'unsupported', {
      reason: 'Only X, TikTok and Instagram post links are supported.',
    });
  }

  const key = `${platform}:${postId}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.value;

  const pending = inFlight.get(key);
  if (pending) return pending;

  const promise = resolveUncached(postUrl, platform, postId)
    .then((value) => {
      cache.set(key, {
        expires: Date.now() + (value.status === 'ok' ? SUCCESS_TTL_MS : MISS_TTL_MS),
        value,
      });
      return value;
    })
    .finally(() => inFlight.delete(key));

  inFlight.set(key, promise);
  return promise;
}
