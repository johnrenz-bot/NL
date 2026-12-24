import type { MascotPose } from './gameHub';

export type FanEraId =
  | 'dedicated'
  | 'main-character'
  | 'silent-supporter'
  | 'always-updated'
  | 'ultimate-duo';

export type FavoriteEnergyId = 'nathy' | 'leelie' | 'both';

export type PersonalityId =
  | 'loyal-one'
  | 'creative-supporter'
  | 'trend-catcher'
  | 'quiet-observer'
  | 'duo-enthusiast';

export type MomentCategoryId =
  | 'first-discovery'
  | 'creative-edits'
  | 'shared-laughs'
  | 'quiet-comfort'
  | 'duo-chemistry'
  | 'custom';

export type AestheticId =
  | 'pink-daydream'
  | 'green-frequency'
  | 'soft-spotlight'
  | 'double-take'
  | 'main-character-energy';

export interface FanEraOption {
  id: FanEraId;
  title: string;
  tag: string;
  description: string;
  accent: string;
  energyBase: number;
  personalityHint: PersonalityId;
}

export interface FavoriteEnergyOption {
  id: FavoriteEnergyId;
  label: string;
  subtitle: string;
  accent: string;
  secondaryAccent: string;
  description: string;
}

export interface PersonalityProfile {
  id: PersonalityId;
  title: string;
  code: string;
  tagline: string;
  summary: string;
  traits: readonly string[];
  accent: string;
  pose: MascotPose;
}

export interface MomentCategoryOption {
  id: MomentCategoryId;
  label: string;
  caption: string;
  accent: string;
}

export interface AestheticProfile {
  id: AestheticId;
  title: string;
  subtitle: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  accent: string;
  accentSoft: string;
  secondary: string;
  ink: string;
  muted: string;
  moodTags: readonly string[];
  mascotPose: { nathy: MascotPose; leelie: MascotPose };
}

export interface FandomEnergyResult {
  score: number;
  headline: string;
  sublabel: string;
  breakdown: readonly { label: string; value: number; color: string }[];
}

export type WrappedDesignMode = 'original' | 'reimagined';

/**
 * Original Design poster backgrounds. These are background variations of ONE
 * poster composition — the layout never changes, only the artwork and the
 * coordinated accent colors.
 */
export const WRAPPED_POSTER_THEME_IDS = ['gehlee', 'nathan', 'nathlee'] as const;
export type WrappedPosterThemeId = (typeof WRAPPED_POSTER_THEME_IDS)[number];

export interface WrappedPosterTheme {
  id: WrappedPosterThemeId;
  name: string;
  paletteLabel: string;
  tagline: string;
  /** Public path of the original background artwork. */
  background: string;
  /** Primary accent (greeting, 2026, grid values, picker highlight). */
  accent: string;
  accentBright: string;
  accentSecondary: string;
  greeting: string;
  meta: string;
  /** Avatar ring gradient stops: top-left → bottom-right. */
  ring: readonly [string, string, string, string];
  /** Ambient avatar glow: start → end. */
  aura: readonly [string, string];
  /** Horizon globe rim gradient: left → mid → right. */
  globeRim: readonly [string, string, string];
  /** Horizon globe bloom: left → right. */
  globeGlow: readonly [string, string];
  landFill: string;
  /** Soft outer glow used around the poster and selected controls. */
  glow: string;
  glowSoft: string;
  /** Theme-tinted near-black, as an "r, g, b" triplet for scrims. */
  scrim: string;
}

export const WRAPPED_BACKGROUNDS = {
  gehlee: '/images/Wrapped/posterbackground/gehlee.png',
  nathan: '/images/Wrapped/posterbackground/nathan.png',
  nathlee: '/images/Wrapped/posterbackground/Nathlee.png',
  welcome: '/images/Wrapped/poster/welcome.png',
  coverLandscape: '/images/Wrapped/poster/coverlandscape.png',
} as const;

