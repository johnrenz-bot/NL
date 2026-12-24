'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowUp,
  Hand,
  MessageCircle,
  Moon,
  Music2,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  MASCOT_ASSETS,
  MASCOT_IMAGE_SIZE,
  PLAYROOM_TOYS,
  type MascotId,
  type PlayroomToyId,
} from '@/lib/playground/gameHub';
import {
  BANTER_PAIRS,
  CONTROL_REACTIONS,
  LEELIE_LINES,
  NATHY_LINES,
  REACTION_TO_OTHER_CLICK,
  TOY_REACTIONS,
  pickNonRepeating,
  type DialogueLine,
  type LeelieMood,
  type NathyMood,
  type PlayroomControl,
} from '@/lib/playground/mascotDialogue';
import styles from './playground.module.css';

interface Position {
  x: number; // percentage 0..100 within stage
  y: number; // percentage 0..100 within stage
}

interface CharacterState {
  pos: Position;
  line: DialogueLine;
  speaking: boolean;
  dragging: boolean;
  sleeping: boolean;
  /** One-off action render (toy reaction) that overrides the pose. */
  actionSrc: string | null;
}

/** One entry per toy type: the record itself guarantees a single instance. */
interface ToyState {
  x: number;
  y: number;
  dragging: boolean;
  /** Hidden while its reaction render (which already contains the prop) plays. */
  hidden: boolean;
}

type ToyMap = Partial<Record<PlayroomToyId, ToyState>>;

type DragState =
  | {
      kind: 'mascot';
      id: MascotId;
      startX: number;
      startY: number;
      offsetX: number;
      offsetY: number;
      moved: boolean;
    }
  | {
      kind: 'toy';
      toyId: PlayroomToyId;
      startX: number;
      startY: number;
      offsetX: number;
      offsetY: number;
    };

/** The animated meadow that sets the scene behind the companions. */
const STAGE_BACKGROUND_SRC = '/images/Game/Character/Background/starry_meadow.gif';

const MASCOT_IDS = ['nathy', 'leelie'] as const;

/** Default spots, kept clear of the floating dock at the bottom. */
const DEFAULT_POSITIONS: Record<MascotId, Position> = {
  nathy: { x: 28, y: 58 },
  leelie: { x: 72, y: 60 },
};

/** Where each toy lands when spawned (above the dock, on the meadow). */
const TOY_HOMES: Record<PlayroomToyId, Position> = {
  ball: { x: 46, y: 64 },
  flower: { x: 32, y: 70 },
  guitar: { x: 68, y: 70 },
  sweater: { x: 54, y: 72 },
};

const TOY_BY_ID = new Map(PLAYROOM_TOYS.map((toy) => [toy.id, toy]));

/** Gap between the mascot and its speech bubble (matches `bottom-[calc(100%+0.45rem)]`). */
const BUBBLE_GAP_PX = 7;
/** Breathing room between the mascot and the play-area edges. */
const STAGE_PADDING_PX = 6;
/** Space kept free above the floating dock so it never covers anyone. */
const DOCK_CLEARANCE_PX = 16;
/** How long a toy reaction render stays on screen. */
const ACTION_MS = 3400;
/** Toy-to-character distance that enables an interaction. */
const NEAR_RADIUS_PX = 135;

