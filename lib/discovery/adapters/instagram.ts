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
import type { AdapterContext, AdapterRunOutput } from '@/lib/discovery/adapters/x';

function buildSearchQueries(
  keywords: DiscoveryKeywordEntry[],
  knownCreators: DiscoveryKnownCreator[]
): Array<{
  query: string;
  keyword: string;
  subjectHint?: DiscoveryKeywordEntry['subjectHint'];
  isKnownCreator?: boolean;
}> {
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
      query: `site:instagram.com ("/p/" OR "/reel/") "${clean}"`,
      keyword: clean,
      subjectHint: kw.subjectHint,
    });
  }

  for (const creator of knownCreators.filter((c) => c.enabled && c.platform === 'instagram')) {
    const handle = creator.username.replace(/^@+/, '').trim();
    if (!handle) continue;
    queries.push({
      query: `site:instagram.com "${handle}" (NathLee OR Nathan OR Gehlee)`,
      keyword: `creator:@${handle}`,
      subjectHint: 'nathlee',
      isKnownCreator: true,
    });
  }

  return queries;
}

/**
 * Instagram Discovery Adapter.
 *
 * Discovery: Public search indexing for Instagram post and reel URLs (`site:instagram.com`).
 * Metadata:  Official Meta `instagram_oembed` ONLY when a server-side token
 *            (`INSTAGRAM_OEMBED_ACCESS_TOKEN` or `INSTAGRAM_ACCESS_TOKEN`) is
 *            configured. Without a token, gracefully stores verified URL +
 *            public search snippet and marks embed/metadata status honestly.
 */
export async function runInstagramDiscovery(ctx: AdapterContext): Promise<AdapterRunOutput> {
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

  const hasOEmbedToken = Boolean(
    process.env.INSTAGRAM_OEMBED_ACCESS_TOKEN?.trim() ||
      process.env.INSTAGRAM_ACCESS_TOKEN?.trim()
  );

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
      if (!normalized || normalized.platform !== 'instagram') continue;
      if (seenKeys.has(normalized.externalKey)) continue;
      seenKeys.add(normalized.externalKey);
      candidatesFound += 1;

      let oembed: Awaited<ReturnType<typeof fetchSocialOEmbed>> | undefined;
      if (hasOEmbedToken && requestsUsed < ctx.remainingRequests) {
        requestsUsed += 1;
        oembed = await fetchSocialOEmbed('instagram', normalized.normalizedUrl, normalized.postId);
        if (oembed.status === 'unavailable') unavailablePosts += 1;
        await new Promise((r) => setTimeout(r, 150));
      }

      posts.push(buildPostFromCandidate(normalized, candidate, q, ctx, oembed, hasOEmbedToken));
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
      platform: 'instagram',
      enabled: true,
      status,
      searchEnginesTried: Array.from(enginesTried),
      candidatesFound,
      newPosts: 0,
      duplicatesSkipped: 0,
      newCreators: 0,
      unavailablePosts,
      errors: Array.from(new Set(errors)).slice(0, 8),
      durationMs: Date.now() - startedAt,
      limitationsNote: hasOEmbedToken
        ? 'Uses public search indexing + configured Meta instagram_oembed token.'
        : 'Instagram oEmbed metadata requires a Meta App access token (not configured). Discovered URLs still use official Instagram embeds with graceful fallback; creator username may need admin verification.',
    },
  };
}

function extractInstagramUsernameFromTitle(title?: string): string | undefined {
  if (!title) return undefined;
  // Common public search index pattern: "Name (@handle) • Instagram ..."
  const match = /\(@([a-zA-Z0-9._]{2,30})\)/.exec(title);
  return match?.[1];
}

function buildPostFromCandidate(
  normalized: NonNullable<ReturnType<typeof normalizeSocialPostUrl>>,
  candidate: SearchIndexCandidate,
  q: { keyword: string; subjectHint?: DiscoveryKeywordEntry['subjectHint']; isKnownCreator?: boolean },
  ctx: AdapterContext,
  oembed: Awaited<ReturnType<typeof fetchSocialOEmbed>> | undefined,
  hasOEmbedToken: boolean
): DiscoveredPostRecord {
  const inferredUsername =
    oembed?.authorUsername ||
    normalized.username ||
    extractInstagramUsernameFromTitle(candidate.title) ||
    '';
  const username = inferredUsername.replace(/^@+/, '').trim();
  const displayName =
    oembed?.authorName && (!username || oembed.authorName.toLowerCase() !== username.toLowerCase())
      ? oembed.authorName
      : undefined;

  const title =
    oembed?.title ||
    candidate.title ||
    (username ? `Instagram ${normalized.mediaType} by @${username}` : `Instagram ${normalized.mediaType}`);
  const description = candidate.snippet || '';

  const subject = classifySubject(
    `${title} ${description} ${q.keyword}`,
    q.subjectHint
  );

  const isUnavailable = oembed?.status === 'unavailable';
  const isBlocked = oembed?.status === 'blocked';

  return {
    id: buildDiscoveryDocId('instagram', normalized.postId),
    externalKey: normalized.externalKey,
    platform: 'instagram',
    postId: normalized.postId,
    url: normalized.normalizedUrl,
    normalizedUrl: normalized.normalizedUrl,
    title: title.slice(0, 160),
    description: description.slice(0, 1000),
    subject,
    mediaType: normalized.mediaType,
    thumbnailUrl: oembed?.thumbnailUrl,
    aspectRatio: oembed?.aspectRatio,
    creator: {
      platform: 'instagram',
      username: username || 'unknown',
      displayName,
      profileUrl:
        oembed?.authorUrl ||
        (username ? `https://www.instagram.com/${username}/` : undefined),
      verifiedSource:
        oembed?.status === 'ok'
          ? 'oembed'
          : username
            ? 'search_index'
            : 'url_parse',
    },
    discoverySource: q.isKnownCreator ? 'known_creator' : candidate.engine,
    discoveryKeyword: q.keyword,
    sourceUrl: candidate.url,
    embedStatus: hasOEmbedToken ? (isUnavailable ? 'unavailable' : 'supported') : 'requires_token',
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
    lastError:
      oembed && oembed.status !== 'ok'
        ? oembed.reason
        : !hasOEmbedToken
          ? 'Instagram oEmbed metadata token not configured.'
          : undefined,
  };
}
