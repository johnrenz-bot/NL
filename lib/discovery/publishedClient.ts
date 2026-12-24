import type { PublishedDiscoveredPost } from '@/lib/discoverPosts';

const PUBLISHED_CACHE_TTL_MS = 60_000;

let cachedPosts: PublishedDiscoveredPost[] | null = null;
let cachedAt = 0;
let inflight: Promise<PublishedDiscoveredPost[]> | null = null;

/**
 * Shared client-side loader for `/api/discovery/published`.
 *
 * Deduplicates concurrent requests across routes/components (e.g. navigating
 * between `/discover` and `/creators`) and reuses the result for 60 seconds,
 * matching the endpoint's public cache headers.
 */
export function fetchPublishedDiscoveredPosts(
  options: { force?: boolean } = {}
): Promise<PublishedDiscoveredPost[]> {
  const fresh = cachedPosts !== null && Date.now() - cachedAt < PUBLISHED_CACHE_TTL_MS;
  if (!options.force && fresh && cachedPosts) {
    return Promise.resolve(cachedPosts);
  }
  if (!options.force && inflight) {
    return inflight;
  }

  inflight = fetch('/api/discovery/published')
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data || !Array.isArray(data.posts)) {
        return cachedPosts ?? [];
      }
      const posts = data.posts as PublishedDiscoveredPost[];
      cachedPosts = posts;
      cachedAt = Date.now();
      return posts;
    })
    .catch(() => cachedPosts ?? [])
    .finally(() => {
      inflight = null;
    });

  return inflight;
}