export const WRAPPED_POSTER_THEMES: Record<WrappedPosterThemeId, WrappedPosterTheme> = {
  gehlee: {
    id: 'gehlee',
    name: 'GEHLEE',
    paletteLabel: 'Pink · Black',
    tagline: 'Romantic, playful, atmospheric — pink light against black.',
    background: WRAPPED_BACKGROUNDS.gehlee,
    accent: '#FF74BE',
    accentBright: '#FFC6E7',
    accentSecondary: '#C084FC',
    greeting: '#FF9AD4',
    meta: 'rgba(255, 208, 235, 0.84)',
    ring: ['#FFE9F7', '#FF8FD0', '#FF5CAE', '#B982FF'],
    aura: ['rgba(255, 110, 190, 0.62)', 'rgba(185, 130, 255, 0.55)'],
    globeRim: ['#FF74BE', '#C084FC', '#FFB6E0'],
    globeGlow: ['rgba(255, 110, 180, 0.58)', 'rgba(180, 120, 255, 0.52)'],
    landFill: 'rgba(255, 116, 190, 0.07)',
    glow: 'rgba(255, 110, 180, 0.45)',
    glowSoft: 'rgba(255, 110, 180, 0.16)',
    scrim: '10, 5, 11',
  },
  nathan: {
    id: 'nathan',
    name: 'NATHAN',
    paletteLabel: 'Green · Black',
    tagline: 'Fresh, energetic, bold — electric green cut with black.',
    background: WRAPPED_BACKGROUNDS.nathan,
    accent: '#B4F03F',
    accentBright: '#D8FB90',
    accentSecondary: '#2FD9A6',
    greeting: '#BDF25A',
    meta: 'rgba(206, 248, 160, 0.84)',
    ring: ['#F0FFC2', '#B4F03F', '#5FE3B4', '#19B98C'],
    aura: ['rgba(170, 240, 60, 0.56)', 'rgba(45, 212, 160, 0.5)'],
    globeRim: ['#B4F03F', '#54DDB2', '#9BF06A'],
    globeGlow: ['rgba(170, 240, 60, 0.55)', 'rgba(45, 212, 160, 0.5)'],
    landFill: 'rgba(180, 240, 63, 0.07)',
    glow: 'rgba(170, 240, 60, 0.42)',
    glowSoft: 'rgba(170, 240, 60, 0.15)',
    scrim: '5, 9, 7',
  },
  nathlee: {
    id: 'nathlee',
    name: 'NATHLEE',
    paletteLabel: 'Green · Pink',
    tagline: 'The full NathLee identity — green and pink in balance.',
    background: WRAPPED_BACKGROUNDS.nathlee,
    accent: '#B4F03F',
    accentBright: '#D8FB90',
    accentSecondary: '#FF6EB4',
    greeting: '#B4F03F',
    meta: 'rgba(255, 214, 236, 0.84)',
    ring: ['#E6FFA8', '#A8EB3F', '#3FD0B8', '#FF64B4'],
    aura: ['rgba(163, 230, 53, 0.55)', 'rgba(255, 110, 180, 0.55)'],
    globeRim: ['#A8EC3F', '#7FE6B0', '#FF6EB4'],
    globeGlow: ['rgba(170, 240, 60, 0.55)', 'rgba(255, 110, 180, 0.55)'],
    landFill: 'rgba(163, 230, 53, 0.07)',
    glow: 'rgba(190, 240, 110, 0.38)',
    glowSoft: 'rgba(244, 114, 182, 0.13)',
    scrim: '6, 8, 8',
  },
};

export const WRAPPED_POSTER_THEME_LIST: readonly WrappedPosterTheme[] =
  WRAPPED_POSTER_THEME_IDS.map((id) => WRAPPED_POSTER_THEMES[id]);

export const DEFAULT_WRAPPED_POSTER_THEME: WrappedPosterThemeId = 'nathlee';

export function isWrappedPosterThemeId(value: unknown): value is WrappedPosterThemeId {
  return (
    typeof value === 'string' &&
    (WRAPPED_POSTER_THEME_IDS as readonly string[]).includes(value)
  );
}

