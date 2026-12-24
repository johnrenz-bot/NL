import { readFile } from 'node:fs/promises';

const exportPath = process.argv[2] || 'supabase/migration-archive/firestore-public-export.json';
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceKey) {
  throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the server environment; never use this script in browser code.');
}
const dump = JSON.parse(await readFile(exportPath, 'utf8'));
if (dump.format !== 'firestore-rest-document-export-v1' || !dump.collections) {
  throw new Error('Unsupported Firestore export format.');
}

function decode(value) {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(decode);
  if ('mapValue' in value) return decodeFields(value.mapValue.fields || {});
  return null;
}
function decodeFields(fields) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decode(value)]));
}
function documentRow(document, allowed, extras = {}) {
  const id = document.name.split('/').at(-1);
  const data = decodeFields(document.fields || {});
  const row = { id, ...extras };
  for (const [source, target] of Object.entries(allowed)) {
    if (Object.hasOwn(data, source)) row[target] = data[source];
  }
  return row;
}

const collections = dump.collections;
const jobs = new Map();
function add(table, row, conflict = 'id') {
  if (!jobs.has(table)) jobs.set(table, { rows: [], conflict });
  jobs.get(table).rows.push(row);
}
function rootRows(collection, table, fields, extra = () => ({})) {
  for (const document of collections[collection] || []) add(table, documentRow(document, fields, extra(document)));
}
const creatorFields = {
  handle:'handle', name:'name', role:'role', roleFilter:'role_filter', specialtyTags:'specialty_tags', bio:'bio',
  location:'location', joinedDate:'joined_date', nathleeVerificationStatus:'nathlee_verification_status',
  featured:'featured', worksCount:'works_count', avatarUrl:'avatar_url', bannerUrl:'banner_url',
  posterVariant:'poster_variant', monogram:'monogram', isDemo:'is_demo', createdAt:'created_at', updatedAt:'updated_at',
};
rootRows('creators', 'creators', creatorFields);
rootRows('creations', 'creations', {
  title:'title', creatorHandle:'creator_handle', creatorName:'creator_name', category:'category', categoryLabel:'category_label',
  platform:'platform', platformUrl:'platform_url', fandom:'fandom', description:'description', savesCount:'saves_count',
  viewsCount:'views_count', featured:'featured', image:'image', posterVariant:'poster_variant', posterCode:'poster_code',
  duration:'duration', editType:'edit_type', storyTags:'story_tags', storyStatus:'story_status', storySubgenre:'story_subgenre',
  language:'language', chapters:'chapters', sourceType:'source_type', fanCategory:'fan_category', platformId:'platform_id',
  externalPostId:'external_post_id', externalKey:'external_key', creatorUsername:'creator_username',
  creatorDisplayName:'creator_display_name', creatorAvatarUrl:'creator_avatar_url', creatorProfileUrl:'creator_profile_url',
  mediaUrl:'media_url', mediaKind:'media_kind', status:'status', published:'published', curatedByAdmin:'curated_by_admin',
  submittedByUid:'legacy_submitted_by_uid', submittedByHandle:'submitted_by_handle', permissionConfirmed:'permission_confirmed',
  createdAt:'created_at', updatedAt:'updated_at', discoverySource:'discovery_source', subject:'subject',
  firstDiscoveredAt:'first_discovered_at', lastDiscoveredAt:'last_discovered_at', discoveryKeyword:'discovery_keyword',
});
rootRows('collections', 'collections', { title:'title', curatorHandle:'curator_handle', description:'description', era:'era', image:'image', createdAt:'created_at' });
rootRows('collabPosts', 'collab_posts', { lookingFor:'looking_for', title:'title', authorHandle:'author_handle', authorUid:'legacy_author_uid', details:'details', createdAt:'created_at' });
rootRows('cafeNotes', 'cafe_notes', { message:'message', authorName:'author_name', authorUid:'legacy_author_uid', mood:'mood', createdAt:'created_at' });
rootRows('submissions', 'submissions', {
  title:'title', creatorHandle:'creator_handle', category:'category', platform:'platform', platformUrl:'platform_url', description:'description',
  submittedByUid:'legacy_submitted_by_uid', status:'status', fanCategory:'fan_category', sourceType:'source_type', platformId:'platform_id',
  externalPostId:'external_post_id', externalKey:'external_key', creatorDisplayName:'creator_display_name', creatorAvatarUrl:'creator_avatar_url',
  creatorProfileUrl:'creator_profile_url', mediaUrl:'media_url', mediaKind:'media_kind', permissionConfirmed:'permission_confirmed',
  submittedByHandle:'submitted_by_handle', correctionNote:'correction_note', createdAt:'created_at', updatedAt:'updated_at',
});
rootRows('creatorClaims', 'creator_claims', {
  displayName:'display_name', requestedHandle:'requested_handle', role:'role', platform:'platform', platformUsername:'platform_username',
  profileUrl:'profile_url', evidenceNote:'evidence_note', submittedByUid:'legacy_submitted_by_uid', status:'status',
  createdAt:'created_at', updatedAt:'updated_at',
});
rootRows('verificationRecords', 'verification_records', {
  creatorId:'creator_id', accountId:'account_id', scope:'scope', decision:'decision', reviewerUid:'legacy_reviewer_uid',
  evidenceNote:'evidence_note', createdAt:'created_at',
});
rootRows('discoveryConfig', 'discovery_config', {
  enabledPlatforms:'enabled_platforms', keywords:'keywords', knownCreators:'known_creators', autoPublish:'auto_publish',
  intervalMinutes:'interval_minutes', maxTotalRequestsPerRun:'max_total_requests_per_run', lastRunAt:'last_run_at',
  lastSuccessAt:'last_success_at', nextRunAt:'next_run_at', status:'status', lockUntil:'lock_until',
  lastSummary:'last_summary', updatedAt:'updated_at',
});
rootRows('discoveredPosts', 'discovered_posts', {
  externalKey:'external_key', platform:'platform', postId:'post_id', url:'url', normalizedUrl:'normalized_url', title:'title',
  description:'description', subject:'subject', mediaType:'media_type', thumbnailUrl:'thumbnail_url', aspectRatio:'aspect_ratio',
  creator:'creator', discoverySource:'discovery_source', discoveryKeyword:'discovery_keyword', sourceUrl:'source_url',
  embedStatus:'embed_status', metadataStatus:'metadata_status', availabilityStatus:'availability_status', status:'status',
  firstDiscoveredAt:'first_discovered_at', lastDiscoveredAt:'last_discovered_at', publishedCreationId:'published_creation_id',
  linkedCreatorId:'linked_creator_id', adminNote:'admin_note', lastError:'last_error',
});
rootRows('discoveryRuns', 'discovery_runs', {
  trigger:'trigger', status:'status', startedAt:'started_at', finishedAt:'finished_at', durationMs:'duration_ms',
  totalCandidates:'total_candidates', newPosts:'new_posts', autoPublished:'auto_published', duplicatesSkipped:'duplicates_skipped',
  newCreators:'new_creators', updatedCreators:'updated_creators', unavailablePosts:'unavailable_posts',
  failedRequests:'failed_requests', platformLogs:'platform_logs', errors:'errors',
});

