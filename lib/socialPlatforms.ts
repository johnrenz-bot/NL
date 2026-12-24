export type SocialPlatformId =
  | 'x'
  | 'tiktok'
  | 'instagram'
  | 'youtube'
  | 'facebook'
  | 'pinterest'
  | 'tumblr';

export type StatsSource =
  | 'official_api'
  | 'creator_submitted'
  | 'admin_maintained'
  | 'unavailable';

export type NathLeeVerificationStatus =
  | 'nathlee_verified'
  | 'pending'
  | 'rejected'
  | 'unverified';

export type PlatformVerificationStatus =
  | 'platform_verified'
  | 'unverified'
  | 'unknown';

export type OwnershipStatus =
  | 'verified'
  | 'pending_review'
  | 'rejected'
  | 'unverified';

export type SyncStatus =
  | 'synced'
  | 'credentials_missing'
  | 'api_error'
  | 'not_supported'
  | 'manual';

export interface PlatformMeta {
  id: SocialPlatformId;
  label: string;
  shortLabel: string;
  metricUnit: string;
  allowedHosts: string[];
  defaultUrlPrefix: string;
  apiName: string;
  accessNotes: string;
  envVars: string[];
  supportsPublicLookup: boolean;
  developerPortalUrl: string;
  docsUrl: string;
  authMethodLabel: string;
  requiresApproval: boolean;
  requiresPaidPlan: boolean;
  followerStatsAvailability: string;
  permissions: string[];
  setupSteps: string[];
}

