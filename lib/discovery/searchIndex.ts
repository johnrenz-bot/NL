import 'server-only';

/**
 * Permitted public search index discovery client.
 *
 * Queries only public search indexing feeds (Bing RSS & DuckDuckGo Lite)
 * with honest identification, timeouts, and conservative rate limits.
 * Never attempts CAPTCHA solving, cookie replay, or anti-bot bypass:
 * if a search index returns a challenge or HTTP 403/429, it stops cleanly
 * and reports the honest status to the caller.
 */

export interface SearchIndexCandidate {
  url: string;
  title?: string;
  snippet?: string;
  engine: 'bing_rss' | 'duckduckgo_lite';
}

export interface SearchIndexResult {
  engine: 'bing_rss' | 'duckduckgo_lite';
  status: 'ok' | 'empty' | 'rate_limited' | 'blocked' | 'error';
  candidates: SearchIndexCandidate[];
  reason?: string;
}

const REQUEST_TIMEOUT_MS = 9000;
const USER_AGENT =
  'NathLeeCommunityArchive/1.0 (+https://nathlee.com; public social post discovery)';

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : '';
    });
}

function stripTags(raw: string): string {
  return decodeXmlEntities(raw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function looksLikeChallenge(body: string): boolean {
  const lower = body.slice(0, 12000).toLowerCase();
  return (
    lower.includes('captcha') ||
    lower.includes('anomaly.js') ||
    lower.includes('unusual traffic') ||
    lower.includes('verify you are human') ||
    lower.includes('bot check') ||
    lower.includes('cf-challenge')
  );
}

function unwrapDuckDuckGoRedirect(href: string): string {
  try {
    const cleaned = decodeXmlEntities(href).trim();
    if (cleaned.startsWith('//')) {
      const parsed = new URL(`https:${cleaned}`);
      const uddg = parsed.searchParams.get('uddg');
      if (uddg) return uddg;
      return parsed.toString();
    }
    if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
      const parsed = new URL(cleaned);
      if (parsed.hostname.includes('duckduckgo.com')) {
        const uddg = parsed.searchParams.get('uddg');
        if (uddg) return uddg;
      }
      return cleaned;
    }
    return cleaned;
  } catch {
    return href;
  }
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  maxRetries = 1
): Promise<{ response?: Response; error?: string; timedOut?: boolean }> {
  let attempt = 0;
  while (attempt <= maxRetries) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
        cache: 'no-store',
        redirect: 'follow',
      });
      // Do not retry rate limits, auth blocks, or client errors.
      if (response.status >= 500 && attempt < maxRetries) {
        attempt += 1;
        await new Promise((r) => setTimeout(r, 400 * attempt));
        continue;
      }
      return { response };
    } catch (err) {
      const timedOut = controller.signal.aborted;
      if (!timedOut && attempt < maxRetries) {
        attempt += 1;
        await new Promise((r) => setTimeout(r, 400 * attempt));
        continue;
      }
      return {
        timedOut,
        error: timedOut
          ? 'Search index request timed out.'
          : err instanceof Error
            ? err.message
            : 'Network error reaching search index.',
      };
    } finally {
      clearTimeout(timer);
    }
  }
  return { error: 'Exhausted retries.' };
}

