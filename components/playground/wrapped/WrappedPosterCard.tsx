'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { BRAND_ICON_SRC, BRAND_ICON_DIMENSIONS } from '@/components/BrandMark';
import {
  WRAPPED_POSTER_THEME_LIST,
  getWrappedPosterTheme,
  type WrappedDesignMode,
  type WrappedPosterTheme,
  type WrappedPosterThemeId,
  type WrappedResult,
} from '@/lib/playground/wrapped';
import {
  POSTER_LAYOUT,
  buildPosterMetaLine,
  estimatePosterTitleCqw,
  estimatePosterValueCqw,
  fitFontCqw,
  getPosterFonts,
} from './posterKit';
import { WrappedGlobe } from './WrappedGlobe';
import styles from './wrapped.module.css';

export interface WrappedUserProfile {
  displayName: string;
  username: string;
  avatarUrl: string | null;
  role?: string;
  isAuthenticated: boolean;
}

/** Real, existing Playground activity shown on the poster meta line. */
export interface WrappedPosterStats {
  totalGames?: number;
  highestScore?: number;
}

interface WrappedPosterCardProps {
  result: WrappedResult;
  siteLabel?: string;
  designMode: WrappedDesignMode;
  userProfile: WrappedUserProfile;
  posterTheme?: WrappedPosterThemeId;
  stats?: WrappedPosterStats;
  /** `large` is used for the hero poster slots inside the story. */
  size?: 'default' | 'large';
}

const POSTER_TITLE = 'NATHLEE WRAPPED';
const SCALE_SEPARATOR = '\u241F';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase() ||
    'NL'
  );
}

/** CSS custom properties that theme ONE poster layout across all backgrounds. */
export function getWrappedPosterCssVars(theme: WrappedPosterTheme): React.CSSProperties {
  return {
    '--wp-accent': theme.accent,
    '--wp-accent-bright': theme.accentBright,
    '--wp-accent-2': theme.accentSecondary,
    '--wp-greeting': theme.greeting,
    '--wp-meta': theme.meta,
    '--wp-glow': theme.glow,
    '--wp-glow-soft': theme.glowSoft,
    '--wp-scrim': theme.scrim,
    '--wp-ring': `linear-gradient(135deg, ${theme.ring[0]} 0%, ${theme.ring[1]} 38%, ${theme.ring[2]} 72%, ${theme.ring[3]} 100%)`,
    '--wp-aura': `linear-gradient(135deg, ${theme.aura[0]} 0%, ${theme.aura[1]} 100%)`,
  } as React.CSSProperties;
}

/**
 * Fits the display-font title and 2×2 values to their slots by measuring the
 * real browser font (next/font family or its metric fallback). Starts from a
 * safe estimate so SSR markup never overflows, then refines after mount and
 * whenever the web fonts finish loading.
 */
function usePosterTypeScale(
  title: string,
  values: readonly string[]
): { title: number; values: number[] } {
  const signature = `${title}${SCALE_SEPARATOR}${values.join(SCALE_SEPARATOR)}`;
  const [measured, setMeasured] = useState<{
    signature: string;
    title: number;
    values: number[];
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const parts = signature.split(SCALE_SEPARATOR);
    const nextTitle = parts[0] ?? title;
    const nextValues = parts.slice(1);

    const compute = () => {
      if (cancelled) return;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const { display } = getPosterFonts();
      ctx.font = `800 100px ${display}`;
      const measure = (text: string) => ctx.measureText(text).width / 100;

      const next = {
        signature,
        title: fitFontCqw(
          measure(nextTitle),
          POSTER_LAYOUT.title.targetWidth,
          POSTER_LAYOUT.title.maxFont,
          POSTER_LAYOUT.title.minFont
        ),
        values: nextValues.map((value) =>
          fitFontCqw(
            measure(value),
            POSTER_LAYOUT.grid.valueTargetWidth,
            POSTER_LAYOUT.grid.maxValueFont,
            POSTER_LAYOUT.grid.minValueFont
          )
        ),
      };
      if (!cancelled) setMeasured(next);
    };

    compute();
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (fonts) {
      fonts.ready.then(compute).catch(() => {});
      fonts.addEventListener?.('loadingdone', compute);
    }
    return () => {
      cancelled = true;
      fonts?.removeEventListener?.('loadingdone', compute);
    };
  }, [signature, title]);

  if (measured && measured.signature === signature) {
    return { title: measured.title, values: measured.values };
  }
  return {
    title: estimatePosterTitleCqw(title),
    values: values.map(estimatePosterValueCqw),
  };
}