export const SOCIAL_PLATFORMS: Record<SocialPlatformId, PlatformMeta> = {
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    shortLabel: 'YT',
    metricUnit: 'subscribers',
    allowedHosts: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'],
    defaultUrlPrefix: 'https://www.youtube.com/@',
    apiName: 'YouTube Data API v3',
    accessNotes: 'Public channel subscriber counts via API key (respects hidden subscriber settings).',
    envVars: ['YOUTUBE_API_KEY'],
    supportsPublicLookup: true,
    developerPortalUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
    docsUrl: 'https://developers.google.com/youtube/v3/docs/channels/list',
    authMethodLabel: 'Google Cloud API Key (no user OAuth needed for public stats)',
    requiresApproval: false,
    requiresPaidPlan: false,
    followerStatsAvailability: 'Available (public subscriber count; hidden if owner disables)',
    permissions: ['snippet (display name, bio, handle, avatar)', 'statistics (subscriber, video, view counts)'],
    setupSteps: [
      'Open Google Cloud Console and select or create a project.',
      'Enable "YouTube Data API v3" in the API Library.',
      'Go to APIs & Services → Credentials → Create Credentials → API key.',
      'Restrict the key under API restrictions to "YouTube Data API v3" (leave Application restrictions set to "None" for server calls).',
      'Copy the key and save it as YOUTUBE_API_KEY in AI Studio Secrets.',
    ],
  },
  x: {
    id: 'x',
    label: 'X / Twitter',
    shortLabel: 'X',
    metricUnit: 'followers',
    allowedHosts: ['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com'],
    defaultUrlPrefix: 'https://x.com/',
    apiName: 'X API v2',
    accessNotes: 'Requires a paid Basic/Pro Bearer Token to look up public_metrics and verified status.',
    envVars: ['X_BEARER_TOKEN'],
    supportsPublicLookup: true,
    developerPortalUrl: 'https://developer.x.com/en/portal/dashboard',
    docsUrl: 'https://docs.x.com/x-api/users/user-lookup-by-username',
    authMethodLabel: 'App-Only Bearer Token (Basic/Pro plan required)',
    requiresApproval: true,
    requiresPaidPlan: true,
    followerStatsAvailability: 'Paid tier required (Basic/Pro API for public_metrics)',
    permissions: ['users.read', 'public_metrics (followers_count)', 'verified / verified_type'],
    setupSteps: [
      'Register in the X Developer Portal and subscribe to Basic or Pro access.',
      'Create a Project and App inside the Developer Dashboard.',
      'Generate an App-Only Bearer Token under Keys and tokens.',
      'Save the token as X_BEARER_TOKEN in AI Studio Secrets.',
    ],
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    shortLabel: 'IG',
    metricUnit: 'followers',
    allowedHosts: ['instagram.com', 'www.instagram.com'],
    defaultUrlPrefix: 'https://www.instagram.com/',
    apiName: 'Instagram Graph API',
    accessNotes: 'Supports Business & Creator accounts only via Business Discovery; personal accounts unavailable.',
    envVars: ['INSTAGRAM_ACCESS_TOKEN', 'INSTAGRAM_IG_USER_ID'],
    supportsPublicLookup: false,
    developerPortalUrl: 'https://developers.facebook.com/apps/',
    docsUrl: 'https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/business_discovery',
    authMethodLabel: 'Meta Long-Lived User/Page Token + Business IG User ID',
    requiresApproval: true,
    requiresPaidPlan: false,
    followerStatsAvailability: 'Business & Creator accounts only (personal accounts blocked)',
    permissions: ['instagram_basic', 'pages_show_list', 'instagram_manage_insights (optional)'],
    setupSteps: [
      'Ensure your Instagram account is a Business or Creator account linked to a Facebook Page.',
      'Create a Business app in Meta for Developers and add Instagram Graph API.',
      'Generate a long-lived access token with instagram_basic & pages_show_list permissions.',
      'Save INSTAGRAM_ACCESS_TOKEN and your INSTAGRAM_IG_USER_ID in AI Studio Secrets.',
    ],
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    shortLabel: 'FB',
    metricUnit: 'followers',
    allowedHosts: ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.com'],
    defaultUrlPrefix: 'https://www.facebook.com/',
    apiName: 'Meta Graph API',
    accessNotes: 'Supports authorized Facebook Pages only (requires Page/App token with read permissions).',
    envVars: ['FACEBOOK_ACCESS_TOKEN'],
    supportsPublicLookup: false,
    developerPortalUrl: 'https://developers.facebook.com/apps/',
    docsUrl: 'https://developers.facebook.com/docs/graph-api/reference/page/',
    authMethodLabel: 'Meta Page / App Access Token (App Review required for external Pages)',
    requiresApproval: true,
    requiresPaidPlan: false,
    followerStatsAvailability: 'Authorized Facebook Pages only (no personal profiles)',
    permissions: ['pages_read_engagement', 'pages_show_list', 'Page Public Content Access (for non-owned Pages)'],
    setupSteps: [
      'Open Meta for Developers and select or create your Business app.',
      'Generate a Page Access Token (or complete App Review for Page Public Content Access).',
      'Save the token as FACEBOOK_ACCESS_TOKEN in AI Studio Secrets.',
    ],
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    shortLabel: 'TT',
    metricUnit: 'followers',
    allowedHosts: ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com'],
    defaultUrlPrefix: 'https://www.tiktok.com/@',
    apiName: 'TikTok Display / Research API',
    accessNotes: 'Requires creator OAuth (user.info.stats) or approved Research API access.',
    envVars: ['TIKTOK_ACCESS_TOKEN'],
    supportsPublicLookup: false,
    developerPortalUrl: 'https://developers.tiktok.com/apps/',
    docsUrl: 'https://developers.tiktok.com/doc/tiktok-api-v2-get-user-info/',
    authMethodLabel: 'Per-Creator OAuth 2.0 (user.info.stats) or Research API approval',
    requiresApproval: true,
    requiresPaidPlan: false,
    followerStatsAvailability: 'Per-creator OAuth only (or approved Research API)',
    permissions: ['user.info.basic', 'user.info.profile', 'user.info.stats (follower_count)'],
    setupSteps: [
      'Register an app in TikTok for Developers and request Login Kit + Display API.',
      'Add user.info.stats scope and submit for TikTok App Review.',
      'Once approved, save the authorized token as TIKTOK_ACCESS_TOKEN in AI Studio Secrets.',
    ],
  },
  pinterest: {
    id: 'pinterest',
    label: 'Pinterest',
    shortLabel: 'PIN',
    metricUnit: 'followers',
    allowedHosts: ['pinterest.com', 'www.pinterest.com', 'ph.pinterest.com'],
    defaultUrlPrefix: 'https://www.pinterest.com/',
    apiName: 'Pinterest API v5',
    accessNotes: 'Follower count available only for the authenticated account via user_accounts:read OAuth.',
    envVars: ['PINTEREST_ACCESS_TOKEN'],
    supportsPublicLookup: false,
    developerPortalUrl: 'https://developers.pinterest.com/apps/',
    docsUrl: 'https://developers.pinterest.com/docs/api/v5/user_account-get/',
    authMethodLabel: 'Per-Creator OAuth 2.0 (user_accounts:read)',
    requiresApproval: true,
    requiresPaidPlan: false,
    followerStatsAvailability: 'Authenticated account owner only',
    permissions: ['user_accounts:read'],
    setupSteps: [
      'Create an app in the Pinterest Developer Portal and request Standard access.',
      'Authorize the creator account with user_accounts:read scope.',
      'Save the resulting access token as PINTEREST_ACCESS_TOKEN in AI Studio Secrets.',
    ],
  },
  tumblr: {
    id: 'tumblr',
    label: 'Tumblr',
    shortLabel: 'TMB',
    metricUnit: 'followers',
    allowedHosts: ['tumblr.com', 'www.tumblr.com'],
    defaultUrlPrefix: 'https://www.tumblr.com/',
    apiName: 'Tumblr API v2',
    accessNotes: 'Public blog metadata available with API key; follower counts require blog-owner OAuth.',
    envVars: ['TUMBLR_API_KEY', 'TUMBLR_ACCESS_TOKEN'],
    supportsPublicLookup: false,
    developerPortalUrl: 'https://www.tumblr.com/oauth/apps',
    docsUrl: 'https://www.tumblr.com/docs/en/api/v2',
    authMethodLabel: 'API Key (public metadata) + OAuth 2.0 (blog-owner follower count)',
    requiresApproval: false,
    requiresPaidPlan: false,
    followerStatsAvailability: 'Blog owner OAuth only (public API key verifies blog existence only)',
    permissions: ['basic (blog info)', 'OAuth read (followers count for owned blogs)'],
    setupSteps: [
      'Register an application on Tumblr OAuth Apps.',
      'Copy the OAuth Consumer Key as TUMBLR_API_KEY in AI Studio Secrets.',
      'For blog-owner follower counts, also authorize OAuth 2.0 and store TUMBLR_ACCESS_TOKEN.',
    ],
  },
};

