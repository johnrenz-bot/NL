# NathLee Firebase → Supabase Migration Inventory

## Source-file findings

Both originals remain unchanged in the project root: [`firebase-applet-config.json`](../firebase-applet-config.json) and [`firebase-blueprint.json`](../firebase-blueprint.json). They are preserved in place; no duplicate credential-bearing backup was made.

### `firebase-applet-config.json`

This is Firebase client/project configuration, not exported application data. It contains project/app identifiers, a Firebase web API key, Auth domain, non-default Firestore database ID, Storage bucket, messaging sender ID, measurement ID, OAuth client ID, and reCAPTCHA site-key field. It contains no member list, creator records, Firestore documents, or file contents. The client API key and OAuth client ID are identifiers (not service-role credentials); keep API-key restrictions configured in Google Cloud and do not copy this JSON into public database rows.

### `firebase-blueprint.json`

This is an application schema blueprint, not a Firestore export. `entities` defines 12 document shapes; `firestore` maps them to collection/document paths. No concrete document IDs or records are present. The blueprint carries useful field names, enum values, lengths, requiredness, intended privacy, audit semantics, and collection relationships.

| Firestore path/entity | Important fields and data shape | Supabase mapping |
| --- | --- | --- |
| `/admins/{userId}` · AdminUser | admin role, added timestamp; Firebase UID document key | Existing Supabase `profiles.role` is the authority. Firebase UID cannot be converted to Supabase UUID without identity mapping. |
| `/creators/{creatorId}` · Creator | handle/name/role/filter, specialty tag array, bio/location, NathLee verification, featured/count, media URLs, poster variant, monogram, demo flag, timestamps | `creators`, preserve Firebase document ID as text PK; unique handle. |
| `/creators/{creatorId}/private/{docId}` · CreatorPrivateInfo | contact email, internal notes, updated timestamp; admin-only PII | `creator_private_info`, text ID and creator FK; RLS admin-only. |
| `/creators/{creatorId}/socialAccounts/{accountId}` · SocialAccount | platform identity, username/profile URL, follower count/source, verification/ownership/sync state, notes, timestamps | `social_accounts`, text ID and creator FK; unique `(platform, platform_account_id)`. |
| nested `statsHistory/{entryId}` · StatsHistoryEntry | prior/current count, source, note, recorded timestamp | `stats_history`, immutable-intended audit rows with account and creator FKs. |
| `/socialAccountIndex/{indexKey}` · SocialAccountIndex | normalized unique platform identity lookup | Replaced by a unique constraint on `social_accounts`; avoid a second mutable source of truth. |
| `/verificationRecords/{recordId}` · VerificationRecord | creator/account, scope/decision, reviewer UID, evidence, timestamp | `verification_records`; reviewer UUID plus nullable legacy Firebase UID field. Admin-only. |
| `/creations/{creationId}` · Creation | creative-work metadata, creator identity, platform/source, media, moderation/publishing, submitter UID, timestamps | `creations`, text ID and optional creator/user FKs; public RLS limited to published approved records. |
| `/collections/{collectionId}` · Collection | title/curator/description/era/image and `creationIds[]` | `collections` plus normalized `collection_items` with ordering and FKs. |
| `/collabPosts/{postId}` · CollabPost | role wanted, title/details, author handle/UID, timestamp | `collab_posts`; Supabase author UUID plus legacy Firebase UID field. Owner/admin writes. |
| `/submissions/{submissionId}` · Submission | creative submission, submitter UID, moderation state, media, correction note, timestamps | `submissions`; owner/admin RLS and Supabase submitter UUID plus legacy UID. |
| `/creatorClaims/{claimId}` · CreatorClaim | requested creator/social identity, evidence, submitter UID, moderation state/timestamps | `creator_claims`; owner/admin RLS and UUID plus legacy UID. |

### Complete blueprint field inventory

The following lists include optional fields as well as each entity's required fields. String length/enum constraints are defined in the original blueprint and carried into SQL checks where they materially constrain database behavior.

