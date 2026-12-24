import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyAdminRequest } from '@/lib/serverAuth';
import { runDiscoveryEngine } from '@/lib/discovery/engine';

export const runtime = 'nodejs';
export const maxDuration = 60;

const RunBodySchema = z
  .object({
    platforms: z.array(z.enum(['x', 'tiktok', 'instagram'])).optional(),
  })
  .optional();

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const auth = await verifyAdminRequest(authHeader);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown = undefined;
  try {
    const text = await req.text();
    body = text ? JSON.parse(text) : undefined;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = RunBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid platform selection.' }, { status: 400 });
  }

  const idToken = authHeader?.slice('Bearer '.length).trim();
  const result = await runDiscoveryEngine({
    trigger: 'manual',
    platforms: parsed.data?.platforms,
    idToken,
  });

  if (!result.started) {
    return NextResponse.json(
      { error: result.reason || 'Discovery run already in progress.', config: result.config },
      { status: 409, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { summary: result.summary, config: result.config },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
