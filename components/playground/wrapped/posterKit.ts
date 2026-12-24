/**
 * Shared layout geometry + font helpers for the Option 1 Original Design
 * poster. Both the on-screen component (cqw units) and the 1080×1920 canvas
 * export read from these numbers so the preview and downloaded PNG match.
 *
 * 1 cqw = 1% of the poster width. A 9:16 poster is 100cqw × 177.778cqw.
 * Geometry follows welcome.png: logo ≈ 5–12% height, avatar centre ≈ 29%,
 * greeting ≈ 47%, title ≈ 53%, 2026 ≈ 59%, 2×2 grid 66–81%, globe dome from
 * ≈ 84% with the NATHLEE UNIVERSE label at ≈ 95%.
 */
export const POSTER_STORY = { width: 1080, height: 1920 } as const;
export const POSTER_ASPECT_CQW = 177.778;

export const POSTER_LAYOUT = {
  logo: { top: 7.7, height: 14.1, width: 25 },
  avatar: { top: 30.8, size: 42, ring: 1.9 },
  greeting: {
    top: 83.0,
    height: 5,
    font: 4.3,
    trackingEm: 0.1,
    maxWidth: 88,
  },
  title: {
    top: 89.4,
    height: 9.6,
    maxFont: 10.2,
    minFont: 6,
    targetWidth: 82,
    trackingEm: 0.005,
  },
  year: { top: 99.2, height: 13.4, font: 17.2, trackingEm: 0.01 },
  meta: {
    top: 113.4,
    height: 3,
    font: 2.3,
    trackingEm: 0.11,
    maxWidth: 92,
  },
  grid: {
    top: 118.8,
    width: 80,
    colGap: 2,
    rowGap: 3.1,
    labelHeight: 3.3,
    valueGap: 0.9,
    valueHeight: 7,
    labelFont: 2.85,
    labelTrackingEm: 0.16,
    maxValueFont: 5.8,
    minValueFont: 2.6,
    valueTargetWidth: 36,
    valueTrackingEm: 0.015,
  },
  globe: { height: 36.5 },
} as const;

/** Vertical centre (in cqw) of each fixed slot — used by the canvas export. */
export const POSTER_CENTERS = {
  logo: POSTER_LAYOUT.logo.top + POSTER_LAYOUT.logo.height / 2,
  avatar: POSTER_LAYOUT.avatar.top + POSTER_LAYOUT.avatar.size / 2,
  greeting: POSTER_LAYOUT.greeting.top + POSTER_LAYOUT.greeting.height / 2,
  title: POSTER_LAYOUT.title.top + POSTER_LAYOUT.title.height / 2,
  year: POSTER_LAYOUT.year.top + POSTER_LAYOUT.year.height / 2,
  meta: POSTER_LAYOUT.meta.top + POSTER_LAYOUT.meta.height / 2,
  rowLabel: [
    POSTER_LAYOUT.grid.top + POSTER_LAYOUT.grid.labelHeight / 2,
    POSTER_LAYOUT.grid.top +
      POSTER_LAYOUT.grid.labelHeight +
      POSTER_LAYOUT.grid.valueGap +
      POSTER_LAYOUT.grid.valueHeight +
      POSTER_LAYOUT.grid.rowGap +
      POSTER_LAYOUT.grid.labelHeight / 2,
  ],
  rowValue: [
    POSTER_LAYOUT.grid.top +
      POSTER_LAYOUT.grid.labelHeight +
      POSTER_LAYOUT.grid.valueGap +
      POSTER_LAYOUT.grid.valueHeight / 2,
    POSTER_LAYOUT.grid.top +
      POSTER_LAYOUT.grid.labelHeight +
      POSTER_LAYOUT.grid.valueGap +
      POSTER_LAYOUT.grid.valueHeight +
      POSTER_LAYOUT.grid.rowGap +
      POSTER_LAYOUT.grid.labelHeight +
      POSTER_LAYOUT.grid.valueGap +
      POSTER_LAYOUT.grid.valueHeight / 2,
  ],
  columnX: [
    50 - (POSTER_LAYOUT.grid.width + POSTER_LAYOUT.grid.colGap) / 4,
    50 + (POSTER_LAYOUT.grid.width + POSTER_LAYOUT.grid.colGap) / 4,
  ],
} as const;

export interface PosterFontStacks {
  display: string;
  label: string;
  editorial: string;
}

/**
 * Resolves the next/font families (including their metric fallbacks) that are
 * attached to <html>, so Canvas text matches the DOM instead of guessing a
 * literal Google Fonts name that next/font has renamed.
 */
export function getPosterFonts(): PosterFontStacks {
  const fallback: PosterFontStacks = {
    display: '"Barlow Condensed", sans-serif',
    label: '"Commissioner", sans-serif',
    editorial: '"Cormorant Garamond", Georgia, serif',
  };
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const styles = getComputedStyle(document.documentElement);
  const pick = (varName: string, stack: string) => {
    const value = styles.getPropertyValue(varName).trim();
    return value ? `${value}, ${stack}` : stack;
  };
  return {
    display: pick('--font-barlow-condensed', fallback.display),
    label: pick('--font-commissioner', fallback.label),
    editorial: pick('--font-cormorant-garamond', fallback.editorial),
  };
}

