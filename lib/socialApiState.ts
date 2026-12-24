import type { SocialPlatformId } from './socialPlatforms';

export type IntegrationConnectionStatus =
  | 'CONNECTED'
  | 'REQUIRES_AUTHORIZATION'
  | 'PENDING_APPROVAL'
  | 'EXPIRED'
  | 'ERROR'
  | 'NOT_CONFIGURED';

export interface PlatformRuntimeRecord {
  platform: SocialPlatformId;
  lastTestStatus: IntegrationConnectionStatus | null;
  lastTestedAt: string | null;
  lastSuccessfulSyncAt: string | null;
  lastMessage: string | null;
  lastError: string | null;
  lastHttpStatus: number | null;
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

type RuntimeStateMap = Partial<Record<SocialPlatformId, PlatformRuntimeRecord>>;

const globalForSocialState = globalThis as unknown as {
  __nathleeSocialApiState?: RuntimeStateMap;
};

function getStore(): RuntimeStateMap {
  if (!globalForSocialState.__nathleeSocialApiState) {
    globalForSocialState.__nathleeSocialApiState = {};
  }
  return globalForSocialState.__nathleeSocialApiState;
}

export function getPlatformRuntimeRecord(platform: SocialPlatformId): PlatformRuntimeRecord {
  const store = getStore();
  return (
    store[platform] ?? {
      platform,
      lastTestStatus: null,
      lastTestedAt: null,
      lastSuccessfulSyncAt: null,
      lastMessage: null,
      lastError: null,
      lastHttpStatus: null,
      latencyMs: null,
      tokenExpiresAt: null,
      sampleAccount: null,
    }
  );
}

export function recordPlatformTestResult(
  platform: SocialPlatformId,
  patch: Partial<Omit<PlatformRuntimeRecord, 'platform'>>
): PlatformRuntimeRecord {
  const store = getStore();
  const prev = getPlatformRuntimeRecord(platform);
  const next: PlatformRuntimeRecord = {
    ...prev,
    ...patch,
    platform,
  };
  store[platform] = next;
  return next;
}
