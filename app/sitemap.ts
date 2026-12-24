import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

const ROUTES: Array<{ path: string; priority: number }> = [
  { path: '/', priority: 1 },
  { path: '/discover', priority: 0.9 },
  { path: '/creators', priority: 0.9 },
  { path: '/music', priority: 0.8 },
  { path: '/playground', priority: 0.8 },
  { path: '/nathlee', priority: 0.8 },
  { path: '/nathlee/nath', priority: 0.7 },
  { path: '/nathlee/lee', priority: 0.7 },
  { path: '/fan-art', priority: 0.7 },
  { path: '/stories', priority: 0.7 },
  { path: '/edits', priority: 0.7 },
  { path: '/art', priority: 0.7 },
  { path: '/collections', priority: 0.6 },
  { path: '/community', priority: 0.6 },
  { path: '/about', priority: 0.6 },
  { path: '/guidelines', priority: 0.3 },
  { path: '/terms', priority: 0.3 },
  { path: '/privacy', priority: 0.3 },
  { path: '/cookies', priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ROUTES.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified,
    changeFrequency: route.path === '/' ? 'weekly' : 'monthly',
    priority: route.priority,
  }));
}