export function getWrappedPosterTheme(id?: string | null): WrappedPosterTheme {
  return isWrappedPosterThemeId(id)
    ? WRAPPED_POSTER_THEMES[id]
    : WRAPPED_POSTER_THEMES[DEFAULT_WRAPPED_POSTER_THEME];
}

export interface WrappedSelections {
  era: FanEraId | null;
  energy: FavoriteEnergyId | null;
  moment: MomentCategoryId | null;
  customMoment: string;
  vibeBoost: number; // playful 0..2 slider/toggle choice
  designMode: WrappedDesignMode;
  /** Background choice for the Option 1 Original Design poster. */
  posterTheme: WrappedPosterThemeId;
}

export interface WrappedResult {
  era: FanEraOption;
  energy: FavoriteEnergyOption;
  personality: PersonalityProfile;
  momentLabel: string;
  momentCaption: string;
  fandomEnergy: FandomEnergyResult;
  aesthetic: AestheticProfile;
  year: 2026;
  cardCode: string;
}

export const WRAPPED_YEAR = 2026;
export const WRAPPED_TOTAL_SLIDES = 9;
export const WRAPPED_STORAGE_KEY = 'nathlee_wrapped_2026_v1';

export const FAN_ERAS: readonly FanEraOption[] = [
  {
    id: 'dedicated',
    title: 'The Dedicated Era',
    tag: '01 · STEADY',
    description: 'You stayed grounded in the fandom—showing up with warmth whenever it counted.',
    accent: '#A3E635',
    energyBase: 92,
    personalityHint: 'loyal-one',
  },
  {
    id: 'main-character',
    title: 'The Main Character Era',
    tag: '02 · BOLD',
    description: 'Big energy, sharp taste, and a timeline curated strictly for the iconic moments.',
    accent: '#F472B6',
    energyBase: 95,
    personalityHint: 'creative-supporter',
  },
  {
    id: 'silent-supporter',
    title: 'The Silent Supporter Era',
    tag: '03 · CALM',
    description: 'No noise needed—quietly cheering, saving favorites, and keeping the vibe peaceful.',
    accent: '#A5F3C4',
    energyBase: 86,
    personalityHint: 'quiet-observer',
  },
  {
    id: 'always-updated',
    title: 'The Always Updated Era',
    tag: '04 · LIVE',
    description: 'First to catch a new edit, post, or tiny detail before anyone else noticed.',
    accent: '#F4A7D7',
    energyBase: 97,
    personalityHint: 'trend-catcher',
  },
  {
    id: 'ultimate-duo',
    title: 'The Ultimate Duo Era',
    tag: '05 · BOTH',
    description: 'Zero picking sides—you were locked in on the harmony between both halves of the universe.',
    accent: '#A3E635',
    energyBase: 100,
    personalityHint: 'duo-enthusiast',
  },
];

export const FAVORITE_ENERGIES: readonly FavoriteEnergyOption[] = [
  {
    id: 'nathy',
    label: 'NATHY',
    subtitle: 'Playful · Sharp · Lime Frequency',
    accent: '#A3E635',
    secondaryAccent: '#A5F3C4',
    description: 'The cheeky spark, the bold energy, and the soundtrack that kept you grinning.',
  },
  {
    id: 'leelie',
    label: 'LEELIE',
    subtitle: 'Dreamy · Warm · Pink Daydream',
    accent: '#F472B6',
    secondaryAccent: '#F4A7D7',
    description: 'Soft charisma, golden warmth, and the comfort vibe that made every scroll lighter.',
  },
  {
    id: 'both',
    label: 'BOTH',
    subtitle: 'Balanced · Iconic · Duo Energy',
    accent: '#A3E635',
    secondaryAccent: '#F472B6',
    description: 'Why choose one when the magic is literally what happens when they share the frame?',
  },
];

