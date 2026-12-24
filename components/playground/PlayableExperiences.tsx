'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Brain, ChevronRight, Search, type LucideIcon } from 'lucide-react';
import { BRAND_ICON_DIMENSIONS, BRAND_ICON_SRC } from '@/components/BrandMark';
import { Modal } from '@/components/ui/Modal';
import styles from './playground.module.css';

export type ExperienceId = 'memory';
export type Experience = { id: ExperienceId; title: string; description: string; category: string; time: string; icon: LucideIcon; art: string; tone: 'lime' | 'pink' | 'mixed' };

export const EXPERIENCES: Experience[] = [
  { id: 'memory', title: 'NathLee Memory Match', description: 'Turn over the archive and find every matching collectible.', category: 'Memory', time: '2–5 min', icon: Brain, art: '/images/Game/hero/herosection.png', tone: 'mixed' },
];

/** Each game gets its own cover atmosphere while sharing one composition system. */
const COVER_CLASS: Record<ExperienceId, string> = {
  memory: styles.shelfCoverDuo,
};

const CATEGORIES = ['All Games', 'Memory'];

/**
 * One collectible cover per game: a shared stage, light and floor treatment
 * with the game's own artifact (or the branded card deck for Memory Match) as
 * the hero. The meta strip below keeps category and duration readable.
 */
function ShelfCover({ game, index }: { game: Experience; index: number }) {
  return (
    <>
      <div className={`${styles.shelfCover} ${COVER_CLASS[game.id]}`}>
        <span className={styles.shelfGridLines} aria-hidden="true" />
        <span className={styles.shelfRing} aria-hidden="true" />
        <span className={styles.shelfFloor} aria-hidden="true" />

        {game.id === 'memory' ? (
          <div className={styles.shelfDeck} aria-hidden="true">
            <span className={styles.shelfDeckBack} />
            <span className={styles.shelfDeckFront}>
              <span className={styles.shelfDeckEmblem}>
                <Image
                  src={BRAND_ICON_SRC}
                  alt=""
                  width={BRAND_ICON_DIMENSIONS.width}
                  height={BRAND_ICON_DIMENSIONS.height}
                  sizes="64px"
                  className={styles.shelfDeckLogo}
                />
              </span>
              <span className={styles.shelfDeckWord}>NATHLEE</span>
              <span className={styles.shelfDeckSub}>Archive</span>
            </span>
          </div>
        ) : (
          <div className={styles.shelfArtWrap}>
            <Image
              src={game.art}
              alt=""
              fill
              sizes="(max-width: 640px) 60vw, 240px"
              className={styles.shelfArt}
            />
          </div>
        )}

        <span className={styles.shelfIndex} aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
      </div>

      <div className={styles.shelfMeta}>
        <span className={styles.shelfCategory}>
          <game.icon className="h-3 w-3" aria-hidden="true" />
          {game.category}
        </span>
        <span className={styles.shelfTime}>{game.time}</span>
      </div>
    </>
  );
}

export function PlayableExperiences({ onPlayMemory, initialSurprise, onSurpriseConsumed }: { onPlayMemory: () => void; initialSurprise: ExperienceId | null; onSurpriseConsumed: () => void }) {
  const [category, setCategory] = useState('All Games');
  const [query, setQuery] = useState('');
  const surpriseGame = EXPERIENCES.find((game) => game.id === initialSurprise);
  const shown = useMemo(() => EXPERIENCES.filter((game) => (category === 'All Games' || game.category === category) && `${game.title} ${game.description} ${game.category}`.toLowerCase().includes(query.toLowerCase())), [category, query]);

  const launch = () => {
    onSurpriseConsumed();
    onPlayMemory();
  };

  return (
    <>
      <section id="game-library" className="nathlee-shell scroll-mt-24 py-12 sm:py-16">
        <div className="flex flex-col gap-5 border-b border-light-outline-variant pb-5 dark:border-outline-variant sm:flex-row sm:items-end sm:justify-between">
          <div><span className="nathlee-eyebrow">Pick your next little adventure</span><h2 className="nathlee-section-title mt-2">The game shelf</h2><p className="mt-2 max-w-xl text-sm text-light-on-surface-variant dark:text-on-surface-variant">One way into the universe. Ready when you are.</p></div>
          <label className="relative block w-full sm:w-64"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant dark:text-on-surface-variant"/><span className="sr-only">Search games</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a game…" className="h-11 w-full rounded-full border border-light-outline bg-light-surface pl-10 pr-4 text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-outline dark:bg-surface-container dark:text-on-surface dark:placeholder:text-on-surface-variant" /></label>
        </div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="Game categories">{CATEGORIES.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={`shrink-0 rounded-full border px-4 py-2 font-label text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${category === item ? 'border-primary bg-primary text-on-primary dark:border-accent dark:bg-accent dark:text-on-accent' : 'border-light-outline bg-light-surface/70 text-light-on-surface-variant hover:border-primary/50 dark:border-outline dark:bg-white/[0.025] dark:text-on-surface-variant'}`}>{item}</button>)}</div>

        <div className={`${styles.shelfGrid} mt-6`}>
          {shown.map((game, index) => (
            <article key={game.id} className={styles.shelfCard}>
              <ShelfCover game={game} index={index} />
              <div className={styles.shelfBody}>
                <h3 className={styles.shelfTitle}>{game.title}</h3>
                <p className={styles.shelfDesc}>{game.description}</p>
                <button type="button" onClick={launch} className="nathlee-btn-primary mt-4 h-10 w-full px-4 text-[10px]">Play this one <ChevronRight className="h-3.5 w-3.5"/></button>
              </div>
            </article>
          ))}
        </div>
        {shown.length === 0 && <p className="py-12 text-center text-sm text-light-on-surface-variant dark:text-on-surface-variant">No games match that search yet.</p>}
      </section>

      <Modal open={Boolean(surpriseGame)} onClose={onSurpriseConsumed} label="Surprise game" size="md" eyebrow="A little plot twist" title="Your next move?" description="We picked something from the playable shelf. Want to give it a go?">
        {surpriseGame && <div className="p-5 sm:p-7"><div className="flex items-center gap-4 rounded-2xl border border-light-outline-variant bg-light-surface-container/70 p-4 dark:border-white/10 dark:bg-white/[0.035]"><span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-light-surface-container dark:bg-white/5"><Image src={surpriseGame.art} alt="" fill sizes="80px" className="object-contain"/></span><div><span className="nathlee-eyebrow">{surpriseGame.category} · {surpriseGame.time}</span><h3 className="mt-1 font-display text-xl font-bold uppercase leading-tight text-light-on-surface dark:text-on-surface">{surpriseGame.title}</h3><p className="mt-1 text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">{surpriseGame.description}</p></div></div><button type="button" onClick={launch} className="nathlee-btn-primary mt-4 h-11 w-full px-5 text-[10px]">Let&apos;s play <ArrowUpRight className="h-3.5 w-3.5"/></button></div>}
      </Modal>
    </>
  );
}