function PosterAvatar({
  url,
  name,
  initials,
}: {
  url: string | null;
  name: string;
  initials: string;
}) {
  // Track which URL failed rather than a boolean, so a new avatar URL retries
  // automatically without a state-syncing effect.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = url !== null && failedUrl === url;

  if (!url || failed) {
    return (
      <span className={styles.posterAvatarInitials} aria-hidden="true">
        {initials}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={`${name} profile picture`}
      className={styles.posterAvatarImg}
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(url)}
    />
  );
}

/**
 * Real-component 9:16 NathLee Wrapped 2026 Poster.
 * - Original Design faithfully reconstructs welcome.png with the user's real
 *   profile, the 2×2 info grid, glowing avatar ring and horizon globe. The
 *   selected theme swaps only the background artwork + coordinated accents.
 * - AI Reimagined (Option 2) is unchanged: editorial layout on the same brand.
 *
 * The user is always the main character — never a mascot.
 */
export function WrappedPosterCard({
  result,
  designMode,
  userProfile,
  posterTheme,
  stats,
  size = 'default',
}: WrappedPosterCardProps) {
  const { era, energy, personality, fandomEnergy } = result;
  const initials = getInitials(userProfile.displayName);
  const handle = userProfile.username.replace(/^@/, '');
  const greetingName = (
    userProfile.isAuthenticated ? userProfile.displayName : handle || userProfile.displayName
  ).toUpperCase();

  const gridCells = useMemo(
    () => [
      {
        label: 'Edition',
        value: era.title.replace(/^The\s+/i, '').replace(/\s+Era$/i, '').toUpperCase(),
      },
      { label: 'Vibe', value: energy.label.toUpperCase() },
      { label: 'Year', value: '2026' },
      {
        label: 'Status',
        value: personality.title.replace(/^The\s+/i, '').toUpperCase(),
      },
    ],
    [energy.label, era.title, personality.title]
  );
  const gridValues = useMemo(() => gridCells.map((cell) => cell.value), [gridCells]);
  const typeScale = usePosterTypeScale(POSTER_TITLE, gridValues);

  if (designMode === 'original') {
    const theme = getWrappedPosterTheme(posterTheme);
    const metaLine = buildPosterMetaLine(handle, fandomEnergy.score, stats);

    return (
      <div
        className={`${styles.posterCard} ${styles.posterOriginal} ${
          size === 'large' ? styles.posterCardLarge : ''
        }`}
        style={getWrappedPosterCssVars(theme)}
        data-poster-theme={theme.id}
        aria-label={`NathLee Wrapped 2026 Original poster for ${userProfile.displayName} with the ${theme.name} background`}
      >
        {/* Actual theme artwork — stacked layers crossfade when the theme changes */}
        <div className={styles.posterBgStack} aria-hidden="true">
          {WRAPPED_POSTER_THEME_LIST.map((item) => (
            <Image
              key={item.id}
              src={item.background}
              alt=""
              fill
              sizes="(max-width: 640px) 92vw, 420px"
              quality={90}
              className={`${styles.posterBgImg} ${
                item.id === theme.id ? styles.posterBgImgActive : ''
              }`}
            />
          ))}
        </div>
        <div className={styles.posterScrim} aria-hidden="true" />

        <div className={styles.posterContent}>
          {/* NathLee mark centered at the top, as in welcome.png */}
          <div className={styles.posterLogoWrap}>
            <Image
              src={BRAND_ICON_SRC}
              alt="NathLee logo"
              width={BRAND_ICON_DIMENSIONS.width}
              height={BRAND_ICON_DIMENSIONS.height}
              sizes="140px"
              className={styles.posterLogo}
            />
          </div>

          {/* Glowing circular user avatar (real profile picture) */}
          <div className={styles.posterAvatar}>
            <div className={styles.posterAvatarRing}>
              <div className={styles.posterAvatarInner}>
                <PosterAvatar
                  url={userProfile.avatarUrl}
                  name={userProfile.displayName}
                  initials={initials}
                />
              </div>
            </div>
          </div>

          <div className={styles.posterGreeting}>HEY, {greetingName}</div>
          <h3 className={styles.posterTitle} style={{ fontSize: `${typeScale.title}cqw` }}>
            {POSTER_TITLE}
          </h3>
          <div className={styles.posterYear}>2026</div>
          <p className={styles.posterMeta}>{metaLine}</p>

          {/* 2×2 information grid: Edition, Vibe, Year, Status */}
          <dl className={styles.posterGrid}>
            {gridCells.map((cell, index) => (
              <div key={cell.label} className={styles.posterCell}>
                <dt className={styles.posterCellLabel}>{cell.label}</dt>
                <dd
                  className={styles.posterCellValue}
                  style={{ fontSize: `${typeScale.values[index] ?? POSTER_LAYOUT.grid.maxValueFont}cqw` }}
                >
                  {cell.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Horizon globe + NATHLEE UNIVERSE */}
          <WrappedGlobe
            className={styles.posterGlobe}
            label="NATHLEE UNIVERSE"
            accentLeft={theme.globeRim[0]}
            accentMid={theme.globeRim[1]}
            accentRight={theme.globeRim[2]}
            glowLeft={theme.globeGlow[0]}
            glowRight={theme.globeGlow[1]}
            landFill={theme.landFill}
          />
        </div>
      </div>
    );
  }

  // AI REIMAGINED (Option 2) — unchanged editorial layout
  return (
    <div
      className={`${styles.posterCard} ${styles.sharedBackdrop}`}
      aria-label={`NathLee Wrapped 2026 Reimagined poster for ${userProfile.displayName}`}
    >
      <div className={styles.sharedGrain} aria-hidden="true" />

      {/* Editorial top bar with centered logo + metadata */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-5">
        <Image
          src={BRAND_ICON_SRC}
          alt="NathLee logo"
          width={BRAND_ICON_DIMENSIONS.width}
          height={BRAND_ICON_DIMENSIONS.height}
          sizes="96px"
          className="h-8 w-auto object-contain"
        />
        <span className="font-label text-[8px] font-bold uppercase tracking-[0.2em] text-[#A3E635]">
          Wrapped · 2026
        </span>
      </div>

      {/* Main editorial storytelling */}
      <div className="relative z-10 flex flex-1 flex-col justify-center px-5 py-3 text-left">
        <div className="flex items-center gap-3.5">
          <div className={`${styles.avatarHaloRing} h-20 w-20 shrink-0`}>
            <div className={styles.avatarHaloInner}>
              {userProfile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={userProfile.avatarUrl}
                  alt={userProfile.displayName}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#0c1110] font-display text-2xl font-extrabold text-white">
                  {initials}
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <span className="block font-label text-[8px] font-bold uppercase tracking-[0.18em] text-[#A5F3C4]">
              HEY, {greetingName}
            </span>
            <h3 className="mt-0.5 truncate font-display text-2xl font-extrabold uppercase leading-none text-white">
              {userProfile.displayName}
            </h3>
            <span className="mt-1 block truncate font-label text-[8px] text-white/65">
              @{handle}
            </span>
          </div>
        </div>

        <div className="mt-5 border-t border-white/15 pt-4">
          <span className="block font-label text-[7.5px] font-bold uppercase tracking-[0.2em] text-[#A3E635]">
            2026 Fan Identity
          </span>
          <p className="mt-1 font-display text-[2.15rem] font-extrabold uppercase leading-[0.88] tracking-tight text-white">
            {personality.title}
          </p>
          <p className="mt-1.5 font-editorial text-base italic leading-snug text-[#A5F3C4]">
            &ldquo;{personality.tagline}&rdquo;
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-white/15 pt-3.5">
          <div>
            <span className="block font-label text-[6.5px] uppercase tracking-[0.16em] text-white/60">
              Edition
            </span>
            <span className="block truncate font-display text-sm font-extrabold uppercase text-[#A3E635]">
              {era.title.replace(/^The\s+/i, '').replace(/\s+Era$/i, '')}
            </span>
          </div>
          <div>
            <span className="block font-label text-[6.5px] uppercase tracking-[0.16em] text-white/60">
              Vibe
            </span>
            <span className="block truncate font-display text-sm font-extrabold uppercase text-[#A5F3C4]">
              {energy.label}
            </span>
          </div>
          <div>
            <span className="block font-label text-[6.5px] uppercase tracking-[0.16em] text-white/60">
              Year
            </span>
            <span className="block font-display text-sm font-extrabold uppercase text-white">
              2026
            </span>
          </div>
          <div>
            <span className="block font-label text-[6.5px] uppercase tracking-[0.16em] text-white/60">
              Energy
            </span>
            <span className="block font-display text-sm font-extrabold uppercase text-[#A3E635]">
              {fandomEnergy.score}%
            </span>
          </div>
        </div>

        <div className="mt-3.5 border-t border-white/15 pt-3">
          <span className="block font-label text-[6.5px] uppercase tracking-[0.16em] text-white/55">
            2026 Highlight
          </span>
          <span className="mt-0.5 block truncate font-display text-sm font-bold uppercase text-white">
            {result.momentLabel}
          </span>
        </div>
      </div>

      {/* Glowing globe + NATHLEE UNIVERSE branding */}
      <WrappedGlobe className="relative z-10" label="NATHLEE UNIVERSE" />
    </div>
  );
}
