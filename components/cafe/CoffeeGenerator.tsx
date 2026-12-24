"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Shuffle, Sparkles } from "lucide-react";
import { CAFE_DRINKS, type CafeDrink } from "@/lib/cafe/data";
import { useI18n } from "@/components/I18nContext";
import styles from "@/app/cafe/cafe.module.css";

function pickRandom(excludeId?: string): CafeDrink {
  const pool = CAFE_DRINKS.filter((d) => d.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)] ?? CAFE_DRINKS[0];
}

export function CoffeeGenerator() {
  const { locale, t } = useI18n();
  const [current, setCurrent] = useState<CafeDrink>(CAFE_DRINKS[0]);
  const [spinning, setSpinning] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const timerRef = useRef<number | null>(null);
  const ticksRef = useRef(0);

  const clearTimer = () => { if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; } };

  useEffect(() => () => clearTimer(), []);

  const spin = useCallback(() => {
    if (spinning) return;
    setSpinning(true);
    setRevealed(false);
    ticksRef.current = 0;
    clearTimer();
    timerRef.current = window.setInterval(() => {
      ticksRef.current += 1;
      setCurrent(pickRandom());
      if (ticksRef.current > 14) {
        clearTimer();
        const finalPick = pickRandom();
        setCurrent(finalPick);
        setSpinning(false);
        setRevealed(true);
      }
    }, 90);
  }, [spinning]);

  return (
    <section id="generator" className={`${styles.section} ${styles.sectionWarm}`}>
      <div className="nathlee-shell">
        <div className={styles.generatorLayout}>
          <div className={styles.generatorIntro}>
            <span className={styles.cafePill}><Sparkles className="h-3.5 w-3.5" style={{ color: "#D5A477" }} aria-hidden="true" />{t("cafe.generator.eyebrow")}</span>
            <h2 className={styles.sectionTitle}>{t("cafe.generator.title")}</h2>
            <p className={styles.sectionDesc}>{t("cafe.generator.description")}</p>
            <button type="button" onClick={spin} disabled={spinning} className={styles.cafeBtnPrimary} style={{ marginTop: "1.25rem" }}>
              <Shuffle className={`h-4 w-4 ${spinning ? styles.spinIcon : ""}`} aria-hidden="true" />
              <span>{spinning ? t("cafe.generator.spinning") : t("cafe.generator.button")}</span>
            </button>
            <p className={styles.generatorHint}>{t("cafe.generator.hint")}</p>
          </div>

          <div className={styles.generatorCardWrap}>
            <div className={`${styles.generatorCard} ${spinning ? styles.generatorCardSpinning : ""} ${revealed ? styles.generatorCardReveal : ""}`}>
              <div className={styles.generatorCardTop} style={{ background: `linear-gradient(180deg, ${current.color}55 0%, rgba(255,248,239,0) 100%)` }}>
                <span className={styles.generatorDrinkEmoji} aria-hidden="true">{current.emoji}</span>
                <span className={styles.generatorDrinkSteam} aria-hidden="true">
                  <span /><span /><span />
                </span>
              </div>
              <div className={styles.generatorCardBody}>
                <p className={styles.generatorLabel}>{t("cafe.generator.yourDrink")}</p>
                <h3 className={styles.generatorDrinkName}>{current.name}</h3>
                <p className={styles.generatorDrinkDesc}>{current.description[locale]}</p>
                <div className={styles.generatorNote}>
                  <span aria-hidden="true">💬</span>
                  <p>{current.note[locale]}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
