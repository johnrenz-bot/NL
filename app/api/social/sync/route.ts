import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyAdminRequest } from '@/lib/serverAuth';
import { recordPlatformTestResult } from '@/lib/socialApiState';
import { fetchYouTubeChannel } from '@/lib/socialClients/youtube';
import {
  PlatformVerificationStatus,
  SocialPlatformId,
  STATS_SOURCE_LABELS,
  StatsSource,
  SyncStatus,
  normalizeHandle,
} from '@/lib/socialPlatforms';

const SyncBodySchema = z.object({
  platform: z.enum(['x', 'tiktok', 'instagram', 'youtube', 'facebook', 'pinterest', 'tumblr']),
  username: z.string().trim().min(1).max(100),
  platformAccountId: z.string().trim().max(128).optional(),
});

interface SyncResult {
  platform: SocialPlatformId;
  syncStatus: SyncStatus;
  platformAccountId: string | null;
  username: string;
  displayName?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  profileUrl: string | null;
  followerCount: number | null;
  videoCount?: number | null;
  viewCount?: number | null;
  statsSource: StatsSource;
  statsSourceLabel: string;
  platformVerificationStatus: PlatformVerificationStatus;
  message: string;
  fetchedAt: string;
}

function makeUnavailableResult(
  platform: SocialPlatformId,
  username: string,
  syncStatus: SyncStatus,
  message: string,
  platformAccountId: string | null = null,
  profileUrl: string | null = null,
  platformVerificationStatus: PlatformVerificationStatus = 'unknown'
): SyncResult {
  return {
    platform,
    syncStatus,
    platformAccountId,
    username,
    profileUrl,
    followerCount: null,
    statsSource: 'unavailable',
    statsSourceLabel: STATS_SOURCE_LABELS.unavailable,
    platformVerificationStatus,
    message,
    fetchedAt: new Date().toISOString(),
  };
}

async function fetchJsonWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
    });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { ok: res.ok, status: res.status, json };
  } finally {
    clearTimeout(timer);
  }
}

async function syncYouTube(rawUsername: string, accountId?: string): Promise<SyncResult> {
  const yt = await fetchYouTubeChannel(rawUsername, accountId);
  recordPlatformTestResult('youtube', {
    lastTestStatus: yt.connectionStatus,
    lastTestedAt: yt.fetchedAt,
    lastSuccessfulSyncAt: yt.syncStatus === 'synced' ? yt.fetchedAt : undefined,
    lastMessage: yt.message,
    lastError: yt.syncStatus === 'api_error' || yt.syncStatus === 'credentials_missing' ? yt.message : null,
    lastHttpStatus: yt.httpStatus,
    latencyMs: yt.latencyMs,
    sampleAccount: yt.platformAccountId
      ? {
          username: yt.username,
          platformAccountId: yt.platformAccountId,
          displayName: yt.displayName,
          followerCount: yt.followerCount,
          profileUrl: yt.profileUrl,
        }
      : null,
  });
  return {
    platform: 'youtube',
    syncStatus: yt.syncStatus,
    platformAccountId: yt.platformAccountId,
    username: yt.username,
    displayName: yt.displayName,
    bio: yt.bio,
    avatarUrl: yt.avatarUrl,
    profileUrl: yt.profileUrl,
    followerCount: yt.followerCount,
    videoCount: yt.videoCount,
    viewCount: yt.viewCount,
    statsSource: yt.statsSource,
    statsSourceLabel: yt.statsSourceLabel,
    platformVerificationStatus: yt.platformVerificationStatus,
    message: yt.message,
    fetchedAt: yt.fetchedAt,
  };
}

