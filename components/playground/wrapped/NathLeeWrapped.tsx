'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Instagram,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { BRAND_ICON_SRC, BRAND_ICON_DIMENSIONS } from '@/components/BrandMark';
import { useUniverse } from '@/components/UniverseContext';
import {
  DEFAULT_WRAPPED_SELECTIONS,
  FAN_ERAS,
  FAVORITE_ENERGIES,
  MOMENT_CATEGORIES,
  VIBE_BOOST_LABELS,
  WRAPPED_TOTAL_SLIDES,
  buildWrappedResult,
  clearWrappedSelections,
  getWrappedPosterTheme,
  saveWrappedSelections,
  type WrappedDesignMode,
  type WrappedSelections,
} from '@/lib/playground/wrapped';
import {
  canShareFiles,
  downloadBlob,
  renderStoryCardBlob,
  shareStoryImage,
} from './exportStoryCard';
import { WrappedGlobe } from './WrappedGlobe';
import {
  WrappedPosterCard,
  getWrappedPosterCssVars,
  type WrappedPosterStats,
} from './WrappedPosterCard';
import { WrappedThemePicker } from './WrappedThemePicker';
import { useWrappedUserProfile } from './useWrappedUserProfile';
import styles from './wrapped.module.css';

interface NathLeeWrappedProps {
  open: boolean;
  onClose: () => void;
  selections: WrappedSelections;
  onSelectionsChange: (next: WrappedSelections) => void;
  stats?: WrappedPosterStats;
}

const SLIDE_LABELS = [
  'Welcome',
  'Fan Era',
  'Vibe',
  'Personality',
  'Moment',
  'Energy',
  'Aesthetic',
  'Recap',
  'Poster',
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase() ||
    'NL'
  );
}

