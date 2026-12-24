'use client';

import React, { useRef } from 'react';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { BRAND_ICON_SRC, BRAND_ICON_DIMENSIONS } from '@/components/BrandMark';
import {
  getWrappedPosterTheme,
  type WrappedDesignMode,
  type WrappedPosterThemeId,
  type WrappedResult,
} from '@/lib/playground/wrapped';
import {
  WrappedPosterCard,
  getWrappedPosterCssVars,
  type WrappedPosterStats,
  type WrappedUserProfile,
} from './WrappedPosterCard';
import { WrappedThemePicker } from './WrappedThemePicker';
import styles from './wrapped.module.css';

interface WrappedEntryCardProps {
  hasSavedResult: boolean;
  designMode: WrappedDesignMode;
  posterTheme: WrappedPosterThemeId;
  result: WrappedResult;
  userProfile: WrappedUserProfile;
  stats?: WrappedPosterStats;
  onPosterThemeChange: (theme: WrappedPosterThemeId) => void;
  onSelectAndOpen: (mode: WrappedDesignMode) => void;
}

/**
 * NathLee Wrapped 2026 landing section.
 *
 * One cohesive container, three columns:
 * - Introduction: logo, title, description, "select a style" divider.
 * - Option 1 (Original Design): live personalised welcome poster, its three
 *   switchable background themes (GEHLEE · NATHAN · NATHLEE) and continue CTA.
 * - Option 2 (AI Reimagined): the editorial poster preview and its CTA.
 *
 * Both previews are the real poster components, not mock-ups, so what you
 * choose here is exactly what the story shows.
 */
