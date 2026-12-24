import { STATS_SOURCE_LABELS, StatsSource, SyncStatus, normalizeHandle } from '../socialPlatforms';
import type { IntegrationConnectionStatus } from '../socialApiState';

export interface YouTubeProfileResult {
  platform: 'youtube';
  syncStatus: SyncStatus;
  connectionStatus: IntegrationConnectionStatus;
  platformAccountId: string | null;
  username: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  profileUrl: string | null;
  followerCount: number | null;
  videoCount: number | null;
  viewCount: number | null;
  statsSource: StatsSource;
  statsSourceLabel: string;
  platformVerificationStatus: 'unknown';
  message: string;
  httpStatus: number | null;
  latencyMs: number;
  rateLimited: boolean;
  retryAfterSeconds: number | null;
  fetchedAt: string;
}

interface YouTubeChannelApiItem {
  id?: string;
  snippet?: {
    title?: string;
    description?: string;
    customUrl?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
  statistics?: {
    subscriberCount?: string;
    hiddenSubscriberCount?: boolean;
    videoCount?: string;
    viewCount?: string;
  };
}

interface YouTubeApiErrorBody {
  error?: {
    code?: number;
    message?: string;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

/**
 * Extracts a clean YouTube handle, legacy username, or channel ID (UC...)
 * from raw input such as "@handle", "handle", "UC...", or full youtube.com URL.
 */
export function parseYouTubeIdentifier(rawInput: string, explicitAccountId?: string): {
  kind: 'id' | 'forHandle' | 'forUsername';
  value: string;
  displayHandle: string;
} {
  const cleanExplicit = explicitAccountId?.trim();
  if (cleanExplicit && /^UC[a-zA-Z0-9_-]{20,}$/.test(cleanExplicit)) {
    return {
      kind: 'id',
      value: cleanExplicit,
      displayHandle: normalizeHandle(rawInput) || cleanExplicit,
    };
  }

  const trimmed = rawInput.trim();
  if (/^UC[a-zA-Z0-9_-]{20,}$/.test(trimmed)) {
    return { kind: 'id', value: trimmed, displayHandle: trimmed };
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const u = new URL(trimmed);
      const parts = u.pathname.split('/').filter(Boolean);
      if (parts[0] === 'channel' && parts[1] && /^UC[a-zA-Z0-9_-]{20,}$/.test(parts[1])) {
        return { kind: 'id', value: parts[1], displayHandle: parts[1] };
      }
      if (parts[0]?.startsWith('@')) {
        const handle = normalizeHandle(decodeURIComponent(parts[0]));
        return { kind: 'forHandle', value: handle, displayHandle: handle };
      }
      if ((parts[0] === 'user' || parts[0] === 'c') && parts[1]) {
        const val = normalizeHandle(decodeURIComponent(parts[1]));
        return {
          kind: parts[0] === 'user' ? 'forUsername' : 'forHandle',
          value: val,
          displayHandle: val,
        };
      }
      if (parts[0]) {
        const val = normalizeHandle(decodeURIComponent(parts[0]));
        return { kind: 'forHandle', value: val, displayHandle: val };
      }
    } catch {
      // Fall through to plain handle handling
    }
  }

  const handle = normalizeHandle(trimmed);
  return { kind: 'forHandle', value: handle, displayHandle: handle };
}

function classifyYouTubeError(
  status: number,
  body: unknown
): { connectionStatus: IntegrationConnectionStatus; message: string; rateLimited: boolean } {
  const errObj = (body as YouTubeApiErrorBody | null)?.error;
  const reason = errObj?.errors?.[0]?.reason || '';
  const apiMessage = errObj?.message ? errObj.message.slice(0, 180) : '';

  if (status === 429 || reason === 'rateLimitExceeded' || reason === 'userRateLimitExceeded') {
    return {
      connectionStatus: 'ERROR',
      message: 'YouTube Data API rate limit reached. Please wait and retry shortly.',
      rateLimited: true,
    };
  }

  if (status === 400 && (reason === 'keyInvalid' || apiMessage.toLowerCase().includes('api key not valid'))) {
    return {
      connectionStatus: 'ERROR',
      message: 'YOUTUBE_API_KEY was rejected as invalid. Double-check the copied key in AI Studio Secrets.',
      rateLimited: false,
    };
  }

  if (status === 403) {
    if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
      return {
        connectionStatus: 'ERROR',
        message: 'YouTube Data API daily quota exceeded for this Google Cloud project.',
        rateLimited: true,
      };
    }
    if (reason === 'accessNotConfigured' || apiMessage.toLowerCase().includes('has not been used')) {
      return {
        connectionStatus: 'REQUIRES_AUTHORIZATION',
        message: 'YouTube Data API v3 is not enabled yet in your Google Cloud project.',
        rateLimited: false,
      };
    }
    if (reason === 'ipRefererBlocked' || reason === 'API_KEY_HTTP_REFERRER_BLOCKED') {
      return {
        connectionStatus: 'ERROR',
        message:
          'API key referrer restriction blocked this server request. Set Application restrictions to "None" (or restrict by API only to YouTube Data API v3).',
        rateLimited: false,
      };
    }
    return {
      connectionStatus: 'ERROR',
      message: `YouTube Data API returned HTTP 403 (${reason || 'forbidden'}). ${apiMessage}`.trim(),
      rateLimited: false,
    };
  }

