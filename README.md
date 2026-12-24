# NathLee Creative Universe

A curated editorial creative platform celebrating the writers, editors, designers, and artists behind the fandom — built with Next.js App Router, Tailwind CSS v4, Motion, and Firebase.

## Local Development

**Prerequisites:** Node.js 20+

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env.local` (see `.env.example` for optional official social media API credentials).
3. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Social embeds

External posts on Discover use the official platform embeds only:

- **X** — `twttr.widgets.createTweet(postId, target, { theme: 'dark', dnt: true })` via `platform.twitter.com/widgets.js` (loaded once). X renders the post and owns its height; no height estimation. `publish.twitter.com/oembed` supplies the caption/author used only by the compact fallback.
- **TikTok** — `https://www.tiktok.com/player/v1/{postId}` for both `/video/` and `/photo/` posts. The player posts `onPlayerReady` / `onPlayerError` events that the UI verifies by origin and iframe source. tiktok.com/oembed rejects `/photo/` URLs with HTTP 400, but that is an oEmbed limitation — the player itself renders photo carousels.
- **Instagram** — official `blockquote.instagram-media` + `https://www.instagram.com/embed.js`, then `instgrm.Embeds.process()`. Rendering needs no token; oEmbed metadata (`graph.facebook.com/v27.0/instagram_oembed`) requires a server-side Meta app token (`INSTAGRAM_OEMBED_ACCESS_TOKEN`, or `INSTAGRAM_ACCESS_TOKEN` as a fallback) and does not return `author_name` or `thumbnail_url`.

Each embed auto-loads when it approaches the viewport (no "Load post" button). Cards do not set a height on X or Instagram; the platform sizes its own frame. Metadata is resolved server-side in `/api/social/oembed` and never gates the embed. A terminal state (unavailable, unsupported, restricted, timeout, error) renders a compact card with the platform icon, known creator, caption when available, the reason, and one "Open original" link.

Known platform limitations that cannot be solved with supported integrations:

- Cross-origin iframe contents cannot be inspected. X's "Watch on X" media screen, TikTok's playback restrictions, and Instagram's sign-in wall are controlled by those platforms and cannot be detected or removed from the parent page.
- An iframe load event is not proof that media rendered. X is marked loaded only when its widget produces a sized frame, TikTok only on `onPlayerReady`, Instagram only when `embed.js` produces a frame.
- Instagram oEmbed is unavailable without a Meta app token; the official embed is still attempted and the compact fallback with the original link is always shown.
- No scraping, media downloaders, proxies, or authentication bypass are used.

## Spotify

The Music Lounge (`/music`) combines the official Nathlee playlist with verified artist and collection metadata. It does not require Spotify Premium.

- Playback uses Spotify's official iframe for playlist `1tf9VGJUFOLlDHz8iVxEFf` (`lib/spotifyPlaylist.ts`). Audio, artwork, and playback controls stay on Spotify.
- Playlist metadata and discovery first try the server-side Spotify Web API (`lib/music/playlistMetadata.ts`, `/api/music/discovery`). When the Spotify app is not authorized for Web API access, the page falls back to Spotify's official embed metadata and a verified local catalog. A 15-minute circuit breaker prevents repeated token or API requests.
- Verified UNIS releases (`SUPERWOMAN`, `Curious`, `SWICY`, `Milky Way`) and their artwork come from Spotify embed metadata. Gehlee's solo single `CLOSER` is documented editorially but its Spotify entity is unresolved; `Poppin'` and `DDANG!` are likewise marked unverified. No Spotify artist or release is invented for Nathan.
- Artist portraits and gallery images are the existing local Nathlee archive files in `public/images/Gehlee`, `public/images/Nathan`, and `public/images/NathLee`.
- `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and `SPOTIFY_REDIRECT_URI` stay server-side. They are documented in `.env.example` and are never exposed through `NEXT_PUBLIC_` variables.
- The server-only OAuth and Web API routes under `/api/spotify/*` remain available for future development.

## Site policies

Visitor-facing policies are ordinary App Router pages and use the same design system as the rest of the site:

- `/guidelines` — Community Guidelines, including attribution standards and copyright/takedown instructions
- `/terms` — Terms of Use
- `/privacy` — Privacy Policy (data collected, third-party services, rights, retention)
- `/cookies` — Cookie & Local Storage Policy

Keep them in sync with the implementation whenever data collection, storage, or third-party integrations change. `NEXT_PUBLIC_SITE_URL` (optional, see `.env.example`) sets the canonical origin used by `metadataBase`, `robots.txt`, and `sitemap.xml`.

## Scripts

- `npm run dev` — Start Next.js development server on `http://localhost:3000`
- `npm run build` — Build production bundle
- `npm run start` — Start production server on port `3000`
- `npm run lint` — Run ESLint checks
- `npm run clean` — Clear `.next` build artifacts

## Project Structure

- `app/` — Next.js App Router pages and API routes (`/api/social/*`), plus policy pages under `/terms`, `/privacy`, `/cookies`, and `/guidelines`
- `components/` — Shared layout shell, overlays/modals, motion primitives, and home view
- `lib/` — Firebase config, Firestore helpers, social platform metadata, and server auth
- `public/images/` — Static editorial imagery
