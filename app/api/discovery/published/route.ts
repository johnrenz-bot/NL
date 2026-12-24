import { NextResponse } from 'next/server';
import { listPublishedDiscoveredPosts } from '@/lib/discovery/store';
import { aggregateDiscoveredCreators } from '@/lib/discovery/engine';

export const runtime = 'nodejs';

/**
 * Public read-only endpoint for approved, available auto-discovered posts.
 * Never exposes pending posts, rejected posts, admin notes, or internal logs.
 */
export async function GET() {
  const posts = await listPublishedDiscoveredPosts();
  const safePosts = posts.map((post) => ({
    id: post.id,
    externalKey: post.externalKey,
    platform: post.platform,
    postId: post.postId,
    url: post.normalizedUrl,
    title: post.title,
    description: post.description,
    subject: post.subject,
    mediaType: post.mediaType,
    thumbnailUrl: post.thumbnailUrl,
    aspectRatio: post.aspectRatio,
    creator: {
      platform: post.creator.platform,
      username: post.creator.username,
      displayName: post.creator.displayName,
      avatarUrl: post.creator.avatarUrl,
      profileUrl: post.creator.profileUrl,
    },
    discoveryKeyword: post.discoveryKeyword,
    firstDiscoveredAt: post.firstDiscoveredAt,
    lastDiscoveredAt: post.lastDiscoveredAt,
  }));

  const creators = aggregateDiscoveredCreators(posts);

  return NextResponse.json(
    { posts: safePosts, creators },
    {
      headers: {
        'Cache-Control': 'public, max-age=120, s-maxage=300',
      },
    }
  );
}
