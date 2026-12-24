import Link from 'next/link';
import {
  ArrowUpRight,
  BadgeCheck,
  ExternalLink,
  MapPin,
  Music2,
  Sparkles,
} from 'lucide-react';
import {
  ARTIST_ACCOUNTS,
  PROFILE_LEE,
  PROFILE_NATH,
  galleryImage,
} from '@/lib/nathlee';
import {
  GEHLEE_FEATURED_RELEASE,
  REQUESTED_UNIS_RELEASES,
  UNIS_ARTIST,
  UNIS_RELEASES,
} from '@/lib/music/verifiedMusic';
import { ALBUM_ARTWORK_FALLBACK } from '@/lib/music/artwork';
import { MusicArtwork } from './MusicArtwork';
import { SpotifyEntityEmbed } from './SpotifyEntityEmbed';

function ProfileFacts({ facts }: { facts: Array<{ label: string; value: string }> }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {facts.map((fact) => (
        <div
          key={fact.label}
          className="rounded-xl border border-light-outline-variant bg-light-surface/55 p-2.5 dark:border-outline-variant dark:bg-white/[0.02]"
        >
          <dt className="font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
            {fact.label}
          </dt>
          <dd className="mt-0.5 text-[11px] font-semibold leading-snug text-light-on-surface dark:text-on-surface">
            {fact.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DisciplineChips({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span key={item} className="nathlee-chip !px-2.5 !py-1 !text-[9px]">
          {item}
        </span>
      ))}
    </div>
  );
}

export function ArtistSpotlights() {
  const gehleeHero = galleryImage(PROFILE_LEE.heroImageId);
  const nathanHero = galleryImage(PROFILE_NATH.heroImageId);
  const gehleeInstagram = ARTIST_ACCOUNTS.find((account) => account.person === 'lee');
  const nathanInstagram = ARTIST_ACCOUNTS.find((account) => account.person === 'nath');

  return (
    <section
      id="artists"
      className="scroll-mt-28 border-y border-light-outline-variant bg-light-surface/35 dark:border-outline-variant dark:bg-white/[0.012]"
    >
      <div className="nathlee-shell py-12 sm:py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="nathlee-eyebrow">Two worlds · One listening room</span>
            <h2 className="nathlee-section-title mt-3">Artists Behind the Music</h2>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              Gehlee&apos;s K-pop and P-pop catalog beside Nathan&apos;s dance,
              streetwear, and screen energy. Only verified releases are linked.
            </p>
          </div>
          <span className="font-label text-[9px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">
            Official photos · local archive
          </span>
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          {/* ---------------------------------------------------------------- GEHLEE */}
          <article className="nathlee-card overflow-hidden">
            <div className="relative aspect-[5/4] overflow-hidden">
              <MusicArtwork
                src={gehleeHero.src}
                alt={gehleeHero.alt}
                fallbackLabel="Gehlee"
                imgClassName="object-[center_30%] transition-transform duration-700 hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
              <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-md">
                GEHLEE
              </span>
              <div className="absolute inset-x-4 bottom-4 text-white">
                <p className="font-label text-[8px] font-semibold uppercase tracking-[0.16em] text-white/65">
                  {PROFILE_LEE.alias}
                </p>
                <h3 className="mt-1 font-display text-4xl font-extrabold uppercase leading-[0.92] tracking-tight">
                  Gehlee Dangca
                </h3>
                <p className="mt-1.5 inline-flex items-center gap-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.1em] text-white/70">
                  <MapPin className="h-3 w-3" />
                  {PROFILE_LEE.city}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-5 p-5 sm:p-6">
              <div>
                <p className="font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-secondary">
                  K-pop · UNIS · Solo · PBB Collab 3.0
                </p>
                <p className="mt-2 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  {PROFILE_LEE.lead}
                </p>
              </div>

              <ProfileFacts facts={PROFILE_LEE.facts} />
              <DisciplineChips items={PROFILE_LEE.disciplines} />

              <div className="flex flex-wrap gap-2">
                <Link
                  href={PROFILE_LEE.route}
                  className="nathlee-btn-primary h-9 px-4 text-[10px]"
                >
                  <span>Explore Gehlee</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <a
                  href={UNIS_ARTIST.spotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nathlee-btn-secondary h-9 px-4 text-[10px]"
                >
                  <span>UNIS on Spotify</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                {gehleeInstagram && (
                  <a
                    href={gehleeInstagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nathlee-btn-secondary h-9 px-4 text-[10px]"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#20101A] via-[#101010] to-[#13210D] p-5 text-white">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 risograph-dots opacity-30"
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <span className="font-label text-[8px] font-semibold uppercase tracking-[0.16em] text-[#F472B6]">
                      Featured release
                    </span>
                    <p className="mt-2 font-display text-4xl font-extrabold uppercase leading-none tracking-tight">
                      {GEHLEE_FEATURED_RELEASE.title}
                    </p>
                    <p className="font-editorial text-2xl italic text-white/70">
                      {GEHLEE_FEATURED_RELEASE.artist}
                    </p>
                  </div>
                  <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.06]">
                    <span className="font-editorial text-4xl italic text-[#4B6043] dark:text-[#718568]">G</span>
                  </div>
                </div>
                <p className="relative mt-3 max-w-md text-xs leading-relaxed text-white/60">
                  {GEHLEE_FEATURED_RELEASE.note}
                </p>
                <div className="relative mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#FDE68A]/30 bg-[#FDE68A]/10 px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.08em] text-[#FDE68A]">
                    Spotify link not resolved
                  </span>
                  <a
                    href={GEHLEE_FEATURED_RELEASE.spotifySearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-white/75 underline-offset-2 hover:underline"
                  >
                    Search Spotify
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <span className="nathlee-eyebrow">Verified on Spotify</span>
                    <h4 className="mt-2 font-display text-2xl font-bold uppercase leading-none tracking-tight text-light-on-surface dark:text-on-surface">
                      UNIS Releases
                    </h4>
                  </div>
                  <a
                    href={UNIS_ARTIST.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-light-accent-text dark:text-accent"
                  >
                    All
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {UNIS_RELEASES.map((release) => (
                    <a
                      key={release.id}
                      href={release.spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface/55 transition-colors hover:border-[#4B6043]/40 dark:border-outline-variant dark:bg-white/[0.02] dark:hover:border-[#718568]/40"
                    >
                      <div className="aspect-square overflow-hidden">
                        <MusicArtwork
                          src={release.artworkUrl}
                          alt={`${release.title} artwork`}
                          fallbackLabel={release.title}
                          fallbackSrc={ALBUM_ARTWORK_FALLBACK}
                          imgClassName="transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-2">
                        <p className="truncate font-display text-sm font-bold uppercase leading-none text-light-on-surface dark:text-on-surface">
                          {release.title}
                        </p>
                        <p className="mt-1 font-label text-[8px] font-semibold uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-on-surface-variant">
                          {release.releaseDate?.slice(0, 4) || 'UNIS'}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {REQUESTED_UNIS_RELEASES.map((release) =>
                    release.verified && release.track ? (
                      <a
                        key={release.title}
                        href={release.track.spotifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#4B6043]/25 bg-[#4B6043]/8 px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.06em] text-[#344632] dark:border-[#718568]/30 dark:bg-[#4B6043]/15 dark:text-[#718568]"
                      >
                        {release.title}
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ) : (
                      <span
                        key={release.title}
                        title="No Spotify entity could be verified from available public metadata."
                        className="rounded-full border border-light-outline-variant px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.06em] text-light-on-surface-variant dark:border-outline-variant dark:text-on-surface-variant"
                      >
                        {release.title} · unverified
                      </span>
                    )
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                    UNIS · Official artist embed
                  </span>
                  <span className="font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-secondary">
                    Spotify
                  </span>
                </div>
                <SpotifyEntityEmbed
                  src={UNIS_ARTIST.embedUrl}
                  title="UNIS on Spotify"
                  height={352}
                  fallbackUrl={UNIS_ARTIST.spotifyUrl}
                  className="mt-2"
                />
              </div>
            </div>
          </article>

          {/* ---------------------------------------------------------------- NATHAN */}
          <article className="nathlee-card overflow-hidden">
            <div className="relative aspect-[5/4] overflow-hidden">
              <MusicArtwork
                src={nathanHero.src}
                alt={nathanHero.alt}
                fallbackLabel="Nathan"
                imgClassName="object-[center_18%] transition-transform duration-700 hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
              <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-md">
                NATHAN
              </span>
              <div className="absolute inset-x-4 bottom-4 text-white">
                <p className="font-label text-[8px] font-semibold uppercase tracking-[0.16em] text-white/65">
                  {PROFILE_NATH.alias}
                </p>
                <h3 className="mt-1 font-display text-4xl font-extrabold uppercase leading-[0.92] tracking-tight">
                  Nathan Garcia
                </h3>
                <p className="mt-1.5 inline-flex items-center gap-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.1em] text-white/70">
                  <MapPin className="h-3 w-3" />
                  {PROFILE_NATH.city}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-5 p-5 sm:p-6">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface/60 px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant dark:border-outline-variant dark:bg-white/[0.03] dark:text-on-surface-variant">
                  <BadgeCheck className="h-3 w-3 text-secondary" />
                  PBB Collab 3.0 · Housemate
                </span>
                <p className="mt-2.5 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  {PROFILE_NATH.lead}
                </p>
              </div>

              <div className="rounded-2xl border border-light-outline-variant border-l-2 border-l-primary p-4 dark:border-white/[0.07] dark:border-l-accent">
                <p className="font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-secondary">
                  Artist introduction
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  Nathan moves between dance, streetwear modeling, and screen work.
                  Trained at G-Force Dance Center in Cebu, he brings performance
                  instinct to every frame - and a PBB identity built on grit,
                  leadership, and playful charm.
                </p>
              </div>

              <ProfileFacts facts={PROFILE_NATH.facts} />
              <DisciplineChips items={PROFILE_NATH.disciplines} />

              <div className="flex flex-wrap gap-2">
                <Link
                  href={PROFILE_NATH.route}
                  className="nathlee-btn-primary h-9 px-4 text-[10px]"
                >
                  <span>Explore Nathan</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                {nathanInstagram && (
                  <a
                    href={nathanInstagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nathlee-btn-secondary h-9 px-4 text-[10px]"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div className="rounded-2xl border border-light-outline-variant bg-light-surface/55 p-4 dark:border-outline-variant dark:bg-white/[0.02]">
                <div className="flex items-center gap-2">
                  <Music2 className="h-4 w-4 text-[#4B6043] dark:text-[#718568]" />
                  <p className="font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                    Spotify status
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  No verified Spotify artist account or official music release is
                  listed for Nathan. Nathlee does not create one.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { src: '/images/Nathan/nathanstyle.jpg', alt: 'Nathan Garcia in the High Minds streetwear campaign' },
                  { src: '/images/Nathan/nathanhouse.png', alt: 'Nathan Garcia in his official PBB Collab 3.0 portrait' },
                ].map((image) => (
                  <div
                    key={image.src}
                    className="aspect-[4/5] overflow-hidden rounded-xl border border-light-outline-variant dark:border-outline-variant"
                  >
                    <MusicArtwork
                      src={image.src}
                      alt={image.alt}
                      fallbackLabel="Nathan"
                      imgClassName="transition-transform duration-700 hover:scale-105"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant dark:text-on-surface-variant">
                <Sparkles className="h-3 w-3 text-[#F472B6]" />
                Visual archive · Nathlee local images
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