| Entity | Fields (source JSON names; JSON types) |
| --- | --- |
| Creator | `handle` string, `name` string, `role` string, `roleFilter` enum string, `specialtyTags` string array (max 10), `bio` string, `location` string, `joinedDate` string, `nathleeVerificationStatus` enum string, `featured` boolean, `worksCount` number, `avatarUrl` string, `bannerUrl` string, `posterVariant` enum string, `monogram` string, `isDemo` boolean, `createdAt` datetime string, `updatedAt` datetime string. |
| CreatorPrivateInfo | `contactEmail` string, `internalNotes` string, `updatedAt` datetime string. |
| SocialAccount | `creatorId` string, `platform` enum string, `platformAccountId` string, `username` string, `profileUrl` string, `followerCount` nullable number, `statsSource` enum string, `statsSourceLabel` string, `platformVerificationStatus` enum string, `ownershipStatus` enum string, `syncStatus` enum string, `syncMessage` string, `note` string, `lastStatsUpdatedAt` datetime string, `createdAt` datetime string, `updatedAt` datetime string. |
| StatsHistoryEntry | `creatorId` string, `accountId` string, `platform` enum string, `followerCount` number, `previousFollowerCount` number, `statsSource` enum string, `note` string, `recordedAt` datetime string. |
| SocialAccountIndex | `creatorId` string, `accountId` string, `platform` enum string, `platformAccountId` string, `username` string, `createdAt` datetime string. |
| VerificationRecord | `creatorId` string, `accountId` string, `scope` enum string, `decision` enum string, `reviewerUid` string, `evidenceNote` string, `createdAt` datetime string. |
| Creation | `title` string, `creatorHandle` string, `creatorName` string, `category` enum string, `categoryLabel` string, `platform` string, `platformUrl` string, `fandom` string, `description` string, `savesCount` number, `viewsCount` number, `featured` boolean, `sourceType` enum string, `fanCategory` string, `platformId` string, `externalPostId` string, `externalKey` string, `creatorUsername` string, `creatorDisplayName` string, `creatorAvatarUrl` string, `creatorProfileUrl` string, `mediaUrl` string, `mediaKind` enum string, `status` enum string, `published` boolean, `curatedByAdmin` boolean, `submittedByUid` string, `submittedByHandle` string, `permissionConfirmed` boolean, `createdAt` datetime string, `updatedAt` datetime string. Live rules/types additionally allow image/poster/story/editorial and discovery metadata, added to the SQL table. |
| Collection | `title` string, `curatorHandle` string, `description` string, `era` string, `creationIds` string array (max 50), `createdAt` datetime string. |
| CollabPost | `lookingFor` string, `title` string, `authorHandle` string, `authorUid` string, `details` string, `createdAt` datetime string. |
| Submission | `title` string, `creatorHandle` string, `category` enum string, `platform` string, `platformUrl` string, `description` string, `submittedByUid` string, `status` enum string, `fanCategory` string, `sourceType` enum string, `platformId` string, `externalPostId` string, `externalKey` string, `creatorDisplayName` string, `creatorAvatarUrl` string, `creatorProfileUrl` string, `mediaUrl` string, `mediaKind` enum string, `permissionConfirmed` boolean, `submittedByHandle` string, `correctionNote` string, `createdAt` datetime string, `updatedAt` datetime string. |
| CreatorClaim | `displayName` string, `requestedHandle` string, `role` string, `platform` enum string, `platformUsername` string, `profileUrl` string, `evidenceNote` string, `submittedByUid` string, `status` enum string, `createdAt` datetime string, `updatedAt` datetime string. |
| AdminUser | `role` enum string (`admin`), `addedAt` datetime string. |

Blueprint scalar types map to `text`, `boolean`, `integer`/`bigint`, `text[]`, `timestamptz`, and constrained status/platform text. Required fields and enum/check constraints are retained where appropriate. Relationship arrays become join rows rather than duplicated JSON fields.

## Blueprint gaps discovered in live code/rules

The blueprint omits additional rules-backed collections: `discoveryConfig`, `discoveredPosts`, `discoveryRuns`, and `cafeNotes`. These were mapped from `lib/discovery/types.ts`, `lib/discovery/store.ts`, and the Cafe component/rules into additional typed tables in the migration. Discovery keeps JSONB only for nested/versioned settings and platform logs. The local `.tmp/discovery-store.json` was not present, so no local discovery records were available to import. The blueprint also omits some creation fields present in `firestore.rules` and `lib/data.ts` (story/editorial and discovery metadata); the migration includes those fields too. The blueprint/storage rules do not contain Firebase Storage object contents; the existing rule documents public reads and owner uploads/deletes beneath `fanContent/{uid}/{fileName}` (images/videos under 25 MB).

