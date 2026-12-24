'use client';

import React from 'react';
import { COLLECTIONS } from '@/lib/playground/data';
import type { GameCard, GameItem } from '@/lib/playground/types';
import { CardBackFace, CardFrontFace } from './CardFaces';
import styles from './playground.module.css';

interface MemoryCardProps {
  card: GameCard;
  item: GameItem;
  index: number;
  total: number;
  faceUp: boolean;
  matched: boolean;
  hinted: boolean;
  mismatched: boolean;
  disabled: boolean;
  onFlip: (cardId: string) => void;
}

function MemoryCardComponent({
  card,
  item,
  index,
  total,
  faceUp,
  matched,
  hinted,
  mismatched,
  disabled,
  onFlip,
}: MemoryCardProps) {
  const collection = COLLECTIONS[item.collection];
  const isLocked = disabled || matched;

  const label = matched
    ? `${item.name}, ${collection.label} collection, matched`
    : hinted
      ? `Hint: ${item.name}, ${collection.label} collection`
      : faceUp
        ? `${item.name}, ${collection.label} collection, face up`
        : `Face-down card ${index + 1} of ${total}`;

  return (
    <button
      type="button"
      onClick={() => onFlip(card.id)}
      aria-label={label}
      aria-pressed={faceUp}
      aria-disabled={isLocked || undefined}
      className={[
        styles.cardButton,
        isLocked ? styles.cardLocked : '',
        faceUp ? styles.flipped : '',
        matched ? styles.matched : '',
        mismatched ? styles.mismatched : '',
        hinted ? styles.hinted : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={styles.cardScene}>
        <span className={styles.cardInner}>
          <span className={`${styles.cardFace} ${styles.faceDown}`}>
            <CardBackFace />
          </span>
          <span className={`${styles.cardFace} ${styles.faceUp}`}>
            <CardFrontFace item={item} matched={matched} />
          </span>
        </span>
      </span>
    </button>
  );
}

export const MemoryCard = React.memo(MemoryCardComponent);
