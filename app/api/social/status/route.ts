import { NextResponse } from 'next/server';
import {
  getPlatformRuntimeRecord,
  IntegrationConnectionStatus,
} from '@/lib/socialApiState';
import { PLATFORM_LIST, SocialPlatformId } from '@/lib/socialPlatforms';

export interface PlatformApiStatus {
  platform: SocialPlatformId;
  label: string;
  apiName: string;
  configured: boolean;
  connectionStatus: IntegrationConnectionStatus;
  authorizationStatus: string;
  supportsPublicLookup: boolean;
  accessNotes: string;
  authMethodLabel: string;
  requiresApproval: boolean;
  requiresPaidPlan: boolean;
  followerStatsAvailability: string;
  permissions: string[];
  developerPortalUrl: string;
  docsUrl: string;
  setupSteps: string[];
  requiredEnvVars: string[];
  lastTestedAt: string | null;
  lastSuccessfulSyncAt: string | null;
  lastMessage: string | null;
  lastError: string | null;
  latencyMs: number | null;
  tokenExpiresAt: string | null;
  sampleAccount?: {
    username: string;
    platformAccountId: string;
    displayName?: string | null;
    followerCount: number | null;
    profileUrl?: string | null;
  } | null;
}

export async function GET() {
  const configuredMap: Record<SocialPlatformId, boolean> = {
    youtube: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    x: Boolean(process.env.X_BEARER_TOKEN?.trim()),
    instagram: Boolean(
      process.env.INSTAGRAM_ACCESS_TOKEN?.trim() &&
        process.env.INSTAGRAM_IG_USER_ID?.trim()
    ),
    facebook: Boolean(process.env.FACEBOOK_ACCESS_TOKEN?.trim()),
    tiktok: Boolean(process.env.TIKTOK_ACCESS_TOKEN?.trim()),
    pinterest: Boolean(process.env.PINTEREST_ACCESS_TOKEN?.trim()),
    tumblr: Boolean(
      process.env.TUMBLR_ACCESS_TOKEN?.trim() || process.env.TUMBLR_API_KEY?.trim()
    ),
  };

  const statuses: PlatformApiStatus[] = PLATFORM_LIST.map((meta) => {
    const configured = configuredMap[meta.id];
    const runtime = getPlatformRuntimeRecord(meta.id);

    // CRITICAL: Never report CONNECTED unless a live API test/sync actually succeeded!
    let connectionStatus: IntegrationConnectionStatus;
    let authorizationStatus: string;

    if (!configured) {
      connectionStatus = 'NOT_CONFIGURED';
      authorizationStatus = meta.requiresApproval
        ? meta.requiresPaidPlan
          ? 'Paid API access & credentials required'
          : 'Developer approval & authorization required'
        : 'API credentials required';
    } else if (runtime.lastTestStatus === 'CONNECTED') {
      connectionStatus = 'CONNECTED';
      authorizationStatus = 'Verified via live API check';
    } else if (runtime.lastTestStatus === 'EXPIRED') {
      connectionStatus = 'EXPIRED';
      authorizationStatus = 'Token expired or unauthorized — refresh required';
    } else if (runtime.lastTestStatus === 'REQUIRES_AUTHORIZATION') {
      connectionStatus = 'REQUIRES_AUTHORIZATION';
      authorizationStatus = 'API needs to be enabled or re-authorized in developer portal';
    } else if (runtime.lastTestStatus === 'ERROR') {
      connectionStatus = 'ERROR';
      authorizationStatus = 'Credentials detected, but live check failed';
    } else {
      connectionStatus = 'REQUIRES_AUTHORIZATION';
      authorizationStatus = 'Credentials configured — click Test Connection to verify';
    }

    return {
      platform: meta.id,
      label: meta.label,
      apiName: meta.apiName,
      configured,
      connectionStatus,
      authorizationStatus,
      supportsPublicLookup: meta.supportsPublicLookup,
      accessNotes: meta.accessNotes,
      authMethodLabel: meta.authMethodLabel,
      requiresApproval: meta.requiresApproval,
      requiresPaidPlan: meta.requiresPaidPlan,
      followerStatsAvailability: meta.followerStatsAvailability,
      permissions: meta.permissions,
      developerPortalUrl: meta.developerPortalUrl,
      docsUrl: meta.docsUrl,
      setupSteps: meta.setupSteps,
      requiredEnvVars: meta.envVars,
      lastTestedAt: runtime.lastTestedAt,
      lastSuccessfulSyncAt: runtime.lastSuccessfulSyncAt,
      lastMessage: runtime.lastMessage,
      lastError: runtime.lastError,
      latencyMs: runtime.latencyMs,
      tokenExpiresAt: runtime.tokenExpiresAt,
      sampleAccount: runtime.sampleAccount ?? null,
    };
  });

  return NextResponse.json(
    {
      statuses,
      checkedAt: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