## Migration created

[`20261224200000_nathlee_core_from_firebase_blueprint.sql`](../supabase/migrations/20261224200000_nathlee_core_from_firebase_blueprint.sql) is an additive, rerunnable core schema draft. It does not drop/truncate tables, does not recreate `public.profiles`, and contains no seed records. It defines blueprint-backed public/private/admin/owner access policies, role-protection trigger logic, relational creator/social/content/submission tables, a new Supabase Storage bucket/policies, and uniqueness/index constraints. Legacy IDs are text where they identify Firebase documents; new user relations use Supabase UUIDs.

**Preflight required:** the existing remote schema could not be introspected with available credentials. Before applying this migration, inspect all target table names/columns and `public.profiles` columns/policies in the Supabase SQL editor. `CREATE TABLE IF NOT EXISTS` is not a schema reconciliation mechanism: if one of these target tables already exists with another shape, stop and reconcile the migration instead of assuming compatibility. The role guard assumes the described `profiles(id, role)` exists. Do not run the migration until that preflight is reviewed.

## Data/import report

- Firestore records present in the two JSON files: **0** (neither file contains records).
- A read-only export of collections allowed by current Firestore rules was attempted using the public project configuration. Firestore returned HTTP 403 on `creators`; no export artifact was produced. The public API key alone did not grant data access in this environment.
- Rows imported to Supabase: **0**; no migration was executed.
- [`export-firestore-public.mjs`](../scripts/export-firestore-public.mjs) is a repeatable read-only exporter for rule-public collections and nested social account/history records. It saves a REST JSON export under the migration archive when Firebase permits the request.
- [`import-firestore-export-to-supabase.mjs`](../scripts/import-firestore-export-to-supabase.mjs) is a repeatable service-side import script for the generated REST export. It preserves document IDs, writes legacy Firebase UIDs to explicit legacy columns instead of inventing UUID mappings, checks duplicate source keys, and uses conflict-ignore upserts so reruns do not overwrite existing rows. It requires the migration to be applied and a server-only `SUPABASE_SERVICE_ROLE_KEY`; neither is used or present in browser code here.
- Skipped/needs manual mapping: private/admin-only Firestore documents; Firebase UID → Supabase UUID associations; current admin grants; and existing Firebase Storage objects. Obtain a trusted Firebase Admin/Firestore export or authenticated export for these records and enumerate Storage objects before transfer.

## Current application dependencies and transition order

Firebase is still an active backend, so Firebase packages/configuration must remain. `components/UniverseContext.tsx` owns most Firestore reads/writes and the Firebase auth/admin provider; it covers creator records, creations, collections, submissions, creator claims, social accounts, stats history, verification records, and collaboration posts. `components/cafe/LittleNotes.tsx` uses Firestore for Cafe notes. `lib/firebase.ts` initializes Firebase Auth, Firestore, and Storage. `lib/serverAuth.ts` verifies Firebase ID tokens and admin access for API operations. `app/api/discovery/posts/[id]/route.ts` promotes discoveries into Firestore creations; the discovery store also mirrors some state to Firestore and keeps a local JSON fallback. Firebase Storage upload and file URLs remain in use for fan content.

Recommended rollout: (1) inspect remote schema and export real Firestore collections/Storage objects; (2) create migration for omitted discovery/Cafe entities and verified identity mapping; (3) implement typed Supabase repositories and server-side authorization; (4) migrate records and Storage objects with counts/checksums and retryable reports; (5) switch UI/service reads and writes feature-by-feature while preserving current data; (6) verify admin/RLS and end-to-end behavior; only then remove Firebase imports/dependency and retire its project configuration. Firebase files are **not currently safe to remove**.

## Dashboard and operational work still needed

1. Review existing schema/policies and the SQL migration in a non-production environment before applying.
2. Assign admin `profiles.role` values only through a trusted Supabase SQL/service-role process after matching real administrators to Supabase Auth UUIDs; never infer a UUID from a Firebase UID.
3. Decide whether the blueprint’s public-read behavior for collab posts, collections, and social stats remains appropriate under current privacy policy.
4. Configure the bucket migration/policies and move Storage files separately; no source file contains the actual media.
5. Enable Supabase Realtime only for tables that the migrated UI needs to subscribe to. No Firebase listener can be replaced until the corresponding UI data source is migrated.