/** Query Bing's public RSS search feed. */
export async function searchBingRss(query: string, limit = 10): Promise<SearchIndexResult> {
  const endpoint = `https://www.bing.com/search?format=rss&count=${Math.min(
    Math.max(limit, 5),
    20
  )}&q=${encodeURIComponent(query)}`;

  const { response, error } = await fetchWithRetry(endpoint, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/rss+xml, application/xml, text/xml, */*',
    },
  });

  if (!response) {
    return { engine: 'bing_rss', status: 'error', candidates: [], reason: error };
  }

  if (response.status === 429) {
    return {
      engine: 'bing_rss',
      status: 'rate_limited',
      candidates: [],
      reason: 'Bing RSS returned HTTP 429 (rate limited).',
    };
  }
  if (response.status === 401 || response.status === 403) {
    return {
      engine: 'bing_rss',
      status: 'blocked',
      candidates: [],
      reason: `Bing RSS returned HTTP ${response.status} (access restricted).`,
    };
  }
  if (!response.ok) {
    return {
      engine: 'bing_rss',
      status: 'error',
      candidates: [],
      reason: `Bing RSS returned HTTP ${response.status}.`,
    };
  }

  const xml = (await response.text()).slice(0, 500_000);
  if (looksLikeChallenge(xml)) {
    return {
      engine: 'bing_rss',
      status: 'blocked',
      candidates: [],
      reason: 'Bing RSS presented a bot/CAPTCHA challenge; stopped without bypassing.',
    };
  }

  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const candidates: SearchIndexCandidate[] = [];

  for (const item of items) {
    if (candidates.length >= limit) break;
    const linkMatch = /<link[^>]*>([\s\S]*?)<\/link>/i.exec(item);
    const url = linkMatch ? stripTags(linkMatch[1]) : '';
    if (!url || !url.startsWith('http')) continue;
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(item);
    const descMatch = /<description[^>]*>([\s\S]*?)<\/description>/i.exec(item);
    candidates.push({
      url,
      title: titleMatch ? stripTags(titleMatch[1]).slice(0, 200) : undefined,
      snippet: descMatch ? stripTags(descMatch[1]).slice(0, 400) : undefined,
      engine: 'bing_rss',
    });
  }

  return {
    engine: 'bing_rss',
    status: candidates.length > 0 ? 'ok' : 'empty',
    candidates,
  };
}

/** Query DuckDuckGo Lite's public HTML search page. */
export async function searchDuckDuckGoLite(
  query: string,
  limit = 10
): Promise<SearchIndexResult> {
  const endpoint = 'https://lite.duckduckgo.com/lite/';
  const body = new URLSearchParams({ q: query }).toString();

  const { response, error } = await fetchWithRetry(
    endpoint,
    {
      method: 'POST',
      headers: {
        'User-Agent': USER_AGENT,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'text/html',
      },
      body,
    },
    0 // single attempt for HTML endpoints to stay polite
  );

  if (!response) {
    return { engine: 'duckduckgo_lite', status: 'error', candidates: [], reason: error };
  }

  if (response.status === 429 || response.status === 202) {
    return {
      engine: 'duckduckgo_lite',
      status: 'rate_limited',
      candidates: [],
      reason: `DuckDuckGo Lite returned HTTP ${response.status}.`,
    };
  }
  if (response.status === 401 || response.status === 403) {
    return {
      engine: 'duckduckgo_lite',
      status: 'blocked',
      candidates: [],
      reason: `DuckDuckGo Lite returned HTTP ${response.status} (access restricted).`,
    };
  }
  if (!response.ok) {
    return {
      engine: 'duckduckgo_lite',
      status: 'error',
      candidates: [],
      reason: `DuckDuckGo Lite returned HTTP ${response.status}.`,
    };
  }

  const html = (await response.text()).slice(0, 500_000);
  if (looksLikeChallenge(html)) {
    return {
      engine: 'duckduckgo_lite',
      status: 'blocked',
      candidates: [],
      reason: 'DuckDuckGo Lite presented a bot/CAPTCHA challenge; stopped without bypassing.',
    };
  }

  const linkRegex = /<a[^>]*class=["'][^"']*result-link[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const snippetRegex = /<td[^>]*class=["'][^"']*result-snippet[^"']*["'][^>]*>([\s\S]*?)<\/td>/gi;

  const snippets: string[] = [];
  let sMatch: RegExpExecArray | null;
  while ((sMatch = snippetRegex.exec(html)) !== null) {
    snippets.push(stripTags(sMatch[1]).slice(0, 400));
  }

  const candidates: SearchIndexCandidate[] = [];
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = linkRegex.exec(html)) !== null && candidates.length < limit) {
    const url = unwrapDuckDuckGoRedirect(match[1]);
    if (!url.startsWith('http')) {
      idx += 1;
      continue;
    }
    candidates.push({
      url,
      title: stripTags(match[2]).slice(0, 200),
      snippet: snippets[idx] || undefined,
      engine: 'duckduckgo_lite',
    });
    idx += 1;
  }

  return {
    engine: 'duckduckgo_lite',
    status: candidates.length > 0 ? 'ok' : 'empty',
    candidates,
  };
}

/**
 * Run public search indexing for a query. Tries Bing RSS first, then
 * falls back to DuckDuckGo Lite if Bing returned empty or errored.
 */
export async function searchPublicIndex(
  query: string,
  limit = 10
): Promise<{
  candidates: SearchIndexCandidate[];
  enginesTried: string[];
  statuses: SearchIndexResult[];
}> {
  const enginesTried: string[] = ['bing_rss'];
  const bing = await searchBingRss(query, limit);
  const statuses: SearchIndexResult[] = [bing];

  if (bing.status === 'ok' && bing.candidates.length > 0) {
    return { candidates: bing.candidates, enginesTried, statuses };
  }

  // Polite small pause before fallback engine
  await new Promise((r) => setTimeout(r, 250));
  enginesTried.push('duckduckgo_lite');
  const ddg = await searchDuckDuckGoLite(query, limit);
  statuses.push(ddg);

  return {
    candidates: [...bing.candidates, ...ddg.candidates].slice(0, limit),
    enginesTried,
    statuses,
  };
}
