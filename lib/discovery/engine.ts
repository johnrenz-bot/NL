import 'server-only';

import { runXDiscovery } from '@/lib/discovery/adapters/x';
import { runTikTokDiscovery } from '@/lib/discovery/adapters/tiktok';
import { runInstagramDiscovery } from '@/lib/discovery/adapters/instagram';
import {
  appendDiscoveryRun,
  listDiscoveredPosts,
  loadDiscoveryConfig,
  promotePostToFirestoreCreation,
  saveDiscoveryConfig,
  upsertDiscoveredPost,
} from '@/lib/discovery/store';
import type {
  DiscoveredPostRecord,
  DiscoveryConfig,
  DiscoveryPlatform,
  DiscoveryRunSummary,
  PlatformDiscoveryLog,
} from '@/lib/discovery/types';

const LOCK_DURATION_MS = 10 * 60 * 1000; // 10 min safety lock against overlap

export interface RunDiscoveryOptions {
  trigger: 'manual' | 'scheduled';
  platforms?: DiscoveryPlatform[];
  idToken?: string;
}

export interface RunDiscoveryResponse {
  started: boolean;
  reason?: string;
  summary?: DiscoveryRunSummary;
  config?: DiscoveryConfig;
}

function creatorIdentityKey(platform: DiscoveryPlatform, username: string): string {
  return `${platform}:${username.trim().replace(/^@+/, '').toLowerCase()}`;
}

/**
 * Execute one full discovery pass across enabled platform adapters.
 *
 * Guarantees:
 * - Overlap lock (`lockUntil`) prevents concurrent runs.
 * - Strict request cap (`maxTotalRequestsPerRun`).
 * - Duplicate detection against existing discovered posts (never overwrites
 *   admin decisions or manually curated records).
 * - Creator identification strictly scoped per platform (never merges
 *   accounts across different platforms without explicit verification).
 * - Auto-publish stays OFF unless admin explicitly enabled it.
 */
