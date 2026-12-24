import 'server-only';

import { fetchSocialOEmbed } from '@/lib/socialOEmbed';
import { searchPublicIndex, type SearchIndexCandidate } from '@/lib/discovery/searchIndex';
import {
  buildDiscoveryDocId,
  classifySubject,
  normalizeSocialPostUrl,
  type DiscoveredPostRecord,
  type DiscoveryKeywordEntry,
  type DiscoveryKnownCreator,
  type PlatformDiscoveryLog,
} from '@/lib/discovery/types';

export interface AdapterContext {
  keywords: DiscoveryKeywordEntry[];
  knownCreators: DiscoveryKnownCreator[];
  maxResultsPerKeyword: number;
  remainingRequests: number;
  autoPublish: boolean;
  nowIso: string;
}

export interface AdapterRunOutput {
  posts: DiscoveredPostRecord[];
  log: PlatformDiscoveryLog;
  requestsUsed: number;
}

function buildSearchQueries(
  keywords: DiscoveryKeywordEntry[],
  knownCreators: DiscoveryKnownCreator[]
): Array<{ query: string; keyword: string; subjectHint?: DiscoveryKeywordEntry['subjectHint']; isKnownCreator?: boolean }> {
  const queries: Array<{
    query: string;
    keyword: string;
    subjectHint?: DiscoveryKeywordEntry['subjectHint'];
    isKnownCreator?: boolean;
  }> = [];

  for (const kw of keywords.filter((k) => k.enabled)) {
    const clean = kw.term.trim();
    if (!clean) continue;
    queries.push({
      query: `(site:x.com OR site:twitter.com) "/status/" "${clean}"`,
      keyword: clean,
      subjectHint: kw.subjectHint,
    });
  }

  for (const creator of knownCreators.filter((c) => c.enabled && c.platform === 'x')) {
    const handle = creator.username.replace(/^@+/, '').trim();
    if (!handle) continue;
    queries.push({
      query: `(site:x.com/${handle}/status OR site:twitter.com/${handle}/status) (NathLee OR Nathan OR Gehlee)`,
      keyword: `creator:@${handle}`,
      subjectHint: 'nathlee',
      isKnownCreator: true,
    });
  }

  return queries;
}

/**
 * X / Twitter Discovery Adapter.
 *
 * Discovery: Public search indexing for X/Twitter status URLs (`site:x.com`).
 * Metadata:  Official `https://publish.twitter.com/oembed` (free, no key).
 * Limitations: X API v2 requires paid Basic/Pro credentials for live search;
 * public search indexing only returns posts indexed by Bing/DuckDuckGo.
 */
export async function runXDiscovery(ctx: AdapterContext): Promise<AdapterRunOutput> {
  const startedAt = Date.now();
  const queries = buildSearchQueries(ctx.keywords, ctx.knownCreators);
  const posts: DiscoveredPostRecord[] = [];
  const seenKeys = new Set<string>();
  const enginesTried = new Set<string>();
  const errors: string[] = [];
  let requestsUsed = 0;
  let candidatesFound = 0;
  let unavailablePosts = 0;
  let sawBlocked = false;
  let sawRateLimit = false;

  for (const q of queries) {
    if (requestsUsed >= ctx.remainingRequests) break;
    requestsUsed += 1;

    const searchRes = await searchPublicIndex(q.query, ctx.maxResultsPerKeyword);
    for (const e of searchRes.enginesTried) enginesTried.add(e);
    for (const st of searchRes.statuses) {
      if (st.status === 'blocked') sawBlocked = true;
      if (st.status === 'rate_limited') sawRateLimit = true;
      if (st.reason && st.status !== 'ok' && st.status !== 'empty') {
        errors.push(`${st.engine}: ${st.reason}`);
      }
    }

    const candidates: SearchIndexCandidate[] = searchRes.candidates;
    for (const candidate of candidates) {
      const normalized = normalizeSocialPostUrl(candidate.url);
      if (!normalized || normalized.platform !== 'x') continue;
      if (seenKeys.has(normalized.externalKey)) continue;
      seenKeys.add(normalized.externalKey);
      candidatesFound += 1;

      if (requestsUsed >= ctx.remainingRequests) {
        // Still record URL-only candidate without fabricating metadata.
        posts.push(buildPostFromCandidate(normalized, candidate, q, ctx, undefined));
        continue;
      }

      // Official free X oEmbed enrichment
      requestsUsed += 1;
      const oembed = await fetchSocialOEmbed('x', normalized.normalizedUrl, normalized.postId);
      if (oembed.status === 'unavailable') unavailablePosts += 1;

      posts.push(buildPostFromCandidate(normalized, candidate, q, ctx, oembed));
      await new Promise((r) => setTimeout(r, 150));
    }

    await new Promise((r) => setTimeout(r, 200));
  }

  const status: PlatformDiscoveryLog['status'] =
    posts.length > 0
      ? errors.length > 0
        ? 'partial'
        : 'ok'
      : sawRateLimit
        ? 'rate_limited'
        : sawBlocked
          ? 'blocked'
          : errors.length > 0
            ? 'error'
            : 'empty';

  return {
    posts,
    requestsUsed,
    log: {
      platform: 'x',
      enabled: true,
      status,
      searchEnginesTried: Array.from(enginesTried),
      candidatesFound,
      newPosts: 0, // filled by engine after DB dedup
      duplicatesSkipped: 0,
      newCreators: 0,
      unavailablePosts,
      errors: Array.from(new Set(errors)).slice(0, 8),
      durationMs: Date.now() - startedAt,
      limitationsNote:
        'Uses public search indexing + official X oEmbed (no API key). Only indexed public posts can be discovered; X profile avatars are not publicly exposed without API access.',
    },
  };
}

