import type { MascotId, MascotPose, PlayroomToyId } from './gameHub';

export type NathyMood =
  | 'idle'
  | 'happy'
  | 'teasing'
  | 'excited'
  | 'dragged'
  | 'released'
  | 'soft';

export type LeelieMood =
  | 'idle'
  | 'sleepy'
  | 'happy'
  | 'surprised'
  | 'dragged'
  | 'released'
  | 'comforting';

export type MascotMood = NathyMood | LeelieMood;

export interface DialogueLine {
  text: string;
  pose: MascotPose;
  mood: MascotMood;
}

export interface CompanionBanter {
  speaker: MascotId;
  line: DialogueLine;
  replySpeaker: MascotId;
  reply: DialogueLine;
}

export const NATHY_LINES: Record<NathyMood, readonly DialogueLine[]> = {
  idle: [
    { text: 'Tara na, pili ka na ng laro!', pose: 'idle', mood: 'idle' },
    { text: 'Andito lang kami ni Leelie, Chill lang.', pose: 'idle', mood: 'idle' },
  ],
  happy: [
    { text: 'Hala, andito ka na pala! Tara, laro tayo!', pose: 'wave', mood: 'happy' },
    { text: 'Uy! Welcome back sa Playground!', pose: 'wave', mood: 'happy' },
    { text: 'Nice, may bagong bisita kami today!', pose: 'wave', mood: 'happy' },
  ],
  teasing: [
    { text: 'HAHAHA! Ang kulit mo rin pala!', pose: 'dance', mood: 'teasing' },
    { text: 'Uy, wag mo muna akong iwan, hindi pa tayo tapos!', pose: 'wave', mood: 'teasing' },
    { text: 'Akala mo madali ang Flip & Match? Try mo nga!', pose: 'dance', mood: 'teasing' },
  ],
  excited: [
    { text: 'GAME NA! Simulan na natin ’to!', pose: 'jump', mood: 'excited' },
    { text: 'Yown! Ganyan dapat ang energy!', pose: 'jump', mood: 'excited' },
    { text: 'Let’s go! One round lang, promise!', pose: 'jump', mood: 'excited' },
  ],
  dragged: [
    { text: 'UY! Hala, dahan-dahan naman sa pagbuhat!', pose: 'jump', mood: 'dragged' },
    { text: 'Huyy! Saan mo ako dadalhin?!', pose: 'jump', mood: 'dragged' },
    { text: 'Wait lang, malalaglag yung gitara ko!', pose: 'jump', mood: 'dragged' },
  ],
  released: [
    { text: 'Ayon! Safe landing, solid!', pose: 'wave', mood: 'released' },
    { text: 'Okay, dito na lang muna ako. Ganda ng pwesto ah!', pose: 'idle', mood: 'released' },
    { text: 'Whew! Parang rollercoaster yun ah!', pose: 'dance', mood: 'released' },
  ],
  soft: [
    { text: 'Leelie, dito ka lang. Ako na bahala.', pose: 'idle', mood: 'soft' },
    { text: 'Okay lang, pahinga ka muna. I’ll wait.', pose: 'wave', mood: 'soft' },
    { text: 'Shhh, wag niyo siyang istorbohin. Antok pa yan.', pose: 'idle', mood: 'soft' },
  ],
};