  return {
    connectionStatus: 'ERROR',
    message: `YouTube Data API returned HTTP ${status}${apiMessage ? `: ${apiMessage}` : '.'}`,
    rateLimited: false,
  };
}

function parseOptionalCount(raw: string | undefined): number | null {
  if (raw === undefined || raw === null || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

async function queryYouTubeChannels(
  apiKey: string,
  kind: 'id' | 'forHandle' | 'forUsername',
  value: string,
  timeoutMs = 8000
): Promise<{
  ok: boolean;
  status: number;
  json: unknown;
  latencyMs: number;
  retryAfterSeconds: number | null;
}> {
  const param =
    kind === 'id'
      ? `id=${encodeURIComponent(value)}`
      : kind === 'forUsername'
      ? `forUsername=${encodeURIComponent(value)}`
      : `forHandle=${encodeURIComponent(value)}`;

  const endpoint = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&${param}&key=${encodeURIComponent(
    apiKey
  )}`;

  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-store',
    });
    const retryAfterRaw = res.headers.get('retry-after');
    const retryAfterSeconds = retryAfterRaw && /^\d+$/.test(retryAfterRaw) ? Number(retryAfterRaw) : null;
    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { ok: res.ok, status: res.status, json, latencyMs: Date.now() - start, retryAfterSeconds };
  } finally {
    clearTimeout(timer);
  }
}

export function isYouTubeConfigured(): boolean {
  return Boolean(process.env.YOUTUBE_API_KEY?.trim());
}

/**
 * Fetches legitimate public YouTube channel profile & subscriber metrics via official YouTube Data API v3.
 * Never fabricates missing counts or verification flags (YouTube API v3 does not expose verification checkmarks).
 */
export async function fetchYouTubeChannel(
  rawUsername: string,
  explicitAccountId?: string
): Promise<YouTubeProfileResult> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  const parsed = parseYouTubeIdentifier(rawUsername, explicitAccountId);
  const fetchedAt = new Date().toISOString();

  if (!apiKey) {
    return {
      platform: 'youtube',
      syncStatus: 'credentials_missing',
      connectionStatus: 'NOT_CONFIGURED',
      platformAccountId: null,
      username: parsed.displayHandle,
      displayName: null,
      bio: null,
      avatarUrl: null,
      profileUrl: null,
      followerCount: null,
      videoCount: null,
      viewCount: null,
      statsSource: 'unavailable',
      statsSourceLabel: STATS_SOURCE_LABELS.unavailable,
      platformVerificationStatus: 'unknown',
      message:
        'YOUTUBE_API_KEY is not configured on the server. Add it in AI Studio Secrets to enable official YouTube Data API v3 lookups.',
      httpStatus: null,
      latencyMs: 0,
      rateLimited: false,
      retryAfterSeconds: null,
      fetchedAt,
    };
  }

  let result = await queryYouTubeChannels(apiKey, parsed.kind, parsed.value);

  // If forHandle returned no items and the caller gave a plain legacy username, try forUsername once.
  const firstItems = (result.json as { items?: YouTubeChannelApiItem[] } | null)?.items;
  if (result.ok && (!firstItems || firstItems.length === 0) && parsed.kind === 'forHandle' && parsed.value) {
    result = await queryYouTubeChannels(apiKey, 'forUsername', parsed.value);
  }

  if (!result.ok) {
    const classified = classifyYouTubeError(result.status, result.json);
    return {
      platform: 'youtube',
      syncStatus: 'api_error',
      connectionStatus: classified.connectionStatus,
      platformAccountId: null,
      username: parsed.displayHandle,
      displayName: null,
      bio: null,
      avatarUrl: null,
      profileUrl: null,
      followerCount: null,
      videoCount: null,
      viewCount: null,
      statsSource: 'unavailable',
      statsSourceLabel: STATS_SOURCE_LABELS.unavailable,
      platformVerificationStatus: 'unknown',
      message: classified.message,
      httpStatus: result.status,
      latencyMs: result.latencyMs,
      rateLimited: classified.rateLimited,
      retryAfterSeconds: result.retryAfterSeconds,
      fetchedAt,
    };
  }

  const items = (result.json as { items?: YouTubeChannelApiItem[] } | null)?.items;
  const channel = items?.[0];

  if (!channel?.id) {
    return {
      platform: 'youtube',
      syncStatus: 'api_error',
      connectionStatus: 'CONNECTED', // API key worked, just no matching channel
      platformAccountId: null,
      username: parsed.displayHandle,
      displayName: null,
      bio: null,
      avatarUrl: null,
      profileUrl: null,
      followerCount: null,
      videoCount: null,
      viewCount: null,
      statsSource: 'unavailable',
      statsSourceLabel: STATS_SOURCE_LABELS.unavailable,
      platformVerificationStatus: 'unknown',
      message: `API authentication succeeded, but no public YouTube channel matched "${parsed.displayHandle}".`,
      httpStatus: result.status,
      latencyMs: result.latencyMs,
      rateLimited: false,
      retryAfterSeconds: null,
      fetchedAt,
    };
  }

  const hidden = channel.statistics?.hiddenSubscriberCount === true;
  const subscriberCount = hidden ? null : parseOptionalCount(channel.statistics?.subscriberCount);
  const customUrl = channel.snippet?.customUrl?.trim();
  const profileUrl = customUrl
    ? `https://www.youtube.com/${customUrl.replace(/^\/+/, '')}`
    : `https://www.youtube.com/channel/${channel.id}`;
  const rawAvatar =
    channel.snippet?.thumbnails?.high?.url ||
    channel.snippet?.thumbnails?.medium?.url ||
    channel.snippet?.thumbnails?.default?.url ||
    null;
  const avatarUrl = rawAvatar && rawAvatar.startsWith('https://') ? rawAvatar : null;
  const bio = channel.snippet?.description?.trim()
    ? channel.snippet.description.trim().slice(0, 1200)
    : null;

  return {
    platform: 'youtube',
    syncStatus: subscriberCount !== null ? 'synced' : 'not_supported',
    connectionStatus: 'CONNECTED',
    platformAccountId: channel.id,
    username: customUrl ? customUrl.replace(/^@/, '') : parsed.displayHandle,
    displayName: channel.snippet?.title?.trim() || null,
    bio,
    avatarUrl,
    profileUrl,
    followerCount: subscriberCount,
    videoCount: parseOptionalCount(channel.statistics?.videoCount),
    viewCount: parseOptionalCount(channel.statistics?.viewCount),
    statsSource: subscriberCount !== null ? 'official_api' : 'unavailable',
    statsSourceLabel:
      subscriberCount !== null ? STATS_SOURCE_LABELS.official_api : STATS_SOURCE_LABELS.unavailable,
    // YouTube Data API v3 does not expose YouTube's verification checkmark on channels.list
    platformVerificationStatus: 'unknown',
    message:
      subscriberCount !== null
        ? 'Verified live response from official YouTube Data API v3.'
        : 'Channel found via official API, but its owner hides the public subscriber count.',
    httpStatus: result.status,
    latencyMs: result.latencyMs,
    rateLimited: false,
    retryAfterSeconds: null,
    fetchedAt,
  };
}

/**
 * Runs a real, read-only health check against YouTube Data API v3.
 * Uses the caller-supplied test target when provided, or Google Developers' public channel ID as a neutral probe.
 */
export async function testYouTubeConnection(testTarget?: string): Promise<YouTubeProfileResult> {
  const probe = testTarget?.trim() || 'UC_x5XG1OV2P6uZZ5FSM9Ttw';
  return fetchYouTubeChannel(probe);
}
