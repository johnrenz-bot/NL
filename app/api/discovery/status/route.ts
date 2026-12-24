import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/serverAuth';
import {
  listDiscoveredPosts,
  listDiscoveryRuns,
  loadDiscoveryConfig,
} from '@/lib/discovery/store';
import { aggregateDiscoveredCreators } from '@/lib/discovery/engine';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequest(req.headers.get('authorization'));
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [config, posts, runs] = await Promise.all([
    loadDiscoveryConfig(),
    listDiscoveredPosts({ status: 'all' }),
    listDiscoveryRuns(20),
  ]);

  const pendingCount = posts.filter((p) => p.status === 'pending').length;
  const approvedCount = posts.filter((p) => p.status === 'approved').length;
  const rejectedCount = posts.filter((p) => p.status === 'rejected').length;
  const unavailableCount = posts.filter((p) => p.availabilityStatus === 'unavailable').length;
  const creators = aggregateDiscoveredCreators(posts);

  return NextResponse.json(
    {
      config,
      stats: {
        totalDiscovered: posts.length,
        pendingCount,
        approvedCount,
        rejectedCount,
        unavailableCount,
        uniqueCreators: creators.length,
      },
      runs,
      checkedAt: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
