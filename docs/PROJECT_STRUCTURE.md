# Project structure

## Top level

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js App Router pages, layouts, metadata endpoints, and API route handlers. |
| `components/` | Shared UI shell and feature-oriented React components. |
| `lib/` | Domain data/types, Firebase helpers, social/Spotify services, and game logic. |
| `public/` | Static image and media assets served from the site root. |
| `design/` | 12 standalone HTML design references plus the library index and source prompt; not production route implementations. |
| `docs/` | Engineering documentation (this file and `ARCHITECTURE.md`). |
| `firestore.rules`, `storage.rules` | Firebase authorization rules for Firestore and Storage. |
| `firebase-applet-config.json` | Firebase browser app configuration, including project/database identifiers. |
| `firebase-blueprint.json` | Firebase applet/blueprint configuration. |
| `.env.example` | Environment-variable names and setup notes; actual values belong in local/deployment secrets. |
| `scripts/` | Standalone Playground and responsive-layout check scripts; not imported by the application runtime. |

## App Router routes

| Route | Entry point | Notes |
| --- | --- | --- |
| `/` | `app/page.tsx` | Home hero and home view. |
| `/about` | `app/about/page.tsx` | Editorial about page. |
| `/admin` | `app/admin/page.tsx` | Client admin, verification, and moderation console; API writes separately verify admin tokens. |
| `/art` | `app/art/page.tsx` | Art catalog. |
| `/collections` | `app/collections/page.tsx` | Collections UI. |
| `/community` | `app/community/page.tsx` | Community/collaboration UI. |
| `/cookies`, `/guidelines`, `/privacy`, `/terms` | Matching `app/<route>/page.tsx` | Policy pages. |
| `/creators` | `app/creators/page.tsx` | Creator directory. |
| `/creators/[handle]` | `app/creators/[handle]/page.tsx` | Dynamic creator profile. |
| `/discover` | `app/discover/page.tsx` | Curated media archive and official embeds. |
| `/edits` | `app/edits/page.tsx` | Video-edit catalog. |
| `/fan-art` | `app/fan-art/page.tsx` | Fan-art gallery route. |
| `/music` | `app/music/page.tsx` | Music Lounge and Spotify integrations. |
| `/nathlee`, `/nathlee/nath`, `/nathlee/lee` | Matching `app/nathlee/**/page.tsx` | Main and individual Nath/Lee profiles. |
| `/playground` | `app/playground/page.tsx` | Game hub. |
| `/stories` | `app/stories/page.tsx` | Stories/AU catalog. |
| `/robots.txt`, `/sitemap.xml` | `app/robots.ts`, `app/sitemap.ts` | Metadata routes; admin/API are disallowed from robots. |

`app/layout.tsx` is the root document/layout. Route `layout.tsx` files under admin, art, collections, community, creators, discover, edits, and stories primarily provide route metadata.

## Components by responsibility

| Path | Main contents / connections |
| --- | --- |
| `components/AppShell.tsx` | Site navigation, responsive shell, route transitions, theme controls, and overlay entry points; consumes `UniverseContext`. |
| `components/UniverseContext.tsx` | Client provider/hook for auth, theme, shared UI state, Firebase data loading, and CRUD operations. Most stateful catalog pages and the admin page consume it. |
| `components/UniverseOverlays.tsx`, `components/SearchDialog.tsx` | Global modal/shelf/search surfaces opened from the shell/context. |
| `components/EditorialMotion.tsx`, `components/ui/` | Motion/transition primitives and reusable page hero, filter tabs, and modal. |
| `components/home/`, `components/HomeView.tsx` | Home sections/cards and home composition. |
| `components/creators/` | Creator cards, identity, portraits, social platform marks, works gallery, and profile presentations. |
| `components/discover/` | Discover hero/carousel/tiles/cards/modal/thumbnails. |
| `components/fancontent/`, `components/fanart/` | Fan-content cards, media, embeds, submission manager/viewer, stories, and fan-art gallery. |
| `components/music/` | Music Lounge sections and Spotify entity/playlist embeds. |
| `components/nathlee/` | NathLee, Nath, and Lee editorial profile/gallery sections. |
| `components/playground/` | Game screens, controls, scoring UI, completion, profile, and game hooks. |
| `components/BrandMark.tsx`, `BrandBoot.tsx`, `NathLeeDecor.tsx`, `ArtworkFrame.tsx` | Brand and visual primitives used across routes. |

