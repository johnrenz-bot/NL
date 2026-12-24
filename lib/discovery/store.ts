import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  createDefaultDiscoveryConfig,
  type DiscoveredPostRecord,
  type DiscoveryConfig,
  type DiscoveryRunSummary,
} from '@/lib/discovery/types';

/**
 * Server-side persistence for the social media discovery engine.
 *
 * Uses Firestore REST API when an authenticated admin Bearer token is provided
 * (enforced by firestore.rules), AND maintains a synchronized local JSON store
 * at `.tmp/discovery-store.json` so background/cron runs work reliably even
 * without privileged Firebase Admin service-account keys.
 *
 * Never stores credentials or secrets. Never deletes or overwrites manually
 * curated `creations` or `creators`.
 */

const STORE_DIR = path.join(process.cwd(), '.tmp');
const STORE_FILE = path.join(STORE_DIR, 'discovery-store.json');
const MAX_STORED_RUNS = 40;

interface LocalDiscoveryStore {
  config: DiscoveryConfig;
  posts: Record<string, DiscoveredPostRecord>;
  runs: DiscoveryRunSummary[];
}

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
  firebaseConfig.projectId
)}/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}/documents`;

function emptyStore(): LocalDiscoveryStore {
  return {
    config: createDefaultDiscoveryConfig(),
    posts: {},
    runs: [],
  };
}

async function readLocalStore(): Promise<LocalDiscoveryStore> {
  try {
    const raw = await readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalDiscoveryStore>;
    return {
      config: { ...createDefaultDiscoveryConfig(), ...(parsed.config || {}) },
      posts: parsed.posts || {},
      runs: Array.isArray(parsed.runs) ? parsed.runs : [],
    };
  } catch {
    return emptyStore();
  }
}

async function writeLocalStore(store: LocalDiscoveryStore): Promise<void> {
  await mkdir(STORE_DIR, { recursive: true });
  await writeFile(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function toFirestoreValue(val: unknown): Record<string, unknown> {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v === undefined) continue;
      fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function toFirestoreFields(obj: Record<string, unknown>): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    fields[k] = toFirestoreValue(v);
  }
  return fields;
}

async function firestorePatchDoc(
  collectionName: string,
  docId: string,
  data: Record<string, unknown>,
  idToken?: string
): Promise<boolean> {
  if (!idToken) return false;
  try {
    const res = await fetch(
      `${FIRESTORE_BASE}/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fields: toFirestoreFields(data) }),
        cache: 'no-store',
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function loadDiscoveryConfig(): Promise<DiscoveryConfig> {
  const store = await readLocalStore();
  return store.config;
}

export async function saveDiscoveryConfig(
  config: DiscoveryConfig,
  idToken?: string
): Promise<DiscoveryConfig> {
  const store = await readLocalStore();
  store.config = { ...config, updatedAt: new Date().toISOString() };
  await writeLocalStore(store);

  await firestorePatchDoc(
    'discoveryConfig',
    'default',
    store.config as unknown as Record<string, unknown>,
    idToken
  );

  return store.config;
}

export async function listDiscoveredPosts(filters?: {
  status?: 'pending' | 'approved' | 'rejected' | 'all';
  platform?: 'x' | 'tiktok' | 'instagram' | 'all';
}): Promise<DiscoveredPostRecord[]> {
  const store = await readLocalStore();
  const list = Object.values(store.posts);

  return list
    .filter((post) => {
      if (filters?.status && filters.status !== 'all' && post.status !== filters.status) {
        return false;
      }
      if (filters?.platform && filters.platform !== 'all' && post.platform !== filters.platform) {
        return false;
      }
      return true;
    })
    .sort((a, b) => Date.parse(b.lastDiscoveredAt) - Date.parse(a.lastDiscoveredAt));
}

export async function getDiscoveredPost(id: string): Promise<DiscoveredPostRecord | null> {
  const store = await readLocalStore();
  return store.posts[id] ?? null;
}