const CONTROL_META: { id: PlayroomControl; label: string; Icon: typeof Hand }[] = [
  { id: 'wave', label: 'Wave', Icon: Hand },
  { id: 'dance', label: 'Dance', Icon: Music2 },
  { id: 'jump', label: 'Jump', Icon: ArrowUp },
  { id: 'sleep', label: 'Sleep', Icon: Moon },
  { id: 'wake', label: 'Wake up', Icon: Sun },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickLine(
  pool: readonly DialogueLine[] | undefined,
  last: string | null
): DialogueLine | null {
  if (!pool || pool.length === 0) return null;
  return pickNonRepeating(pool, last);
}

export function InteractiveMascotStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  // One entry per active pointer so two fingers can drag two things at once.
  const dragsRef = useRef(new Map<number, DragState>());
  const lastTextRef = useRef<Record<MascotId, string | null>>({
    nathy: null,
    leelie: null,
  });
  const replyTimerRef = useRef<number | null>(null);
  const hideTimersRef = useRef<Record<MascotId, number | null>>({
    nathy: null,
    leelie: null,
  });
  const actionTimersRef = useRef<Record<MascotId, number | null>>({
    nathy: null,
    leelie: null,
  });

  const [chars, setChars] = useState<Record<MascotId, CharacterState>>({
    nathy: {
      pos: DEFAULT_POSITIONS.nathy,
      line: { text: 'Hala, andito ka na pala! Tara, laro tayo!', pose: 'wave', mood: 'happy' },
      speaking: true,
      dragging: false,
      sleeping: false,
      actionSrc: null,
    },
    leelie: {
      pos: DEFAULT_POSITIONS.leelie,
      line: { text: 'Hello... nandito lang ako.', pose: 'idle', mood: 'idle' },
      speaking: true,
      dragging: false,
      sleeping: false,
      actionSrc: null,
    },
  });
  const [toys, setToys] = useState<ToyMap>({});
  const [near, setNear] = useState<{ toyId: PlayroomToyId; mascotId: MascotId } | null>(null);

  // Mirrors for pointer handlers that run outside the render that created them.
  const charsRef = useRef(chars);
  const nearRef = useRef(near);
  useEffect(() => {
    charsRef.current = chars;
  }, [chars]);

  const updateNear = useCallback(
    (value: { toyId: PlayroomToyId; mascotId: MascotId } | null) => {
      nearRef.current = value;
      setNear(value);
    },
    []
  );

  const anySleeping = chars.nathy.sleeping || chars.leelie.sleeping;

  /* ---------------- dialogue / timers ---------------- */

  const clearTimers = useCallback(() => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    for (const id of MASCOT_IDS) {
      const hide = hideTimersRef.current[id];
      if (hide !== null) {
        window.clearTimeout(hide);
        hideTimersRef.current[id] = null;
      }
      const action = actionTimersRef.current[id];
      if (action !== null) {
        window.clearTimeout(action);
        actionTimersRef.current[id] = null;
      }
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const speak = useCallback((id: MascotId, line: DialogueLine, durationMs = 4200) => {
    lastTextRef.current[id] = line.text;
    setChars((prev) => ({
      ...prev,
      [id]: { ...prev[id], line, speaking: true },
    }));

    const existing = hideTimersRef.current[id];
    if (existing !== null) window.clearTimeout(existing);
    hideTimersRef.current[id] = window.setTimeout(() => {
      hideTimersRef.current[id] = null;
      setChars((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          speaking: false,
          line: { ...prev[id].line, pose: 'idle', mood: 'idle' },
        },
      }));
    }, durationMs);
  }, []);

  const triggerClick = useCallback(
    (id: MascotId) => {
      if (charsRef.current[id].sleeping) return;
      const other: MascotId = id === 'nathy' ? 'leelie' : 'nathy';

      if (id === 'nathy') {
        const moods: NathyMood[] = ['happy', 'teasing', 'excited', 'soft'];
        const chosenMood = moods[Math.floor(Math.random() * moods.length)];
        const line = pickNonRepeating(NATHY_LINES[chosenMood], lastTextRef.current.nathy);
        speak('nathy', line);
      } else {
        const moods: LeelieMood[] = ['happy', 'sleepy', 'comforting', 'surprised'];
        const chosenMood = moods[Math.floor(Math.random() * moods.length)];
        const line = pickNonRepeating(LEELIE_LINES[chosenMood], lastTextRef.current.leelie);
        speak('leelie', line);
      }

      // Occasionally let the companion react naturally
      if (Math.random() < 0.65 && !charsRef.current[other].sleeping) {
        if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
        replyTimerRef.current = window.setTimeout(() => {
          replyTimerRef.current = null;
          if (charsRef.current[other].sleeping) return;
          const reply = pickNonRepeating(
            REACTION_TO_OTHER_CLICK[other],
            lastTextRef.current[other]
          );
          speak(other, reply);
        }, 700);
      }
    },
    [speak]
  );

  const handleBanter = useCallback(() => {
    if (charsRef.current.nathy.sleeping || charsRef.current.leelie.sleeping) return;
    const pair = BANTER_PAIRS[Math.floor(Math.random() * BANTER_PAIRS.length)];
    speak(pair.speaker, pair.line, 4600);
    if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      speak(pair.replySpeaker, pair.reply, 4600);
    }, 950);
  }, [speak]);

  /* ---------------- pose / sleep controls ---------------- */

  /** Restores every toy hidden by a playing action. */
  const unhideToys = useCallback(() => {
    setToys((prev) => {
      let changed = false;
      const next: ToyMap = { ...prev };
      for (const toy of PLAYROOM_TOYS) {
        const state = next[toy.id];
        if (state?.hidden) {
          next[toy.id] = { ...state, hidden: false };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const clearActions = useCallback(() => {
    for (const id of MASCOT_IDS) {
      const timer = actionTimersRef.current[id];
      if (timer !== null) {
        window.clearTimeout(timer);
        actionTimersRef.current[id] = null;
      }
    }
    setChars((prev) => ({
      nathy: prev.nathy.actionSrc ? { ...prev.nathy, actionSrc: null } : prev.nathy,
      leelie: prev.leelie.actionSrc ? { ...prev.leelie, actionSrc: null } : prev.leelie,
    }));
    unhideToys();
  }, [unhideToys]);

  const handleControl = useCallback(
    (control: PlayroomControl) => {
      clearActions();

      if (control === 'sleep') {
        if (charsRef.current.nathy.sleeping) return;
        setChars((prev) => ({
          nathy: { ...prev.nathy, sleeping: true, dragging: false, actionSrc: null },
          leelie: { ...prev.leelie, sleeping: true, dragging: false, actionSrc: null },
        }));
        for (const id of MASCOT_IDS) {
          const line = pickLine(CONTROL_REACTIONS.sleep[id], lastTextRef.current[id]);
          if (line) speak(id, line, 3200);
        }
        return;
      }

      if (control === 'wake') {
        if (!charsRef.current.nathy.sleeping && !charsRef.current.leelie.sleeping) return;
        setChars((prev) => ({
          nathy: { ...prev.nathy, sleeping: false },
          leelie: { ...prev.leelie, sleeping: false },
        }));
        for (const id of MASCOT_IDS) {
          const line = pickLine(CONTROL_REACTIONS.wake[id], lastTextRef.current[id]);
          if (line) speak(id, line, 3600);
        }
        return;
      }

      // Wave / Dance / Jump: a quick pose for both companions
      if (charsRef.current.nathy.sleeping) return;
      for (const id of MASCOT_IDS) {
        const line = pickLine(CONTROL_REACTIONS[control][id], lastTextRef.current[id]);
        if (line) speak(id, line, 3600);
      }
    },
    [clearActions, speak]
  );

  const handleReset = useCallback(() => {
    clearTimers();
    dragsRef.current.clear();
    updateNear(null);
    setChars((prev) => ({
      nathy: {
        ...prev.nathy,
        pos: DEFAULT_POSITIONS.nathy,
        dragging: false,
        actionSrc: null,
        line: { text: 'Back to base! Ready na ulit.', pose: 'wave', mood: 'happy' },
        speaking: true,
      },
      leelie: {
        ...prev.leelie,
        pos: DEFAULT_POSITIONS.leelie,
        dragging: false,
        actionSrc: null,
        line: { text: 'Mmm, nice spot ulit.', pose: 'idle', mood: 'sleepy' },
        speaking: true,
      },
    }));
  }, [clearTimers, updateNear]);

  /* ---------------- toys ---------------- */

  /**
   * Spawns the toy, or brings the existing single instance back to its home
   * spot. The ToyMap keyed by toy id makes duplicates impossible.
   */
  const spawnToy = useCallback((toyId: PlayroomToyId) => {
    const home = TOY_HOMES[toyId];
    setToys((prev) => {
      const existing = prev[toyId];
      // Ignore while the reaction render is playing: the prop is already on screen.
      if (existing?.hidden) return prev;
      return {
        ...prev,
        [toyId]: {
          x: clamp(home.x, 12, 88),
          y: clamp(home.y, 24, 71),
          dragging: false,
          hidden: false,
        },
      };
    });
  }, []);

  const triggerToyReaction = useCallback(
    (toyId: PlayroomToyId, mascotId: MascotId) => {
      if (charsRef.current[mascotId].sleeping) return;
      if (actionTimersRef.current[mascotId] !== null) return;

      const definition = TOY_BY_ID.get(toyId);
      const actionId = definition?.reactions[mascotId];
      if (!definition || !actionId) return;
      const actionSrc = MASCOT_ASSETS[mascotId].actionSrc[actionId];
      if (!actionSrc) return;

      const line = pickLine(TOY_REACTIONS[toyId]?.[mascotId], lastTextRef.current[mascotId]);
      if (line) speak(mascotId, line, ACTION_MS);

      setChars((prev) => ({
        ...prev,
        [mascotId]: { ...prev[mascotId], actionSrc },
      }));
      // The action render already includes the prop: hide the standalone toy.
      setToys((prev) =>
        prev[toyId] ? { ...prev, [toyId]: { ...prev[toyId]!, hidden: true } } : prev
      );

      actionTimersRef.current[mascotId] = window.setTimeout(() => {
        actionTimersRef.current[mascotId] = null;
        setChars((prev) => ({
          ...prev,
          [mascotId]: { ...prev[mascotId], actionSrc: null },
        }));
        setToys((prev) =>
          prev[toyId]
            ? { ...prev, [toyId]: { ...prev[toyId]!, hidden: false } }
            : prev
        );
      }, ACTION_MS);
    },
    [speak]
  );

  /* ---------------- dragging ---------------- */

  /**
   * Allowed centre range (in %) so the element (and its speech bubble, when it
   * has one) stays inside the play area and above the floating dock.
   */
  const getDragBounds = useCallback((el: HTMLElement, bubbleHeight: number) => {
    const stage = stageRef.current;
    if (!stage) return { minX: 0, maxX: 100, minY: 0, maxY: 100 };
    const stageRect = stage.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    if (!stageRect.width || !stageRect.height) {
      return { minX: 0, maxX: 100, minY: 0, maxY: 100 };
    }
    const dockReserve = (dockRef.current?.offsetHeight ?? 0) + DOCK_CLEARANCE_PX;
    const halfW = rect.width / 2;
    const halfH = rect.height / 2;
    const minX = ((halfW + STAGE_PADDING_PX) / stageRect.width) * 100;
    const maxX = 100 - minX;
    const minY =
      ((halfH + (bubbleHeight > 0 ? bubbleHeight + BUBBLE_GAP_PX : 0) + STAGE_PADDING_PX) /
        stageRect.height) *
      100;
    const maxY =
      100 - ((halfH + STAGE_PADDING_PX + dockReserve) / stageRect.height) * 100;
    return { minX, maxX, minY: Math.min(minY, maxY), maxY: Math.max(minY, maxY) };
  }, []);

  const pointerCenter = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const handleMascotPointerDown = (id: MascotId, event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (dragsRef.current.has(event.pointerId)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const center = pointerCenter(event.currentTarget);
    dragsRef.current.set(event.pointerId, {
      kind: 'mascot',
      id,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - center.x,
      offsetY: event.clientY - center.y,
      moved: false,
    });
    setChars((prev) => ({ ...prev, [id]: { ...prev[id], dragging: true } }));
  };

  const handleMascotPointerMove = (
    id: MascotId,
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    const drag = dragsRef.current.get(event.pointerId);
    if (!drag || drag.kind !== 'mascot' || drag.id !== id) return;
    const stage = stageRef.current;
    if (!stage) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      if (!charsRef.current[id].sleeping) {
        const dragLine =
          id === 'nathy'
            ? pickNonRepeating(NATHY_LINES.dragged, lastTextRef.current.nathy)
            : pickNonRepeating(LEELIE_LINES.dragged, lastTextRef.current.leelie);
        speak(id, dragLine, 3500);
      }
    }
    if (!drag.moved) return;

    const stageRect = stage.getBoundingClientRect();
    const bubble = event.currentTarget.parentElement?.querySelector<HTMLElement>(
      '[data-speech-bubble]'
    );
    const bounds = getDragBounds(event.currentTarget, bubble?.offsetHeight ?? 0);
    const xPct = clamp(
      ((event.clientX - drag.offsetX - stageRect.left) / stageRect.width) * 100,
      bounds.minX,
      bounds.maxX
    );
    const yPct = clamp(
      ((event.clientY - drag.offsetY - stageRect.top) / stageRect.height) * 100,
      bounds.minY,
      bounds.maxY
    );
    setChars((prev) => ({
      ...prev,
      [id]: { ...prev[id], pos: { x: xPct, y: yPct }, dragging: true },
    }));
  };

  const handleMascotPointerUp = (
    id: MascotId,
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    const drag = dragsRef.current.get(event.pointerId);
    if (!drag || drag.kind !== 'mascot' || drag.id !== id) return;
    dragsRef.current.delete(event.pointerId);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // ignore if already released
    }
    setChars((prev) => ({ ...prev, [id]: { ...prev[id], dragging: false } }));

    if (!drag.moved) {
      triggerClick(id);
      return;
    }
    if (!charsRef.current[id].sleeping) {
      const releasedLine =
        id === 'nathy'
          ? pickNonRepeating(NATHY_LINES.released, lastTextRef.current.nathy)
          : pickNonRepeating(LEELIE_LINES.released, lastTextRef.current.leelie);
      speak(id, releasedLine, 3600);
    }
  };

  const findNearMascot = useCallback(
    (toyId: PlayroomToyId, x: number, y: number): MascotId | null => {
      const stage = stageRef.current;
      const definition = TOY_BY_ID.get(toyId);
      if (!stage || !definition) return null;
      const rect = stage.getBoundingClientRect();
      let best: { id: MascotId; distance: number } | null = null;
      for (const id of MASCOT_IDS) {
        if (!definition.reactions[id]) continue;
        const character = charsRef.current[id];
        if (character.sleeping) continue;
        const dx = ((x - character.pos.x) / 100) * rect.width;
        const dy = ((y - character.pos.y) / 100) * rect.height;
        const distance = Math.hypot(dx, dy);
        if (distance < NEAR_RADIUS_PX && (!best || distance < best.distance)) {
          best = { id, distance };
        }
      }
      return best?.id ?? null;
    },
    []
  );

  const handleToyPointerDown = (
    toyId: PlayroomToyId,
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (dragsRef.current.has(event.pointerId)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const center = pointerCenter(event.currentTarget);
    dragsRef.current.set(event.pointerId, {
      kind: 'toy',
      toyId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - center.x,
      offsetY: event.clientY - center.y,
    });
    setToys((prev) =>
      prev[toyId] ? { ...prev, [toyId]: { ...prev[toyId]!, dragging: true } } : prev
    );
  };

  const handleToyPointerMove = (
    toyId: PlayroomToyId,
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    const drag = dragsRef.current.get(event.pointerId);
    if (!drag || drag.kind !== 'toy' || drag.toyId !== toyId) return;
    const stage = stageRef.current;
    if (!stage) return;

    const stageRect = stage.getBoundingClientRect();
    const bounds = getDragBounds(event.currentTarget, 0);
    const xPct = clamp(
      ((event.clientX - drag.offsetX - stageRect.left) / stageRect.width) * 100,
      bounds.minX,
      bounds.maxX
    );
    const yPct = clamp(
      ((event.clientY - drag.offsetY - stageRect.top) / stageRect.height) * 100,
      bounds.minY,
      bounds.maxY
    );

    setToys((prev) =>
      prev[toyId] ? { ...prev, [toyId]: { ...prev[toyId]!, x: xPct, y: yPct } } : prev
    );

    const mascotId = findNearMascot(toyId, xPct, yPct);
    updateNear(mascotId ? { toyId, mascotId } : null);
  };

  const handleToyPointerUp = (
    toyId: PlayroomToyId,
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    const drag = dragsRef.current.get(event.pointerId);
    if (!drag || drag.kind !== 'toy' || drag.toyId !== toyId) return;
    dragsRef.current.delete(event.pointerId);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // ignore if already released
    }
    setToys((prev) =>
      prev[toyId] ? { ...prev, [toyId]: { ...prev[toyId]!, dragging: false } } : prev
    );

    const target = nearRef.current;
    updateNear(null);
    if (target && target.toyId === toyId) {
      triggerToyReaction(toyId, target.mascotId);
    }
  };

  /* ---------------- warm the pose/action/toy artwork ---------------- */

  useEffect(() => {
    const sources = [
      ...MASCOT_IDS.flatMap((id) => [
        ...Object.values(MASCOT_ASSETS[id].poseSrc),
        MASCOT_ASSETS[id].sleepSrc,
        ...Object.values(MASCOT_ASSETS[id].actionSrc),
      ]),
      ...PLAYROOM_TOYS.map((toy) => toy.src),
    ].filter((src): src is string => Boolean(src));
    const preloaded = sources.map((src) => {
      const img = new window.Image();
      img.src = src;
      return img;
    });
    return () => {
      preloaded.length = 0;
    };
  }, []);

  return (
    <section
      id="meet-nathy-leelie"
      className="nathlee-shell scroll-mt-24 pt-12 sm:pt-16"
      aria-label="Meet Nathy and Leelie interactive mascots"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="nathlee-eyebrow">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Interactive Companions
          </span>
          <h2 className="nathlee-section-title mt-2">
            Meet{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              Nathy &amp; Leelie
            </span>
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-light-on-surface-variant dark:text-on-surface-variant">
            Click, grab, and drag either mascot around the room. Nathy is playful
            and makulit (with a soft spot for Leelie); Leelie is calm, sleepy,
            and supportive.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleBanter}
            disabled={anySleeping}
            title={anySleeping ? 'Wake them up first' : undefined}
            className="nathlee-btn-secondary h-10 px-4 text-[10px] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Start Chika
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="nathlee-btn-ghost h-10 px-4 text-[10px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Spots
          </button>
        </div>
      </div>

      {/* Interactive Drag Arena over the animated starry meadow */}
      <div
        ref={stageRef}
        className="relative mt-5 h-[360px] w-full touch-none overflow-hidden overscroll-contain rounded-[2rem] border border-light-outline-variant bg-[#0c0c0f] text-white shadow-xl dark:border-white/[0.1] sm:h-[420px]"
      >
        {/* Actual animated GIF environment (CSS background keeps the animation) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#0c0c0f]"
          style={{
            backgroundImage: `url('${STAGE_BACKGROUND_SRC}')`,
            backgroundSize: 'cover',
            backgroundPosition: '50% 45%',
            backgroundRepeat: 'no-repeat',
          }}
        />
        {/* Readability veil so mascots and bubbles stay legible */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_70%_at_50%_42%,rgba(6,8,16,0.16)_0%,rgba(6,8,16,0.44)_72%,rgba(6,8,16,0.6)_100%)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-5 top-4 z-10 font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-white/70"
        >
          Drag us around · tap a toy
        </span>

        {MASCOT_IDS.map((id) => {
          const item = chars[id];
          const isNathy = id === 'nathy';
          const accent = isNathy ? '#7ED08E' : '#F9A8D4';
          const bubbleAnchor =
            item.pos.x < 22 ? 'left-0' : item.pos.x > 78 ? 'right-0' : 'left-1/2 -translate-x-1/2';
          const displaySrc = item.sleeping
            ? MASCOT_ASSETS[id].sleepSrc
            : item.actionSrc ?? MASCOT_ASSETS[id].poseSrc[item.line.pose];
          const nearTarget = near?.mascotId === id;

          return (
            <div
              key={id}
              data-near={nearTarget ? 'true' : 'false'}
              data-sleeping={item.sleeping ? 'true' : 'false'}
              className={`absolute -translate-x-1/2 -translate-y-1/2 select-none ${
                nearTarget ? 'z-[16]' : ''
              }`}
              style={{
                left: `${item.pos.x}%`,
                top: `${item.pos.y}%`,
                zIndex: item.dragging ? 20 : nearTarget ? 16 : isNathy ? 12 : 10,
                transition: item.dragging
                  ? 'none'
                  : 'left 320ms cubic-bezier(0.22,1,0.36,1), top 320ms cubic-bezier(0.22,1,0.36,1)',
              }}
            >
              {/* Speech Bubble — anchored to its mascot, so it moves with it */}
              {item.speaking && !item.sleeping && (
                <div
                  data-speech-bubble=""
                  className={`pointer-events-none absolute bottom-[calc(100%+0.45rem)] w-max max-w-[180px] rounded-2xl border bg-[#121215]/95 px-3 py-2 text-center shadow-xl sm:max-w-[220px] ${bubbleAnchor}`}
                  style={{ borderColor: `${accent}66` }}
                >
                  <span
                    className="block font-label text-[8px] font-bold uppercase tracking-[0.16em]"
                    style={{ color: accent }}
                  >
                    {isNathy ? 'Nathy' : 'Leelie'}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-white/95 sm:text-xs">
                    {item.line.text}
                  </span>
                </div>
              )}

              {/* Sleeping indicator */}
              {item.sleeping && (
                <span className={`${styles.sleepZzz} pointer-events-none absolute -top-7 right-1/2 translate-x-10 font-display text-lg font-extrabold text-[#A5F3C4]/90`} aria-hidden="true">
                  z<span className="text-sm">z</span><span className="text-[10px]">z</span>
                </span>
              )}

              {/* Interaction hint when a matching toy is close */}
              {nearTarget && (
                <span
                  className={`${styles.nearHint} pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full border border-[#A3E635]/50 bg-[#10140c]/90 px-2 py-0.5 font-label text-[7.5px] font-bold uppercase tracking-[0.16em] text-[#C4F765] shadow-lg`}
                  aria-hidden="true"
                >
                  Give toy
                </span>
              )}

              {/* Draggable Mascot Button */}
              <button
                type="button"
                aria-label={`Interact with ${isNathy ? 'Nathy' : 'Leelie'}: click to talk or drag to move`}
                onPointerDown={(e) => handleMascotPointerDown(id, e)}
                onPointerMove={(e) => handleMascotPointerMove(id, e)}
                onPointerUp={(e) => handleMascotPointerUp(id, e)}
                onPointerCancel={(e) => handleMascotPointerUp(id, e)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerClick(id);
                  }
                }}
                className={`${styles.mascotHit} group relative flex h-28 w-24 cursor-grab touch-none items-end justify-center rounded-2xl bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing sm:h-36 sm:w-32`}
                style={{
                  transform: item.dragging ? 'scale(1.07) rotate(-2.5deg)' : undefined,
                  filter: item.dragging
                    ? `drop-shadow(0 14px 20px rgba(0,0,0,0.5)) drop-shadow(0 0 14px ${accent}55)`
                    : undefined,
                  transition: 'transform 180ms ease, filter 180ms ease',
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 h-3 w-16 rounded-full bg-black/50 blur-md"
                />
                <Image
                  key={displaySrc}
                  src={displaySrc}
                  alt={isNathy ? 'Nathy' : 'Leelie'}
                  width={MASCOT_IMAGE_SIZE.width}
                  height={MASCOT_IMAGE_SIZE.height}
                  sizes="140px"
                  draggable={false}
                  className={`${styles.mascotBob} pointer-events-none relative z-10 h-full w-full object-contain object-bottom drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)] ${
                    item.dragging ? styles.mascotDragging : ''
                  } ${item.sleeping ? styles.mascotSleeping : ''}`}
                  style={{ animationDelay: isNathy ? '0ms' : '-1.6s' }}
                />
              </button>
            </div>
          );
        })}

        {/* Draggable toys — exactly one instance per toy type */}
        {PLAYROOM_TOYS.map((definition) => {
          const toy = toys[definition.id];
          if (!toy || toy.hidden) return null;
          const active = near?.toyId === definition.id;
          return (
            <div
              key={definition.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 select-none"
              style={{
                left: `${toy.x}%`,
                top: `${toy.y}%`,
                // Toys stay above the characters so they can always be grabbed
                // again, but below whichever object is currently being dragged.
                zIndex: toy.dragging ? 24 : active ? 15 : 14,
                transition: toy.dragging
                  ? 'none'
                  : 'left 280ms cubic-bezier(0.22,1,0.36,1), top 280ms cubic-bezier(0.22,1,0.36,1)',
              }}
            >
              <button
                type="button"
                aria-label={`Move the ${definition.label} toy`}
                title={`${definition.label} · give it to ${Object.keys(definition.reactions)
                  .map((id) => MASCOT_ASSETS[id as MascotId].label)
                  .join(' or ')}`}
                onPointerDown={(e) => handleToyPointerDown(definition.id, e)}
                onPointerMove={(e) => handleToyPointerMove(definition.id, e)}
                onPointerUp={(e) => handleToyPointerUp(definition.id, e)}
                onPointerCancel={(e) => handleToyPointerUp(definition.id, e)}
                className={`${styles.toyButton} ${definition.id === 'ball' ? styles.toyBounce : ''} relative block h-16 w-16 cursor-grab touch-none rounded-2xl bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing sm:h-[4.5rem] sm:w-[4.5rem] ${
                  toy.dragging ? styles.toyDragging : ''
                } ${active ? styles.toyActive : ''}`}
              >
                <Image
                  src={definition.src}
                  alt=""
                  fill
                  sizes="72px"
                  draggable={false}
                  className="pointer-events-none object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.5)]"
                />
              </button>
            </div>
          );
        })}

        {/* Floating playroom dock */}
        <div
          ref={dockRef}
          className={styles.playroomDock}
          role="toolbar"
          aria-label="Playroom toys and poses"
        >
          <div className={styles.dockGroup}>
            <span className={styles.dockLabel}>Toys</span>
            {PLAYROOM_TOYS.map((toy) => (
              <button
                key={toy.id}
                type="button"
                onClick={() => spawnToy(toy.id)}
                disabled={anySleeping}
                aria-pressed={Boolean(toys[toy.id])}
                aria-label={`${toy.label} toy`}
                data-tip={toy.label}
                className={`${styles.dockButton} ${styles.dockTip}`}
              >
                <span className="relative h-5 w-5">
                  <Image src={toy.src} alt="" fill sizes="20px" className="object-contain" />
                </span>
              </button>
            ))}
          </div>

          <span className={styles.dockDivider} aria-hidden="true" />

          <div className={styles.dockGroup}>
            <span className={styles.dockLabel}>Poses</span>
            {CONTROL_META.map(({ id, label, Icon }) => {
              const disabled = id === 'wake' ? !anySleeping : anySleeping;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleControl(id)}
                  disabled={disabled}
                  aria-label={label}
                  aria-pressed={id === 'sleep' ? anySleeping : undefined}
                  data-tip={label}
                  className={`${styles.dockButton} ${styles.dockTip}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
