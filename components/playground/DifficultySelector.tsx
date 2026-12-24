'use client';

import React from 'react';
import {
  DIFFICULTIES,
  ROMAN_TIERS,
  collectionDepth,
  collectionTier,
} from '@/lib/playground/data';
import { formatScore } from '@/lib/playground/scoring';
import type { DifficultyId } from '@/lib/playground/types';
import styles from './playground.module.css';

interface DifficultySelectorProps {
  value: DifficultyId;
  onChange: (difficulty: DifficultyId) => void;
  bestScores: Record<DifficultyId, number | undefined>;
}

export function DifficultySelector({
  value,
  onChange,
  bestScores,
}: DifficultySelectorProps) {
  const depth = collectionDepth(value);
  const tier = collectionTier(depth);
  const best = bestScores[value];
  const activeLabel = DIFFICULTIES.find((config) => config.id === value)?.label ?? 'Normal';

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className={styles.microLabel}>Pick a difficulty</span>
        <span className={styles.microLabel}>04 modes</span>
      </div>

      <div className={`${styles.difficultyPills} mt-2.5`} role="group" aria-label="Difficulty">
        {DIFFICULTIES.map((config) => {
          const active = config.id === value;
          return (
            <button
              key={config.id}
              type="button"
              onClick={() => onChange(config.id)}
              aria-pressed={active}
              aria-label={`${config.label} difficulty: ${config.pairs} matching pairs, ${config.pairs * 2} cards`}
              className={`${styles.difficultyPill} ${active ? styles.difficultyPillActive : ''}`}
            >
              {config.label}
              <span className={styles.difficultyPillMeta}>{config.pairs} pairs</span>
            </button>
          );
        })}
      </div>

      <p className={styles.difficultyBestLine}>
        {activeLabel} best <strong>{best ? formatScore(best) : '—'}</strong> · depth{' '}
        <strong>{depth}%</strong> · tier {ROMAN_TIERS[tier - 1] ?? 'I'}
      </p>

      <div className="mt-2">
        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-label="Collection depth for the selected difficulty"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={depth}
        >
          <div className={styles.progressFill} style={{ width: `${depth}%` }} />
        </div>
        <div className={styles.tierRow} aria-hidden="true">
          {ROMAN_TIERS.map((roman, index) => (
            <span
              key={roman}
              className={`${styles.tierDot} ${index < tier ? styles.tierDotActive : ''}`}
            >
              <span>{roman}</span>
              <span className={styles.tierTick} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