async function syncX(rawUsername: string): Promise<SyncResult> {
  const token = process.env.X_BEARER_TOKEN?.trim();
  const cleanHandle = normalizeHandle(rawUsername);
  if (!token) {
    return makeUnavailableResult(
      'x',
      cleanHandle,
      'credentials_missing',
      'X_BEARER_TOKEN is not configured on the server. X API v2 requires an active Basic/Pro Bearer Token.'
    );
  }

  if (!/^[a-zA-Z0-9_]{1,15}$/.test(cleanHandle)) {
    return makeUnavailableResult(
      'x',
      cleanHandle,
      'api_error',
      'X usernames must contain 1–15 letters, numbers, or underscores.'
    );
  }

  const endpoint = `https://api.x.com/2/users/by/username/${encodeURIComponent(
    cleanHandle
  )}?user.fields=public_metrics,verified,verified_type`;

  const { ok, status, json } = await fetchJsonWithTimeout(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!ok) {
    return makeUnavailableResult(
      'x',
      cleanHandle,
      'api_error',
      `X API v2 returned HTTP ${status}. Verify token permissions and API tier.`
    );
  }

  const user = (
    json as {
      data?: {
        id?: string;
        username?: string;
        verified?: boolean;
        verified_type?: string;
        public_metrics?: { followers_count?: number };
      };
    }
  )?.data;

  if (!user?.id || !user.username) {
    return makeUnavailableResult('x', cleanHandle, 'api_error', `No X account found for @${cleanHandle}.`);
  }

  const count = user.public_metrics?.followers_count;
  const validCount = typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : null;
  const platformVerified: PlatformVerificationStatus =
    user.verified === true || (user.verified_type && user.verified_type !== 'none')
      ? 'platform_verified'
      : 'unverified';

  return {
    platform: 'x',
    syncStatus: validCount !== null ? 'synced' : 'not_supported',
    platformAccountId: user.id,
    username: user.username,
    profileUrl: `https://x.com/${user.username}`,
    followerCount: validCount,
    statsSource: validCount !== null ? 'official_api' : 'unavailable',
    statsSourceLabel: validCount !== null ? STATS_SOURCE_LABELS.official_api : STATS_SOURCE_LABELS.unavailable,
    platformVerificationStatus: platformVerified,
    message: 'Follower count and verification status retrieved from official X API v2.',
    fetchedAt: new Date().toISOString(),
  };
}

async function syncInstagram(rawUsername: string): Promise<SyncResult> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
  const igUserId = process.env.INSTAGRAM_IG_USER_ID?.trim();
  const cleanHandle = normalizeHandle(rawUsername);

  if (!token || !igUserId) {
    return makeUnavailableResult(
      'instagram',
      cleanHandle,
      'credentials_missing',
      'INSTAGRAM_ACCESS_TOKEN and INSTAGRAM_IG_USER_ID are required for Meta Business Discovery.'
    );
  }

  const fields = `business_discovery.username(${cleanHandle}){id,username,followers_count,website}`;
  const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(
    igUserId
  )}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(token)}`;

  const { ok, status, json } = await fetchJsonWithTimeout(endpoint);
  if (!ok) {
    return makeUnavailableResult(
      'instagram',
      cleanHandle,
      'api_error',
      `Instagram Graph API returned HTTP ${status}. Only public Business/Creator accounts are accessible via Business Discovery.`
    );
  }

  const bd = (
    json as {
      business_discovery?: {
        id?: string;
        username?: string;
        followers_count?: number;
      };
    }
  )?.business_discovery;

  if (!bd?.id || !bd.username) {
    return makeUnavailableResult(
      'instagram',
      cleanHandle,
      'not_supported',
      'Account was not returned by Business Discovery (it may be a personal or private account).'
    );
  }

  const count = bd.followers_count;
  const validCount = typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : null;

  return {
    platform: 'instagram',
    syncStatus: validCount !== null ? 'synced' : 'not_supported',
    platformAccountId: bd.id,
    username: bd.username,
    profileUrl: `https://www.instagram.com/${bd.username}`,
    followerCount: validCount,
    statsSource: validCount !== null ? 'official_api' : 'unavailable',
    statsSourceLabel: validCount !== null ? STATS_SOURCE_LABELS.official_api : STATS_SOURCE_LABELS.unavailable,
    platformVerificationStatus: 'unknown',
    message: 'Follower count retrieved from official Instagram Graph API Business Discovery.',
    fetchedAt: new Date().toISOString(),
  };
}

