"use client";

import React, { useState } from "react";
import { Heart } from "lucide-react";
import { CAFE_MOODS, type CafeMoodKey } from "@/lib/cafe/data";
import { useI18n } from "@/components/I18nContext";
import styles from "@/app/cafe/cafe.module.css";

export function CafeMood() {
  const { locale, t } = useI18n();
  const [selected, setSelected] = useState<CafeMoodKey | null>(null);
  const active = CAFE_MOODS.find((m) => m.key === selected) ?? null;

  return (
    <section id="mood" className={`${styles.section} ${styles.sectionCream}`} style={active ? ({ ["--mood-accent" as string]: active.accent } as React.CSSProperties) : undefined}>
      <div className="nathlee-shell">
        <div className={styles.sectionHead}>
          <span className={styles.cafePill}><Heart className="h-3.5 w-3.5" style={{ color: "#D58A9C" }} aria-hidden="true" />{t("cafe.mood.eyebrow")}</span>
          <h2 className={styles.sectionTitle}>{t("cafe.mood.title")}</h2>
          <p className={styles.sectionDesc}>{t("cafe.mood.description")}</p>
        </div>

        <div className={styles.moodGrid}>
          {CAFE_MOODS.map((m) => {
            const isActive = selected === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelected(m.key)}
                aria-pressed={isActive}
                className={`${styles.moodBtn} ${isActive ? styles.moodBtnActive : ""}`}
                style={isActive ? { borderColor: m.accent, background: `color-mix(in srgb, ${m.accent} 18%, #FFF8EF)` } : undefined}
              >
                <span className={styles.moodEmoji} aria-hidden="true">{m.emoji}</span>
                <span className={styles.moodLabel}>{m.label[locale]}</span>
              </button>
            );
          })}
        </div>

        <div className={styles.moodResult} aria-live="polite">
          {active ? (
            <div className={styles.moodCard} style={{ borderColor: `color-mix(in srgb, ${active.accent} 55%, #D6C3AB)` }}>
              <div className={styles.moodCardGlow} style={{ background: `radial-gradient(circle at 20% 20%, ${active.accent}55, transparent 70%)` }} aria-hidden="true" />
              <div className={styles.moodCardBody}>
                <p className={styles.moodCardEyebrow}>{t("cafe.mood.resultEyebrow")}</p>
                <p className={styles.moodCardMsg}>{active.message[locale]}</p>
                <div className={styles.moodDrinkRec}>
                  <span className={styles.moodDrinkIcon} aria-hidden="true">☕</span>
                  <span>
                    <span className={styles.moodDrinkLabel}>{t("cafe.mood.drinkRec")}</span>
                    <span className={styles.moodDrinkName}>{active.drink}</span>
                  </span>
                </div>
              </div>
              <div className={styles.moodSparkles} aria-hidden="true">
                <span>✦</span><span>♡</span><span>✧</span>
              </div>
            </div>
          ) : (
            <div className={styles.moodEmpty}>
              <span className={styles.moodEmptyIcon} aria-hidden="true">🌷</span>
              <p>{t("cafe.mood.empty")}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
