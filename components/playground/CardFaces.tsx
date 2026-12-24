'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Check } from 'lucide-react';
import { BrandLogo } from '@/components/BrandMark';
import { COLLECTIONS } from '@/lib/playground/data';
import type { GameItem } from '@/lib/playground/types';
import styles from './playground.module.css';

const ACCENT: Record<GameItem['tone'], string> = {
  lime: '#5E9E6F',
  pink: '#F472B6',
};

interface ItemArtworkProps {
  item: GameItem;
  sizes: string;
  className?: string;
  priority?: boolean;
  alt?: string;
}

/**
 * Renders the original transparent PNG with object-contain (never cropped),
 * and swaps to a branded monogram if the file fails to load.
 */
export function ItemArtwork({
  item,
  sizes,
  className = '',
  priority = false,
  alt = '',
}: ItemArtworkProps) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={`${styles.artwork} ${className}`}>
      {failed ? (
        <span className={styles.artFallback} aria-hidden={alt === '' ? true : undefined}>
          <span className={styles.artFallbackMark} aria-hidden="true">
            N
          </span>
          <span className={styles.artFallbackName}>{item.name}</span>
        </span>
      ) : (
        <Image
          src={item.image}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          draggable={false}
          className={styles.artworkImage}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

/** The custom NathLee collectible card back: grain, logo, wordmark. */
export function CardBackFace() {
  return (
    <span className={`${styles.backFace} nathlee-grain`} aria-hidden="true">
      <span className={styles.backAura} />
      <span className={styles.backLogoWrap}>
        <BrandLogo variant="icon" className={styles.backMark} />
      </span>
      <span className={styles.backWordmark}>NathLee</span>
    </span>
  );
}

interface CardFrontFaceProps {
  item: GameItem;
  matched?: boolean;
}

/** The face-up card: real item artwork on a dark tile, name, and member. */
export function CardFrontFace({ item, matched = false }: CardFrontFaceProps) {
  const collection = COLLECTIONS[item.collection];
  const style = { '--card-accent': ACCENT[item.tone] } as React.CSSProperties;

  return (
    <span className={styles.frontFace} style={style} aria-hidden="true">
      <span className={styles.artWell}>
        <span className={styles.artHalo} />
        <ItemArtwork item={item} sizes="(max-width: 640px) 22vw, 150px" />
      </span>

      <span className={styles.frontBottom}>
        <span className={styles.itemName}>{item.name}</span>
        <span className={styles.memberTag}>
          <span
            className={`${styles.memberDot} ${
              item.collection === 'gehlee' ? styles.memberDotPink : styles.memberDotGreen
            }`}
          />
          {collection.label}
        </span>
      </span>

      {matched && (
        <span className={styles.matchBadge}>
          <Check className="h-1/2 w-1/2" strokeWidth={3.2} />
        </span>
      )}
    </span>
  );
}