async function syncFacebook(rawUsername: string, accountId?: string): Promise<SyncResult> {
  const token = process.env.FACEBOOK_ACCESS_TOKEN?.trim();
  const cleanHandle = normalizeHandle(rawUsername);
  if (!token) {
    return makeUnavailableResult(
      'facebook',
      cleanHandle,
      'credentials_missing',
      'FACEBOOK_ACCESS_TOKEN is not configured on the server. Meta Graph API requires an authorized Page/App token.'
    );
  }

  const target = accountId && /^[a-zA-Z0-9._-]+$/.test(accountId) ? accountId : cleanHandle;
  const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(
    target
  )}?fields=id,name,username,followers_count,verification_status,link&access_token=${encodeURIComponent(token)}`;

  const { ok, status, json } = await fetchJsonWithTimeout(endpoint);
  if (!ok) {
    return makeUnavailableResult(
      'facebook',
      cleanHandle,
      'api_error',
      `Meta Graph API returned HTTP ${status}. Ensure the target is a public Page accessible to your token.`
    );
  }

  const page = json as {
    id?: string;
    username?: string;
    followers_count?: number;
    verification_status?: string;
    link?: string;
  };

  if (!page.id) {
    return makeUnavailableResult('facebook', cleanHandle, 'api_error', 'Facebook Page record not found.');
  }

  const count = page.followers_count;
  const validCount = typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : null;
  const platformVerified: PlatformVerificationStatus =
    page.verification_status === 'blue_verified' || page.verification_status === 'gray_verified'
      ? 'platform_verified'
      : page.verification_status === 'not_verified'
      ? 'unverified'
      : 'unknown';

  return {
    platform: 'facebook',
    syncStatus: validCount !== null ? 'synced' : 'not_supported',
    platformAccountId: page.id,
    username: page.username || cleanHandle,
    profileUrl: page.link && page.link.startsWith('https://') ? page.link : `https://www.facebook.com/${page.id}`,
    followerCount: validCount,
    statsSource: validCount !== null ? 'official_api' : 'unavailable',
    statsSourceLabel: validCount !== null ? STATS_SOURCE_LABELS.official_api : STATS_SOURCE_LABELS.unavailable,
    platformVerificationStatus: platformVerified,
    message:
      validCount !== null
        ? 'Follower count retrieved from official Meta Graph API.'
        : 'Page accessible, but followers_count was not returned by Meta Graph API.',
    fetchedAt: new Date().toISOString(),
  };
}

async function syncTikTok(rawUsername: string): Promise<SyncResult> {
  const token = process.env.TIKTOK_ACCESS_TOKEN?.trim();
  const cleanHandle = normalizeHandle(rawUsername);
  if (!token) {
    return makeUnavailableResult(
      'tiktok',
      cleanHandle,
      'credentials_missing',
      'TIKTOK_ACCESS_TOKEN is not configured. TikTok requires creator OAuth (user.info.stats) or approved Research API access.'
    );
  }

  const endpoint =
    'https://open.tiktokapis.com/v2/user/info/?fields=open_id,username,display_name,follower_count,is_verified,profile_deep_link';
  const { ok, status, json } = await fetchJsonWithTimeout(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!ok) {
    return makeUnavailableResult(
      'tiktok',
      cleanHandle,
      'api_error',
      `TikTok Display API returned HTTP ${status}. Token may be expired or lack user.info.stats scope.`
    );
  }

  const user = (
    json as {
      data?: {
        user?: {
          open_id?: string;
          username?: string;
          follower_count?: number;
          is_verified?: boolean;
          profile_deep_link?: string;
        };
      };
    }
  )?.data?.user;

  if (!user?.open_id) {
    return makeUnavailableResult(
      'tiktok',
      cleanHandle,
      'api_error',
      'TikTok API returned no authorized user profile.'
    );
  }

  // Prevent silently applying one authenticated user's stats onto a different creator username
  if (user.username && user.username.toLowerCase() !== cleanHandle.toLowerCase()) {
    return makeUnavailableResult(
      'tiktok',
      cleanHandle,
      'not_supported',
      `The configured TikTok OAuth token belongs to @${user.username}, not @${cleanHandle}. Per-creator OAuth is required.`
    );
  }

  const count = user.follower_count;
  const validCount = typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : null;

  return {
    platform: 'tiktok',
    syncStatus: validCount !== null ? 'synced' : 'not_supported',
    platformAccountId: user.open_id,
    username: user.username || cleanHandle,
    profileUrl:
      user.profile_deep_link && user.profile_deep_link.startsWith('https://')
        ? user.profile_deep_link
        : `https://www.tiktok.com/@${user.username || cleanHandle}`,
    followerCount: validCount,
    statsSource: validCount !== null ? 'official_api' : 'unavailable',
    statsSourceLabel: validCount !== null ? STATS_SOURCE_LABELS.official_api : STATS_SOURCE_LABELS.unavailable,
    platformVerificationStatus: user.is_verified === true ? 'platform_verified' : 'unverified',
    message: 'Follower count retrieved from authorized TikTok Display API.',
    fetchedAt: new Date().toISOString(),
  };
}

