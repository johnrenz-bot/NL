'use client';

import React from 'react';
import Image from 'next/image';
import { Check } from 'lucide-react';
import {
  WRAPPED_POSTER_THEME_LIST,
  type WrappedPosterThemeId,
} from '@/lib/playground/wrapped';
import styles from './wrapped.module.css';

interface WrappedThemePickerProps {
  value: WrappedPosterThemeId;
  onChange: (theme: WrappedPosterThemeId) => void;
  /** `sm` = landing card / tight columns, `md` = story slides. */
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Three selectable background themes for the Option 1 Original Design poster.
 * Each option previews the real artwork; picking one swaps the poster
 * background in place while the layout stays identical.
 */
export function WrappedThemePicker({
  value,
  onChange,
  size = 'md',
  className = '',
}: WrappedThemePickerProps) {
  return (
    <div
      className={`${styles.themePicker} ${size === 'sm' ? styles.themePickerSm : ''} ${className}`}
      role="group"
      aria-label="Original Design poster background"
    >
      {WRAPPED_POSTER_THEME_LIST.map((theme) => {
        const active = theme.id === value;
        return (
          <button
            key={theme.id}
            type="button"
            onClick={() => onChange(theme.id)}
            aria-pressed={active}
            title={theme.tagline}
            className={`${styles.themeOption} ${active ? styles.themeOptionActive : ''}`}
            style={
              {
                '--theme-accent': theme.accent,
                '--theme-glow': theme.glow,
              } as React.CSSProperties
            }
          >
            <span className={styles.themeThumb}>
              <Image
                src={theme.background}
                alt=""
                fill
                sizes="(max-width: 640px) 32vw, 150px"
                className={styles.themeThumbImg}
              />
              <span className={styles.themeThumbShade} aria-hidden="true" />
              {active ? (
                <span className={styles.themeCheck} aria-hidden="true">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              ) : null}
            </span>
            <span className={styles.themeName}>{theme.name}</span>
            <span className={styles.themePalette}>{theme.paletteLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
