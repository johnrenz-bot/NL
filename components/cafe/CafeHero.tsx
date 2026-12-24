"use client";

import React, { useEffect } from "react";
import { Coffee, Music2, Pause, Play } from "lucide-react";
import { useCafePlayer } from "@/components/cafe/CafePlayerContext";
import { useI18n } from "@/components/I18nContext";
import styles from "@/app/cafe/cafe.module.css";

export function CafeHero() {
  const { t } = useI18n();
  const { requestAutoplay, autoplayBlocked, isPlaying, togglePlay, play, currentTrack, activated } = useCafePlayer();

  // Attempt autoplay once when entering the café page
  useEffect(() => {
    requestAutoplay();
  }, [requestAutoplay]);

  const handleExplore = () => {
    if (!isPlaying) { void play(); } else { requestAutoplay(); }
    const el = document.getElementById("about-cafe") || document.getElementById("mood");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className={styles.hero} aria-label="NathLee Café welcome">
      <div className={styles.heroBg} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/Coffee/cozy_cafe_snow_bg.gif"
          alt=""
          className={styles.heroBgImage}
          draggable={false}
        />
        <div className={styles.heroOverlay} />
        <div className={styles.heroOverlayBottom} />
      </div>

      <div className={`nathlee-shell ${styles.heroInner}`}>
        <div className={styles.heroCopy}>
          <div className={styles.heroLogoWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/Coffee/Logo.png"
              alt="NathLee Café logo"
              className={styles.heroLogo}
              width={120}
              height={120}
              data-no-lightbox="true"
            />
          </div>

          <span className={styles.cafePill}>
            <span className={styles.pillDot} aria-hidden="true" />
            {t("cafe.eyebrow")}
          </span>

          <p className={styles.heroWelcome}>{t("cafe.hero.welcome")}</p>
          <h1 className={styles.heroTitle}>
            <span className={styles.heroTitleLine}>NathLee</span>
            <span className={styles.heroTitleAccent}>Café</span>
          </h1>
          <p className={styles.heroSubtitle}>{t("cafe.subtitle")}</p>

          <div className={styles.heroActions}>
            <button type="button" onClick={handleExplore} className={styles.cafeBtnPrimary}>
              <Coffee className="h-4 w-4" aria-hidden="true" />
              <span>{t("cafe.hero.enter")}</span>
            </button>

            <button
              type="button"
              onClick={() => { requestAutoplay(); togglePlay(); }}
              className={styles.cafeBtnSecondary}
              aria-label={isPlaying ? "Pause café music" : "Play café music"}
            >
              {isPlaying ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              <span>{isPlaying ? t("cafe.hero.pauseMusic") : t("cafe.hero.playMusic")}</span>
            </button>
          </div>

          <div className={styles.heroMeta}>
            <span className={styles.heroMetaItem}>
              <span className={styles.heroMetaDot} aria-hidden="true" style={{ background: isPlaying ? "#8FD6A6" : "#F0C98A" }} />
              {isPlaying ? t("cafe.hero.nowPlaying", { track: currentTrack.title }) : (autoplayBlocked && activated ? t("cafe.hero.tapToPlay") : t("cafe.hero.musicReady"))}
            </span>
            <span className={styles.heroMetaItem}>
              <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t("cafe.hero.openDaily")}
            </span>
          </div>

          <div className={styles.heroBadges}>
            <span className={styles.miniTag}>☕ cozy</span>
            <span className={styles.miniTag}>🎵 music</span>
            <span className={styles.miniTag}>💌 notes</span>
            <span className={styles.miniTag}>🌸 gentle vibes</span>
          </div>
        </div>
      </div>
    </section>
  );
}