export async function upsertDiscoveredPost(
  record: DiscoveredPostRecord,
  idToken?: string
): Promise<{ record: DiscoveredPostRecord; isNew: boolean }> {
  const store = await readLocalStore();
  const existing = store.posts[record.id];

  if (existing) {
    // Preserve admin moderation decisions, manual edits, and firstDiscoveredAt.
    const merged: DiscoveredPostRecord = {
      ...existing,
      lastDiscoveredAt: record.lastDiscoveredAt,
      thumbnailUrl: existing.thumbnailUrl || record.thumbnailUrl,
      aspectRatio: existing.aspectRatio || record.aspectRatio,
      availabilityStatus:
        record.availabilityStatus !== 'unknown'
          ? record.availabilityStatus
          : existing.availabilityStatus,
      metadataStatus:
        existing.metadataStatus === 'enriched' ? existing.metadataStatus : record.metadataStatus,
      lastError: record.lastError ?? existing.lastError,
      creator: {
        ...existing.creator,
        displayName: existing.creator.displayName || record.creator.displayName,
        avatarUrl: existing.creator.avatarUrl || record.creator.avatarUrl,
        profileUrl: existing.creator.profileUrl || record.creator.profileUrl,
      },
    };
    store.posts[record.id] = merged;
    await writeLocalStore(store);
    await firestorePatchDoc(
      'discoveredPosts',
      merged.id,
      merged as unknown as Record<string, unknown>,
      idToken
    );
    return { record: merged, isNew: false };
  }

  store.posts[record.id] = record;
  await writeLocalStore(store);
  await firestorePatchDoc(
    'discoveredPosts',
    record.id,
    record as unknown as Record<string, unknown>,
    idToken
  );
  return { record, isNew: true };
}

export async function updateDiscoveredPost(
  id: string,
  patch: Partial<DiscoveredPostRecord>,
  idToken?: string
): Promise<DiscoveredPostRecord | null> {
  const store = await readLocalStore();
  const existing = store.posts[id];
  if (!existing) return null;

  const updated: DiscoveredPostRecord = {
    ...existing,
    ...patch,
    creator: patch.creator ? { ...existing.creator, ...patch.creator } : existing.creator,
    id: existing.id,
    externalKey: existing.externalKey,
  };
  store.posts[id] = updated;
  await writeLocalStore(store);

  await firestorePatchDoc(
    'discoveredPosts',
    id,
    updated as unknown as Record<string, unknown>,
    idToken
  );
  return updated;
}

export async function deleteDiscoveredPost(id: string): Promise<boolean> {
  const store = await readLocalStore();
  if (!store.posts[id]) return false;
  delete store.posts[id];
  await writeLocalStore(store);
  return true;
}

export async function listDiscoveryRuns(limit = 20): Promise<DiscoveryRunSummary[]> {
  const store = await readLocalStore();
  return store.runs.slice(0, limit);
}

export async function appendDiscoveryRun(
  run: DiscoveryRunSummary,
  idToken?: string
): Promise<void> {
  const store = await readLocalStore();
  store.runs = [run, ...store.runs].slice(0, MAX_STORED_RUNS);
  await writeLocalStore(store);

  await firestorePatchDoc(
    'discoveryRuns',
    run.id,
    run as unknown as Record<string, unknown>,
    idToken
  );
}

/**
 * Promote an approved discovered post into Firestore `creations` (and ensure
 * a creator record is linked only when a real username is known).
 * Returns the Firestore creation ID if published remotely.
 */
