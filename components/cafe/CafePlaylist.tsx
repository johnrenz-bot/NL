"use client";

import React from "react";
import { Disc3, ExternalLink, Pause, Play, Radio } from "lucide-react";
import { CAFE_SPOTIFY_PLAYLIST } from "@/lib/cafe/data";
import { useCafePlayer } from "@/components/cafe/CafePlayerContext";
import { useI18n } from "@/components/I18nContext";
import styles from "@/app/cafe/cafe.module.css";

/**
 * Legacy playlist section kept for compatibility.
 * The main café experience now uses CafeJukebox.
 */
export function CafePlaylist() {
  const { isPlaying, togglePlay, currentTrack } = useCafePlayer();
  const { t } = useI18n();

  return (
    <section id="playlist" className="scroll-mt-24 border-t border-[#D6C3AB]/40 py-12 dark:border-white/10 sm:py-16">
      <div className="nathlee-shell">
        <div className={`${styles.cafeCard} overflow-hidden p-6 sm:p-10`}>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="flex flex-col items-center justify-center lg:col-span-5">
              <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
                <div aria-hidden="true" className="absolute inset-2 rounded-full border border-[#D6C3AB]/40 bg-[#241810]/10 dark:border-white/10 dark:bg-black/30" />
                <div className={`${styles.vinylDisc} ${styles.vinylSpin} ${isPlaying ? "" : styles.vinylPaused} flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64`}>
                  <div className={styles.vinylSheen} />
                  <div className="relative z-10 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-[#E8D4B8]/80 bg-[#FAF4EB] shadow-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/Coffee/Logo.png" alt="NathLee Café" data-no-lightbox="true" className="h-full w-full object-cover" />
                    <span aria-hidden="true" className="absolute h-3 w-3 rounded-full border border-[#8A6D54]/60 bg-[#241810]" />
                  </div>
                </div>
              </div>
              <p className="mt-4 inline-flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-[#785D48] dark:text-[#C8B097]">
                <Radio className="h-3.5 w-3.5 text-[#C97A42]" aria-hidden="true" />
                <span>{isPlaying ? t("cafe.playlist.active") : t("cafe.playlist.title")}</span>
              </p>
            </div>

            <div className="lg:col-span-7">
              <span className={styles.cafePill}><Disc3 className="h-3.5 w-3.5 text-[#C97A42]" aria-hidden="true" />{t("cafe.playlist.eyebrow")}</span>
              <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-[0.95] text-[#2C1D13] dark:text-[#FAF2E6] sm:text-5xl">{t("cafe.playlist.title")}</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#6B4F3B] dark:text-[#D5BFA6] sm:text-[15px]">{t("cafe.playlist.description")}</p>
              <p className="mt-3 text-sm font-semibold text-[#8B6650] dark:text-[#D5BFA6]">{currentTrack.title} — {currentTrack.artist}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button type="button" onClick={togglePlay} className={`${styles.cafeBtnPrimary} h-12 px-6 text-xs uppercase`}>
                  {isPlaying ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                  <span>{isPlaying ? t("cafe.playlist.pauseVisual") : t("cafe.playlist.start")}</span>
                </button>
                <a href={CAFE_SPOTIFY_PLAYLIST.playlistUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full border border-[#4A3222]/25 bg-transparent px-5 font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-[#4A3222] transition-colors hover:border-[#C97A42] hover:text-[#C97A42] dark:border-white/20 dark:text-[#F1E3D1]">
                  <span>{t("cafe.playlist.openSpotify")}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
