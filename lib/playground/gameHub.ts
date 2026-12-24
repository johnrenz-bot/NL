/**
 * NathLee Game Hub content.
 *
 * Everything a designer or editor needs to add another game lives here:
 * - mascot asset folders and poses
 * - the "Coming soon" concept cards
 *
 * To add a future game, append one entry to COMING_SOON_GAMES. The hub grid
 * renders whatever is in that array, so no layout changes are required.
 */

export type MascotId = 'nathy' | 'leelie';
export type MascotPose = 'idle' | 'dance' | 'jump' | 'wave';

export const MASCOT_POSES: readonly MascotPose[] = ['idle', 'dance', 'jump', 'wave'];

/** Special one-off action renders (playing with toys). */
export type MascotActionId =
  | 'basketball'
  | 'fidget'
  | 'guitar'
  | 'hug'
  | 'sweater';

export interface MascotAssetSet {
  label: string;
  folder: string;
  poseSrc: Record<MascotPose, string>;
  /** Lying-down render used by the Sleep control. */
  sleepSrc: string;
  /** Toy-reaction renders; not every mascot has every action. */
  actionSrc: Partial<Record<MascotActionId, string>>;
}

export const MASCOT_ASSETS: Record<MascotId, MascotAssetSet> = {
  nathy: {
    label: 'NATHY',
    folder: 'NATHY',
    poseSrc: {
      idle: '/images/Game/Character/NATHY/idle.png',
      dance: '/images/Game/Character/NATHY/dance.png',
      jump: '/images/Game/Character/NATHY/jump.png',
      wave: '/images/Game/Character/NATHY/wave.png',
    },
    sleepSrc: '/images/Game/Character/NATHY/sleep.png',
    actionSrc: {
      basketball: '/images/Game/Character/NATHY/ACTION/Basketball.png',
      fidget: '/images/Game/Character/NATHY/ACTION/Fidget spinner Fillow.png',
      guitar: '/images/Game/Character/NATHY/ACTION/NATHY-Guitar.png',
    },
  },
  leelie: {
    label: 'LEELIE',
    folder: 'LEELIE',
    poseSrc: {
      idle: '/images/Game/Character/LEELIE/idle.png',
      dance: '/images/Game/Character/LEELIE/dance.png',
      jump: '/images/Game/Character/LEELIE/jump.png',
      wave: '/images/Game/Character/LEELIE/wave.png',
    },
    sleepSrc: '/images/Game/Character/LEELIE/sleep.png',
    actionSrc: {
      hug: '/images/Game/Character/LEELIE/ACTION/Hug Fillow.png',
      sweater: '/images/Game/Character/LEELIE/ACTION/Sweater.png',
    },
  },
};

/* ------------------------------------------------------------
   Playroom toys
   Each toy knows which character reacts to it and with which
   action render, so the interactive stage stays data-driven.
   ------------------------------------------------------------ */

export type PlayroomToyId = 'ball' | 'flower' | 'guitar' | 'sweater';

export interface PlayroomToy {
  id: PlayroomToyId;
  label: string;
  /** Mascot the toy belongs to (drives the toolbar accent). */
  owner: MascotId;
  src: string;
  accent: 'lime' | 'pink';
  reactions: Partial<Record<MascotId, MascotActionId>>;
}

export const PLAYROOM_TOYS: readonly PlayroomToy[] = [
  {
    id: 'ball',
    label: 'Basketball',
    owner: 'nathy',
    src: '/images/Game/Character/NATHY/TOY/BALL.png',
    accent: 'lime',
    reactions: { nathy: 'basketball' },
  },
  {
    id: 'flower',
    label: 'Flower',
    owner: 'nathy',
    src: '/images/Game/Character/NATHY/TOY/Flower.png',
    accent: 'pink',
    reactions: { nathy: 'fidget', leelie: 'hug' },
  },
  {
    id: 'guitar',
    label: 'Guitar',
    owner: 'nathy',
    src: '/images/Game/Character/NATHY/TOY/Guitar.png',
    accent: 'lime',
    reactions: { nathy: 'guitar' },
  },
  {
    id: 'sweater',
    label: 'Sweater',
    owner: 'leelie',
    src: '/images/Game/Character/LEELIE/TOY/Sweater.png',
    accent: 'pink',
    reactions: { leelie: 'sweater' },
  },
];

/** Intrinsic size of every mascot PNG (864 × 1152, transparent background). */
export const MASCOT_IMAGE_SIZE = { width: 864, height: 1152 } as const;

export type ComingSoonTone = 'indigo' | 'pink' | 'mint';

export interface ComingSoonGame {
  id: string;
  title: string;
  genre: string;
  description: string;
  status: 'COMING SOON';
  tone: ComingSoonTone;
  art: {
    nathy: MascotPose;
    leelie: MascotPose;
  };
}

/**
 * Concept previews only — none of these are playable yet.
 * Titles and descriptions are intentionally kept in this plain data list.
 */
export const COMING_SOON_GAMES: readonly ComingSoonGame[] = [
  {
    id: 'starlight-trail',
    title: 'Starlight Trail',
    genre: 'Adventure · Exploration',
    description:
      'A cozy storybook expedition. Guide NATHY and LEELIE across moonlit maps, solve small puzzles, and find hidden corners of the NathLee universe.',
    status: 'COMING SOON',
    tone: 'indigo',
    art: { nathy: 'wave', leelie: 'idle' },
  },
  {
    id: 'encore-stage',
    title: 'Encore Stage',
    genre: 'Rhythm · Dance',
    description:
      'A neon practice room where every beat is a move. Hit the rhythm with NATHY and LEELIE and build a routine together.',
    status: 'COMING SOON',
    tone: 'pink',
    art: { nathy: 'dance', leelie: 'dance' },
  },
  {
    id: 'pocket-pals',
    title: 'Pocket Pals',
    genre: 'Collect · Characters',
    description:
      'A tiny character collection about the little things that make a duo. Earn, trade, and fill a pocket album of NATHY and LEELIE moments.',
    status: 'COMING SOON',
    tone: 'mint',
    art: { nathy: 'jump', leelie: 'wave' },
  },
];
