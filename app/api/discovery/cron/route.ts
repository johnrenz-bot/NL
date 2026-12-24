import { NextRequest, NextResponse } from 'next/server';
import { runDiscoveryEngine } from '@/lib/discovery/engine';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * Server-side scheduled discovery endpoint.
 * Protected by `CRON_SECRET` environment variable (Bearer token or x-cron-secret header).
 * Designed to be called by an external scheduler (Vercel Cron, GitHub Actions,
 * Cloud Scheduler, or OS scheduled task) completely independently of website visitors.
 */
function isAuthorizedCron(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const headerSecret = req.headers.get('x-cron-secret')?.trim();
  const authHeader = req.headers.get('authorization')?.trim();
  const bearerSecret = authHeader?.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : null;
  return headerSecret === secret || bearerSecret === secret;
}

export async function POST(req: NextRequest) {
  if (!process.env.CRON_SECRET?.trim()) {
    return NextResponse.json(
      {
        error:
          'CRON_SECRET is not configured on the server. Set CRON_SECRET to enable scheduled background discovery.',
      },
      { status: 503 }
    );
  }

  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: 'Unauthorized scheduled trigger.' }, { status: 401 });
  }

  const result = await runDiscoveryEngine({ trigger: 'scheduled' });
  return NextResponse.json(
    { started: result.started, reason: result.reason, summary: result.summary },
    {
      status: result.started ? 200 : 409,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}

export async function GET(req: NextRequest) {
  return POST(req);
}
