"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Gamepad2, Play, RotateCcw, Trophy } from "lucide-react";
import { useI18n } from "@/components/I18nContext";
import styles from "@/app/cafe/cafe.module.css";

type Bean = { id: number; x: number; y: number; speed: number; emoji: string; points: number };

const EMOJIS: Array<{ emoji: string; points: number; weight: number }> = [
  { emoji: "☕", points: 1, weight: 5 },
  { emoji: "🫘", points: 1, weight: 4 },
  { emoji: "🥐", points: 2, weight: 2 },
  { emoji: "🍰", points: 3, weight: 1 },
];

function pickEmoji() {
  const total = EMOJIS.reduce((a, b) => a + b.weight, 0);
  let r = Math.random() * total;
  for (const e of EMOJIS) { r -= e.weight; if (r <= 0) return e; }
  return EMOJIS[0];
}

export function CafeMiniGame() {
  const { t } = useI18n();
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [best, setBest] = useState(0);
  const [beans, setBeans] = useState<Bean[]>([]);
  const [finished, setFinished] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastSpawnRef = useRef(0);
  const lastTickRef = useRef(0);
  const endAtRef = useRef(0);
  const idRef = useRef(1);
  const areaRef = useRef<HTMLDivElement | null>(null);
  const beansRef = useRef<Bean[]>([]);
  const runningRef = useRef(false);

  const stop = useCallback(() => {
    runningRef.current = false;
    setRunning(false);
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
  }, []);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const spawnBean = useCallback(() => {
    const pick = pickEmoji();
    const bean: Bean = {
      id: idRef.current++,
      x: 8 + Math.random() * 84,
      y: -10,
      speed: 18 + Math.random() * 18,
      emoji: pick.emoji,
      points: pick.points,
    };
    beansRef.current = [...beansRef.current, bean].slice(-12);
    setBeans(beansRef.current);
  }, []);

  const loopRef = useRef<(ts: number) => void>(() => {});

  const loop = useCallback((ts: number) => {
    if (!runningRef.current) return;
    if (!lastTickRef.current) lastTickRef.current = ts;
    const dt = Math.min(0.05, (ts - lastTickRef.current) / 1000);
    lastTickRef.current = ts;

    if (ts - lastSpawnRef.current > 700) {
      spawnBean();
      lastSpawnRef.current = ts;
    }

    // move
    beansRef.current = beansRef.current
      .map((b) => ({ ...b, y: b.y + b.speed * dt }))
      .filter((b) => b.y < 110);
    setBeans([...beansRef.current]);

    const left = Math.max(0, Math.ceil((endAtRef.current - ts) / 1000));
    setTimeLeft(left);
    if (left <= 0) {
      stop();
      setFinished(true);
      setBeans([]);
      beansRef.current = [];
      return;
    }
    rafRef.current = requestAnimationFrame((t) => loopRef.current(t));
  }, [spawnBean, stop]);

  useEffect(() => { loopRef.current = loop; }, [loop]);

  const start = () => {
    stop();
    setScore(0);
    setFinished(false);
    setTimeLeft(20);
    beansRef.current = [];
    setBeans([]);
    lastSpawnRef.current = 0;
    lastTickRef.current = 0;
    runningRef.current = true;
    setRunning(true);
    const now = performance.now();
    endAtRef.current = now + 20000;
    rafRef.current = requestAnimationFrame(loop);
  };

  const catchBean = (bean: Bean) => {
    if (!runningRef.current) return;
    beansRef.current = beansRef.current.filter((b) => b.id !== bean.id);
    setBeans([...beansRef.current]);
    setScore((s) => {
      const ns = s + bean.points;
      setBest((b) => (ns > b ? ns : b));
      return ns;
    });
  };



  return (
    <section id="game" className={`${styles.section} ${styles.sectionCream}`}>
      <div className="nathlee-shell">
        <div className={styles.sectionHeadRow}>
          <div>
            <span className={styles.cafePill}><Gamepad2 className="h-3.5 w-3.5" style={{ color: "#C97A42" }} aria-hidden="true" />{t("cafe.game.eyebrow")}</span>
            <h2 className={styles.sectionTitle}>{t("cafe.game.title")}</h2>
            <p className={styles.sectionDesc}>{t("cafe.game.description")}</p>
          </div>
        </div>

        <div className={styles.gameLayout}>
          <div className={styles.gamePanel}>
            <div className={styles.gameStats}>
              <div className={styles.gameStat}><span className={styles.gameStatLabel}>{t("cafe.game.score")}</span><span className={styles.gameStatValue}>{score}</span></div>
              <div className={styles.gameStat}><span className={styles.gameStatLabel}>{t("cafe.game.time")}</span><span className={styles.gameStatValue}>{timeLeft}s</span></div>
              <div className={styles.gameStat}><span className={styles.gameStatLabel}><Trophy className="inline h-3.5 w-3.5 mr-1" aria-hidden="true" />{t("cafe.game.best")}</span><span className={styles.gameStatValue}>{best}</span></div>
            </div>

            <div className={styles.gameArea} ref={areaRef} aria-label="Coffee catch game area" role="application">
              {!running && !finished && (
                <div className={styles.gameOverlay}>
                  <span className={styles.gameOverlayEmoji} aria-hidden="true">☕</span>
                  <p className={styles.gameOverlayTitle}>{t("cafe.game.readyTitle")}</p>
                  <p className={styles.gameOverlayText}>{t("cafe.game.readyText")}</p>
                </div>
              )}
              {finished && !running && (
                <div className={styles.gameOverlay}>
                  <span className={styles.gameOverlayEmoji} aria-hidden="true">🎉</span>
                  <p className={styles.gameOverlayTitle}>{t("cafe.game.overTitle")}</p>
                  <p className={styles.gameOverlayText}>{t("cafe.game.overText", { score })}</p>
                </div>
              )}
              {beans.map((bean) => (
                <button
                  key={bean.id}
                  type="button"
                  className={styles.bean}
                  style={{ left: `${bean.x}%`, top: `${bean.y}%` }}
                  onPointerDown={(e) => { e.preventDefault(); catchBean(bean); }}
                  aria-label={`Catch ${bean.emoji}`}
                >
                  <span aria-hidden="true">{bean.emoji}</span>
                </button>
              ))}
            </div>

            <div className={styles.gameActions}>
              <button type="button" onClick={start} className={styles.cafeBtnPrimary}>
                {running ? <RotateCcw className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                <span>{running ? t("cafe.game.restart") : (finished ? t("cafe.game.playAgain") : t("cafe.game.start"))}</span>
              </button>
              {running && (
                <button type="button" onClick={() => { stop(); setFinished(false); setBeans([]); beansRef.current = []; }} className={styles.cafeBtnSecondary}>
                  <span>{t("cafe.game.stop")}</span>
                </button>
              )}
            </div>
          </div>

          <div className={styles.gameSide}>
            <div className={styles.gameSideCard}>
              <p className={styles.gameSideTitle}>{t("cafe.game.howTitle")}</p>
              <ul className={styles.gameSideList}>
                <li>☕ {t("cafe.game.how1")}</li>
                <li>🫘 {t("cafe.game.how2")}</li>
                <li>🍰 {t("cafe.game.how3")}</li>
                <li>📱 {t("cafe.game.how4")}</li>
              </ul>
            </div>
            <div className={styles.gameMascotCard}>
              <div className={styles.gameMascotBubble}>{t("cafe.game.mascotLine")}</div>
              <div className={styles.gameMascotArt} aria-hidden="true">
                <span className={styles.mascotEmoji}>🐻‍❄️</span>
                <span className={styles.mascotCup}>☕</span>
              </div>
              <p className={styles.gameMascotName}>Nathy the Barista</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


