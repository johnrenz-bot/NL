'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Brain,
  Crown,
  Play,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Star,
  X,
} from 'lucide-react';
import { DIFFICULTY_MAP } from '@/lib/playground/data';
import { buildShareText } from '@/lib/playground/records';
import {
  formatAccuracy,
  formatDuration,
  formatScore,
} from '@/lib/playground/scoring';
import type { GameResult, PerformanceKey } from '@/lib/playground/types';
import { Confetti } from './Confetti';
import styles from './playground.module.css';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const RATING_ICON: Record<PerformanceKey, React.ComponentType<{ className?: string }>> = {
  master: Crown,
  sharp: Brain,
  rising: Star,
  practice: Sprout,
};

const RATING_CLASS: Record<PerformanceKey, string> = {
  master: '',
  sharp: 'ratingSharp',
  rising: 'ratingRising',
  practice: 'ratingPractice',
};

type ShareState = 'idle' | 'shared' | 'copied' | 'error';

function fallbackCopy(text: string): void {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!copied) throw new Error('Copy command was rejected');
}

interface GameCompletionModalProps {
  open: boolean;
  result: GameResult | null;
  onPlayAgain: () => void;
  onChangeDifficulty: () => void;
  onBackToPlayground: () => void;
}

export function GameCompletionModal({
  open,
  result,
  onPlayAgain,
  onChangeDifficulty,
  onBackToPlayground,
}: GameCompletionModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const shareTimerRef = useRef<number | null>(null);
  const [share, setShare] = useState<{ id: string; state: ShareState }>({
    id: '',
    state: 'idle',
  });

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const first = panel.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? panel).focus({ preventScroll: true });
    }, 70);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onBackToPlayground();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (node) => node.offsetParent !== null || node === document.activeElement
      );
      if (nodes.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open, onBackToPlayground]);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
    };
  }, []);

  if (!open || !result || typeof document === 'undefined') return null;

  const config = DIFFICULTY_MAP[result.difficulty];
  const RatingIcon = RATING_ICON[result.performance.key];
  const ratingClass = RATING_CLASS[result.performance.key];
  const shareState: ShareState = share.id === result.id ? share.state : 'idle';

  const queueShareReset = () => {
    if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
    shareTimerRef.current = window.setTimeout(
      () => setShare({ id: result.id, state: 'idle' }),
      3200
    );
  };

  const handleShare = async () => {
    const origin = window.location.origin;
    const text = buildShareText(result, origin);
    const url = `${origin}/playground`;

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'NathLee Flip & Match', text, url });
        setShare({ id: result.id, state: 'shared' });
        queueShareReset();
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        fallbackCopy(text);
      }
      setShare({ id: result.id, state: 'copied' });
    } catch {
      try {
        fallbackCopy(text);
        setShare({ id: result.id, state: 'copied' });
      } catch {
        setShare({ id: result.id, state: 'error' });
      }
    }
    queueShareReset();
  };

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-5">
      <div
        aria-hidden="true"
        className={`absolute inset-0 ${styles.completionBackdrop}`}
      />
      <Confetti />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="completion-title"
        aria-describedby="completion-description"
        tabIndex={-1}
        className={`nathlee-modal-surface nathlee-modal-mobile-sheet ${styles.completionPanel}`}
      >
        <button
          type="button"
          onClick={onBackToPlayground}
          aria-label="Close results and return to the playground"
          className="nathlee-btn-icon absolute right-4 top-4 !h-9 !w-9"
        >
          <X className="h-4 w-4" />
        </button>

        <div className={styles.completionTop}>
          <span className={styles.completionEyebrow}>
            <Sparkles className="h-3 w-3" />
            Round complete · {config.label}
          </span>
          <h2 id="completion-title" className={styles.completionTitle}>
            You did it!
          </h2>
          <span className={styles.completionScore}>{formatScore(result.score)}</span>
          <span className={styles.completionScoreLabel}>Final score</span>

          <span className={`${styles.ratingBadge} ${ratingClass ? styles[ratingClass] : ''}`}>
            <RatingIcon className="h-3.5 w-3.5" />
            {result.performance.label}
          </span>
          <p id="completion-description" className={styles.completionBlurb}>
            {result.performance.blurb}
            {result.pairs === 10
              ? ' Full collection cleared: all ten pairs found.'
              : ''}
          </p>
          <span className="mt-2 block text-[9px] font-semibold uppercase tracking-[0.12em] text-[#A1A1AA] tabular-nums">
            Match points {formatScore(result.matchScore)} + completion bonus{' '}
            {formatScore(result.completionBonus)}
          </span>
        </div>

        <div className={styles.completionStats}>
          <div className={styles.completionStat}>
            <span className={styles.completionStatLabel}>Completion time</span>
            <span className={styles.completionStatValue}>{formatDuration(result.elapsedMs)}</span>
            <span className={styles.completionStatSub}>Par {config.parSeconds}s</span>
          </div>
          <div className={styles.completionStat}>
            <span className={styles.completionStatLabel}>Total moves</span>
            <span className={styles.completionStatValue}>{result.moves}</span>
            <span className={styles.completionStatSub}>
              {result.misses} {result.misses === 1 ? 'miss' : 'misses'}
            </span>
          </div>
          <div className={styles.completionStat}>
            <span className={styles.completionStatLabel}>Accuracy</span>
            <span className={styles.completionStatValue}>{formatAccuracy(result.accuracy)}</span>
            <span className={styles.completionStatSub}>
              {result.matches} of {result.moves} attempts
            </span>
          </div>
          <div className={styles.completionStat}>
            <span className={styles.completionStatLabel}>Correct matches</span>
            <span className={styles.completionStatValue}>
              {result.matches}/{result.pairs}
            </span>
            <span className={styles.completionStatSub}>Pairs found</span>
          </div>
          <div className={styles.completionStat}>
            <span className={styles.completionStatLabel}>Best streak</span>
            <span className={styles.completionStatValue}>{result.bestStreak}</span>
            <span className={styles.completionStatSub}>Consecutive matches</span>
          </div>
          <div className={styles.completionStat}>
            <span className={styles.completionStatLabel}>Hints used</span>
            <span className={styles.completionStatValue}>{result.hintsUsed}</span>
            <span className={styles.completionStatSub}>
              {result.hintsUsed === 0 ? 'No hints used' : '−25 pts each'}
            </span>
          </div>
        </div>

        <div className={styles.completionActions}>
          <button
            type="button"
            onClick={onPlayAgain}
            className="nathlee-btn-primary h-11 px-4 text-[10px]"
          >
            <Play className="h-3.5 w-3.5" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onChangeDifficulty}
            className="nathlee-btn-secondary h-11 px-4 text-[10px]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Change Difficulty
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="nathlee-btn-secondary h-11 px-4 text-[10px]"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share Result
          </button>
          <button
            type="button"
            onClick={onBackToPlayground}
            className="nathlee-btn-secondary h-11 px-4 text-[10px]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Back to Playground
          </button>
        </div>

        <span className={styles.completionNote}>
          <ShieldCheck className="h-3 w-3" />
          Saved to this device&apos;s local leaderboard
        </span>

        {shareState !== 'idle' && (
          <span className={styles.shareFeedback} role="status">
            {shareState === 'shared'
              ? 'Shared'
              : shareState === 'copied'
                ? 'Result copied to clipboard'
                : 'Sharing is unavailable in this browser'}
          </span>
        )}
      </div>
    </div>,
    document.body
  );
}