export const PERSONALITIES: Record<PersonalityId, PersonalityProfile> = {
  'loyal-one': {
    id: 'loyal-one',
    title: 'The Loyal One',
    code: 'NL-01',
    tagline: 'Consistent heart. Zero fair-weather energy.',
    summary: 'Trends come and go, but your support stays steady. You value the real moments and stick around through every chapter.',
    traits: ['Steady Energy', 'Day-One Spirit', 'Warm Presence'],
    accent: '#A3E635',
    pose: 'wave',
  },
  'creative-supporter': {
    id: 'creative-supporter',
    title: 'The Creative Supporter',
    code: 'NL-02',
    tagline: 'You notice the color grade, the cut, and the craft.',
    summary: 'You appreciate the artistry behind the universe—edits, styling, playful details, and the imagination fans bring to every corner.',
    traits: ['Sharp Eye', 'Aesthetic First', 'Main Character'],
    accent: '#F472B6',
    pose: 'jump',
  },
  'trend-catcher': {
    id: 'trend-catcher',
    title: 'The Trend Catcher',
    code: 'NL-03',
    tagline: 'Always right on time when the good stuff drops.',
    summary: 'Your radar stays tuned in. You love discovering fresh fan moments, sharing them with friends, and keeping the energy moving.',
    traits: ['Quick Radar', 'High Momentum', 'Social Spark'],
    accent: '#F4A7D7',
    pose: 'dance',
  },
  'quiet-observer': {
    id: 'quiet-observer',
    title: 'The Quiet Observer',
    code: 'NL-04',
    tagline: 'Low volume. High appreciation.',
    summary: 'You do not need to be the loudest in the room to care the most. You soak in the little joys and keep the universe cozy.',
    traits: ['Calm Aura', 'Detail Lover', 'Soft Focus'],
    accent: '#A5F3C4',
    pose: 'idle',
  },
  'duo-enthusiast': {
    id: 'duo-enthusiast',
    title: 'The Duo Enthusiast',
    code: 'NL-05',
    tagline: 'Two energies. One unforgettable frequency.',
    summary: 'You know the real story happens in the balance—green meets pink, playful meets dreamy, and the whole thing just clicks.',
    traits: ['100% Duo', 'Balanced Taste', 'Certified Fan'],
    accent: '#A3E635',
    pose: 'dance',
  },
};

export const MOMENT_CATEGORIES: readonly MomentCategoryOption[] = [
  {
    id: 'first-discovery',
    label: 'Discovering the Universe',
    caption: 'That instant a new corner of NathLee clicked.',
    accent: '#A3E635',
  },
  {
    id: 'creative-edits',
    label: 'Favorite Fan Edits & Art',
    caption: 'Replaying creative community work that stuck with you.',
    accent: '#F472B6',
  },
  {
    id: 'shared-laughs',
    label: 'Playful Chaos & Laughs',
    caption: 'The lighthearted moments that instantly fixed your mood.',
    accent: '#A5F3C4',
  },
  {
    id: 'quiet-comfort',
    label: 'Late-Night Comfort Scroll',
    caption: 'A calm little escape after a long day.',
    accent: '#F4A7D7',
  },
  {
    id: 'duo-chemistry',
    label: 'Iconic Duo Energy',
    caption: 'Whenever both energies hit the exact same beat.',
    accent: '#A3E635',
  },
];

