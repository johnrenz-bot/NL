import { NextRequest, NextResponse } from 'next/server';
import { resolveDiscoverThumbnail } from '@/lib/discoverThumbnails';

export const runtime = 'nodejs';

/**
 * Free thumbnail resolution for one public social post URL.
 *
 * Uses only official oEmbed endpoints and Open Graph metadata published on
 * the public post page; no paid API, credentials, scraping of restricted
 * endpoints, or media download is involved. Results are cached in memory by
 * the resolver and failures are logged there with their reason.
 */
export async function GET(request: NextRequest) {
  const raw = (request.nextUrl.searchParams.get('url') || '').trim().slice(0, 600);
  if (!raw.startsWith('https://')) {
    return NextResponse.json(
      {
        platform: 'other',
        postId: null,
        status: 'unsupported',
        reason: 'A public https:// post URL is required.',
        resolvedAt: new Date().toISOString(),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const result = await resolveDiscoverThumbnail(raw);
  return NextResponse.json(result, {
    headers: {
      // Short-lived: thumbnail URLs can rotate, and the server keeps its own cache.
      'Cache-Control': 'private, max-age=120',
    },
  });
}
