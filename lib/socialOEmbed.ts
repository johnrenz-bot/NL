import type {
  SocialOEmbedResult,
  SocialOEmbedStatus,
  SocialPlatformKey,
} from '@/lib/fanContent';

/**
 * Server-side official oEmbed lookups for the archive's supported platforms.
 *
 * Only official endpoints are used:
 * - X:       https://publish.twitter.com/oembed   (public, no key)
 * - TikTok:  https://www.tiktok.com/oembed         (public, no key)
 * - Instagram: https://graph.facebook.com/v21.0/instagram_oembed (requires a
 *              server-side Meta app access token; never sent to the client)
 *
 * No scraping, media extraction, or authentication bypass happens here. When a
 * platform does not answer, the caller falls back to the official embed or the
 * original post link.
 */

const OEMBED_TIMEOUT_MS = 8000;

function baseResult(
  platform: SocialPlatformKey,
  postId: string | null,
  status: SocialOEmbedStatus,
  reason?: string
): SocialOEmbedResult {
  return {
    platform,
    postId,
    status,
    reason,
    fetchedAt: new Date().toISOString(),
  };
}

function cleanText(value: unknown, max = 300): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, max) : undefined;
}

function positiveNumber(value: unknown): number | undefined {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rsquo;/g, '’')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&hellip;/g, '…');
}

/** Plain-text caption from the official X oEmbed blockquote HTML. */
export function extractXCaption(html: unknown): string | undefined {
  if (typeof html !== 'string') return undefined;
  const paragraph = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (!paragraph) return undefined;
  const text = decodeEntities(
    paragraph[1]
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<a[^>]*>([\s\S]*?)<\/a>/gi, '$1')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/https?:\/\/t\.co\/\S+/gi, '')
    .replace(/pic\.twitter\.com\/\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text ? text.slice(0, 280) : undefined;
}

function usernameFromUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const parts = new URL(value).pathname.split('/').filter(Boolean);
    return parts[0] ? parts[0].replace(/^@/, '').slice(0, 60) : undefined;
  } catch {
    return undefined;
  }
}

/** Canonical X status URL - drops /photo/1 and other media suffixes. */
function canonicalXUrl(postUrl: string): string {
  try {
    const url = new URL(postUrl);
    const parts = url.pathname.split('/').filter(Boolean);
    const statusIndex = parts.indexOf('status');
    if (statusIndex > 0 && parts[statusIndex + 1]) {
      const username = parts[0].replace(/^@/, '');
      const id = parts[statusIndex + 1].replace(/[^0-9]/g, '');
      if (id) return `https://x.com/${username}/status/${id}`;
    }
  } catch {
    // Fall through to the original URL.
  }
  return postUrl;
}

function statusFromHttp(code: number): SocialOEmbedResult['status'] {
  if (code === 404 || code === 410) return 'unavailable';
  if (code === 401 || code === 403 || code === 429) return 'blocked';
  if (code === 400 || code === 422) return 'unsupported';
  return 'error';
}

export async function fetchSocialOEmbed(
  platform: 'x' | 'tiktok' | 'instagram',
  postUrl: string,
  postId: string | null
): Promise<SocialOEmbedResult> {
  let endpoint: string;
  let lookupUrl = postUrl;

  if (platform === 'x') {
    lookupUrl = canonicalXUrl(postUrl);
    endpoint = `https://publish.twitter.com/oembed?url=${encodeURIComponent(lookupUrl)}&omit_script=1&dnt=1`;
  } else if (platform === 'tiktok') {
    endpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(postUrl)}`;
  } else {
    const token =
      process.env.INSTAGRAM_OEMBED_ACCESS_TOKEN?.trim() ||
      process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
    if (!token) {
      return baseResult(
        platform,
        postId,
        'unsupported',
        'Instagram embed metadata needs a server-side access token. The official Instagram embed is still attempted.'
      );
    }
    endpoint = `https://graph.facebook.com/v21.0/instagram_oembed?url=${encodeURIComponent(
      postUrl
    )}&access_token=${encodeURIComponent(token)}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OEMBED_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      // Share official metadata between visitors for a short window instead of
      // hammering the platform on every card mount.
      next: { revalidate: 300 },
    });
  } catch {
    return baseResult(
      platform,
      postId,
      'error',
      controller.signal.aborted
        ? 'The platform did not answer the embed lookup in time.'
        : 'The platform embed lookup could not be reached.'
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const status = statusFromHttp(response.status);
    const reason =
      status === 'unavailable'
        ? 'The original post was not found. It may be deleted, private, or restricted.'
        : status === 'blocked'
          ? 'The platform restricted public embed access to this post.'
          : status === 'unsupported'
            ? 'The platform does not support embedding this link.'
            : `The platform embed lookup failed (HTTP ${response.status}).`;
    return baseResult(platform, postId, status, reason);
  }

  let json: Record<string, unknown>;
  try {
    json = (await response.json()) as Record<string, unknown>;
  } catch {
    return baseResult(platform, postId, 'error', 'The platform returned an unreadable embed response.');
  }

  if (json.error) {
    return baseResult(
      platform,
      postId,
      'error',
      'The platform did not return embed metadata for this post.'
    );
  }

  const authorUrl = cleanText(json.author_url, 300);
  const result: SocialOEmbedResult = {
    platform,
    postId,
    status: 'ok',
    title: cleanText(json.title),
    authorName: cleanText(json.author_name, 80),
    authorUsername: usernameFromUrl(authorUrl),
    authorUrl,
    thumbnailUrl: cleanText(json.thumbnail_url, 500),
    aspectRatio:
      positiveNumber(json.width) && positiveNumber(json.height)
        ? (positiveNumber(json.width) as number) / (positiveNumber(json.height) as number)
        : positiveNumber(json.thumbnail_width) && positiveNumber(json.thumbnail_height)
          ? (positiveNumber(json.thumbnail_width) as number) /
            (positiveNumber(json.thumbnail_height) as number)
          : undefined,
    provider: cleanText(json.provider_name, 40),
    fetchedAt: new Date().toISOString(),
  };

  if (platform === 'x') {
    // Caption only. Sizing is owned by widgets.js, never estimated here.
    result.caption = extractXCaption(json.html);
  }

  return result;
}
