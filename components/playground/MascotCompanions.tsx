'use client';

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Image from 'next/image';
import { ArrowUp, Hand, Music2 } from 'lucide-react';
import {
  MASCOT_ASSETS,
  MASCOT_IMAGE_SIZE,
  MASCOT_POSES,
  type MascotId,
  type MascotPose,
} from '@/lib/playground/gameHub';
import styles from './playground.module.css';

type ActivePose = Exclude<MascotPose, 'idle'>;

interface MascotState {
  pose: MascotPose;
  /** Monotonic counter incremented per active action so VFX bursts replay cleanly. */
  actionSeq: number;
  /** True when the current action was triggered by the user (shows quick reaction tag). */
  userTriggered: boolean;
}

/**
 * Duration each action choreography plays before returning to idle.
 * Matched to each character's CSS keyframe lengths in playground.module.css.
 */
const POSE_DURATION_MS: Record<MascotId, Record<ActivePose, number>> = {
  nathy: {
    dance: 2700, // 0.54s × 5 beats
    jump: 1120,
    wave: 2100, // 0.7s × 3 waves
  },
  leelie: {
    dance: 3300, // 0.66s × 5 beats
    jump: 1220,
    wave: 2340, // 0.78s × 3 waves
  },
};

const ACTIVE_POSES: readonly ActivePose[] = ['dance', 'wave', 'jump'];

/** Calm autonomous timing so mascots feel alive without stealing focus. */
const FIRST_DELAY_MS = [2800, 4800] as const;
const QUIET_GAP_MS = [5200, 9600] as const;
const SYNC_DANCE_CHANCE = 0.36;

/** Cooldown guard after an action settles so rapid clicks never glitch transforms. */
const SETTLE_LOCK_MS = 120;

const MASCOT_META: Record<
  MascotId,
  {
    name: string;
    role: string;
    accentClass: string;
    emblem: Record<ActivePose, string>;
    ariaWave: string;
  }
> = {
  nathy: {
    name: 'NATHY',
    role: 'Playful Bunny',
    accentClass: styles.mascotNathy,
    emblem: {
      wave: 'Hey!',
      dance: '♪ Vibe',
      jump: 'Boing!',
    },
    ariaWave: 'Wave hello to NATHY',
  },
  leelie: {
    name: 'LEELIE',
    role: 'Dreamy Unicorn',
    accentClass: styles.mascotLeelie,
    emblem: {
      wave: 'Hi~',
      dance: '♫ Sway',
      jump: 'Hop!',
    },
    ariaWave: 'Wave hello to LEELIE',
  },
};

const MASCOT_SIZES =
  '(max-width: 639px) 92px, (max-width: 1359px) 156px, 168px';

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Interactive 2D animated mascot companions for the NathLee Game Hub.
 *
 * Uses the existing local PNG poses (`idle`, `dance`, `jump`, `wave`) layered
 * inside decoupled CSS animation rigs (contact shadow, idle float/breathing,
 * hover reaction, character-specific choreography, and lightweight VFX).
 *
 * - Clicking either mascot triggers a wave.
 * - Hovering or focusing reveals compact Wave / Dance / Jump controls.
 * - Rapid clicks during an active animation are safely ignored to prevent
 *   transform glitches or timer conflicts.
 * - Respects `prefers-reduced-motion`.
 */