export async function runDiscoveryEngine(
  options: RunDiscoveryOptions
): Promise<RunDiscoveryResponse> {
  const startedMs = Date.now();
  const startedAt = new Date(startedMs).toISOString();
  const config = await loadDiscoveryConfig();

  // Check overlap lock
  if (config.lockUntil && Date.parse(config.lockUntil) > startedMs) {
    return {
      started: false,
      reason: `Another discovery run is already active (locked until ${config.lockUntil}).`,
      config,
    };
  }

  // Acquire lock
  const lockedConfig: DiscoveryConfig = {
    ...config,
    status: 'running',
    lockUntil: new Date(startedMs + LOCK_DURATION_MS).toISOString(),
    lastRunAt: startedAt,
  };
  await saveDiscoveryConfig(lockedConfig, options.idToken);

  const existingPosts = await listDiscoveredPosts({ status: 'all' });
  const knownCreatorKeys = new Set<string>(
    existingPosts
      .filter((p) => p.creator.username && p.creator.username !== 'unknown')
      .map((p) => creatorIdentityKey(p.platform, p.creator.username))
  );
  const existingExternalKeys = new Set<string>(existingPosts.map((p) => p.externalKey));

  const targetPlatforms: DiscoveryPlatform[] = options.platforms?.length
    ? options.platforms
    : (['tiktok', 'x', 'instagram'] as DiscoveryPlatform[]);

  let remainingRequests = Math.max(5, config.maxTotalRequestsPerRun || 30);
  const platformLogs: PlatformDiscoveryLog[] = [];
  const allErrors: string[] = [];

  let totalCandidates = 0;
  let totalNewPosts = 0;
  let totalAutoPublished = 0;
  let totalDuplicatesSkipped = 0;
  let totalNewCreators = 0;
  let totalUpdatedCreators = 0;
  let totalUnavailable = 0;
  let failedRequests = 0;

  const updatedCreatorKeys = new Set<string>();
  const discoveredNewCreatorKeys = new Set<string>();

  try {
    for (const platform of targetPlatforms) {
      const settings = config.enabledPlatforms[platform];
      if (!settings?.enabled) {
        platformLogs.push({
          platform,
          enabled: false,
          status: 'skipped',
          searchEnginesTried: [],
          candidatesFound: 0,
          newPosts: 0,
          duplicatesSkipped: 0,
          newCreators: 0,
          unavailablePosts: 0,
          errors: [],
          durationMs: 0,
        });
        continue;
      }

      if (remainingRequests <= 0) {
        platformLogs.push({
          platform,
          enabled: true,
          status: 'skipped',
          searchEnginesTried: [],
          candidatesFound: 0,
          newPosts: 0,
          duplicatesSkipped: 0,
          newCreators: 0,
          unavailablePosts: 0,
          errors: ['Per-run request budget exhausted before reaching this platform.'],
          durationMs: 0,
        });
        continue;
      }

      const adapterCtx = {
        keywords: config.keywords,
        knownCreators: config.knownCreators,
        maxResultsPerKeyword: settings.maxResultsPerKeyword || 8,
        remainingRequests,
        autoPublish: config.autoPublish,
        nowIso: startedAt,
      };

      let output:
        | Awaited<ReturnType<typeof runXDiscovery>>
        | Awaited<ReturnType<typeof runTikTokDiscovery>>
        | Awaited<ReturnType<typeof runInstagramDiscovery>>;

      try {
        if (platform === 'x') output = await runXDiscovery(adapterCtx);
        else if (platform === 'tiktok') output = await runTikTokDiscovery(adapterCtx);
        else output = await runInstagramDiscovery(adapterCtx);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unexpected adapter error.';
        failedRequests += 1;
        allErrors.push(`${platform}: ${message}`);
        platformLogs.push({
          platform,
          enabled: true,
          status: 'error',
          searchEnginesTried: [],
          candidatesFound: 0,
          newPosts: 0,
          duplicatesSkipped: 0,
          newCreators: 0,
          unavailablePosts: 0,
          errors: [message],
          durationMs: 0,
        });
        continue;
      }

      remainingRequests = Math.max(0, remainingRequests - output.requestsUsed);

      let platNew = 0;
      let platDup = 0;
      let platNewCreators = 0;

      for (const candidatePost of output.posts) {
        const alreadyKnown = existingExternalKeys.has(candidatePost.externalKey);
        const { record, isNew } = await upsertDiscoveredPost(candidatePost, options.idToken);

        if (isNew && !alreadyKnown) {
          existingExternalKeys.add(record.externalKey);
          platNew += 1;
          totalNewPosts += 1;

          // Creator identification (strictly per-platform)
          if (record.creator.username && record.creator.username !== 'unknown') {
            const cKey = creatorIdentityKey(record.platform, record.creator.username);
            if (!knownCreatorKeys.has(cKey)) {
              knownCreatorKeys.add(cKey);
              discoveredNewCreatorKeys.add(cKey);
              platNewCreators += 1;
              totalNewCreators += 1;
            } else if (!updatedCreatorKeys.has(cKey)) {
              updatedCreatorKeys.add(cKey);
              totalUpdatedCreators += 1;
            }
          }

          // Optional explicit auto-publish
          if (
            config.autoPublish &&
            record.status === 'approved' &&
            record.availabilityStatus !== 'unavailable' &&
            options.idToken
          ) {
            const promoted = await promotePostToFirestoreCreation(record, options.idToken);
            if (promoted.ok && promoted.creationId) {
              record.publishedCreationId = promoted.creationId;
              await upsertDiscoveredPost(record, options.idToken);
              totalAutoPublished += 1;
            }
          }
        } else {
          platDup += 1;
          totalDuplicatesSkipped += 1;
        }
      }

      totalCandidates += output.log.candidatesFound;
      totalUnavailable += output.log.unavailablePosts;
      failedRequests += output.log.errors.length;
      allErrors.push(...output.log.errors.map((e) => `${platform}: ${e}`));

      platformLogs.push({
        ...output.log,
        newPosts: platNew,
        duplicatesSkipped: platDup,
        newCreators: platNewCreators,
      });
    }

    const finishedMs = Date.now();
    const finishedAt = new Date(finishedMs).toISOString();
    const hadAnyFailure = platformLogs.some(
      (l) => l.status === 'error' || l.status === 'blocked' || l.status === 'rate_limited'
    );
    const runStatus: DiscoveryRunSummary['status'] = hadAnyFailure
      ? totalNewPosts > 0 || totalCandidates > 0
        ? 'partial'
        : 'error'
      : 'completed';

    const summary: DiscoveryRunSummary = {
      id: `run_${finishedMs}`,
      trigger: options.trigger,
      status: runStatus,
      startedAt,
      finishedAt,
      durationMs: finishedMs - startedMs,
      totalCandidates,
      newPosts: totalNewPosts,
      autoPublished: totalAutoPublished,
      duplicatesSkipped: totalDuplicatesSkipped,
      newCreators: totalNewCreators,
      updatedCreators: totalUpdatedCreators,
      unavailablePosts: totalUnavailable,
      failedRequests,
      platformLogs,
      errors: Array.from(new Set(allErrors)).slice(0, 15),
    };

    const nextRunAt = new Date(
      finishedMs + Math.max(30, config.intervalMinutes || 360) * 60 * 1000
    ).toISOString();

    const finalConfig = await saveDiscoveryConfig(
      {
        ...lockedConfig,
        status: runStatus,
        lockUntil: null,
        lastRunAt: finishedAt,
        lastSuccessAt: runStatus === 'completed' || runStatus === 'partial' ? finishedAt : config.lastSuccessAt,
        nextRunAt,
        lastSummary: summary,
      },
      options.idToken
    );

    await appendDiscoveryRun(summary, options.idToken);

    return { started: true, summary, config: finalConfig };
  } catch (err) {
    const finishedAt = new Date().toISOString();
    const message = err instanceof Error ? err.message : 'Discovery engine encountered an error.';
    const errorSummary: DiscoveryRunSummary = {
      id: `run_${Date.now()}`,
      trigger: options.trigger,
      status: 'error',
      startedAt,
      finishedAt,
      durationMs: Date.now() - startedMs,
      totalCandidates,
      newPosts: totalNewPosts,
      autoPublished: totalAutoPublished,
      duplicatesSkipped: totalDuplicatesSkipped,
      newCreators: totalNewCreators,
      updatedCreators: totalUpdatedCreators,
      unavailablePosts: totalUnavailable,
      failedRequests: failedRequests + 1,
      platformLogs,
      errors: [message, ...allErrors].slice(0, 15),
    };

    const finalConfig = await saveDiscoveryConfig(
      {
        ...lockedConfig,
        status: 'error',
        lockUntil: null,
        lastRunAt: finishedAt,
        lastSummary: errorSummary,
      },
      options.idToken
    );
    await appendDiscoveryRun(errorSummary, options.idToken);

    return { started: true, summary: errorSummary, config: finalConfig };
  }
}