async function syncPinterest(rawUsername: string): Promise<SyncResult> {
  const token = process.env.PINTEREST_ACCESS_TOKEN?.trim();
  const cleanHandle = normalizeHandle(rawUsername);
  if (!token) {
    return makeUnavailableResult(
      'pinterest',
      cleanHandle,
      'credentials_missing',
      'PINTEREST_ACCESS_TOKEN is not configured. Pinterest API v5 requires user_accounts:read OAuth for follower counts.'
    );
  }

  const { ok, status, json } = await fetchJsonWithTimeout('https://api.pinterest.com/v5/user_account', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!ok) {
    return makeUnavailableResult(
      'pinterest',
      cleanHandle,
      'api_error',
      `Pinterest API v5 returned HTTP ${status}. Check OAuth token expiration and scopes.`
    );
  }

  const acct = json as { id?: string; username?: string; follower_count?: number };
  if (!acct.username) {
    return makeUnavailableResult('pinterest', cleanHandle, 'api_error', 'Pinterest returned an empty account payload.');
  }

  if (acct.username.toLowerCase() !== cleanHandle.toLowerCase()) {
    return makeUnavailableResult(
      'pinterest',
      cleanHandle,
      'not_supported',
      `The configured Pinterest token belongs to @${acct.username}, not @${cleanHandle}. Per-creator OAuth is required.`
    );
  }

  const count = acct.follower_count;
  const validCount = typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : null;

  return {
    platform: 'pinterest',
    syncStatus: validCount !== null ? 'synced' : 'not_supported',
    platformAccountId: acct.id || acct.username,
    username: acct.username,
    profileUrl: `https://www.pinterest.com/${acct.username}/`,
    followerCount: validCount,
    statsSource: validCount !== null ? 'official_api' : 'unavailable',
    statsSourceLabel: validCount !== null ? STATS_SOURCE_LABELS.official_api : STATS_SOURCE_LABELS.unavailable,
    platformVerificationStatus: 'unknown',
    message: 'Follower count retrieved from official Pinterest API v5.',
    fetchedAt: new Date().toISOString(),
  };
}