export const AESTHETICS: Record<AestheticId, AestheticProfile> = {
  'pink-daydream': {
    id: 'pink-daydream',
    title: 'Pink Daydream',
    subtitle: 'Soft focus · blush velvet · warm glow',
    bgStart: '#230C1A',
    bgMid: '#130811',
    bgEnd: '#08080A',
    accent: '#F472B6',
    accentSoft: 'rgba(244, 114, 182, 0.24)',
    secondary: '#F4A7D7',
    ink: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.68)',
    moodTags: ['Dreamy', 'Warm', 'Poetic'],
    mascotPose: { nathy: 'idle', leelie: 'wave' },
  },
  'green-frequency': {
    id: 'green-frequency',
    title: 'Green Frequency',
    subtitle: 'Crisp pulse · lime voltage · editorial edge',
    bgStart: '#0E1F09',
    bgMid: '#0A120A',
    bgEnd: '#080808',
    accent: '#A3E635',
    accentSoft: 'rgba(163, 230, 53, 0.24)',
    secondary: '#A5F3C4',
    ink: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.68)',
    moodTags: ['Playful', 'Fresh', 'Electric'],
    mascotPose: { nathy: 'jump', leelie: 'idle' },
  },
  'soft-spotlight': {
    id: 'soft-spotlight',
    title: 'Soft Spotlight',
    subtitle: 'Muted ink · silver air · intimate frame',
    bgStart: '#17171B',
    bgMid: '#0F0F12',
    bgEnd: '#08080A',
    accent: '#A5F3C4',
    accentSoft: 'rgba(165, 243, 196, 0.22)',
    secondary: '#F4A7D7',
    ink: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.66)',
    moodTags: ['Calm', 'Timeless', 'Curated'],
    mascotPose: { nathy: 'idle', leelie: 'idle' },
  },
  'double-take': {
    id: 'double-take',
    title: 'Double Take',
    subtitle: 'Lime meets pink · bold contrast · full duo',
    bgStart: '#171D0C',
    bgMid: '#120C14',
    bgEnd: '#080808',
    accent: '#A3E635',
    accentSoft: 'rgba(163, 230, 53, 0.2)',
    secondary: '#F472B6',
    ink: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.7)',
    moodTags: ['Balanced', 'Iconic', 'Duo'],
    mascotPose: { nathy: 'dance', leelie: 'dance' },
  },
  'main-character-energy': {
    id: 'main-character-energy',
    title: 'Main Character Energy',
    subtitle: 'High contrast · flash editorial · headline mood',
    bgStart: '#260E20',
    bgMid: '#111114',
    bgEnd: '#090D08',
    accent: '#F472B6',
    accentSoft: 'rgba(244, 114, 182, 0.24)',
    secondary: '#A3E635',
    ink: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.7)',
    moodTags: ['Magnetic', 'Bold', 'Unfiltered'],
    mascotPose: { nathy: 'wave', leelie: 'jump' },
  },
};

export const VIBE_BOOST_LABELS: readonly string[] = [
  'Cozy & Low-Key',
  'Balanced & Bright',
  'Full Volume',
];

export const DEFAULT_WRAPPED_SELECTIONS: WrappedSelections = {
  era: null,
  energy: null,
  moment: null,
  customMoment: '',
  vibeBoost: 1,
  designMode: 'original',
  posterTheme: DEFAULT_WRAPPED_POSTER_THEME,
};

function computePersonality(selections: WrappedSelections): PersonalityId {
  const era = selections.era ?? 'ultimate-duo';
  const energy = selections.energy ?? 'both';

  if (energy === 'both' && (era === 'ultimate-duo' || selections.moment === 'duo-chemistry')) {
    return 'duo-enthusiast';
  }
  if (era === 'silent-supporter' || selections.moment === 'quiet-comfort') {
    return 'quiet-observer';
  }
  if (era === 'always-updated' || selections.moment === 'shared-laughs') {
    return 'trend-catcher';
  }
  if (era === 'main-character' || selections.moment === 'creative-edits') {
    return 'creative-supporter';
  }
  return FAN_ERAS.find((item) => item.id === era)?.personalityHint ?? 'loyal-one';
}

function computeAesthetic(selections: WrappedSelections): AestheticId {
  const energy = selections.energy ?? 'both';
  const era = selections.era ?? 'ultimate-duo';

  if (era === 'main-character') return 'main-character-energy';
  if (era === 'silent-supporter') return 'soft-spotlight';
  if (energy === 'leelie') return 'pink-daydream';
  if (energy === 'nathy') return 'green-frequency';
  return 'double-take';
}