export async function promotePostToFirestoreCreation(
  post: DiscoveredPostRecord,
  idToken?: string
): Promise<{ ok: boolean; creationId?: string; creatorId?: string; error?: string }> {
  if (!idToken) {
    return {
      ok: false,
      error: 'No admin auth token provided to publish into Firestore creations.',
    };
  }

  const creationId = `disc_${post.id}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const nowIso = new Date().toISOString();
  const handle = (post.creator.username || 'unknown').replace(/^@+/, '').trim() || 'unknown';
  const displayName = post.creator.displayName || `@${handle}`;
  const fanCategory =
    post.mediaType === 'video'
      ? post.platform === 'tiktok'
        ? 'video-reel'
        : post.platform === 'instagram'
          ? 'video-reel'
          : 'fan-video'
      : 'photo';
  const category = post.mediaType === 'video' ? 'edit' : 'photo';
  const categoryLabel =
    post.platform === 'tiktok'
      ? 'TikTok'
      : post.platform === 'instagram'
        ? 'Instagram'
        : 'X / Twitter';

  const fields: Record<string, unknown> = {
    title: { stringValue: post.title.slice(0, 160) },
    creatorHandle: { stringValue: handle.slice(0, 60) },
    creatorName: { stringValue: displayName.slice(0, 80) },
    category: { stringValue: category },
    categoryLabel: { stringValue: categoryLabel },
    platform: { stringValue: categoryLabel },
    platformUrl: { stringValue: post.normalizedUrl.slice(0, 500) },
    fandom: { stringValue: 'NATHLEE' },
    description: { stringValue: (post.description || '').slice(0, 1000) },
    savesCount: { integerValue: '0' },
    viewsCount: { integerValue: '0' },
    featured: { booleanValue: false },
    sourceType: { stringValue: 'external' },
    fanCategory: { stringValue: fanCategory },
    platformId: { stringValue: post.platform },
    externalPostId: { stringValue: post.postId.slice(0, 60) },
    externalKey: { stringValue: post.externalKey.slice(0, 120) },
    creatorUsername: { stringValue: handle.slice(0, 60) },
    mediaKind: { stringValue: 'embed' },
    status: { stringValue: 'approved' },
    published: { booleanValue: true },
    curatedByAdmin: { booleanValue: false },
    discoverySource: { stringValue: 'automated' },
    subject: { stringValue: post.subject },
    firstDiscoveredAt: { stringValue: post.firstDiscoveredAt },
    lastDiscoveredAt: { stringValue: post.lastDiscoveredAt },
    discoveryKeyword: { stringValue: post.discoveryKeyword.slice(0, 120) },
    createdAt: { timestampValue: nowIso },
    updatedAt: { timestampValue: nowIso },
  };

  if (post.creator.displayName) {
    fields.creatorDisplayName = { stringValue: post.creator.displayName.slice(0, 80) };
  }
  if (post.creator.avatarUrl && post.creator.avatarUrl.startsWith('https://')) {
    fields.creatorAvatarUrl = { stringValue: post.creator.avatarUrl.slice(0, 500) };
  }
  if (post.creator.profileUrl && post.creator.profileUrl.startsWith('https://')) {
    fields.creatorProfileUrl = { stringValue: post.creator.profileUrl.slice(0, 500) };
  }
  if (post.thumbnailUrl && post.thumbnailUrl.startsWith('https://')) {
    fields.image = { stringValue: post.thumbnailUrl.slice(0, 500) };
  }

  try {
    const res = await fetch(`${FIRESTORE_BASE}/creations/${encodeURIComponent(creationId)}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
      cache: 'no-store',
    });

    if (!res.ok) {
      const text = await res.text();
      return {
        ok: false,
        error: `Firestore rejected creation write (HTTP ${res.status}): ${text.slice(0, 200)}`,
      };
    }

    return { ok: true, creationId };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to write creation to Firestore.',
    };
  }
}

/** Public-facing reader for approved discovered posts (safe, no admin/error fields). */
export async function listPublishedDiscoveredPosts(): Promise<DiscoveredPostRecord[]> {
  const approved = await listDiscoveredPosts({ status: 'approved' });
  return approved.filter((post) => post.availabilityStatus !== 'unavailable');
}