export function WrappedEntryCard({
  hasSavedResult,
  designMode,
  posterTheme,
  result,
  userProfile,
  stats,
  onPosterThemeChange,
  onSelectAndOpen,
}: WrappedEntryCardProps) {
  const theme = getWrappedPosterTheme(posterTheme);
  const bannerRef = useRef<HTMLDivElement>(null);

  // Cursor-following hover effects: CSS variables are written straight to the
  // banner so the pointer never causes a React re-render. Touch input is
  // ignored (the CSS effects are also gated behind a fine-pointer media query).
  const handleBannerPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const el = bannerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    el.style.setProperty('--mx', `${(x * 100).toFixed(2)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(2)}%`);
    el.style.setProperty('--px', (x - 0.5).toFixed(3));
    el.style.setProperty('--py', (y - 0.5).toFixed(3));
  };

  const handleBannerPointerLeave = () => {
    const el = bannerRef.current;
    if (!el) return;
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '50%');
    el.style.setProperty('--px', '0');
    el.style.setProperty('--py', '0');
  };

  return (
    <section
      id="nathlee-wrapped-2026"
      className="nathlee-shell scroll-mt-24 pt-12 sm:pt-16"
      aria-label="NathLee Wrapped 2026"
    >
      <div className={styles.wrappedShell}>
        <div className={styles.entryAmbient} aria-hidden="true" />
        <div className={styles.entryGrain} aria-hidden="true" />

        <div className={styles.entryLayout}>
          {/* HERO BANNER — the cover artwork behind a compact introduction */}
          <div
            ref={bannerRef}
            className={styles.wrappedHero}
            onPointerMove={handleBannerPointerMove}
            onPointerLeave={handleBannerPointerLeave}
          >
            <div className={styles.wrappedHeroParallax} aria-hidden="true">
              <div className={styles.wrappedHeroMedia} />
            </div>
            <div className={styles.wrappedHeroSpot} aria-hidden="true" />
            <div className={styles.wrappedHeroShade} aria-hidden="true" />
            <div className={styles.wrappedHeroSheen} aria-hidden="true" />
            <div className={styles.wrappedHeroBorder} aria-hidden="true" />

            <div className={styles.wrappedHeroContent}>
              <Image
                src={BRAND_ICON_SRC}
                alt="NathLee logo"
                width={BRAND_ICON_DIMENSIONS.width}
                height={BRAND_ICON_DIMENSIONS.height}
                sizes="120px"
                className={styles.entryLogo}
              />

              <h2 className={styles.entryTitle}>
                NathLee
                <span className={styles.entryTitleLine}>
                  Wrapped <span className={styles.entryYear}>2026</span>
                </span>
              </h2>

              <p className={styles.entrySub}>
                Discover your personalized NathLee experience for 2026. Choose a
                visual direction below to jump straight into your story.
              </p>

              <div className={styles.entryDivider} aria-hidden="true" />
              <span className={styles.entryKicker}>Select a style to begin</span>
            </div>
          </div>

          <div className={styles.entryOptions}>
          {/* COLUMN — Option 1: Original Design */}
          <article
            className={`${styles.entryOption} ${
              designMode === 'original' ? styles.entryOptionActive : ''
            }`}
            style={getWrappedPosterCssVars(theme)}
          >
            <header className={styles.entryOptionHead}>
              <span className={styles.entryOptionIndex}>
                Option <strong>01</strong>
              </span>
              <span className={styles.entryOptionTag}>
                <span className={styles.entryOptionTagDot} aria-hidden="true" />
                Original
              </span>
            </header>

            {/* Live personal poster: real avatar, results + selected theme */}
            <div className={styles.previewStage}>
              <div className={styles.previewStageGlow} aria-hidden="true" />
              <div className={styles.previewStageRing} aria-hidden="true" />
              <div className={styles.previewPosterWrap}>
                <WrappedPosterCard
                  result={result}
                  designMode="original"
                  userProfile={userProfile}
                  posterTheme={posterTheme}
                  stats={stats}
                />
              </div>
            </div>
            <div className={styles.previewCaption}>
              <span>Live preview · Your 2026</span>
              <strong>{theme.name}</strong>
            </div>

            <div className={styles.entryOptionBody}>
              <h3 className={styles.entryOptionTitle}>Original Design</h3>
              <p className={styles.entryOptionText}>
                My original visual direction, faithfully built from the welcome
                poster composition with the glowing avatar ring, 2×2 info grid,
                and horizon globe.
              </p>

              <div className={styles.themePickerBlock}>
                <div className={styles.themePickerHead}>
                  <span className={styles.themePickerLabel}>Background theme</span>
                  <span className={styles.themePickerCurrent}>{theme.name}</span>
                </div>
                <WrappedThemePicker
                  value={posterTheme}
                  onChange={onPosterThemeChange}
                  size="sm"
                  className={styles.themePickerSpaced}
                />
                <p className={styles.themeTagline}>{theme.tagline}</p>
              </div>

              <button
                type="button"
                onClick={() => onSelectAndOpen('original')}
                className={`${styles.wrappedBtnPrimary} mt-4 h-11 w-full px-5 text-[11px]`}
              >
                <span>
                  {hasSavedResult && designMode === 'original'
                    ? 'Continue Original'
                    : 'Choose Original Design'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* RIGHT COLUMN — Option 2: AI Reimagined */}
          <article
            className={`${styles.entryOption} ${styles.entryOptionEditorial} ${
              designMode === 'reimagined' ? styles.entryOptionActiveEditorial : ''
            }`}
          >
            <header className={styles.entryOptionHead}>
              <span className={styles.entryOptionIndex}>
                Option <strong>02</strong>
              </span>
              <span className={`${styles.entryOptionTag} ${styles.entryOptionTagMint}`}>
                <span className={styles.entryOptionTagDot} aria-hidden="true" />
                Reimagined
              </span>
            </header>

            <div className={`${styles.previewStage} ${styles.previewStageEditorial}`}>
              <div className={styles.previewStageGlowEditorial} aria-hidden="true" />
              <div className={styles.previewStageRing} aria-hidden="true" />
              <div className={styles.previewPosterWrap}>
                <WrappedPosterCard
                  result={result}
                  designMode="reimagined"
                  userProfile={userProfile}
                />
              </div>
            </div>
            <div className={styles.previewCaption}>
              <span>Editorial cut · Story layout</span>
              <strong className={styles.previewCaptionMint}>Reimagined</strong>
            </div>

            <div className={styles.entryOptionBody}>
              <h3 className={styles.entryOptionTitle}>AI Reimagined</h3>
              <p className={styles.entryOptionText}>
                A creative alternative layout with editorial typography,
                asymmetric storytelling, and refined transitions—using the same
                NathLee identity and artwork.
              </p>

              <button
                type="button"
                onClick={() => onSelectAndOpen('reimagined')}
                className={`${styles.wrappedBtnPrimary} mt-auto h-11 w-full px-5 text-[11px]`}
              >
                <span>
                  {hasSavedResult && designMode === 'reimagined'
                    ? 'Continue Reimagined'
                    : 'Choose AI Reimagined'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </article>
          </div>
        </div>
      </div>
    </section>
  );
}
