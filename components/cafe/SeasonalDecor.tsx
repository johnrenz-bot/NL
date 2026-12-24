"use client";

import React, { useSyncExternalStore } from "react";
import { getCafeSeason, type CafeSeason } from "@/lib/cafe/data";
import styles from "@/app/cafe/cafe.module.css";

const ITEMS: Record<CafeSeason, string[]> = {
  spring: ["🌸", "🌷", "🍃", "🌸", "✨", "🌷"],
  summer: ["🍊", "🌿", "☀️", "🍃", "🌼", "🍋"],
  autumn: ["🍂", "🍁", "☕", "🍂", "✨", "🍁"],
  winter: ["❄️", "🤍", "✨", "❄️", "☁️", "✨"],
};

const emptySubscribe = () => () => {};

export function SeasonalDecor() {
  const season = useSyncExternalStore(emptySubscribe, () => getCafeSeason(new Date()), () => "winter" as CafeSeason);
  const items = ITEMS[season];
  return (
    <div className={styles.seasonalFloatLayer} aria-hidden="true">
      {items.map((it, i) => (
        <span
          key={i}
          className={styles.seasonalFloat}
          style={{
            left: `${8 + i * 16}%`,
            top: `${10 + (i % 3) * 28}%`,
            animationDelay: `${i * 0.9}s`,
            animationDuration: `${6 + (i % 3) * 1.5}s`,
            fontSize: `${14 + (i % 2) * 6}px`,
          }}
        >
          {it}
        </span>
      ))}
    </div>
  );
}
