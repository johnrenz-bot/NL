import { NextRequest, NextResponse } from 'next/server';
import { detectSocialPost } from '@/lib/fanContent';
import { fetchSocialOEmbed } from '@/lib/socialOEmbed';

export const runtime = 'nodejs';

/**
 * Official oEmbed metadata for X, TikTok, and Instagram post links.
 * Credentials stay on the server; the response only contains public
 * attribution fields and a status the UI can act on.
 */
export async function GET(request: NextRequest) {
  const raw = (request.nextUrl.searchParams.get('url') || '').trim().slice(0, 600);
  const detected = raw ? detectSocialPost(raw) : null;

  if (
    !detected ||
    !detected.postId ||
    (detected.platform !== 'x' &&
      detected.platform !== 'tiktok' &&
      detected.platform !== 'instagram')
  ) {
    return NextResponse.json(
      {
        platform: detected?.platform ?? 'other',
        postId: detected?.postId ?? null,
        status: 'unsupported',
        reason: detected?.postId
          ? 'Only X, TikTok, and Instagram post links are supported.'
          : 'This link is not an embeddable post. Open the creator profile on the platform instead.',
        fetchedAt: new Date().toISOString(),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const result = await fetchSocialOEmbed(detected.platform, raw, detected.postId);
  return NextResponse.json(result, {
    headers: { 'Cache-Control': 'public, max-age=300, s-maxage=600' },
  });
}