const creatorPrivateFields = { contactEmail:'contact_email', internalNotes:'internal_notes', updatedAt:'updated_at' };
const socialFields = {
  creatorId:'creator_id', platform:'platform', platformAccountId:'platform_account_id', username:'username', profileUrl:'profile_url',
  followerCount:'follower_count', statsSource:'stats_source', statsSourceLabel:'stats_source_label',
  platformVerificationStatus:'platform_verification_status', ownershipStatus:'ownership_status', syncStatus:'sync_status',
  syncMessage:'sync_message', note:'note', lastStatsUpdatedAt:'last_stats_updated_at', createdAt:'created_at', updatedAt:'updated_at',
};
const historyFields = {
  creatorId:'creator_id', accountId:'account_id', platform:'platform', followerCount:'follower_count',
  previousFollowerCount:'previous_follower_count', statsSource:'stats_source', note:'note', recordedAt:'recorded_at',
};
for (const [path, documents] of Object.entries(collections)) {
  const parts = path.split('/');
  if (parts[0] !== 'creators' || !parts[1]) continue;
  if (parts.length === 3 && parts[2] === 'private') {
    for (const document of documents) add('creator_private_info', documentRow(document, creatorPrivateFields, { creator_id: parts[1] }));
  } else if (parts.length === 3 && parts[2] === 'socialAccounts') {
    for (const document of documents) add('social_accounts', documentRow(document, socialFields, { creator_id: parts[1] }));
  } else if (parts.length === 5 && parts[2] === 'socialAccounts' && parts[4] === 'statsHistory') {
    for (const document of documents) add('stats_history', documentRow(document, historyFields, { creator_id: parts[1], account_id: parts[3] }));
  }
}

// The old creationIds array becomes ordered collection_items rows.
const creationIds = new Set((collections.creations || []).map((doc) => doc.name.split('/').at(-1)));
for (const document of collections.collections || []) {
  const id = document.name.split('/').at(-1);
  const data = decodeFields(document.fields || {});
  for (const [position, creationId] of (data.creationIds || []).entries()) {
    if (creationIds.has(creationId)) add('collection_items', { collection_id: id, creation_id: creationId, position }, 'collection_id,creation_id');
  }
}

const order = ['creators','creator_private_info','social_accounts','creations','collections','collection_items','stats_history','verification_records','collab_posts','cafe_notes','submissions','creator_claims','discovery_config','discovered_posts','discovery_runs'];
const report = {};
for (const table of order) {
  const job = jobs.get(table);
  if (!job?.rows.length) continue;
  const seen = new Set();
  for (const row of job.rows) {
    const key = job.conflict.split(',').map((column) => row[column]).join('|');
    if (seen.has(key)) throw new Error(`Duplicate source key in ${table}; refusing ambiguous import.`);
    seen.add(key);
  }
  let inserted = 0;
  for (let start = 0; start < job.rows.length; start += 100) {
    const batch = job.rows.slice(start, start + 100);
    const endpoint = new URL(`/rest/v1/${table}`, supabaseUrl);
    endpoint.searchParams.set('on_conflict', job.conflict);
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates,return=representation',
      },
      body: JSON.stringify(batch),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Supabase rejected ${table} import with HTTP ${response.status}; response body was withheld.`);
    inserted += (await response.json()).length;
  }
  report[table] = { sourceRows: job.rows.length, inserted, alreadyPresent: job.rows.length - inserted };
}
process.stdout.write(`${JSON.stringify({ source: exportPath, report })}\n`);