async function syncTumblr(rawUsername: string): Promise<SyncResult> {
  const oauthToken = process.env.TUMBLR_ACCESS_TOKEN?.trim();
  const apiKey = process.env.TUMBLR_API_KEY?.trim();
  const cleanHandle = normalizeHandle(rawUsername);
  const blogIdentifier = cleanHandle.includes('.') ? cleanHandle : `${cleanHandle}.tumblr.com`;

  if (!oauthToken && !apiKey) {
    return makeUnavailableResult(
      'tumblr',
      cleanHandle,
      'credentials_missing',
      'TUMBLR_ACCESS_TOKEN (or TUMBLR_API_KEY) is not configured. Follower counts require blog-owner OAuth.'
    );
  }

  if (oauthToken) {
    const endpoint = `https://api.tumblr.com/v2/blog/${encodeURIComponent(blogIdentifier)}/info`;
    const { ok, status, json } = await fetchJsonWithTimeout(endpoint, {
      headers: { Authorization: `Bearer ${oauthToken}` },
    });

    if (ok) {
      const blog = (json as { response?: { blog?: { uuid?: string; name?: string; url?: string; followers?: number } } })
        ?.response?.blog;
      const count = blog?.followers;
      const validCount = typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : null;

      return {
        platform: 'tumblr',
        syncStatus: validCount !== null ? 'synced' : 'not_supported',
        platformAccountId: blog?.uuid || blog?.name || cleanHandle,
        username: blog?.name || cleanHandle,
        profileUrl: blog?.url && blog.url.startsWith('https://') ? blog.url : `https://www.tumblr.com/${cleanHandle}`,
        followerCount: validCount,
        statsSource: validCount !== null ? 'official_api' : 'unavailable',
        statsSourceLabel: validCount !== null ? STATS_SOURCE_LABELS.official_api : STATS_SOURCE_LABELS.unavailable,
        platformVerificationStatus: 'unknown',
        message:
          validCount !== null
            ? 'Follower count retrieved from authorized Tumblr API v2.'
            : 'Blog found, but Tumblr only exposes follower counts to the authenticated blog owner.',
        fetchedAt: new Date().toISOString(),
      };
    }

    return makeUnavailableResult(
      'tumblr',
      cleanHandle,
      'api_error',
      `Tumblr API v2 returned HTTP ${status}.`
    );
  }

  // Public API key fallback: verifies blog existence only, never fabricates follower count
  const endpoint = `https://api.tumblr.com/v2/blog/${encodeURIComponent(
    blogIdentifier
  )}/info?api_key=${encodeURIComponent(apiKey!)}`;
  const { ok, status, json } = await fetchJsonWithTimeout(endpoint);
  if (!ok) {
    return makeUnavailableResult(
      'tumblr',
      cleanHandle,
      'api_error',
      `Tumblr API v2 returned HTTP ${status}.`
    );
  }
  const blog = (json as { response?: { blog?: { uuid?: string; name?: string; url?: string } } })
    ?.response?.blog;

  return makeUnavailableResult(
    'tumblr',
    blog?.name || cleanHandle,
    'not_supported',
    'Blog verified via Tumblr API key, but Tumblr requires blog-owner OAuth to read follower counts.',
    blog?.uuid || blog?.name || null,
    blog?.url && blog.url.startsWith('https://') ? blog.url : `https://www.tumblr.com/${cleanHandle}`
  );
}

export async function POST(req: NextRequest) {
  const authResult = await verifyAdminRequest(req.headers.get('authorization'));
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = SyncBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid social account parameters.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { platform, username, platformAccountId } = parsed.data;

  try {
    let result: SyncResult;
    switch (platform) {
      case 'youtube':
        result = await syncYouTube(username, platformAccountId);
        break;
      case 'x':
        result = await syncX(username);
        break;
      case 'instagram':
        result = await syncInstagram(username);
        break;
      case 'facebook':
        result = await syncFacebook(username, platformAccountId);
        break;
      case 'tiktok':
        result = await syncTikTok(username);
        break;
      case 'pinterest':
        result = await syncPinterest(username);
        break;
      case 'tumblr':
        result = await syncTumblr(username);
        break;
    }

    if (platform !== 'youtube') {
      recordPlatformTestResult(platform, {
        lastTestStatus:
          result.syncStatus === 'synced'
            ? 'CONNECTED'
            : result.syncStatus === 'credentials_missing'
            ? 'NOT_CONFIGURED'
            : result.syncStatus === 'api_error'
            ? 'ERROR'
            : undefined,
        lastTestedAt: result.fetchedAt,
        lastSuccessfulSyncAt: result.syncStatus === 'synced' ? result.fetchedAt : undefined,
        lastMessage: result.message,
        lastError: result.syncStatus === 'api_error' ? result.message : null,
      });
    }

    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return NextResponse.json(
      makeUnavailableResult(
        platform,
        normalizeHandle(username),
        'api_error',
        isAbort ? 'Platform API request timed out.' : 'Unable to reach official platform API.'
      ),
      { status: 502 }
    );
  }
}
