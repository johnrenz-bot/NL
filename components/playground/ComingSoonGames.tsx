'use client';

import React from 'react';
import Image from 'next/image';
import { Lock } from 'lucide-react';
import { SectionHeader } from '@/components/ui/PageHero';
import {
  COMING_SOON_GAMES,
  type ComingSoonGame,
  type ComingSoonTone,
} from '@/lib/playground/gameHub';
import styles from './playground.module.css';

const POSTER_SRC = '/images/Game/CommingSoon/image.png';

const TONE_ACCENT: Record<ComingSoonTone, string> = {
  indigo: '#B9C6FF',
  pink: '#F9A8D4',
  mint: '#A3E635',
};

/**
 * "Coming soon" announcement.
 *
 * The original poster.png is the section's visual identity; the concepts are a
 * coordinated text collection beside it. Concepts come from COMING_SOON_GAMES
 * in lib/playground/gameHub.ts, so adding one is a single data entry. Nothing
 * here is interactive: no links, no buttons, and a clear "not playable" state.
 */
export function ComingSoonGames() {
  return (
    <section id="coming-soon" className="nathlee-shell scroll-mt-24 py-12 sm:py-16">
      <SectionHeader
        index="02"
        eyebrow="Coming soon"
        title={
          <>
            What&apos;s next in the{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              workshop.
            </span>
          </>
        }
        description="Early concept previews built around NATHY and LEELIE. Nothing here is playable yet — these are sketches of where the hub could go next."
        action={
          <span className="nathlee-chip">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            {String(COMING_SOON_GAMES.length).padStart(2, '0')} in the works · not playable
          </span>
        }
      />

      <div className={styles.workshopLayout}>
        {/* The original poster is the centerpiece — shown whole, never cropped */}
        <figure className={styles.workshopPoster}>
          <div className={styles.workshopPosterMatte}>
            <div className={styles.workshopPosterFrame}>
              <Image
                src={POSTER_SRC}
                alt="NathLee Coming Soon cover artwork: metallic green and pink 'Coming Soon' lettering on a lime-to-teal grainy backdrop with a game controller, D-pad and sparkles"
                width={1344}
                height={756}
                sizes="(max-width: 1024px) 100vw, 760px"
                className={styles.workshopPosterImage}
              />
              <span className={styles.workshopPosterBadge}>
                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                In development
              </span>
            </div>
          </div>
          <figcaption className={styles.workshopPosterCaption}>
            <span>NathLee Game Universe</span>
            <span aria-hidden="true" className={styles.workshopPosterRule} />
            <span>Cover artwork · 2026</span>
          </figcaption>
        </figure>

        <div className={styles.workshopPanel}>
          <div className={styles.workshopPanelHead}>
            <span className={styles.workshopKicker}>
              <span className={styles.workshopKickerLine} aria-hidden="true" />
              From the cover
            </span>
            <span className={styles.workshopCount}>
              {String(COMING_SOON_GAMES.length).padStart(2, '0')} concepts
            </span>
          </div>
          <p className={styles.workshopIntroText}>
            Three directions for the next chapter of the hub.
          </p>

          <ol className={styles.workshopList}>
            {COMING_SOON_GAMES.map((game, index) => (
              <ComingSoonRow key={game.id} game={game} index={index + 1} />
            ))}
          </ol>

          <p className={styles.workshopNote}>
            <Lock className="h-3 w-3" aria-hidden="true" />
            Concepts only · nothing here is playable yet
          </p>
        </div>
      </div>
    </section>
  );
}

function ComingSoonRow({ game, index }: { game: ComingSoonGame; index: number }) {
  return (
    <li
      className={styles.workshopRow}
      style={{ '--concept-accent': TONE_ACCENT[game.tone] } as React.CSSProperties}
    >
      <span className={styles.workshopRowIndex} aria-hidden="true">
        {String(index).padStart(2, '0')}
      </span>
      <div className={styles.workshopRowMain}>
        <div className={styles.workshopRowHead}>
          <h3 className={styles.workshopRowTitle}>{game.title}</h3>
          <span className={styles.workshopRowGenre}>{game.genre}</span>
        </div>
        <p className={styles.workshopRowText}>{game.description}</p>
      </div>
      <span className={styles.workshopRowState}>
        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
        Soon
      </span>
    </li>
  );
}