/**
 * Helper to derive verified creator directory records from discovered posts.
 * Keeps accounts strictly per-platform (never merges across platforms).
 */
export function aggregateDiscoveredCreators(posts: DiscoveredPostRecord[]): Array<{
  platform: DiscoveryPlatform;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  profileUrl?: string;
  postCount: number;
  firstDiscoveredAt: string;
  lastDiscoveredAt: string;
}> {
  const map = new Map<
    string,
    {
      platform: DiscoveryPlatform;
      username: string;
      displayName?: string;
      avatarUrl?: string;
      profileUrl?: string;
      postCount: number;
      firstDiscoveredAt: string;
      lastDiscoveredAt: string;
    }
  >();

  for (const post of posts) {
    const username = (post.creator.username || '').replace(/^@+/, '').trim();
    if (!username || username.toLowerCase() === 'unknown') continue;
    const key = creatorIdentityKey(post.platform, username);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        platform: post.platform,
        username,
        displayName: post.creator.displayName,
        avatarUrl: post.creator.avatarUrl,
        profileUrl: post.creator.profileUrl,
        postCount: 1,
        firstDiscoveredAt: post.firstDiscoveredAt,
        lastDiscoveredAt: post.lastDiscoveredAt,
      });
    } else {
      existing.postCount += 1;
      existing.displayName = existing.displayName || post.creator.displayName;
      existing.avatarUrl = existing.avatarUrl || post.creator.avatarUrl;
      existing.profileUrl = existing.profileUrl || post.creator.profileUrl;
      if (Date.parse(post.firstDiscoveredAt) < Date.parse(existing.firstDiscoveredAt)) {
        existing.firstDiscoveredAt = post.firstDiscoveredAt;
      }
      if (Date.parse(post.lastDiscoveredAt) > Date.parse(existing.lastDiscoveredAt)) {
        existing.lastDiscoveredAt = post.lastDiscoveredAt;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.postCount - a.postCount);
}
