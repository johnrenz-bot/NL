"use client";

import React, { useState } from "react";
import { Quote, RefreshCw } from "lucide-react";
import { CAFE_QUOTES } from "@/lib/cafe/data";
import { useI18n } from "@/components/I18nContext";
import styles from "@/app/cafe/cafe.module.css";

function pickDifferent(current: number): number {
  if (CAFE_QUOTES.length <= 1) return 0;
  let next = current;
  let guard = 0;
  while (next === current && guard < 10) { next = Math.floor(Math.random() * CAFE_QUOTES.length); guard++; }
  return next;
}

export function DailyQuote() {
  const { locale, t } = useI18n();
  const [index, setIndex] = useState(() => Math.floor(Math.random() * CAFE_QUOTES.length));
  const [bump, setBump] = useState(0);

  const next = () => { setIndex((i) => pickDifferent(i)); setBump((b) => b + 1); };
  const quote = CAFE_QUOTES[index]?.[locale] ?? CAFE_QUOTES[index]?.en ?? "";

  return (
    <section className={`${styles.section} ${styles.sectionQuote}`} aria-label="Daily café quote">
      <div className="nathlee-shell">
        <div className={styles.quoteCard}>
          <div className={styles.quoteMark} aria-hidden="true"><Quote className="h-6 w-6" /></div>
          <p className={styles.quoteEyebrow}>{t("cafe.quote.eyebrow")}</p>
          <p key={bump} className={styles.quoteText} aria-live="polite">“{quote}”</p>
          <div className={styles.quoteActions}>
            <button type="button" onClick={next} className={styles.cafeBtnSecondary}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t("cafe.quote.another")}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
