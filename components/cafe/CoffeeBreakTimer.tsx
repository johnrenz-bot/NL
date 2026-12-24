"use client";

import React, { useEffect, useRef, useState } from "react";
import { Clock, Pause, Play, RotateCcw } from "lucide-react";
import { CAFE_TIMER_PRESETS } from "@/lib/cafe/data";
import { useI18n } from "@/components/I18nContext";
import styles from "@/app/cafe/cafe.module.css";

function fmt(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CoffeeBreakTimer() {
  const { locale, t } = useI18n();
  const [minutes, setMinutes] = useState<number>(5);
  const [remaining, setRemaining] = useState<number>(5 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const intervalRef = useRef<number | null>(null);

  const clear = () => { if (intervalRef.current) { window.clearInterval(intervalRef.current); intervalRef.current = null; } };

  useEffect(() => () => clear(), []);

  useEffect(() => {
    if (!running) { clear(); return; }
    intervalRef.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clear();
          setRunning(false);
          setDone(true);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return clear;
  }, [running]);

  const selectPreset = (mins: number) => {
    clear();
    setMinutes(mins);
    setRemaining(mins * 60);
    setRunning(false);
    setDone(false);
  };

  const startPause = () => {
    if (done) { setDone(false); setRemaining(minutes * 60); }
    if (remaining <= 0) setRemaining(minutes * 60);
    setRunning((r) => !r);
  };

  const reset = () => {
    clear();
    setRunning(false);
    setDone(false);
    setRemaining(minutes * 60);
  };

  const total = minutes * 60;
  const progress = total > 0 ? ((total - remaining) / total) * 100 : 0;

  return (
    <section id="break" className={`${styles.section} ${styles.sectionWarm}`}>
      <div className="nathlee-shell">
        <div className={styles.timerLayout}>
          <div>
            <span className={styles.cafePill}><Clock className="h-3.5 w-3.5" style={{ color: "#C97A42" }} aria-hidden="true" />{t("cafe.timer.eyebrow")}</span>
            <h2 className={styles.sectionTitle}>{t("cafe.timer.title")}</h2>
            <p className={styles.sectionDesc}>{t("cafe.timer.description")}</p>

            <div className={styles.timerPresets}>
              {CAFE_TIMER_PRESETS.map((p) => {
                const active = minutes === p.minutes;
                return (
                  <button key={p.id} type="button" onClick={() => selectPreset(p.minutes)} className={`${styles.presetBtn} ${active ? styles.presetBtnActive : ""}`} aria-pressed={active}>
                    {p.label[locale]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={styles.timerCard}>
            <div className={styles.timerRingWrap}>
              <svg className={styles.timerRing} viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(139,102,80,0.15)" strokeWidth="8" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="#D5A477" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 52}`}
                  strokeDashoffset={`${2 * Math.PI * 52 * (1 - progress / 100)}`}
                  transform="rotate(-90 60 60)" style={{ transition: "stroke-dashoffset 0.4s ease" }} />
              </svg>
              <div className={styles.timerCenter}>
                <span className={styles.timerTime} aria-live="polite">{fmt(remaining)}</span>
                <span className={styles.timerLabel}>{done ? t("cafe.timer.done") : (running ? t("cafe.timer.running") : t("cafe.timer.ready"))}</span>
              </div>
            </div>

            {done && (
              <div className={styles.timerDone} role="status">
                <span className={styles.timerDoneEmoji} aria-hidden="true">☕✨</span>
                <p>{t("cafe.timer.doneMsg")}</p>
              </div>
            )}

            <div className={styles.timerActions}>
              <button type="button" onClick={startPause} className={styles.cafeBtnPrimary}>
                {running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                <span>{running ? t("cafe.timer.pause") : (done ? t("cafe.timer.restart") : t("cafe.timer.start"))}</span>
              </button>
              <button type="button" onClick={reset} className={styles.cafeBtnSecondary}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t("cafe.timer.reset")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
