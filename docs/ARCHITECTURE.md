# Architecture

## Runtime and request flow

This is a Next.js 15 App Router application using React 19 and TypeScript. `app/layout.tsx` owns document metadata, `next/font` loading, global CSS, and the theme bootstrap. It wraps every route in the client-side `UniverseProvider` and `AppShell`; route page components are passed as children, so server-rendered pages can still remain React Server Components, but the global shell/provider are client bundles mounted site-wide.

Route entry points live in `app/**/page.tsx`. The home route composes `HomeHero` and `HomeView`; catalog routes commonly own their page-level state and consume `useUniverse`. `app/*/layout.tsx` files mostly add route metadata rather than shared nested UI. The dynamic creator route is `app/creators/[handle]/page.tsx`. Policy/profile/music/game pages are primarily server entry points that compose dedicated components; interactive areas opt into client components.

## Feature and data flow

```text
App Router page (app/)
  ├─ server page ───────────────> feature components (components/)
  └─ client page ───────────────> useUniverse() ──> UniverseProvider
                                                     ├─ Firebase Auth
                                                     ├─ Firestore reads/writes
                                                     └─ Firebase Storage uploads

Admin UI ── Bearer Firebase ID token ──> /api/social/{test,sync}
                                          └─ verifyAdminRequest (Identity Toolkit,
                                             then Firestore admin record lookup)

Music UI ──> /api/spotify/* ──> server-only Spotify config/auth/service
           └─> /api/music/discovery (Web API with verified local fallback)
```

### Persistence and identity

- **Firebase is the implemented backend.** `lib/firebase.ts` initializes the browser SDK, exporting Firebase Auth, Firestore, and Storage. Google popup sign-in and auth state are managed in `components/UniverseContext.tsx`.
- The shared context currently reads/writes Firestore collections for creators, creations, collections, collaboration posts, submissions, creator claims, verification records, and nested social accounts/stats history. Uploaded fan media goes to Firebase Storage. `firestore.rules` and `storage.rules` are the authorization boundary; the browser-side `isAdmin` state is UI state, not a security boundary.
- Admin social test/sync handlers validate Firebase ID tokens in `lib/serverAuth.ts`. Verification uses Firebase Identity Toolkit and the caller's token for an admin document read; there is no Admin SDK/service-account backend.
- `firebase-applet-config.json` supplies the public web app configuration. No Supabase dependency or Supabase usage was found.
- Saved items, theme, and challenge participation are local browser state/localStorage; they are not user-cloud records.

### HTTP integrations

There are 15 App Router route handlers under `app/api/`: creator avatar metadata, Discover thumbnail proxy, music discovery, four social handlers (`oembed`, `status`, `sync`, `test`), and eight Spotify handlers (`auth/callback`, `auth/login`, `auth/logout`, `item`, `me`, `resolve`, `search`, `status`). Route handlers use `NextRequest`/`NextResponse`; social test/sync bodies use Zod validation. There are no Next.js Server Actions (`'use server'` modules).

Spotify is separated under `lib/spotify/` into config, OAuth/API auth, session cookie handling, reference parsing, response/error mapping, and types. Credentials come from server environment variables. The browser receives opaque status/catalog results, while session tokens use httpOnly SameSite cookies scoped to `/api/spotify`. `lib/music/` holds verified catalog metadata, artwork, and playlist fallback logic. Social integrations and platform policy are in `lib/socialClients/`, `lib/socialPlatforms.ts`, `lib/socialOEmbed.ts`, and `lib/socialApiState.ts`.

## Styling and packages

Tailwind CSS v4 is processed by `@tailwindcss/postcss` in `postcss.config.mjs`; `app/globals.css` holds global tokens, reset, and site styles. Scoped CSS modules are used by Music Lounge and Playground. Motion uses `motion/react`; icons use `lucide-react`; fonts are loaded with `next/font/google`.

Runtime dependencies are Next, React, Firebase, Motion, Lucide, Zod, and CSS/PostCSS tooling. `firebase-tools` and the Firebase security-rules ESLint plugin are development tools. No Supabase package is declared. Note the declared versions currently pair Next `^15.4.9` with `eslint-config-next` `16.0.8`; align the framework and lint config majors after confirming the intended upgrade path.

## Architectural findings (prioritized)

1. **High — global client data/context boundary.** `components/UniverseContext.tsx` is a ~65 KB client module combining auth, theme, global UI state, Firestore mapping, many CRUD operations, and uploads; `app/layout.tsx` mounts it for every route. Split by domain/provider and keep browser Firebase behind domain repositories/hooks, then mount only providers required by a route group. This reduces coupling and makes server/client boundaries easier to reason about.
2. **High — admin is client-gated rather than route-group/server-gated.** `app/admin/layout.tsx` only exports metadata, while `app/admin/page.tsx` and shared client context gate UI access. API handlers independently verify admin tokens, which is important, but admin page authorization and data hydration are not centralized server-side. Consider a protected route group/server session boundary if the product needs server-rendered admin protection; retain Firestore rules and API checks as enforcement.
3. **Medium — oversized feature entry points and shared shell.** `app/admin/page.tsx` (~75 KB), `components/AppShell.tsx` (~42 KB), and `components/UniverseOverlays.tsx` (~45 KB) combine substantial UI/coordination concerns. Extract focused page sections and overlay controllers while preserving route contracts.
4. **Medium — social integration status is process memory.** `lib/socialApiState.ts` stores status on `globalThis`; it is per-process, can reset on restart, and may differ across serverless instances. Persist it in an existing durable store or explicitly treat it as best-effort ephemeral diagnostics.
5. **Medium — admin bootstrap identity is duplicated.** The bootstrap admin email appears in both `lib/firebase.ts` and `lib/serverAuth.ts`. Centralize the policy in a server-safe shared constant/configuration and document the transition to explicit admin records; continue treating Firestore rules and server checks as authoritative.
6. **Low — framework/lint major mismatch.** `package.json` declares Next 15 with `eslint-config-next` 16. Align versions and run the project lint/build in a deliberate dependency-change task.

No application code, schema, rules, or integrations were changed as part of this audit.
