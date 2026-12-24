# Security Specification — NATHLEE Creative Universe (Firestore Rules TDD)

## 1. Data Invariants
1. **Default Deny**: No collection or document is readable or writable unless explicitly permitted.
2. **Public Directory, Admin-Only Mutations**: Public Creator Profiles (`/creators`), Social Accounts (`/creators/{creatorId}/socialAccounts`), public stats history (`.../statsHistory`), Creations (`/creations`), Collections (`/collections`), and Collaboration Posts (`/collabPosts`) are publicly readable without login.
3. **PII Isolation**: Private contact emails and internal admin notes live strictly in `/creators/{creatorId}/private/{docId}` and are readable/writable ONLY by verified NATHLEE administrators. Verification audit logs (`/verificationRecords`) are also strictly admin-only.
4. **Master Gate Sync**: Subcollections (`socialAccounts`, `statsHistory`) verify the parent `/creators/{creatorId}` document exists on creation and that `creatorId` in the document payload matches the path wildcard.
5. **Uniqueness Lock**: `/socialAccountIndex/{indexKey}` prevents duplicate platform account IDs from being linked across different creators.
6. **Separated Verification Logic**: Creator-submitted ownership requests (`/creatorClaims`) and work submissions (`/submissions`) always start with `status: 'pending'` and `submittedByUid == request.auth.uid` (with `email_verified == true`). Non-admins can NEVER self-assign `nathlee_verified`, `ownershipStatus: 'verified'`, `platformVerificationStatus: 'platform_verified'`, or `statsSource: 'official_api'`.
7. **Admin Privilege Integrity**: `isAdmin()` requires `request.auth != null`, `request.auth.token.email_verified == true`, and either membership in `/admins/{uid}` or the exact bootstrapped admin email `johnrenzbandianon9@gmail.com`. Client SDKs cannot write to `/admins` unless already an admin.
8. **Strict Key & Size Guards**: Every document ID matches `^[a-zA-Z0-9_-]{1,128}$`, every string enforces `.size()` limits matching `firebase-blueprint.json`, every array is bounded (`size() <= MAX`), and every timestamp checks `== request.time` on write.
9. **Terminal State Locking**: Once a `Submission` or `CreatorClaim` moves to `approved` or `rejected`, non-admins cannot mutate it again.

## 2. "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Creator Creation**: Anonymous `POST /creators/evil` with fake `nathleeVerificationStatus: 'nathlee_verified'`.
2. **Non-Admin Social Account Linking**: Verified non-admin writes `/creators/abc/socialAccounts/x_1` claiming `ownershipStatus: 'verified'`.
3. **Unverified Admin Email Spoof**: User token has `email: 'johnrenzbandianon9@gmail.com'` with `email_verified: false` attempting `update /creators/abc`.
4. **Shadow Field Injection on Submission**: Authenticated user creates `/submissions/s1` with extra ghost field `isVerified: true` or `status: 'approved'`.
5. **Identity Spoofing on Collab Post**: User A creates `/collabPosts/p1` with `authorUid: 'user-B-uid'`.
6. **Self-Approved Creator Claim**: User A creates `/creatorClaims/c1` with `status: 'approved'`.
7. **PII Leak Attempt**: Signed-in non-admin reads `/creators/abc/private/contact`.
8. **Audit Log Tampering**: Signed-in non-admin reads or writes `/verificationRecords/v1`.
9. **Value Poisoning on Update**: Admin or user updates `followerCount` with a string `"100K"` instead of a non-negative integer, or sends a 2KB string into `handle`.
10. **ID Poisoning**: Client writes `/creators/` with a 150-character document ID containing spaces or special characters.
11. **Timestamp Forgery**: Client creates `/submissions/s2` with a backdated `createdAt` instead of `request.time`.
12. **Terminal State Reopen**: Non-admin updates an already-`rejected` `/creatorClaims/c1` back to `status: 'pending'`.

## 3. Rules Verification Plan
Run ESLint with `@firebase/eslint-plugin-security-rules` against `DRAFT_firestore.rules` until zero errors or security warnings remain, audit every collection against all 8 pillars, then promote to `firestore.rules` and deploy via `fax.DeployRules`.