export const LEELIE_LINES: Record<LeelieMood, readonly DialogueLine[]> = {
  idle: [
    { text: 'Hello... nandito lang ako.', pose: 'idle', mood: 'idle' },
    { text: 'Tahimik dito... ang sarap tumambay.', pose: 'idle', mood: 'idle' },
  ],
  sleepy: [
    { text: 'Parang kailangan ko muna ng konting pahinga...', pose: 'idle', mood: 'sleepy' },
    { text: 'Pwede bang five minutes pa...?', pose: 'idle', mood: 'sleepy' },
    { text: 'Nathy, hinaan mo naman nang konti...', pose: 'idle', mood: 'sleepy' },
  ],
  happy: [
    { text: 'Hi... salamat sa pagdaan dito.', pose: 'wave', mood: 'happy' },
    { text: 'Ang saya naman makita kayo ngayon.', pose: 'wave', mood: 'happy' },
    { text: 'Enjoy lang kayo sa games, ha.', pose: 'wave', mood: 'happy' },
  ],
  surprised: [
    { text: 'Oh... hello? May kailangan ka ba?', pose: 'wave', mood: 'surprised' },
    { text: 'Hala, nagising tuloy ako nang slight.', pose: 'jump', mood: 'surprised' },
  ],
  dragged: [
    { text: 'Waa... antok pa ako, dahan-dahan lang...', pose: 'jump', mood: 'dragged' },
    { text: 'Uy... lumilipad ba ako ngayon?', pose: 'jump', mood: 'dragged' },
    { text: 'Pwede bang sa malambot na spot na lang?', pose: 'jump', mood: 'dragged' },
  ],
  released: [
    { text: 'Okay... komportable na ako dito.', pose: 'idle', mood: 'released' },
    { text: 'Salamat... ang bait mo naman.', pose: 'wave', mood: 'released' },
    { text: 'Mmm, nice spot. Pwede na ulit mag-nap.', pose: 'idle', mood: 'released' },
  ],
  comforting: [
    { text: 'Okay lang yan. Take your time.', pose: 'wave', mood: 'comforting' },
    { text: 'Hinga muna. Hindi naman kailangan magmadali.', pose: 'idle', mood: 'comforting' },
    { text: 'Nandito lang ako kung gusto mo ng calm vibes.', pose: 'wave', mood: 'comforting' },
  ],
};

export const BANTER_PAIRS: readonly CompanionBanter[] = [
  {
    speaker: 'nathy',
    line: { text: 'Leelie! Tara, laro tayo!', pose: 'jump', mood: 'excited' },
    replySpeaker: 'leelie',
    reply: { text: 'Mamaya na... inaantok pa ako.', pose: 'idle', mood: 'sleepy' },
  },
  {
    speaker: 'leelie',
    line: { text: 'Nathy... wag mong kulitin yung bisita.', pose: 'wave', mood: 'comforting' },
    replySpeaker: 'nathy',
    reply: { text: 'Hindi ko siya kinukulit! Friends lang kami!', pose: 'wave', mood: 'teasing' },
  },
  {
    speaker: 'nathy',
    line: { text: 'Okay ka lang ba diyan, Leelie?', pose: 'wave', mood: 'soft' },
    replySpeaker: 'leelie',
    reply: { text: 'Mm... oo, salamat sa pag-check.', pose: 'wave', mood: 'happy' },
  },
  {
    speaker: 'leelie',
    line: { text: 'Sabi mo kanina one game lang...', pose: 'idle', mood: 'sleepy' },
    replySpeaker: 'nathy',
    reply: { text: 'Eh iba naman ’tong round na ’to! Last na talaga!', pose: 'dance', mood: 'teasing' },
  },
];

export const REACTION_TO_OTHER_CLICK: Record<MascotId, readonly DialogueLine[]> = {
  // When user clicks Leelie, Nathy reacts playfully (or gently!)
  nathy: [
    { text: 'UY! Kinausap mo si Leelie! Ako rin, pansinin mo naman!', pose: 'wave', mood: 'teasing' },
    { text: 'Ingatan mo yan, antok pa yan si Leelie.', pose: 'idle', mood: 'soft' },
    { text: 'Uy, wag mong istorbohin masyado ha. Sweet yan.', pose: 'wave', mood: 'soft' },
  ],
  // When user clicks Nathy, Leelie reacts gently
  leelie: [
    { text: 'Nathy, hinaan mo lang nang konti...', pose: 'idle', mood: 'sleepy' },
    { text: 'Ang taas na naman ng energy mo, Nathy.', pose: 'wave', mood: 'comforting' },
    { text: 'Sana okay ka lang sa kulit niya...', pose: 'idle', mood: 'happy' },
  ],
};

/** Playroom pose controls (Wave · Dance · Jump · Sleep · Wake Up). */
export type PlayroomControl = 'wave' | 'dance' | 'jump' | 'sleep' | 'wake';

export const CONTROL_REACTIONS: Record<
  PlayroomControl,
  Record<MascotId, readonly DialogueLine[]>
