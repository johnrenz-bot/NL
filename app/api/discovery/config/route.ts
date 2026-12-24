import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/serverAuth';
import { loadDiscoveryConfig, saveDiscoveryConfig } from '@/lib/discovery/store';
import { DiscoveryConfigUpdateSchema } from '@/lib/discovery/types';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequest(req.headers.get('authorization'));
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const config = await loadDiscoveryConfig();
  return NextResponse.json({ config }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const auth = await verifyAdminRequest(authHeader);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = DiscoveryConfigUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid discovery configuration.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const current = await loadDiscoveryConfig();
  const idToken = authHeader?.slice('Bearer '.length).trim();

  const updated = await saveDiscoveryConfig(
    {
      ...current,
      ...parsed.data,
      enabledPlatforms: parsed.data.enabledPlatforms ?? current.enabledPlatforms,
      keywords: parsed.data.keywords ?? current.keywords,
      knownCreators: parsed.data.knownCreators ?? current.knownCreators,
      nextRunAt:
        parsed.data.intervalMinutes !== undefined
          ? new Date(Date.now() + parsed.data.intervalMinutes * 60 * 1000).toISOString()
          : current.nextRunAt,
    },
    idToken
  );

  return NextResponse.json({ config: updated }, { headers: { 'Cache-Control': 'no-store' } });
}