/**
 * Rough width estimate used before the browser can measure real glyphs
 * (SSR / first paint). Biased toward the wider metric fallback so text never
 * overflows before the measured fit kicks in.
 */
export function estimatePosterEm(text: string, base = 0.64): number {
  let width = 0;
  for (const ch of text) {
    if (ch === ' ') width += 0.3;
    else if (ch === 'W' || ch === 'M') width += base * 1.34;
    else if (ch === 'I' || ch === 'L' || ch === 'T' || ch === 'J' || ch === 'F')
      width += base * 0.74;
    else width += base;
  }
  return Math.max(width, 0.6);
}

export function fitFontCqw(
  naturalEm: number,
  targetWidthCqw: number,
  maxCqw: number,
  minCqw: number
): number {
  const fit = targetWidthCqw / Math.max(naturalEm, 0.1);
  return Math.round(Math.min(maxCqw, Math.max(minCqw, fit)) * 100) / 100;
}

export function estimatePosterTitleCqw(title: string): number {
  return fitFontCqw(
    estimatePosterEm(title, 0.67),
    POSTER_LAYOUT.title.targetWidth,
    POSTER_LAYOUT.title.maxFont,
    POSTER_LAYOUT.title.minFont
  );
}

export function estimatePosterValueCqw(value: string): number {
  return fitFontCqw(
    estimatePosterEm(value, 0.62),
    POSTER_LAYOUT.grid.valueTargetWidth,
    POSTER_LAYOUT.grid.maxValueFont,
    POSTER_LAYOUT.grid.minValueFont
  );
}

/** Trims a line with an ellipsis so it fits the supplied width. */
export function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut.trimEnd()}…`;
}

/**
 * Geometry shared by the DOM globe and the canvas export. All values are cqw
 * relative to the globe/poster width so the horizon motif scales identically
 * in the landing preview, the full poster and the exported image.
 */
export const WRAPPED_GLOBE_GEOMETRY = {
  wrapperHeightCqw: 36.5,
  domeTopCqw: 8.2,
  domeWidthCqw: 132,
  domeHeightCqw: 160,
  landWidthCqw: 88,
  landHeightCqw: 44,
  landTopCqw: 4.6,
  landViewBoxWidth: 600,
  landViewBoxHeight: 300,
  landGradientFrom: 60,
  landGradientTo: 540,
  labelBottomCqw: 7.8,
  labelFontCqw: 2.6,
  labelTrackingEm: 0.18,
} as const;

/** Stylized continent outlines echoing the horizon globe in welcome.png. */
export const WRAPPED_GLOBE_LAND_PATHS: readonly string[] = [
  'M72 92 C88 66 118 58 140 70 C160 80 166 102 154 116 C142 132 116 138 96 128 C80 120 64 110 72 92 Z',
  'M170 58 C192 34 232 24 268 34 C296 42 318 58 316 78 C314 98 290 108 262 110 C232 112 204 124 184 112 C166 102 158 76 170 58 Z',
  'M336 48 C366 30 410 32 440 46 C466 58 486 74 478 94 C470 112 440 114 412 116 C384 118 356 124 338 110 C322 96 318 64 336 48 Z',
  'M404 128 C432 116 466 122 488 140 C508 156 510 182 492 200 C474 218 444 220 420 210 C398 200 384 178 388 156 C390 144 396 134 404 128 Z',
  'M118 152 C140 138 170 142 188 160 C204 176 206 202 192 222 C178 242 150 250 130 236 C112 224 100 200 104 180 C106 168 110 158 118 152 Z',
  'M500 214 C518 204 544 212 554 228 C562 242 550 258 530 260 C510 262 492 250 490 234 C489 225 493 218 500 214 Z',
  'M276 132 C286 126 300 128 304 138 C307 146 298 152 288 150 C278 148 270 140 276 132 Z',
  'M332 148 C340 144 350 146 352 154 C353 162 344 166 336 162 C330 158 328 152 332 148 Z',
  'M62 176 C70 172 78 176 78 184 C77 190 68 192 62 188 C58 184 58 179 62 176 Z',
  'M558 132 C566 128 574 134 572 142 C569 148 560 148 556 142 C554 138 555 134 558 132 Z',
];

export interface PosterMetaStats {
  totalGames?: number;
  highestScore?: number;
}

/**
 * Real, existing profile/activity line shown between "2026" and the 2×2 grid:
 * @handle · N PLAYS · BEST SCORE · NN% ENERGY. Shared by DOM + export.
 */
export function buildPosterMetaLine(
  handle: string,
  energyScore: number,
  stats?: PosterMetaStats
): string {
  const totalGames = Math.max(0, stats?.totalGames ?? 0);
  const highestScore = Math.max(0, stats?.highestScore ?? 0);
  const parts = [`@${handle || 'guest'}`];
  if (totalGames > 0) {
    parts.push(`${totalGames} ${totalGames === 1 ? 'PLAY' : 'PLAYS'}`);
  }
  if (highestScore > 0) {
    parts.push(`${highestScore.toLocaleString('en-US')} BEST`);
  }
  parts.push(`${energyScore}% ENERGY`);
  return parts.join('  ·  ');
}