export function NathLeeWrapped({
  open,
  onClose,
  selections,
  onSelectionsChange,
  stats,
}: NathLeeWrappedProps) {
  const { signIn } = useUniverse();
  const [slide, setSlide] = useState(0);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [guestName, setGuestName] = useState('');
  const touchStartXRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const userProfile = useWrappedUserProfile(guestName);
  const result = useMemo(() => buildWrappedResult(selections), [selections]);
  const posterTheme = getWrappedPosterTheme(selections.posterTheme);
  const siteLabel = useMemo(() => {
    if (typeof window === 'undefined') return 'nathlee.universe';
    return window.location.host || 'nathlee.universe';
  }, []);

  const canNativeShare = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return canShareFiles();
  }, []);

  const isReimagined = selections.designMode === 'reimagined';
  const greetingName = (
    userProfile.isAuthenticated
      ? userProfile.displayName
      : userProfile.username.replace(/^@/, '')
  ).toUpperCase();
  const initials = getInitials(userProfile.displayName);

  const updateSelections = useCallback(
    (patch: Partial<WrappedSelections>) => {
      const next = { ...selections, ...patch };
      onSelectionsChange(next);
      saveWrappedSelections(next);
      setExportStatus(null);
    },
    [onSelectionsChange, selections]
  );

  const goToSlide = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(WRAPPED_TOTAL_SLIDES - 1, index));
    setSlide(clamped);
    setExportStatus(null);
    stageRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const nextSlide = useCallback(() => {
    setSlide((current) => Math.min(WRAPPED_TOTAL_SLIDES - 1, current + 1));
    setExportStatus(null);
    stageRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const prevSlide = useCallback(() => {
    setSlide((current) => Math.max(0, current - 1));
    setExportStatus(null);
    stageRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleRestart = useCallback(() => {
    setSlide(0);
    setExportStatus(null);
  }, []);

  const handleResetAll = useCallback(() => {
    clearWrappedSelections();
    onSelectionsChange({
      ...DEFAULT_WRAPPED_SELECTIONS,
      designMode: selections.designMode,
    });
    setSlide(0);
    setExportStatus('Saved picks cleared.');
  }, [onSelectionsChange, selections.designMode]);

  const handleDownload = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    setExportStatus('Rendering 1080 × 1920 story poster…');
    try {
      const blob = await renderStoryCardBlob(
        result,
        siteLabel,
        selections.designMode,
        userProfile,
        { posterTheme: selections.posterTheme, stats }
      );
      downloadBlob(
        blob,
        `nathlee-wrapped-2026-${selections.designMode}${
          selections.designMode === 'original' ? `-${posterTheme.id}` : ''
        }-${result.personality.id}.png`
      );
      setExportStatus('Downloaded 1080 × 1920 PNG.');
    } catch {
      setExportStatus('Could not export image. Please try again.');
    } finally {
      setExporting(false);
    }
  }, [
    exporting,
    posterTheme.id,
    result,
    selections.designMode,
    selections.posterTheme,
    siteLabel,
    stats,
    userProfile,
  ]);

  const handleShare = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    setExportStatus('Preparing your 1080 × 1920 story image…');
    try {
      const blob = await renderStoryCardBlob(
        result,
        siteLabel,
        selections.designMode,
        userProfile,
        { posterTheme: selections.posterTheme, stats }
      );
      const outcome = await shareStoryImage(
        blob,
        result,
        siteLabel,
        selections.designMode
      );
      if (outcome === 'shared') {
        setExportStatus('Opened your device share sheet.');
      } else if (outcome === 'downloaded') {
        setExportStatus('Image downloaded (1080 × 1920 PNG). Ready to share.');
      } else {
        setExportStatus(null);
      }
    } catch {
      setExportStatus('Sharing unavailable—try Download PNG instead.');
    } finally {
      setExporting(false);
    }
  }, [
    exporting,
    result,
    selections.designMode,
    selections.posterTheme,
    siteLabel,
    stats,
    userProfile,
  ]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (event.key === 'Escape') {
        onClose();
      } else if (!isTyping && event.key === 'ArrowRight') {
        event.preventDefault();
        nextSlide();
      } else if (!isTyping && event.key === 'ArrowLeft') {
        event.preventDefault();
        prevSlide();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [nextSlide, onClose, open, prevSlide]);

  if (!open) return null;

  const canProceed =
    slide === 1
      ? selections.era !== null
      : slide === 2
        ? selections.energy !== null
        : true;

  const handleTouchStart = (event: React.TouchEvent) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX === null) return;
    const endX = event.changedTouches[0]?.clientX ?? startX;
    const delta = startX - endX;
    if (Math.abs(delta) < 60) return;
    if (delta > 0 && canProceed && slide < WRAPPED_TOTAL_SLIDES - 1) {
      nextSlide();
    } else if (delta < 0 && slide > 0) {
      prevSlide();
    }
  };

  const handleSwitchDesign = (mode: WrappedDesignMode) => {
    updateSelections({ designMode: mode });
  };

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="NathLee Wrapped 2026 interactive story"
    >
      {/* Grainy lime → teal → near-black backdrop; original mode cross-fades
          to the selected poster theme's tint (GEHLEE / NATHAN / NATHLEE). */}
      <div className={styles.backdrop} aria-hidden="true">
        <div className={`${styles.backdropLayer} ${styles.sharedBackdrop}`} />
        {!isReimagined && (
          <>
            <div
              className={`${styles.backdropLayer} ${styles.backdropGehlee}`}
              style={{ opacity: posterTheme.id === 'gehlee' ? 1 : 0 }}
            />
            <div
              className={`${styles.backdropLayer} ${styles.backdropNathlee}`}
              style={{ opacity: posterTheme.id === 'nathlee' ? 1 : 0 }}
            />
          </>
        )}
        <div className={styles.sharedGrain} />
      </div>

      {/* Top progress bar & controls */}
      <header className={styles.topBar}>
        <div className={styles.progressRow} aria-label="Story progress">
          {SLIDE_LABELS.map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => goToSlide(index)}
              disabled={index > slide && !canProceed}
              aria-label={`Go to slide ${index + 1}: ${label}`}
              aria-current={index === slide ? 'step' : undefined}
              className={styles.progressSeg}
            >
              <span
                className={`${styles.progressFill} ${
                  index <= slide ? styles.progressFillDone : ''
                }`}
                style={{
                  background:
                    index <= slide
                      ? isReimagined
                        ? 'linear-gradient(90deg, #A3E635, #A5F3C4)'
                        : `linear-gradient(90deg, ${posterTheme.accent}, ${posterTheme.accentSecondary})`
                      : 'transparent',
                }}
              />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Image
              src={BRAND_ICON_SRC}
              alt="NathLee"
              width={BRAND_ICON_DIMENSIONS.width}
              height={BRAND_ICON_DIMENSIONS.height}
              sizes="56px"
              className="h-6 w-auto object-contain"
            />
            <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-white/90">
              NathLee Wrapped 2026
            </span>
            <span className="hidden font-label text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55 sm:inline">
              · {String(slide + 1).padStart(2, '0')} / {String(WRAPPED_TOTAL_SLIDES).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex rounded-full border border-white/15 bg-black/45 p-0.5"
              role="group"
              aria-label="Wrapped design edition"
            >
              {(['original', 'reimagined'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleSwitchDesign(mode)}
                  aria-pressed={selections.designMode === mode}
                  className={`rounded-full px-2.5 py-1 font-label text-[8.5px] font-bold uppercase tracking-[0.12em] transition-colors ${
                    selections.designMode === mode
                      ? 'bg-[#A3E635] text-black'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  {mode === 'original' ? 'Original' : 'Reimagined'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close NathLee Wrapped 2026"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/35 text-white/85 transition-colors hover:border-white/35 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Story Stage */}
      <div
        ref={stageRef}
        className={styles.stage}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          key={`${slide}-${selections.designMode}`}
          className={`${styles.slideInner} ${
            isReimagined ? styles.slideInnerReimagined : ''
          }`}
        >
          {/* ============ SLIDE 01: WELCOME — live themed Original poster ============ */}
          {slide === 0 && !isReimagined && (
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="flex justify-center lg:col-span-5">
                <div className="w-full max-w-[280px] sm:max-w-[315px]">
                  <WrappedPosterCard
                    result={result}
                    siteLabel={siteLabel}
                    designMode="original"
                    userProfile={userProfile}
                    posterTheme={selections.posterTheme}
                    stats={stats}
                    size="large"
                  />
                </div>
              </div>

              <div className="lg:col-span-7">
                <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-[#A5F3C4]">
                  Chapter 00 · Welcome
                </span>
                <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-[0.9] tracking-tight sm:text-6xl">
                  Hey,{' '}
                  <span className="font-editorial font-semibold italic lowercase text-[#A3E635]">
                    {greetingName.toLowerCase()}
                  </span>
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75 sm:text-base">
                  Your 2026 Wrapped is ready. This is your original welcome
                  poster, built with your real profile — pick a background and
                  watch it change live before you unwrap the rest of your year.
                </p>

                <div
                  className="mt-5 max-w-sm rounded-2xl border border-white/12 bg-black/35 p-4"
                  style={getWrappedPosterCssVars(posterTheme)}
                >
                  <div className={styles.themePickerHead}>
                    <span className={styles.themePickerLabel}>Poster background</span>
                    <span className={styles.themePickerCurrent}>{posterTheme.name}</span>
                  </div>
                  <WrappedThemePicker
                    value={selections.posterTheme}
                    onChange={(themeId) => updateSelections({ posterTheme: themeId })}
                    size="sm"
                    className="mt-2.5"
                  />
                  <p className={styles.themeTagline}>{posterTheme.tagline}</p>
                </div>

                {!userProfile.isAuthenticated && (
                  <div className="mt-5 w-full max-w-sm space-y-2">
                    <button
                      type="button"
                      onClick={() => void signIn()}
                      className="inline-flex h-9 w-full items-center justify-center rounded-full border border-white/20 bg-black/40 px-4 font-label text-[9.5px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:border-[#A3E635]"
                    >
                      Sign in for your real avatar
                    </button>
                    <input
                      type="text"
                      maxLength={32}
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Or enter a display name"
                      aria-label="Display name for Wrapped preview"
                      className="w-full rounded-full border border-white/15 bg-black/45 px-4 py-2 text-center text-xs text-white placeholder:text-white/45 focus:border-[#A3E635] focus:outline-none"
                    />
                    <p className="text-[10px] leading-relaxed text-white/45">
                      Sign in and your real Google photo and name appear on the
                      poster right away.
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={nextSlide}
                  className={`${styles.wrappedBtnPrimary} mt-6 h-12 px-8 text-xs`}
                >
                  Start Wrapped
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {slide === 0 && isReimagined && (
            <div className="grid items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-7">
                <span className="font-label text-[10px] font-bold uppercase tracking-[0.22em] text-[#A5F3C4]">
                  AI Reimagined · Personal Edition
                </span>
                <h2 className="mt-3 font-display text-6xl font-extrabold uppercase leading-[0.84] tracking-tight text-white sm:text-8xl">
                  NathLee
                  <span className="block font-editorial font-semibold italic normal-case text-[#A3E635]">
                    Wrapped 2026
                  </span>
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75 sm:text-base">
                  HEY, {greetingName} — step into your personalized story for
                  2026, designed with your real profile and picks.
                </p>

                {!userProfile.isAuthenticated && (
                  <div className="mt-5 flex max-w-sm flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => void signIn()}
                      className="inline-flex h-10 items-center justify-center rounded-full border border-white/20 bg-black/40 px-4 font-label text-[10px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:border-[#A3E635]"
                    >
                      Sign in for your real avatar
                    </button>
                    <input
                      type="text"
                      maxLength={32}
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Or enter a display name"
                      aria-label="Display name for Wrapped preview"
                      className="w-full rounded-full border border-white/15 bg-black/45 px-4 py-2 text-xs text-white placeholder:text-white/45 focus:border-[#A3E635] focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={nextSlide}
                  className={`${styles.wrappedBtnPrimary} mt-6 h-12 px-8 text-xs`}
                >
                  Start Wrapped
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-col items-center md:col-span-5">
                <div className={`${styles.avatarHaloRing} h-44 w-44 sm:h-52 sm:w-52`}>
                  <div className={styles.avatarHaloInner}>
                    {userProfile.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={userProfile.avatarUrl}
                        alt={userProfile.displayName}
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#0c1110] font-display text-6xl font-extrabold text-white">
                        {initials}
                      </div>
                    )}
                  </div>
                </div>
                <WrappedGlobe className="mt-6" label="NATHLEE UNIVERSE" />
              </div>
            </div>
          )}

          {/* ============ SLIDE 02: FAN ERA ============ */}
          {slide === 1 && (
            <div>
              <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-[#A3E635]">
                Chapter 01 · Your Fan Era
              </span>
              <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-[0.9] tracking-tight sm:text-6xl">
                What kind of{' '}
                <span className="font-editorial font-semibold italic lowercase text-[#A5F3C4]">
                  NathLee year
                </span>{' '}
                was it?
              </h2>
              <p className="mt-2 max-w-xl text-sm text-white/70">
                Pick the chapter that best describes your 2026 in the universe.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {FAN_ERAS.map((era) => {
                  const active = selections.era === era.id;
                  return (
                    <button
                      key={era.id}
                      type="button"
                      onClick={() => updateSelections({ era: era.id })}
                      aria-pressed={active}
                      className={`${styles.optionCard} ${active ? styles.optionCardActive : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-[9px] font-bold uppercase tracking-[0.18em] text-[#A3E635]">
                          {era.tag}
                        </span>
                        {active && (
                          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#A3E635] text-black">
                            <Check className="h-3 w-3" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <span className="mt-2 font-display text-2xl font-extrabold uppercase leading-none text-white">
                        {era.title}
                      </span>
                      <span className="mt-2 text-xs leading-relaxed text-white/70">
                        {era.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============ SLIDE 03: FAVORITE ENERGY ============ */}
          {slide === 2 && (
            <div>
              <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-[#A5F3C4]">
                Chapter 02 · Your Vibe
              </span>
              <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-[0.9] tracking-tight sm:text-6xl">
                Who owned your <span className="text-[#A3E635]">2026</span>?
              </h2>
              <p className="mt-2 max-w-xl text-sm text-white/70">
                Choose the energy that carried your timeline this year.
              </p>

              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {FAVORITE_ENERGIES.map((option) => {
                  const active = selections.energy === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => updateSelections({ energy: option.id })}
                      aria-pressed={active}
                      className={`${styles.optionCard} ${active ? styles.optionCardActive : ''} justify-between py-6`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-[9px] font-bold uppercase tracking-[0.18em] text-[#A5F3C4]">
                            {option.subtitle}
                          </span>
                          {active && (
                            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#A3E635] text-black">
                              <Check className="h-3 w-3" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <span className="mt-3 block font-display text-4xl font-extrabold uppercase leading-none text-white">
                          {option.label}
                        </span>
                        <span className="mt-3 block text-xs leading-relaxed text-white/70">
                          {option.description}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============ SLIDE 04: PERSONALITY ============ */}
          {slide === 3 && (
            <div className={`grid items-center gap-8 ${isReimagined ? 'md:grid-cols-12' : 'mx-auto max-w-xl text-center'}`}>
              <div className={isReimagined ? 'md:col-span-7' : ''}>
                <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-[#A3E635]">
                  Chapter 03 · Status · {result.personality.code}
                </span>
                <h2 className="mt-3 font-display text-5xl font-extrabold uppercase leading-[0.86] tracking-tight text-white sm:text-7xl">
                  {result.personality.title}
                </h2>
                <p className="mt-3 font-editorial text-2xl italic text-[#A5F3C4] sm:text-3xl">
                  &ldquo;{result.personality.tagline}&rdquo;
                </p>
                <p className={`mt-4 text-sm leading-relaxed text-white/75 sm:text-base ${isReimagined ? 'max-w-lg' : 'mx-auto max-w-md'}`}>
                  {result.personality.summary}
                </p>
                <div className={`mt-6 flex flex-wrap gap-2 ${isReimagined ? '' : 'justify-center'}`}>
                  {result.personality.traits.map((trait) => (
                    <span
                      key={trait}
                      className="rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 font-label text-[10px] font-bold uppercase tracking-[0.14em] text-[#A3E635]"
                    >
                      {trait}
                    </span>
                  ))}
                </div>
              </div>

              {isReimagined && (
                <div className="flex flex-col items-center md:col-span-5">
                  <div className={`${styles.avatarHaloRing} h-44 w-44`}>
                    <div className={styles.avatarHaloInner}>
                      {userProfile.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={userProfile.avatarUrl}
                          alt={userProfile.displayName}
                          className="h-full w-full object-cover object-center"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#0c1110] font-display text-5xl font-extrabold text-white">
                          {initials}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="mt-4 font-label text-[10px] font-bold uppercase tracking-[0.18em] text-[#A3E635]">
                    {greetingName}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* ============ SLIDE 05: FAVORITE MOMENT ============ */}
          {slide === 4 && (
            <div>
              <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-[#A5F3C4]">
                Chapter 04 · Favorite Moment
              </span>
              <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-[0.9] tracking-tight sm:text-6xl">
                What made your 2026{' '}
                <span className="font-editorial font-semibold italic lowercase text-[#A3E635]">
                  special?
                </span>
              </h2>
              <p className="mt-2 max-w-xl text-sm text-white/70">
                Pick a vibe below or write your own short memory note.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {MOMENT_CATEGORIES.map((item) => {
                  const active = selections.moment === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateSelections({ moment: item.id })}
                      aria-pressed={active}
                      className={`${styles.optionCard} ${active ? styles.optionCardActive : ''}`}
                    >
                      <span className="h-2 w-2 rounded-full bg-[#A3E635]" aria-hidden="true" />
                      <span className="mt-3 font-display text-2xl font-extrabold uppercase leading-none text-white">
                        {item.label}
                      </span>
                      <span className="mt-2 text-xs leading-relaxed text-white/70">
                        {item.caption}
                      </span>
                    </button>
                  );
                })}

                <div
                  className={`${styles.optionCard} ${
                    selections.moment === 'custom' ? styles.optionCardActive : ''
                  }`}
                >
                  <label
                    htmlFor="wrapped-custom-moment"
                    className="font-label text-[9px] font-bold uppercase tracking-[0.16em] text-[#A3E635]"
                  >
                    Or write your own (optional)
                  </label>
                  <input
                    id="wrapped-custom-moment"
                    type="text"
                    maxLength={80}
                    value={selections.customMoment}
                    placeholder="e.g., Discovering the art edits"
                    onFocus={() => updateSelections({ moment: 'custom' })}
                    onChange={(event) =>
                      updateSelections({
                        moment: 'custom',
                        customMoment: event.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-[#A3E635] focus:outline-none"
                  />
                  <span className="mt-2 text-[10px] text-white/50">
                    {selections.customMoment.length}/80 · saved locally
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ============ SLIDE 06: ENERGY ============ */}
          {slide === 5 && (
            <div className="mx-auto max-w-2xl text-center">
              <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-[#A3E635]">
                Chapter 05 · Energy Meter
              </span>
              <div className="mt-3 font-display text-[5.5rem] font-extrabold leading-none tracking-tight text-[#A3E635] sm:text-[7.5rem]">
                {result.fandomEnergy.score}%
              </div>
              <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
                {result.fandomEnergy.headline}
              </h2>
              <p className="mt-2 text-xs uppercase tracking-[0.14em] text-white/55">
                {result.fandomEnergy.sublabel}
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {VIBE_BOOST_LABELS.map((label, idx) => {
                  const active = selections.vibeBoost === idx;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => updateSelections({ vibeBoost: idx })}
                      aria-pressed={active}
                      className={`rounded-full border px-4 py-2 font-label text-[10px] font-bold uppercase tracking-[0.14em] transition-colors ${
                        active
                          ? 'border-[#A3E635] bg-[#A3E635] text-black'
                          : 'border-white/15 bg-black/40 text-white/75 hover:border-white/35'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-7 space-y-4 rounded-[1.5rem] border border-white/14 bg-black/45 p-6 text-left">
                {result.fandomEnergy.breakdown.map((bar, idx) => (
                  <div key={bar.label}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-label text-[10px] font-bold uppercase tracking-[0.16em] text-white/80">
                        {bar.label}
                      </span>
                      <span className="font-display text-xl font-extrabold text-white">
                        {bar.value}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`${styles.meterFill} h-full rounded-full`}
                        style={{
                          width: `${bar.value}%`,
                          backgroundColor: idx === 1 ? '#A5F3C4' : '#A3E635',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============ SLIDE 07: AESTHETIC ============ */}
          {slide === 6 && (
            <div className="mx-auto max-w-2xl text-center">
              <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-[#A5F3C4]">
                Chapter 06 · 2026 Aesthetic
              </span>
              <h2 className="mt-2 font-display text-5xl font-extrabold uppercase leading-[0.88] tracking-tight text-white sm:text-7xl">
                {result.aesthetic.title}
              </h2>
              <p className="mt-3 font-editorial text-2xl italic text-[#A3E635]">
                {result.aesthetic.subtitle}
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {result.aesthetic.moodTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#A3E635]/40 bg-black/45 px-4 py-1.5 font-label text-[10px] font-bold uppercase tracking-[0.14em] text-[#A3E635]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-8 grid grid-cols-3 gap-3 text-left">
                {[
                  { label: 'Lime Glow', hex: '#A3E635' },
                  { label: 'Teal Flow', hex: '#127260' },
                  { label: 'Deep Ink', hex: '#070909' },
                ].map((swatch) => (
                  <div
                    key={swatch.label}
                    className="overflow-hidden rounded-2xl border border-white/15 bg-black/45"
                  >
                    <div className="h-14 w-full" style={{ backgroundColor: swatch.hex }} />
                    <div className="p-2.5">
                      <span className="block font-label text-[8px] font-bold uppercase tracking-[0.14em] text-white/55">
                        {swatch.label}
                      </span>
                      <span className="block font-mono text-[10px] font-semibold text-white/90">
                        {swatch.hex}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============ SLIDE 08: RECAP ============ */}
          {slide === 7 && (
            <div>
              <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-[#A3E635]">
                Chapter 07 · Your Complete 2026 Recap
              </span>
              <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-[0.88] tracking-tight sm:text-6xl">
                Everything that defined your{' '}
                <span className="font-editorial font-semibold italic lowercase text-[#A5F3C4]">
                  2026.
                </span>
              </h2>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: 'Edition', value: result.era.title, sub: result.era.tag },
                  { label: 'Vibe', value: result.energy.label, sub: result.energy.subtitle },
                  { label: 'Status', value: result.personality.title, sub: result.personality.tagline },
                  { label: 'Highlight', value: result.momentLabel, sub: result.momentCaption },
                  { label: 'Energy', value: `${result.fandomEnergy.score}%`, sub: result.fandomEnergy.headline },
                  { label: 'Year', value: '2026', sub: 'NathLee Universe' },
                ].map((tile) => (
                  <div
                    key={tile.label}
                    className="rounded-2xl border border-white/14 bg-black/45 p-5"
                  >
                    <span className="font-label text-[9px] font-bold uppercase tracking-[0.18em] text-[#A3E635]">
                      {tile.label}
                    </span>
                    <span className="mt-2 block font-display text-2xl font-extrabold uppercase leading-tight text-white">
                      {tile.value}
                    </span>
                    <span className="mt-1.5 block text-xs leading-relaxed text-white/65">
                      {tile.sub}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============ SLIDE 09: FINAL POSTER ============ */}
          {slide === 8 && (
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="flex justify-center lg:col-span-6">
                <div className="w-full max-w-[320px] sm:max-w-[352px]">
                  <WrappedPosterCard
                    result={result}
                    siteLabel={siteLabel}
                    designMode={selections.designMode}
                    userProfile={userProfile}
                    posterTheme={selections.posterTheme}
                    stats={stats}
                    size="large"
                  />
                </div>
              </div>

              <div className="lg:col-span-6">
                <span className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-[#A3E635]">
                  Final Poster · {selections.designMode === 'original' ? 'Original Design' : 'AI Reimagined'}
                </span>
                <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-[0.88] tracking-tight sm:text-6xl">
                  Save &amp; share your{' '}
                  <span className="font-editorial font-semibold italic lowercase text-[#A5F3C4]">
                    poster.
                  </span>
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
                  Exports an exact 1080 × 1920 (9:16) PNG matching this preview,
                  using your real profile and 2026 results.
                </p>

                {selections.designMode === 'original' && (
                  <div
                    className="mt-5 max-w-sm rounded-2xl border border-white/12 bg-black/35 p-4"
                    style={getWrappedPosterCssVars(posterTheme)}
                  >
                    <div className={styles.themePickerHead}>
                      <span className={styles.themePickerLabel}>Background theme</span>
                      <span className={styles.themePickerCurrent}>{posterTheme.name}</span>
                    </div>
                    <WrappedThemePicker
                      value={selections.posterTheme}
                      onChange={(themeId) => updateSelections({ posterTheme: themeId })}
                      size="sm"
                      className="mt-2.5"
                    />
                    <p className={styles.themeTagline}>{posterTheme.tagline}</p>
                  </div>
                )}

                <div
                  className={`${
                    selections.designMode === 'original' ? 'mt-5' : 'mt-6'
                  } flex flex-col gap-2.5 sm:max-w-sm`}
                >
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={exporting}
                    className={`${styles.wrappedBtnPrimary} h-12 w-full px-5 text-[11px]`}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {exporting ? 'Exporting PNG…' : 'Download 1080×1920 PNG'}
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    disabled={exporting}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-black/45 px-5 font-label text-[11px] font-bold uppercase tracking-[0.1em] text-white transition-colors hover:border-[#A3E635] disabled:opacity-50"
                  >
                    {canNativeShare ? (
                      <Instagram className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
                    ) : (
                      <Share2 className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
                    )}
                    {canNativeShare ? 'Share Story PNG' : 'Save for Instagram Stories'}
                  </button>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-4 font-label text-[10px] font-bold uppercase tracking-[0.12em] text-white/85 transition-colors hover:border-white/35 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Replay
                    </button>
                    <button
                      type="button"
                      onClick={handleResetAll}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-4 font-label text-[10px] font-bold uppercase tracking-[0.12em] text-white/70 transition-colors hover:border-white/35 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset Picks
                    </button>
                  </div>
                </div>

                {exportStatus && (
                  <p
                    role="status"
                    className="mt-4 max-w-sm rounded-xl border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs leading-relaxed text-white/90"
                  >
                    {exportStatus}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Story Navigation */}
      <footer className={styles.bottomBar}>
        <div className={styles.bottomBarInner}>
          <button
            type="button"
            onClick={prevSlide}
            disabled={slide === 0}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-black/35 px-5 font-label text-[10px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:border-white/35 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>

          <span className="font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-white/55">
            {SLIDE_LABELS[slide]} · {slide + 1}/{WRAPPED_TOTAL_SLIDES}
          </span>

          {slide < WRAPPED_TOTAL_SLIDES - 1 ? (
            <button
              type="button"
              onClick={nextSlide}
              disabled={!canProceed}
              className={`${styles.wrappedBtnPrimary} h-11 px-6 text-[10px]`}
            >
              {slide === 0 ? 'Begin' : slide === 7 ? 'See Poster' : 'Next'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 font-label text-[10px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-white/20"
            >
              Done
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