## Domain modules in `lib/`

- **Core content/types:** `data.ts`, `creatorDirectory.ts`, `creatorIdentity.ts`, `communityShowcase.ts`, `nathlee.ts`, `nathleeMedia.ts`.
- **Fan content and discovery:** `fanContent.ts`, `fanArt.ts`, `discoverMedia.ts`, `discoverPosts.ts`, `discoverThumbnails.ts`, `localVideoPoster.ts`, `mediaPlayback.ts`.
- **Firebase/security support:** `firebase.ts` (browser SDK), `serverAuth.ts` (server verification for admin APIs), `firestoreErrors.ts`, `creatorAvatars.ts`.
- **Social APIs:** `socialPlatforms.ts`, `socialOEmbed.ts`, `socialApiState.ts`, `socialClients/youtube.ts`.
- **Music/Spotify:** `spotifyPlaylist.ts`, `musicCollection.ts`, `music/` (verified catalog, playlist metadata, artwork), and `spotify/` (server API config/auth/session/service/errors/reference/types).
- **Playground:** `playground/` (game data/types, scoring, local storage, records, sound). `components/playground/useFlipMatchGame.ts` and `usePlaygroundProfile.ts` connect UI to these modules.

## API route handlers

All handlers are in `app/api/**/route.ts` (15 total):

- `/api/creators/avatar` — resolves public platform avatar metadata.
- `/api/discover/thumbnail` — server-side thumbnail retrieval.
- `/api/music/discovery` — Spotify Web API discovery with verified local catalog fallback.
- `/api/social/oembed`, `/status`, `/sync`, `/test` — public embed metadata/status and admin-authorized integration test/sync operations.
- `/api/spotify/auth/{login,callback,logout}`, `/item`, `/me`, `/resolve`, `/search`, `/status` — Spotify OAuth lifecycle and catalog/profile access.

## Styling and configuration

`app/globals.css` defines global Tailwind v4 integration and site-wide design tokens/styles. `components/music/music-lounge.module.css` and `components/playground/playground.module.css` scope larger feature styles. `postcss.config.mjs`, `eslint.config.mjs`, `next.config.ts`, and `tsconfig.json` control tooling and compilation. The project uses `@/*` aliases rooted at the project directory.

## Where future work should go

- New user-facing routes: add a focused `app/<route>/page.tsx`; keep metadata/layout in its route segment and move reusable UI into a feature folder under `components/`.
- New feature UI: use `components/<feature>/`; shared shell primitives belong in `components/ui/` only when reused across features.
- Domain types, pure transforms, and integrations: `lib/`; keep server credentials/services out of client-importable modules.
- Firebase-backed features: add data access to a domain-oriented module/provider rather than growing the global `UniverseContext`; update the appropriate Firebase rules separately and preserve rule-level enforcement.
- New HTTP endpoints: `app/api/<domain>/<operation>/route.ts`; validate input, bound external requests, return explicit status/errors, and apply server authorization to mutations.
- New visual tokens/global behavior: `app/globals.css`; feature-only styles should stay in CSS modules.

## Refactoring order

1. Extract data/auth/theme from `components/UniverseContext.tsx` into domain providers/hooks and reduce its global mount in `app/layout.tsx`.
2. Break up `app/admin/page.tsx`, `components/AppShell.tsx`, and `components/UniverseOverlays.tsx` into focused sections/controllers without changing route behavior.
3. Move social API diagnostics out of `lib/socialApiState.ts` process memory if status must survive restarts or multiple instances.
4. Consolidate bootstrap-admin policy duplicated between `lib/firebase.ts` and `lib/serverAuth.ts`.
5. Align Next and `eslint-config-next` versions, then validate in a separate dependency-maintenance change.
