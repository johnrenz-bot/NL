"use client";

import React from "react";
import { useI18n } from "@/components/I18nContext";
import styles from "@/app/cafe/cafe.module.css";

const STEAM = [
  { left: "42%", delay: "0s", dur: "2.8s", size: 18 },
  { left: "50%", delay: "0.7s", dur: "3.2s", size: 22 },
  { left: "58%", delay: "1.3s", dur: "2.6s", size: 16 },
];

function CoffeeCupArt() {
  return (
    <div className={styles.cupWrap} aria-hidden="true">
      <div className={styles.cupSteam}>
        {STEAM.map((s, i) => (
          <span
            key={i}
            className={styles.steamWisp}
            style={{ left: s.left, animationDelay: s.delay, animationDuration: s.dur, width: s.size, height: s.size * 1.6 }}
          />
        ))}
      </div>
      <svg viewBox="0 0 180 160" className={styles.cupSvg} role="img" aria-label="Coffee cup illustration">
        <defs>
          <linearGradient id="cupBodyAbout" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF8EF" />
            <stop offset="100%" stopColor="#EBD9C5" />
          </linearGradient>
          <linearGradient id="coffeeTopAbout" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C89B6D" />
            <stop offset="100%" stopColor="#8B5E3C" />
          </linearGradient>
        </defs>
        <ellipse cx="90" cy="138" rx="68" ry="12" fill="#E8D8C6" />
        <ellipse cx="90" cy="134" rx="58" ry="9" fill="#F5EBDE" />
        <path d="M40 58 L48 128 Q50 140 90 142 Q130 140 132 128 L140 58 Z" fill="url(#cupBodyAbout)" stroke="#D6C3AB" strokeWidth="2" />
        <ellipse cx="90" cy="60" rx="48" ry="12" fill="url(#coffeeTopAbout)" />
        <ellipse cx="90" cy="58" rx="42" ry="8" fill="#D5A477" opacity="0.55" />
        <path d="M90 66 C86 62 80 62 80 67 C80 73 90 78 90 78 C90 78 100 73 100 67 C100 62 94 62 90 66 Z" fill="#F6E7D6" opacity="0.9" />
        <path d="M138 72 Q162 72 162 96 Q162 120 136 122" fill="none" stroke="#DCCAB5" strokeWidth="8" strokeLinecap="round" />
        <path d="M138 72 Q162 72 162 96 Q162 120 136 122" fill="none" stroke="#F5EBDE" strokeWidth="4" strokeLinecap="round" />
        <circle cx="76" cy="98" r="3" fill="#6B4F3B" />
        <circle cx="104" cy="98" r="3" fill="#6B4F3B" />
        <path d="M84 108 Q90 113 96 108" fill="none" stroke="#8B6650" strokeWidth="2" strokeLinecap="round" />
        <circle cx="70" cy="104" r="4" fill="#F2C9C9" opacity="0.7" />
        <circle cx="110" cy="104" r="4" fill="#F2C9C9" opacity="0.7" />
      </svg>
      <div className={styles.cupGlow} />
    </div>
  );
}

export function CafeAbout() {
  const { t } = useI18n();

  return (
    <section id="about-cafe" className={`${styles.section} ${styles.aboutSection}`}>
      <div className="nathlee-shell">
        <div className={styles.aboutGrid}>
          <div className={styles.aboutVisual}>
            <div className={styles.aboutVisualCard}>
              <CoffeeCupArt />
              <p className={styles.heroVisualCaption}>{t("cafe.hero.caption")}</p>
            </div>
          </div>
          <div className={styles.aboutCopy}>
            <span className={styles.cafePill}>☕ About the café</span>
            <h2 className={styles.sectionTitle}>A cozy corner, made for slow moments.</h2>
            <p className={styles.sectionDesc}>
              NathLee Café is a little warm space for fans to pause, breathe, and enjoy the gentle side of the NathLee universe.
              Grab a mood drink, play something soft, leave a note, and stay as long as you like.
            </p>
            <div className={styles.aboutPoints}>
              <div className={styles.aboutPoint}>
                <span className={styles.aboutPointIcon} aria-hidden="true">🍮</span>
                <span>Comfort drinks & sweet vibes</span>
              </div>
              <div className={styles.aboutPoint}>
                <span className={styles.aboutPointIcon} aria-hidden="true">🎶</span>
                <span>Music that feels like a warm hug</span>
              </div>
              <div className={styles.aboutPoint}>
                <span className={styles.aboutPointIcon} aria-hidden="true">💌</span>
                <span>Little notes from the community</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