> = {
  wave: {
    nathy: [
      { text: 'Hiii! Nandito kami!', pose: 'wave', mood: 'happy' },
      { text: 'Hello hello! Miss mo kami no?', pose: 'wave', mood: 'happy' },
    ],
    leelie: [
      { text: 'Hi... kamusta ka?', pose: 'wave', mood: 'happy' },
      { text: 'Hello... dahan-dahan lang, ha.', pose: 'wave', mood: 'sleepy' },
    ],
  },
  dance: {
    nathy: [
      { text: 'Ohhh, galingan ko pa!', pose: 'dance', mood: 'excited' },
      { text: 'Watch me, watch me!', pose: 'dance', mood: 'teasing' },
    ],
    leelie: [
      { text: 'Sandali lang... eto na.', pose: 'dance', mood: 'happy' },
      { text: 'Ang saya... konti lang muna.', pose: 'dance', mood: 'sleepy' },
    ],
  },
  jump: {
    nathy: [
      { text: 'Boing! Ang lakas ko ngayon!', pose: 'jump', mood: 'excited' },
      { text: 'Kaya ko pa, isa pang talon!', pose: 'jump', mood: 'happy' },
    ],
    leelie: [
      { text: 'Hop... hop... ay, umabot ako!', pose: 'jump', mood: 'surprised' },
      { text: 'Ang taas... pero okay lang.', pose: 'jump', mood: 'happy' },
    ],
  },
  sleep: {
    nathy: [
      { text: 'Zzz... pahinga muna.', pose: 'idle', mood: 'soft' },
      { text: 'Five minutes lang... promise.', pose: 'idle', mood: 'soft' },
    ],
    leelie: [
      { text: 'Mmm... good night...', pose: 'idle', mood: 'sleepy' },
      { text: 'Shhh... matutulog na kami.', pose: 'idle', mood: 'sleepy' },
    ],
  },
  wake: {
    nathy: [
      { text: 'Good morning! Gising na ako!', pose: 'idle', mood: 'happy' },
      { text: 'Tara, laro ulit tayo!', pose: 'idle', mood: 'excited' },
    ],
    leelie: [
      { text: 'Oh... nagising pala ako.', pose: 'idle', mood: 'sleepy' },
      { text: 'Salamat sa paggising... hehe.', pose: 'idle', mood: 'happy' },
    ],
  },
};

/** Lines spoken when a toy is given to the reacting character. */
export const TOY_REACTIONS: Record<
  PlayroomToyId,
  Partial<Record<MascotId, readonly DialogueLine[]>>
> = {
  ball: {
    nathy: [
      { text: "Uy! Akin na 'yan!", pose: 'jump', mood: 'excited' },
      { text: 'Pasa mo dito, laro tayo!', pose: 'jump', mood: 'happy' },
    ],
  },
  flower: {
    nathy: [
      { text: 'Uy, para sa akin? Galing nito!', pose: 'dance', mood: 'happy' },
      { text: 'Salamat ha! Ang bait mo!', pose: 'wave', mood: 'soft' },
    ],
    leelie: [
      { text: 'Ang cute naman nito.', pose: 'wave', mood: 'comforting' },
      { text: 'Ito na ang favorite ko...', pose: 'wave', mood: 'happy' },
    ],
  },
  guitar: {
    nathy: [
      { text: 'Tara, laro tayo! Rock and roll!', pose: 'dance', mood: 'excited' },
      { text: 'Para kay Leelie ang kanta na ito!', pose: 'dance', mood: 'soft' },
    ],
  },
  sweater: {
    leelie: [
      { text: 'Salamat... ang bait mo naman.', pose: 'wave', mood: 'comforting' },
      { text: 'Ang lambot... bagay sa akin, no?', pose: 'wave', mood: 'happy' },
    ],
  },
};

export function pickNonRepeating<T extends { text: string }>(
  pool: readonly T[],
  lastText: string | null
): T {
  const filtered = pool.length > 1 ? pool.filter((item) => item.text !== lastText) : pool;
  return filtered[Math.floor(Math.random() * filtered.length)] ?? pool[0];
}
