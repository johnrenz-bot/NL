'use client';

import React, { useMemo } from 'react';
import styles from './playground.module.css';

const COLORS = ['#5E9E6F', '#F472B6', '#A5F3C4', '#FFFFFF', '#F4A7D7'];

interface ConfettiProps {
  pieces?: number;
}

/** Sparse, editorial confetti in the NathLee palette. CSS-only, reduced-motion aware. */
export function Confetti({ pieces = 32 }: ConfettiProps) {
  const confetti = useMemo(
    () =>
      Array.from({ length: pieces }, (_, index) => {
        const seed = (index * 73 + 19) % 100;
        const seedB = (index * 37 + 11) % 100;
        return {
          left: 3 + seed * 0.94,
          width: index % 4 === 0 ? 5 : index % 3 === 0 ? 3 : 6,
          height: index % 5 === 0 ? 10 : index % 3 === 0 ? 6 : 3,
          color: COLORS[index % COLORS.length],
          delay: (seedB / 100) * 0.9,
          duration: 2.6 + (seed / 100) * 1.9,
          drift: -70 + seedB * 1.4,
          spin: 240 + seed * 6,
          round: index % 3 === 0,
        };
      }),
    [pieces]
  );

  return (
    <div className={styles.confetti} aria-hidden="true">
      {confetti.map((piece, index) => (
        <span
          key={index}
          className={styles.confettiPiece}
          style={
            {
              left: `${piece.left}%`,
              width: `${piece.width}px`,
              height: `${piece.height}px`,
              backgroundColor: piece.color,
              borderRadius: piece.round ? '9999px' : '1px',
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
              '--pg-dx': `${piece.drift}px`,
              '--pg-spin': `${piece.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
