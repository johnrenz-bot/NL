import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/serverAuth';
import {
  deleteDiscoveredPost,
  getDiscoveredPost,
  promotePostToFirestoreCreation,
  updateDiscoveredPost,
} from '@/lib/discovery/store';
import { DiscoveredPostPatchSchema } from '@/lib/discovery/types';

export const runtime = 'nodejs';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authHeader = req.headers.get('authorization');
  const auth = await verifyAdminRequest(authHeader);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9_-]{2,128}$/.test(id)) {
    return NextResponse.json({ error: 'Invalid discovered post ID.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = DiscoveredPostPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid update payload.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existing = await getDiscoveredPost(id);
  if (!existing) {
    return NextResponse.json({ error: 'Discovered post not found.' }, { status: 404 });
  }

  const idToken = authHeader?.slice('Bearer '.length).trim();
  const patchData = parsed.data;

  const updated = await updateDiscoveredPost(
    id,
    {
      status: patchData.status ?? existing.status,
      title: patchData.title ?? existing.title,
      description: patchData.description ?? existing.description,
      subject: patchData.subject ?? existing.subject,
      adminNote: patchData.adminNote ?? existing.adminNote,
      creator: {
        ...existing.creator,
        username:
          patchData.creatorUsername !== undefined
            ? patchData.creatorUsername.replace(/^@+/, '').trim() || existing.creator.username
            : existing.creator.username,
        displayName:
          patchData.creatorDisplayName !== undefined
            ? patchData.creatorDisplayName.trim() || undefined
            : existing.creator.displayName,
        profileUrl:
          patchData.creatorProfileUrl !== undefined
            ? patchData.creatorProfileUrl.trim() || undefined
            : existing.creator.profileUrl,
        verifiedSource:
          patchData.creatorUsername !== undefined ||
          patchData.creatorDisplayName !== undefined
            ? 'admin'
            : existing.creator.verifiedSource,
      },
    },
    idToken
  );

  if (!updated) {
    return NextResponse.json({ error: 'Failed to update discovered post.' }, { status: 500 });
  }

  // If newly approved, promote to Firestore `creations` so it appears everywhere immediately
  let promotionWarning: string | undefined;
  if (patchData.status === 'approved' && !updated.publishedCreationId) {
    const promoted = await promotePostToFirestoreCreation(updated, idToken);
    if (promoted.ok && promoted.creationId) {
      await updateDiscoveredPost(
        id,
        { publishedCreationId: promoted.creationId },
        idToken
      );
      updated.publishedCreationId = promoted.creationId;
    } else {
      promotionWarning = promoted.error;
    }
  }

  return NextResponse.json(
    { post: updated, warning: promotionWarning },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminRequest(req.headers.get('authorization'));
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9_-]{2,128}$/.test(id)) {
    return NextResponse.json({ error: 'Invalid discovered post ID.' }, { status: 400 });
  }

  const ok = await deleteDiscoveredPost(id);
  if (!ok) {
    return NextResponse.json({ error: 'Discovered post not found.' }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id }, { headers: { 'Cache-Control': 'no-store' } });
}