export const PLATFORM_LIST: PlatformMeta[] = Object.values(SOCIAL_PLATFORMS);

export const STATS_SOURCE_LABELS: Record<StatsSource, string> = {
  official_api: 'Official API',
  creator_submitted: 'Manually provided (Creator)',
  admin_maintained: 'Admin-maintained (Manual)',
  unavailable: 'Not available',
};

export const NATHLEE_VERIFICATION_LABELS: Record<NathLeeVerificationStatus, string> = {
  nathlee_verified: 'NathLee Verified',
  pending: 'Awaiting Verification',
  rejected: 'Verification Rejected',
  unverified: 'Unverified',
};

export const PLATFORM_VERIFICATION_LABELS: Record<PlatformVerificationStatus, string> = {
  platform_verified: 'Platform Verified',
  unverified: 'Standard Account',
  unknown: 'Platform Status Unknown',
};

export const OWNERSHIP_STATUS_LABELS: Record<OwnershipStatus, string> = {
  verified: 'Ownership Verified',
  pending_review: 'Pending Ownership Review',
  rejected: 'Ownership Rejected',
  unverified: 'Unverified Link',
};

export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, '').replace(/\s+/g, '');
}

export function buildIndexKey(platform: SocialPlatformId, platformAccountId: string): string {
  const safeId = platformAccountId
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 100);
  return `${platform}_${safeId || 'account'}`;
}

export function makeSafeDocId(prefix: string, raw: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 80);
  return `${prefix}_${slug || Date.now().toString(36)}`.slice(0, 128);
}

export function isValidPlatformUrl(platform: SocialPlatformId, url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const meta = SOCIAL_PLATFORMS[platform];
    if (platform === 'tumblr') {
      return host === 'tumblr.com' || host.endsWith('.tumblr.com');
    }
    return meta.allowedHosts.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export function isSafeExternalHref(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatExactFollowerCount(
  count: number | null | undefined,
  platform?: SocialPlatformId
): string {
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) {
    return 'Not available';
  }
  const unit = platform ? SOCIAL_PLATFORMS[platform].metricUnit : 'followers';
  return `${Math.round(count).toLocaleString('en-US')} ${unit}`;
}

export function formatDateDisplay(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return 'Not yet updated';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}
