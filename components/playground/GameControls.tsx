'use client';

import React from 'react';
import {
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameStatus } from '@/lib/playground/types';

interface GameControlsProps {
  status: GameStatus;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

const CONTROL =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.045] text-white/60 transition-colors duration-200 hover:border-white/25 hover:bg-white/[0.09] hover:text-white disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E9E6F] sm:h-9 sm:w-9';

export function GameControls({
  status,
  soundEnabled,
  onToggleSound,
  onPause,
  onResume,
  onRestart,
  onExit,
}: GameControlsProps) {
  const inRound = status === 'playing' || status === 'paused';
  const hasRound = inRound || status === 'complete';

  return (
    <div className="flex items-center gap-1 sm:gap-1.5">
      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={soundEnabled}
        aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
        title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
        className={CONTROL}
      >
        {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>

      {inRound && (
        <button
          type="button"
          onClick={status === 'playing' ? onPause : onResume}
          aria-label={status === 'playing' ? 'Pause game' : 'Resume game'}
          title={status === 'playing' ? 'Pause' : 'Resume'}
          className={CONTROL}
        >
          {status === 'playing' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      )}

      {hasRound && (
        <button
          type="button"
          onClick={onRestart}
          aria-label="Restart round"
          title="Restart round"
          className={CONTROL}
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      )}

      {inRound && (
        <button
          type="button"
          onClick={onExit}
          aria-label="Exit to the playground lobby"
          title="Exit to lobby"
          className={CONTROL}
        >
          <LogOut className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
