"use client";

import React, { useSyncExternalStore } from "react";
import { CafeHero } from "@/components/cafe/CafeHero";
import { CafeAbout } from "@/components/cafe/CafeAbout";
import { CafeMood } from "@/components/cafe/CafeMood";
import { CoffeeGenerator } from "@/components/cafe/CoffeeGenerator";
import { CafeJukebox } from "@/components/cafe/CafeJukebox";
import { DailyQuote } from "@/components/cafe/DailyQuote";
import { CoffeeBreakTimer } from "@/components/cafe/CoffeeBreakTimer";
import { CafeMiniGame } from "@/components/cafe/CafeMiniGame";
import { LittleNotes } from "@/components/cafe/LittleNotes";
import { NathLeeMuseum } from "@/components/cafe/NathLeeMuseum";
import { TodaysCafeMenu } from "@/components/cafe/TodaysCafeMenu";
import { getCafeSeason, SEASON_META } from "@/lib/cafe/data";
import { useI18n } from "@/components/I18nContext";
import { SeasonalDecor } from "@/components/cafe/SeasonalDecor";
import { CafeReveal } from "@/components/cafe/CafeReveal";
import styles from "@/app/cafe/cafe.module.css";

const emptySubscribe = () => () => {};

function SeasonalBanner() {
  const { locale } = useI18n();
  const season = useSyncExternalStore(emptySubscribe, () => getCafeSeason(new Date()), () => "winter" as const);
  const meta = SEASON_META[season];
  return (
    <div className={styles.seasonalBanner} aria-label="Seasonal cafe atmosphere">
      <span className={styles.seasonalIcon} aria-hidden="true">{meta.icon}</span>
      <span className={styles.seasonalText}>{meta.label[locale]}</span>
      <span className={styles.seasonalLine} aria-hidden="true" />
    </div>
  );
}

function CafeClosing() {
  const { t } = useI18n();
  return (
    <section className={styles.closingSection}>
      <div className="nathlee-shell">
        <div className={styles.closingCard}>
          <div className={styles.closingDecor} aria-hidden="true">
            <span>☕</span><span>🌸</span><span>✨</span>
          </div>
          <p className={styles.closingLine}>{t("cafe.footer.line")}</p>
          <p className={styles.closingSub}>{t("cafe.footer.sub")}</p>
          <div className={styles.closingSign}>— NathLee Café</div>
        </div>
      </div>
    </section>
  );
}

export default function CafePage() {
  return (
    <div className={styles.cafeRoot}>
      <CafeHero />
      <CafeAbout />
      <div className={styles.seasonalDecorWrap}><SeasonalDecor /></div>
      <SeasonalBanner />
      <CafeReveal><CafeMood /></CafeReveal>
      <CafeReveal><CoffeeGenerator /></CafeReveal>
      <CafeReveal><TodaysCafeMenu /></CafeReveal>
      <CafeReveal><CafeJukebox /></CafeReveal>
      <CafeReveal><DailyQuote /></CafeReveal>
      <CafeReveal><CoffeeBreakTimer /></CafeReveal>
      <CafeReveal><CafeMiniGame /></CafeReveal>
      <CafeReveal><NathLeeMuseum /></CafeReveal>
      <CafeReveal><LittleNotes /></CafeReveal>
      <CafeClosing />
    </div>
  );
}