function computeFandomEnergy(
  selections: WrappedSelections,
  era: FanEraOption,
  energy: FavoriteEnergyOption
): FandomEnergyResult {
  const boost = selections.vibeBoost === 2 ? 4 : selections.vibeBoost === 0 ? -4 : 0;
  const rawScore = Math.min(100, Math.max(78, era.energyBase + boost));

  const headline =
    energy.id === 'both' && rawScore >= 96
      ? '100% Duo Energy'
      : era.id === 'always-updated'
        ? 'NathLee Never Left Your Timeline'
        : era.id === 'silent-supporter'
          ? 'Always in Their Corner'
          : 'Certified Supporter';

  const sublabel = 'Playful self-selected vibe score · not real tracked analytics';

  const limeShare =
    energy.id === 'nathy' ? 78 : energy.id === 'leelie' ? 28 : 52;
  const pinkShare =
    energy.id === 'leelie' ? 76 : energy.id === 'nathy' ? 26 : 50;
  const chaosShare =
    selections.vibeBoost === 2 ? 92 : selections.vibeBoost === 0 ? 54 : 74;

  return {
    score: rawScore,
    headline,
    sublabel,
    breakdown: [
      { label: 'Lime Frequency', value: limeShare, color: '#A3E635' },
      { label: 'Pink Daydream', value: pinkShare, color: '#F472B6' },
      { label: 'Hype Meter', value: chaosShare, color: '#A5F3C4' },
    ],
  };
}

export function buildWrappedResult(selections: WrappedSelections): WrappedResult {
  const era =
    FAN_ERAS.find((item) => item.id === selections.era) ?? FAN_ERAS[4];
  const energy =
    FAVORITE_ENERGIES.find((item) => item.id === selections.energy) ??
    FAVORITE_ENERGIES[2];
  const personality = PERSONALITIES[computePersonality(selections)];
  const aesthetic = AESTHETICS[computeAesthetic(selections)];

  const trimmedCustom = selections.customMoment.trim();
  const momentObj = MOMENT_CATEGORIES.find((item) => item.id === selections.moment);

  const momentLabel =
    selections.moment === 'custom' && trimmedCustom.length > 0
      ? trimmedCustom
      : momentObj?.label ?? MOMENT_CATEGORIES[4].label;

  const momentCaption =
    selections.moment === 'custom' && trimmedCustom.length > 0
      ? 'Your own 2026 fan note.'
      : momentObj?.caption ?? MOMENT_CATEGORIES[4].caption;

  const fandomEnergy = computeFandomEnergy(selections, era, energy);

  const hashSeed = `${era.id}-${energy.id}-${personality.id}`;
  let hash = 0;
  for (let i = 0; i < hashSeed.length; i++) {
    hash = (hash * 31 + hashSeed.charCodeAt(i)) % 900;
  }
  const cardCode = `NL26-${String(100 + hash).padStart(3, '0')}`;

  return {
    era,
    energy,
    personality,
    momentLabel,
    momentCaption,
    fandomEnergy,
    aesthetic,
    year: WRAPPED_YEAR,
    cardCode,
  };
}

export function loadWrappedSelections(): WrappedSelections | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(WRAPPED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WrappedSelections>;
    return {
      era: parsed.era ?? null,
      energy: parsed.energy ?? null,
      moment: parsed.moment ?? null,
      customMoment: typeof parsed.customMoment === 'string' ? parsed.customMoment.slice(0, 80) : '',
      vibeBoost: typeof parsed.vibeBoost === 'number' ? Math.max(0, Math.min(2, parsed.vibeBoost)) : 1,
      designMode: parsed.designMode === 'reimagined' ? 'reimagined' : 'original',
      posterTheme: isWrappedPosterThemeId(parsed.posterTheme)
        ? parsed.posterTheme
        : DEFAULT_WRAPPED_POSTER_THEME,
    };
  } catch {
    return null;
  }
}

export function saveWrappedSelections(selections: WrappedSelections): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WRAPPED_STORAGE_KEY, JSON.stringify(selections));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

export function getWrappedBackgroundForEnergy(energy: FavoriteEnergyId | null): string {
  if (energy === 'leelie') return WRAPPED_BACKGROUNDS.gehlee;
  if (energy === 'nathy') return WRAPPED_BACKGROUNDS.nathan;
  return WRAPPED_BACKGROUNDS.nathlee;
}

export function clearWrappedSelections(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(WRAPPED_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
