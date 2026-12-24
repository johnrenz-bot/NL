import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyAdminRequest } from '@/lib/serverAuth';
import {
  IntegrationConnectionStatus,
  recordPlatformTestResult,
} from '@/lib/socialApiState';
import { testYouTubeConnection } from '@/lib/socialClients/youtube';
import { SOCIAL_PLATFORMS, SocialPlatformId } from '@/lib/socialPlatforms';

const TestBodySchema = z.object({
  platform: z.enum(['x', 'tiktok', 'instagram', 'youtube', 'facebook', 'pinterest', 'tumblr']),
  target: z.string().trim().max(200).optional(),
});

interface TestResponsePayload {
  platform: SocialPlatformId;
  connectionStatus: IntegrationConnectionStatus;
  ok: boolean;
  httpStatus: number | null;
  latencyMs: number;
  message: string;
  rateLimited?: boolean;
  sampleAccount?: {
    username: string;
    platformAccountId: string;
    displayName?: string | null;
    followerCount: number | null;
    profileUrl?: string | null;
  } | null;
  testedAt: string;
}

async function fetchCheck(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 8000
): Promise<{ ok: boolean; status: number; json: unknown; latencyMs: number }> {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: 'GET', headers, signal: controller.signal, cache: 'no-store' });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { ok: res.ok, status: res.status, json, latencyMs: Date.now() - start };
  } finally {
    clearTimeout(timer);
  }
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

  const parsed = TestBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid test request parameters.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { platform, target } = parsed.data;
  const testedAt = new Date().toISOString();

  try {
    let payload: TestResponsePayload;

    if (platform === 'youtube') {
      const yt = await testYouTubeConnection(target);
      const isConnected = yt.connectionStatus === 'CONNECTED';
      payload = {
        platform: 'youtube',
        connectionStatus: yt.connectionStatus,
        ok: isConnected,
        httpStatus: yt.httpStatus,
        latencyMs: yt.latencyMs,
        message: yt.message,
        rateLimited: yt.rateLimited,
        sampleAccount: yt.platformAccountId
          ? {
              username: yt.username,
              platformAccountId: yt.platformAccountId,
              displayName: yt.displayName,
              followerCount: yt.followerCount,
              profileUrl: yt.profileUrl,
            }
          : null,
        testedAt,
      };
    } else if (platform === 'x') {
      const token = process.env.X_BEARER_TOKEN?.trim();
      if (!token) {
        payload = {
          platform,
          connectionStatus: 'NOT_CONFIGURED',
          ok: false,
          httpStatus: null,
          latencyMs: 0,
          message: 'X_BEARER_TOKEN is not configured on the server.',
          testedAt,
        };
      } else {
        const probe = (target?.trim().replace(/^@+/, '') || 'XDevelopers').slice(0, 15);
        const r = await fetchCheck(
          `https://api.x.com/2/users/by/username/${encodeURIComponent(probe)}?user.fields=public_metrics,verified`,
          { Authorization: `Bearer ${token}` }
        );
        const user = (r.json as { data?: { id?: string; username?: string; public_metrics?: { followers_count?: number } } })?.data;
        payload = {
          platform,
          connectionStatus: r.ok ? 'CONNECTED' : r.status === 401 ? 'EXPIRED' : 'ERROR',
          ok: r.ok,
          httpStatus: r.status,
          latencyMs: r.latencyMs,
          message: r.ok
            ? 'Verified live response from X API v2.'
            : `X API v2 returned HTTP ${r.status}. Check token validity and API tier.`,
          sampleAccount: user?.id && user.username
            ? {
                username: user.username,
                platformAccountId: user.id,
                followerCount:
                  typeof user.public_metrics?.followers_count === 'number'
                    ? user.public_metrics.followers_count
                    : null,
                profileUrl: `https://x.com/${user.username}`,
              }
            : null,
          testedAt,
        };
      }
    } else if (platform === 'instagram') {
      const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
      const igUserId = process.env.INSTAGRAM_IG_USER_ID?.trim();
      if (!token || !igUserId) {
        payload = {
          platform,
          connectionStatus: 'NOT_CONFIGURED',
          ok: false,
          httpStatus: null,
          latencyMs: 0,
          message: 'INSTAGRAM_ACCESS_TOKEN and INSTAGRAM_IG_USER_ID are not configured.',
          testedAt,
        };
      } else {
        const r = await fetchCheck(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}?fields=id,username,followers_count&access_token=${encodeURIComponent(token)}`
        );
        const acct = r.json as { id?: string; username?: string; followers_count?: number };
        payload = {
          platform,
          connectionStatus: r.ok ? 'CONNECTED' : r.status === 401 || r.status === 190 ? 'EXPIRED' : 'ERROR',
          ok: r.ok,
          httpStatus: r.status,
          latencyMs: r.latencyMs,
          message: r.ok
            ? 'Verified live response from Instagram Graph API.'
            : `Instagram Graph API returned HTTP ${r.status}. Verify long-lived token and IG Business User ID.`,
          sampleAccount: acct?.id && acct.username
            ? {
                username: acct.username,
                platformAccountId: acct.id,
                followerCount: typeof acct.followers_count === 'number' ? acct.followers_count : null,
                profileUrl: `https://www.instagram.com/${acct.username}`,
              }
            : null,
          testedAt,
        };
      }
    } else if (platform === 'facebook') {
      const token = process.env.FACEBOOK_ACCESS_TOKEN?.trim();
      if (!token) {
        payload = {
          platform,
          connectionStatus: 'NOT_CONFIGURED',
          ok: false,
          httpStatus: null,
          latencyMs: 0,
          message: 'FACEBOOK_ACCESS_TOKEN is not configured on the server.',
          testedAt,
        };
      } else {
        const pageId = target?.trim() || 'me';
        const r = await fetchCheck(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}?fields=id,name,followers_count&access_token=${encodeURIComponent(token)}`
        );
        const page = r.json as { id?: string; name?: string; followers_count?: number };
        payload = {
          platform,
          connectionStatus: r.ok ? 'CONNECTED' : r.status === 401 ? 'EXPIRED' : 'ERROR',
          ok: r.ok,
          httpStatus: r.status,
          latencyMs: r.latencyMs,
          message: r.ok
            ? 'Verified live response from Meta Graph API.'
            : `Meta Graph API returned HTTP ${r.status}. Check Page token permissions.`,
          sampleAccount: page?.id
            ? {
                username: page.name || page.id,
                platformAccountId: page.id,
                displayName: page.name || null,
                followerCount: typeof page.followers_count === 'number' ? page.followers_count : null,
                profileUrl: `https://www.facebook.com/${page.id}`,
              }
            : null,
          testedAt,
        };
      }
    } else if (platform === 'tiktok') {
      const token = process.env.TIKTOK_ACCESS_TOKEN?.trim();
      if (!token) {
        payload = {
          platform,
          connectionStatus: 'NOT_CONFIGURED',
          ok: false,
          httpStatus: null,
          latencyMs: 0,
          message: 'TIKTOK_ACCESS_TOKEN is not configured. Requires OAuth user.info.stats or Research approval.',
          testedAt,
        };
      } else {
        const r = await fetchCheck(
          'https://open.tiktokapis.com/v2/user/info/?fields=open_id,username,display_name,follower_count',
          { Authorization: `Bearer ${token}` }
        );
        const user = (r.json as { data?: { user?: { open_id?: string; username?: string; display_name?: string; follower_count?: number } } })?.data?.user;
        payload = {
          platform,
          connectionStatus: r.ok ? 'CONNECTED' : r.status === 401 ? 'EXPIRED' : 'ERROR',
          ok: r.ok,
          httpStatus: r.status,
          latencyMs: r.latencyMs,
          message: r.ok
            ? 'Verified live response from TikTok Display API.'
            : `TikTok Display API returned HTTP ${r.status}. Token may be expired or missing user.info.stats.`,
          sampleAccount: user?.open_id
            ? {
                username: user.username || user.open_id,
                platformAccountId: user.open_id,
                displayName: user.display_name || null,
                followerCount: typeof user.follower_count === 'number' ? user.follower_count : null,
                profileUrl: user.username ? `https://www.tiktok.com/@${user.username}` : null,
              }
            : null,
          testedAt,
        };
      }
    } else if (platform === 'pinterest') {
      const token = process.env.PINTEREST_ACCESS_TOKEN?.trim();
      if (!token) {
        payload = {
          platform,
          connectionStatus: 'NOT_CONFIGURED',
          ok: false,
          httpStatus: null,
          latencyMs: 0,
          message: 'PINTEREST_ACCESS_TOKEN is not configured. Requires user_accounts:read OAuth.',
          testedAt,
        };
      } else {
        const r = await fetchCheck('https://api.pinterest.com/v5/user_account', {
          Authorization: `Bearer ${token}`,
        });
        const acct = r.json as { id?: string; username?: string; follower_count?: number };
        payload = {
          platform,
          connectionStatus: r.ok ? 'CONNECTED' : r.status === 401 ? 'EXPIRED' : 'ERROR',
          ok: r.ok,
          httpStatus: r.status,
          latencyMs: r.latencyMs,
          message: r.ok
            ? 'Verified live response from Pinterest API v5.'
            : `Pinterest API v5 returned HTTP ${r.status}.`,
          sampleAccount: acct?.username
            ? {
                username: acct.username,
                platformAccountId: acct.id || acct.username,
                followerCount: typeof acct.follower_count === 'number' ? acct.follower_count : null,
                profileUrl: `https://www.pinterest.com/${acct.username}/`,
              }
            : null,
          testedAt,
        };
      }
    } else {
      // tumblr
      const oauthToken = process.env.TUMBLR_ACCESS_TOKEN?.trim();
      const apiKey = process.env.TUMBLR_API_KEY?.trim();
      if (!oauthToken && !apiKey) {
        payload = {
          platform,
          connectionStatus: 'NOT_CONFIGURED',
          ok: false,
          httpStatus: null,
          latencyMs: 0,
          message: 'TUMBLR_API_KEY and TUMBLR_ACCESS_TOKEN are not configured.',
          testedAt,
        };
      } else {
        const blog = (target?.trim().replace(/^@+/, '') || 'staff').replace(/\.tumblr\.com$/i, '') + '.tumblr.com';
        const url = oauthToken
          ? `https://api.tumblr.com/v2/blog/${encodeURIComponent(blog)}/info`
          : `https://api.tumblr.com/v2/blog/${encodeURIComponent(blog)}/info?api_key=${encodeURIComponent(apiKey!)}`;
        const headers: Record<string, string> = oauthToken ? { Authorization: `Bearer ${oauthToken}` } : {};
        const r = await fetchCheck(url, headers);
        const info = (r.json as { response?: { blog?: { uuid?: string; name?: string; url?: string; followers?: number } } })?.response?.blog;
        payload = {
          platform,
          connectionStatus: r.ok ? 'CONNECTED' : r.status === 401 ? 'EXPIRED' : 'ERROR',
          ok: r.ok,
          httpStatus: r.status,
          latencyMs: r.latencyMs,
          message: r.ok
            ? oauthToken
              ? 'Verified live response from Tumblr API v2 (OAuth active).'
              : 'Blog metadata reachable with API key (blog-owner OAuth still needed for follower counts).'
            : `Tumblr API v2 returned HTTP ${r.status}.`,
          sampleAccount: info?.name
            ? {
                username: info.name,
                platformAccountId: info.uuid || info.name,
                followerCount: typeof info.followers === 'number' ? info.followers : null,
                profileUrl: info.url || `https://www.tumblr.com/${info.name}`,
              }
            : null,
          testedAt,
        };
      }
    }

    recordPlatformTestResult(platform, {
      lastTestStatus: payload.connectionStatus,
      lastTestedAt: testedAt,
      lastMessage: payload.message,
      lastError: payload.ok ? null : payload.message,
      lastHttpStatus: payload.httpStatus,
      latencyMs: payload.latencyMs,
      sampleAccount: payload.sampleAccount ?? null,
    });

    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const message = isAbort
      ? `${SOCIAL_PLATFORMS[platform].apiName} request timed out.`
      : `Unable to reach ${SOCIAL_PLATFORMS[platform].apiName}.`;

    recordPlatformTestResult(platform, {
      lastTestStatus: 'ERROR',
      lastTestedAt: testedAt,
      lastMessage: message,
      lastError: message,
      lastHttpStatus: null,
      latencyMs: 0,
    });

    return NextResponse.json(
      {
        platform,
        connectionStatus: 'ERROR' as IntegrationConnectionStatus,
        ok: false,
        httpStatus: null,
        latencyMs: 0,
        message,
        testedAt,
      },
      { status: 500 }
    );
  }
}
