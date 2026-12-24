import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/serverAuth';
import { listDiscoveredPosts } from '@/lib/discovery/store';
import { aggregateDiscoveredCreators } from '@/lib/discovery/engine';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequest(req.headers.get('authorization'));
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rawStatus = req.nextUrl.searchParams.get('status') || 'all';
  const rawPlatform = req.nextUrl.searchParams.get('platform') || 'all';

  const status =
    rawStatus === 'pending' || rawStatus === 'approved' || rawStatus === 'rejected'
      ? rawStatus
      : 'all';
  const platform =
    rawPlatform === 'x' || rawPlatform === 'tiktok' || rawPlatform === 'instagram'
      ? rawPlatform
      : 'all';

  const posts = await listDiscoveredPosts({ status, platform });
  const creators = aggregateDiscoveredCreators(posts);

  return NextResponse.json(
    { posts, creators, total: posts.length },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