function buildPostFromCandidate(
  normalized: NonNullable<ReturnType<typeof normalizeSocialPostUrl>>,
  candidate: SearchIndexCandidate,
  q: { keyword: string; subjectHint?: DiscoveryKeywordEntry['subjectHint']; isKnownCreator?: boolean },
  ctx: AdapterContext,
  oembed?: Awaited<ReturnType<typeof fetchSocialOEmbed>>
): DiscoveredPostRecord {
  const username =
    (oembed?.authorUsername || normalized.username || 'unknown').replace(/^@+/, '').trim();
  const displayName =
    oembed?.authorName && oembed.authorName.toLowerCase() !== username.toLowerCase()
      ? oembed.authorName
      : undefined;
  const caption = oembed?.caption || candidate.snippet || '';
  const rawTitle =
    oembed?.title ||
    (caption ? caption.slice(0, 120) : candidate.title || `X post by @${username}`);

  const subject = classifySubject(
    `${rawTitle} ${caption} ${candidate.title || ''} ${q.keyword}`,
    q.subjectHint
  );

  const isUnavailable = oembed?.status === 'unavailable';
  const isBlocked = oembed?.status === 'blocked';

  return {
    id: buildDiscoveryDocId('x', normalized.postId),
    externalKey: normalized.externalKey,
    platform: 'x',
    postId: normalized.postId,
    url: normalized.normalizedUrl,
    normalizedUrl: normalized.normalizedUrl,
    title: rawTitle.slice(0, 160),
    description: caption.slice(0, 1000),
    subject,
    mediaType: 'photo',
    thumbnailUrl: oembed?.thumbnailUrl,
    aspectRatio: oembed?.aspectRatio,
    creator: {
      platform: 'x',
      username,
      displayName,
      profileUrl: oembed?.authorUrl || normalized.profileUrl || `https://x.com/${username}`,
      verifiedSource: oembed?.status === 'ok' ? 'oembed' : 'url_parse',
    },
    discoverySource: q.isKnownCreator ? 'known_creator' : candidate.engine,
    discoveryKeyword: q.keyword,
    sourceUrl: candidate.url,
    embedStatus: isUnavailable ? 'unavailable' : 'supported',
    metadataStatus:
      oembed?.status === 'ok'
        ? 'enriched'
        : isUnavailable
          ? 'unavailable'
          : candidate.snippet
            ? 'partial'
            : 'url_only',
    availabilityStatus: isUnavailable
      ? 'unavailable'
      : isBlocked
        ? 'restricted'
        : oembed?.status === 'ok'
          ? 'available'
          : 'unknown',
    status: ctx.autoPublish && !isUnavailable ? 'approved' : 'pending',
    firstDiscoveredAt: ctx.nowIso,
    lastDiscoveredAt: ctx.nowIso,
    lastError: oembed && oembed.status !== 'ok' ? oembed.reason : undefined,
  };
}