export function MascotCompanions({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { state, reducedMotion, triggerAction } = useMascotController();

  return (
    <div className={`${styles.heroStage} ${className}`}>
      <Mascot
        id="nathy"
        state={state.nathy}
        reducedMotion={reducedMotion}
        onAction={triggerAction}
        className={styles.heroMascotLeft}
      />

      <div className={styles.heroStageCenter}>{children}</div>

      <Mascot
        id="leelie"
        state={state.leelie}
        reducedMotion={reducedMotion}
        onAction={triggerAction}
        className={styles.heroMascotRight}
      />
    </div>
  );
}

/** Standalone mascot artwork, also reused by the Coming Soon concept cards. */
export function MascotArtwork({
  id,
  pose,
  sizes,
  className = '',
  loading = 'eager',
}: {
  id: MascotId;
  pose: MascotPose;
  sizes: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}) {
  return (
    <span className={`${styles.mascotFrame} ${className}`} data-pose={pose}>
      <Image
        src={MASCOT_ASSETS[id].poseSrc[pose]}
        alt=""
        width={MASCOT_IMAGE_SIZE.width}
        height={MASCOT_IMAGE_SIZE.height}
        sizes={sizes}
        loading={loading}
        draggable={false}
        className={styles.mascotStill}
      />
    </span>
  );
}

function Mascot({
  id,
  state,
  reducedMotion,
  onAction,
  className,
}: {
  id: MascotId;
  state: MascotState;
  reducedMotion: boolean;
  onAction: (id: MascotId, pose: ActivePose) => void;
  className: string;
}) {
  const { pose, actionSeq, userTriggered } = state;
  const assets = MASCOT_ASSETS[id];
  const meta = MASCOT_META[id];
  const isActive = pose !== 'idle';
  const [hovered, setHovered] = useState(false);

  const handleStageClick = useCallback(() => {
    onAction(id, 'wave');
  }, [id, onAction]);

  const poseClass =
    pose === 'dance'
      ? styles.mascotPoseDance
      : pose === 'jump'
        ? styles.mascotPoseJump
        : pose === 'wave'
          ? styles.mascotPoseWave
          : styles.mascotPoseIdle;

  const shadowPoseClass =
    pose === 'dance'
      ? styles.mascotShadowDance
      : pose === 'jump'
        ? styles.mascotShadowJump
        : pose === 'wave'
          ? styles.mascotShadowWave
          : styles.mascotShadowIdle;

  return (
    <div
      className={`${styles.mascot} ${meta.accentClass} ${className}`}
      data-mascot={id}
      data-pose={pose}
      data-active={isActive ? 'true' : 'false'}
      data-hovered={hovered ? 'true' : 'false'}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      {/* Subtle character-tinted ground halo */}
      <span className={styles.mascotAura} aria-hidden="true" />

      {/* Ground alignment wrapper so NATHY and LEELIE share the same floor plane */}
      <span
        className={`${styles.mascotFloorAlign} ${
          id === 'nathy'
            ? styles.mascotFloorAlignNathy
            : styles.mascotFloorAlignLeelie
        }`}
      >
        {/* Quick game-style reaction badge on user-triggered poses */}
        {isActive && userTriggered && (
          <span
            key={`${id}-bubble-${actionSeq}`}
            className={styles.mascotBubble}
            aria-hidden="true"
          >
            {meta.emblem[pose]}
          </span>
        )}

        {/* Main interactive hit target — click triggers a wave */}
        <button
          type="button"
          onClick={handleStageClick}
          aria-label={meta.ariaWave}
          aria-busy={isActive}
          title={`${meta.name} — Click to wave!`}
          className={styles.mascotHitbox}
        >
          {/* Dynamic ground shadow calibrated to shared feet baseline */}
          <span
            className={`${styles.mascotShadow} ${shadowPoseClass}`}
            aria-hidden="true"
          />

          {/* Layer 1: ambient float & breathing (paused smoothly during active poses) */}
          <span
            className={`${styles.mascotFloat} ${
              id === 'leelie' ? styles.mascotFloatLeelie : styles.mascotFloatNathy
            } ${isActive ? styles.mascotFloatPaused : ''}`}
            aria-hidden="true"
          >
            {/* Layer 2: hover perk-up & press anticipation */}
            <span className={styles.mascotHoverRig}>
              {/* Layer 3: character choreography (wave / dance / jump / idle) */}
              <span className={`${styles.mascotBody} ${poseClass}`}>
                {MASCOT_POSES.map((candidate) => {
                  const isLeelieWaveBase =
                    id === 'leelie' && pose === 'wave' && candidate === 'idle';
                  const isLeelieWaveArm =
                    id === 'leelie' && pose === 'wave' && candidate === 'wave';

                  return (
                    <Image
                      key={candidate}
                      src={assets.poseSrc[candidate]}
                      alt=""
                      width={MASCOT_IMAGE_SIZE.width}
                      height={MASCOT_IMAGE_SIZE.height}
                      sizes={MASCOT_SIZES}
                      loading="eager"
                      draggable={false}
                      className={`${styles.mascotImage} ${
                        candidate === pose || isLeelieWaveBase
                          ? styles.mascotImageActive
                          : ''
                      } ${isLeelieWaveArm ? styles.mascotImageWaveArm : ''}`}
                    />
                  );
                })}
              </span>
            </span>
          </span>

          {/* Layer 4: lightweight action VFX & particles */}
          {!reducedMotion && (
            <MascotVfx
              key={`${id}-vfx-${actionSeq}`}
              id={id}
              pose={pose}
              hovered={hovered}
            />
          )}
        </button>
      </span>

      {/* Compact action dock for Wave / Dance / Jump */}
      <div
        className={styles.mascotDock}
        role="group"
        aria-label={`${meta.name} animations`}
      >
        <button
          type="button"
          onClick={() => onAction(id, 'wave')}
          disabled={isActive}
          aria-label={`Make ${meta.name} wave`}
          aria-pressed={pose === 'wave'}
          title="Wave"
          className={`${styles.mascotActionBtn} ${
            pose === 'wave' ? styles.mascotActionBtnActive : ''
          }`}
        >
          <Hand className={styles.mascotActionIcon} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onAction(id, 'dance')}
          disabled={isActive}
          aria-label={`Make ${meta.name} dance`}
          aria-pressed={pose === 'dance'}
          title="Dance"
          className={`${styles.mascotActionBtn} ${
            pose === 'dance' ? styles.mascotActionBtnActive : ''
          }`}
        >
          <Music2 className={styles.mascotActionIcon} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onAction(id, 'jump')}
          disabled={isActive}
          aria-label={`Make ${meta.name} jump`}
          aria-pressed={pose === 'jump'}
          title="Jump"
          className={`${styles.mascotActionBtn} ${
            pose === 'jump' ? styles.mascotActionBtnActive : ''
          }`}
        >
          <ArrowUp className={styles.mascotActionIcon} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * Pure CSS particles tuned to each pose and character personality.
 * Zero canvas overhead, zero layout shift, GPU-composited transforms only.
 */
function MascotVfx({
  id,
  pose,
  hovered,
}: {
  id: MascotId;
  pose: MascotPose;
  hovered: boolean;
}) {
  if (pose === 'idle' && !hovered) return null;

  if (pose === 'idle' && hovered) {
    return (
      <span className={styles.vfxLayer} aria-hidden="true">
        <span className={`${styles.vfxSpark} ${styles.vfxHoverA}`}>✦</span>
        <span className={`${styles.vfxSpark} ${styles.vfxHoverB}`}>✧</span>
      </span>
    );
  }

  if (pose === 'wave') {
    return (
      <span className={styles.vfxLayer} aria-hidden="true">
        <span className={`${styles.vfxSpark} ${styles.vfxWaveA}`}>✦</span>
        <span className={`${styles.vfxSpark} ${styles.vfxWaveB}`}>
          {id === 'leelie' ? '♥' : '✧'}
        </span>
        <span className={`${styles.vfxSpark} ${styles.vfxWaveC}`}>•</span>
      </span>
    );
  }

  if (pose === 'dance') {
    return (
      <span className={styles.vfxLayer} aria-hidden="true">
        <span className={`${styles.vfxNote} ${styles.vfxDanceA}`}>♪</span>
        <span className={`${styles.vfxNote} ${styles.vfxDanceB}`}>♫</span>
        <span className={`${styles.vfxSpark} ${styles.vfxDanceC}`}>✦</span>
        <span className={`${styles.vfxSpark} ${styles.vfxDanceD}`}>✧</span>
      </span>
    );
  }

  // jump
  return (
    <span className={styles.vfxLayer} aria-hidden="true">
      <span className={`${styles.vfxDust} ${styles.vfxDustLeft}`} />
      <span className={`${styles.vfxDust} ${styles.vfxDustRight}`} />
      <span className={`${styles.vfxSpark} ${styles.vfxJumpA}`}>✦</span>
      <span className={`${styles.vfxSpark} ${styles.vfxJumpB}`}>✧</span>
    </span>
  );
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener('change', onStoreChange);
  return () => mq.removeEventListener('change', onStoreChange);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

function useMascotController(): {
  state: Record<MascotId, MascotState>;
  reducedMotion: boolean;
  triggerAction: (id: MascotId, pose: ActivePose) => void;
} {
  const [state, setState] = useState<Record<MascotId, MascotState>>({
    nathy: { pose: 'idle', actionSeq: 0, userTriggered: false },
    leelie: { pose: 'idle', actionSeq: 0, userTriggered: false },
  });
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const stateRef = useRef(state);
  const reducedMotionRef = useRef(false);
  const lockedUntilRef = useRef<Record<MascotId, number>>({ nathy: 0, leelie: 0 });
  const lastPoseRef = useRef<Record<MascotId, ActivePose | null>>({
    nathy: null,
    leelie: null,
  });
  const timersRef = useRef<Record<MascotId, number | null>>({
    nathy: null,
    leelie: null,
  });
  const partnerTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const clearTimer = useCallback((id: MascotId) => {
    const timer = timersRef.current[id];
    if (timer !== null) {
      window.clearTimeout(timer);
      timersRef.current[id] = null;
    }
  }, []);

  const clearPartnerTimer = useCallback(() => {
    if (partnerTimerRef.current !== null) {
      window.clearTimeout(partnerTimerRef.current);
      partnerTimerRef.current = null;
    }
  }, []);

  const applyState = useCallback((id: MascotId, next: MascotState) => {
    stateRef.current = { ...stateRef.current, [id]: next };
    setState((prev) => ({ ...prev, [id]: next }));
  }, []);

  const scheduleNextRef = useRef<(id: MascotId, first?: boolean) => void>(
    () => {}
  );

  const perform = useCallback(
    (id: MascotId, pose: ActivePose, userTriggered: boolean) => {
      if (!mountedRef.current) return;
      const now = Date.now();
      if (stateRef.current[id].pose !== 'idle') return;
      if (now < lockedUntilRef.current[id]) return;

      clearTimer(id);
      lastPoseRef.current[id] = pose;

      const duration = reducedMotionRef.current
        ? Math.min(POSE_DURATION_MS[id][pose], 1400)
        : POSE_DURATION_MS[id][pose];

      lockedUntilRef.current[id] = now + duration + SETTLE_LOCK_MS;

      applyState(id, {
        pose,
        actionSeq: stateRef.current[id].actionSeq + 1,
        userTriggered,
      });

      timersRef.current[id] = window.setTimeout(() => {
        timersRef.current[id] = null;
        if (!mountedRef.current) return;
        applyState(id, {
          pose: 'idle',
          actionSeq: stateRef.current[id].actionSeq,
          userTriggered: false,
        });
        if (!reducedMotionRef.current) {
          scheduleNextRef.current(id, false);
        }
      }, duration);
    },
    [applyState, clearTimer]
  );

  const triggerAction = useCallback(
    (id: MascotId, pose: ActivePose) => {
      perform(id, pose, true);
      // If the user starts a dance, occasionally invite the partner to join in!
      if (pose === 'dance' && !reducedMotionRef.current) {
        const partner: MascotId = id === 'nathy' ? 'leelie' : 'nathy';
        if (stateRef.current[partner].pose === 'idle' && Math.random() < 0.45) {
          clearPartnerTimer();
          partnerTimerRef.current = window.setTimeout(() => {
            partnerTimerRef.current = null;
            if (
              mountedRef.current &&
              !reducedMotionRef.current &&
              stateRef.current[partner].pose === 'idle'
            ) {
              perform(partner, 'dance', false);
            }
          }, 180);
        }
      }
    },
    [clearPartnerTimer, perform]
  );

  useEffect(() => {
    mountedRef.current = true;
    reducedMotionRef.current = reducedMotion;

    const pickPose = (id: MascotId): ActivePose => {
      const previous = lastPoseRef.current[id];
      const pool = ACTIVE_POSES.filter((candidate) => candidate !== previous);
      return pool[Math.floor(Math.random() * pool.length)] ?? 'wave';
    };

    const scheduleNext = (id: MascotId, first = false) => {
      if (!mountedRef.current || reducedMotionRef.current) return;
      clearTimer(id);
      const [min, max] = first ? FIRST_DELAY_MS : QUIET_GAP_MS;
      const delay = randomBetween(min, max);

      timersRef.current[id] = window.setTimeout(() => {
        timersRef.current[id] = null;
        if (!mountedRef.current || reducedMotionRef.current) return;
        if (stateRef.current[id].pose !== 'idle') return;

        const pose = pickPose(id);
        const partner: MascotId = id === 'nathy' ? 'leelie' : 'nathy';

        perform(id, pose, false);

        if (
          pose === 'dance' &&
          stateRef.current[partner].pose === 'idle' &&
          Math.random() < SYNC_DANCE_CHANCE
        ) {
          perform(partner, 'dance', false);
        }
      }, delay);
    };

    scheduleNextRef.current = scheduleNext;

    const resetToIdle = () => {
      clearTimer('nathy');
      clearTimer('leelie');
      clearPartnerTimer();
      lockedUntilRef.current = { nathy: 0, leelie: 0 };
      if (stateRef.current.nathy.pose !== 'idle') {
        applyState('nathy', {
          pose: 'idle',
          actionSeq: stateRef.current.nathy.actionSeq,
          userTriggered: false,
        });
      }
      if (stateRef.current.leelie.pose !== 'idle') {
        applyState('leelie', {
          pose: 'idle',
          actionSeq: stateRef.current.leelie.actionSeq,
          userTriggered: false,
        });
      }
    };

    if (reducedMotion) {
      resetToIdle();
    } else {
      scheduleNext('nathy', true);
      scheduleNext('leelie', true);
    }

    return () => {
      mountedRef.current = false;
      clearTimer('nathy');
      clearTimer('leelie');
      clearPartnerTimer();
    };
  }, [applyState, clearPartnerTimer, clearTimer, perform, reducedMotion]);

  return { state, reducedMotion, triggerAction };
}
