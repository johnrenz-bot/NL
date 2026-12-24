'use client';

import { BRAND_ICON_SRC } from '@/components/BrandMark';
import {
  getWrappedPosterTheme,
  type WrappedDesignMode,
  type WrappedPosterTheme,
  type WrappedPosterThemeId,
  type WrappedResult,
} from '@/lib/playground/wrapped';
import type { WrappedPosterStats, WrappedUserProfile } from './WrappedPosterCard';
import {
  POSTER_CENTERS,
  POSTER_LAYOUT,
  POSTER_STORY,
  WRAPPED_GLOBE_GEOMETRY,
  WRAPPED_GLOBE_LAND_PATHS,
  buildPosterMetaLine,
  fitFontCqw,
  getPosterFonts,
  truncateTextToWidth,
  type PosterFontStacks,
} from './posterKit';

const STORY_WIDTH = POSTER_STORY.width;
const STORY_HEIGHT = POSTER_STORY.height;

export interface StoryCardOptions {
  /** Background theme for the Option 1 Original Design poster. */
  posterTheme?: WrappedPosterThemeId;
  /** Real, existing Playground activity shown on the meta line. */
  stats?: WrappedPosterStats;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const dx = x + (w - drawW) / 2;
  const dy = y + (h - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number
) {
  const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase() ||
    'NL'
  );
}

/**
 * Shared grainy gradient background:
 * lime-yellow glow at upper-left → flowing teal-green transition → near-black lower section
 * plus fine noise texture matching the CSS `.sharedBackdrop` + `.sharedGrain`.
 */
function drawSharedBackdrop(ctx: CanvasRenderingContext2D) {
  const baseGrad = ctx.createLinearGradient(0, 0, 0, STORY_HEIGHT);
  baseGrad.addColorStop(0, '#1b3119');
  baseGrad.addColorStop(0.38, '#0b2621');
  baseGrad.addColorStop(0.7, '#070b0b');
  baseGrad.addColorStop(1, '#050606');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  // Upper-left lime-yellow glow
  const limeGlow = ctx.createRadialGradient(110, 60, 40, 140, 160, 960);
  limeGlow.addColorStop(0, 'rgba(196, 232, 73, 0.92)');
  limeGlow.addColorStop(0.32, 'rgba(154, 214, 58, 0.56)');
  limeGlow.addColorStop(0.62, 'rgba(28, 128, 98, 0.34)');
  limeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = limeGlow;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  // Flowing teal-green center-right band
  const tealGlow = ctx.createRadialGradient(780, 740, 40, 760, 740, 860);
  tealGlow.addColorStop(0, 'rgba(18, 114, 96, 0.54)');
  tealGlow.addColorStop(0.5, 'rgba(12, 78, 68, 0.28)');
  tealGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = tealGlow;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  const tealLeft = ctx.createRadialGradient(250, 980, 20, 250, 980, 680);
  tealLeft.addColorStop(0, 'rgba(24, 132, 104, 0.34)');
  tealLeft.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = tealLeft;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  // Fine tactile grain noise layer
  const tileSize = 180;
  const noiseCanvas = document.createElement('canvas');
  noiseCanvas.width = tileSize;
  noiseCanvas.height = tileSize;
  const nctx = noiseCanvas.getContext('2d');
  if (nctx) {
    const imgData = nctx.createImageData(tileSize, tileSize);
    const data = imgData.data;
    let seed = 202607;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = (seed >>> 24) & 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 28;
    }
    nctx.putImageData(imgData, 0, 0);
    const pattern = ctx.createPattern(noiseCanvas, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
      ctx.restore();
    }
  }
}

/** Draws the glowing horizon globe at the bottom matching `WrappedGlobe.tsx` and `welcome.png`. */
function drawGlowingGlobe(ctx: CanvasRenderingContext2D) {
  const cx = STORY_WIDTH / 2;
  const cy = STORY_HEIGHT + 520;
  const rx = 740;
  const ry = 760;

  // Outer lime-to-pink atmospheric glow
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 18, ry + 18, 0, Math.PI, Math.PI * 2);
  ctx.lineWidth = 42;
  const haloGrad = ctx.createLinearGradient(0, STORY_HEIGHT - 240, STORY_WIDTH, STORY_HEIGHT - 240);
  haloGrad.addColorStop(0, 'rgba(163, 230, 53, 0.48)');
  haloGrad.addColorStop(0.5, 'rgba(165, 243, 196, 0.25)');
  haloGrad.addColorStop(1, 'rgba(244, 114, 182, 0.44)');
  ctx.strokeStyle = haloGrad;
  ctx.filter = 'blur(26px)';
  ctx.stroke();
  ctx.restore();

  // Globe dome fill
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  const domeGrad = ctx.createLinearGradient(cx, STORY_HEIGHT - 260, cx, STORY_HEIGHT);
  domeGrad.addColorStop(0, '#101613');
  domeGrad.addColorStop(1, '#070909');
  ctx.fillStyle = domeGrad;
  ctx.fill();
  ctx.clip();

  // Stylized continent outlines echoing welcome.png
  const rimGrad = ctx.createLinearGradient(80, STORY_HEIGHT - 240, STORY_WIDTH - 80, STORY_HEIGHT - 240);
  rimGrad.addColorStop(0, '#A3E635');
  rimGrad.addColorStop(0.52, '#A5F3C4');
  rimGrad.addColorStop(1, '#F472B6');

  ctx.strokeStyle = rimGrad;
  ctx.fillStyle = 'rgba(163, 230, 53, 0.08)';
  ctx.lineWidth = 4;

  const drawBlob = (pts: [number, number][]) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  drawBlob([
    [130, 1785],
    [168, 1730],
    [245, 1742],
    [262, 1820],
    [190, 1848],
    [125, 1822],
  ]);
  drawBlob([
    [325, 1690],
    [408, 1660],
    [486, 1705],
    [462, 1790],
    [388, 1810],
    [320, 1756],
  ]);
  drawBlob([
    [548, 1672],
    [665, 1656],
    [762, 1712],
    [734, 1788],
    [630, 1798],
    [540, 1740],
  ]);
  drawBlob([
    [820, 1756],
    [912, 1738],
    [968, 1796],
    [930, 1868],
    [838, 1852],
  ]);
  ctx.restore();

  // Crisp top rim line
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.14, Math.PI * 1.86);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Centered brand label over globe
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 28px "Commissioner", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText('NATHLEE UNIVERSE', cx, STORY_HEIGHT - 84);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
}

function drawAvatarRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  avatarImg: HTMLImageElement | null,
  initials: string
) {
  // Soft lime-to-pink ambient glow around avatar
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 14, 0, Math.PI * 2);
  const aura = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  aura.addColorStop(0, 'rgba(163, 230, 53, 0.55)');
  aura.addColorStop(1, 'rgba(244, 114, 182, 0.5)');
  ctx.strokeStyle = aura;
  ctx.lineWidth = 22;
  ctx.filter = 'blur(18px)';
  ctx.stroke();
  ctx.restore();

  // Clipped avatar circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0c1110';
  ctx.fill();
  ctx.clip();

  if (avatarImg) {
    drawCoverImage(ctx, avatarImg, cx - radius, cy - radius, radius * 2, radius * 2);
  } else {
    ctx.font = `800 ${Math.round(radius * 0.56)}px "Barlow Condensed", sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, cx, cy + 6);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }
  ctx.restore();

  // Crisp lime-to-pink ring border
  const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  ringGrad.addColorStop(0, '#C4F765');
  ringGrad.addColorStop(0.35, '#A3E635');
  ringGrad.addColorStop(0.68, '#F4A7D7');
  ringGrad.addColorStop(1, '#F472B6');
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 12;
  ctx.stroke();
}

/* ============================================================
   OPTION 1 — ORIGINAL DESIGN EXPORT (mirrors WrappedPosterCard)
   All measurements come from posterKit so the 1080×1920 PNG matches
   the DOM preview: theme artwork, scrim, avatar ring, fitted type,
   2×2 grid, horizon globe and NATHLEE UNIVERSE label.
   ============================================================ */

type LetterSpacingContext = CanvasRenderingContext2D & { letterSpacing?: string };

function setLetterSpacing(ctx: CanvasRenderingContext2D, value: string) {
  (ctx as LetterSpacingContext).letterSpacing = value;
}

function withAlpha(triplet: string, alpha: number): string {
  return `rgba(${triplet}, ${alpha})`;
}

/** Draws the selected theme artwork (cover, top-anchored) + scrim. */
function drawThemeBackground(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  theme: WrappedPosterTheme
) {
  if (img) {
    const scale = Math.max(STORY_WIDTH / img.naturalWidth, STORY_HEIGHT / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    // object-position: 50% 0% — vertical overflow is cropped from the bottom.
    ctx.drawImage(img, (STORY_WIDTH - drawW) / 2, 0, drawW, drawH);
  } else {
    ctx.fillStyle = `rgb(${theme.scrim})`;
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  }

  // Same stops as `.posterScrim`
  const scrim = ctx.createLinearGradient(0, 0, 0, STORY_HEIGHT);
  const s = theme.scrim;
  scrim.addColorStop(0, withAlpha(s, 0.2));
  scrim.addColorStop(0.19, withAlpha(s, 0));
  scrim.addColorStop(0.34, withAlpha(s, 0));
  scrim.addColorStop(0.54, withAlpha(s, 0.22));
  scrim.addColorStop(0.72, withAlpha(s, 0.52));
  scrim.addColorStop(0.92, withAlpha(s, 0.8));
  scrim.addColorStop(1, withAlpha(s, 0.92));
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
}

/** Themed glowing avatar ring with real profile photo (or initials). */
function drawOriginalAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  ringWidth: number,
  avatarImg: HTMLImageElement | null,
  initials: string,
  theme: WrappedPosterTheme,
  fonts: PosterFontStacks,
  unit: number
) {
  const innerRadius = outerRadius - ringWidth;

  // Ambient aura (matches `.posterAvatar::before`)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, outerRadius + ringWidth * 0.3, 0, Math.PI * 2);
  const aura = ctx.createLinearGradient(
    cx - outerRadius,
    cy - outerRadius,
    cx + outerRadius,
    cy + outerRadius
  );
  aura.addColorStop(0, theme.aura[0]);
  aura.addColorStop(1, theme.aura[1]);
  ctx.strokeStyle = aura;
  ctx.lineWidth = ringWidth * 3.4;
  ctx.filter = `blur(${(ringWidth * 1.9).toFixed(1)}px)`;
  ctx.stroke();
  ctx.restore();

  // Clipped inner circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
  ctx.fillStyle = '#090b0b';
  ctx.fill();
  ctx.clip();
  if (avatarImg) {
    drawCoverImage(
      ctx,
      avatarImg,
      cx - innerRadius,
      cy - innerRadius,
      innerRadius * 2,
      innerRadius * 2
    );
  } else {
    const fill = ctx.createRadialGradient(
      cx,
      cy - innerRadius * 0.44,
      0,
      cx,
      cy,
      innerRadius * 1.4
    );
    fill.addColorStop(0, '#1a201e');
    fill.addColorStop(0.72, '#090b0b');
    ctx.fillStyle = fill;
    ctx.fillRect(cx - innerRadius, cy - innerRadius, innerRadius * 2, innerRadius * 2);
    ctx.font = `800 ${(12.5 * unit).toFixed(1)}px ${fonts.display}`;
    ctx.fillStyle = theme.accentBright;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, cx, cy);
  }
  ctx.restore();

  // Gradient ring (matches `.posterAvatarRing`)
  const ring = ctx.createLinearGradient(
    cx - outerRadius,
    cy - outerRadius,
    cx + outerRadius,
    cy + outerRadius
  );
  ring.addColorStop(0, theme.ring[0]);
  ring.addColorStop(0.38, theme.ring[1]);
  ring.addColorStop(0.72, theme.ring[2]);
  ring.addColorStop(1, theme.ring[3]);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerRadius + ringWidth / 2, 0, Math.PI * 2);
  ctx.strokeStyle = ring;
  ctx.lineWidth = ringWidth;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, innerRadius + 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = Math.max(1.5, ringWidth * 0.12);
  ctx.stroke();
  ctx.restore();
}

/** Horizon globe + centered NATHLEE UNIVERSE label for the export. */
function drawOriginalGlobe(
  ctx: CanvasRenderingContext2D,
  theme: WrappedPosterTheme,
  fonts: PosterFontStacks
) {
  const unit = STORY_WIDTH / 100;
  const G = WRAPPED_GLOBE_GEOMETRY;
  const wrapperTop = STORY_HEIGHT - G.wrapperHeightCqw * unit;
  const cx = STORY_WIDTH / 2;
  const domeCx = cx;
  const domeCy = wrapperTop + (G.domeTopCqw + G.domeHeightCqw / 2) * unit;
  const rx = (G.domeWidthCqw / 2) * unit;
  const ry = (G.domeHeightCqw / 2) * unit;

  // Wide atmospheric bloom rising above the horizon
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(domeCx, domeCy, rx + 0.4 * unit, ry + 0.4 * unit, 0, 0, Math.PI * 2);
  const bloom = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  bloom.addColorStop(0, theme.globeGlow[0]);
  bloom.addColorStop(0.5, `${theme.globeRim[1]}66`);
  bloom.addColorStop(1, theme.globeGlow[1]);
  ctx.strokeStyle = bloom;
  ctx.lineWidth = 4.4 * unit;
  ctx.filter = `blur(${(1.1 * unit).toFixed(1)}px)`;
  ctx.globalAlpha = 0.9;
  ctx.stroke();
  ctx.restore();

  // Dark dome fill + clipped continent line-art
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(domeCx, domeCy, rx, ry, 0, 0, Math.PI * 2);
  const dome = ctx.createLinearGradient(0, wrapperTop + G.domeTopCqw * unit, 0, STORY_HEIGHT);
  dome.addColorStop(0, '#151b18');
  dome.addColorStop(0.26, '#0b0f0e');
  dome.addColorStop(0.62, '#060808');
  dome.addColorStop(1, '#060808');
  ctx.fillStyle = dome;
  ctx.fill();
  ctx.clip();

  const landX = cx - (G.landWidthCqw / 2) * unit;
  const landY = wrapperTop + G.landTopCqw * unit;
  const scaleX = (G.landWidthCqw * unit) / G.landViewBoxWidth;
  const scaleY = (G.landHeightCqw * unit) / G.landViewBoxHeight;
  ctx.save();
  ctx.translate(landX, landY);
  ctx.scale(scaleX, scaleY);
  const land = ctx.createLinearGradient(G.landGradientFrom, 0, G.landGradientTo, 0);
  land.addColorStop(0, theme.globeRim[0]);
  land.addColorStop(0.5, theme.globeRim[1]);
  land.addColorStop(1, theme.globeRim[2]);
  ctx.fillStyle = theme.landFill;
  ctx.strokeStyle = land;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = theme.globeGlow[0];
  ctx.shadowBlur = 3;
  for (const d of WRAPPED_GLOBE_LAND_PATHS) {
    const path = new Path2D(d);
    ctx.fill(path);
    ctx.stroke(path);
  }
  ctx.restore();
  ctx.restore();

  // Crisp inner rim highlight
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(domeCx, domeCy, rx - 0.22 * unit, ry - 0.22 * unit, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 0.42 * unit;
  ctx.stroke();
  ctx.restore();

  // Horizon brand label
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${(G.labelFontCqw * unit).toFixed(1)}px ${fonts.label}`;
  setLetterSpacing(ctx, `${G.labelTrackingEm}em`);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
  ctx.shadowBlur = 0.8 * unit;
  ctx.shadowOffsetY = 0.2 * unit;
  const labelCenterY =
    STORY_HEIGHT - (G.labelBottomCqw + G.labelFontCqw / 2) * unit;
  ctx.fillText('NATHLEE UNIVERSE', cx, labelCenterY);
  ctx.restore();
  setLetterSpacing(ctx, '0px');
}

interface OriginalExportInput {
  result: WrappedResult;
  userProfile: WrappedUserProfile;
  theme: WrappedPosterTheme;
  stats?: WrappedPosterStats;
  logoImg: HTMLImageElement | null;
  avatarImg: HTMLImageElement | null;
  backgroundImg: HTMLImageElement | null;
}

function drawOriginalStoryPoster(ctx: CanvasRenderingContext2D, input: OriginalExportInput) {
  const { result, userProfile, theme, stats, logoImg, avatarImg, backgroundImg } = input;
  const { era, energy, personality, fandomEnergy } = result;
  const fonts = getPosterFonts();
  const unit = STORY_WIDTH / 100;
  const cx = STORY_WIDTH / 2;
  const L = POSTER_LAYOUT;
  const C = POSTER_CENTERS;

  // 1. Theme artwork + scrim
  drawThemeBackground(ctx, backgroundImg, theme);

  // 2. NathLee logo centered at the top
  if (logoImg) {
    const maxW = L.logo.width * unit;
    const maxH = L.logo.height * unit;
    const ratio = logoImg.naturalWidth / logoImg.naturalHeight;
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    ctx.drawImage(logoImg, cx - w / 2, C.logo * unit - h / 2, w, h);
  }

  // 3. Glowing avatar ring
  drawOriginalAvatar(
    ctx,
    cx,
    C.avatar * unit,
    (L.avatar.size / 2) * unit,
    L.avatar.ring * unit,
    avatarImg,
    getInitials(userProfile.displayName),
    theme,
    fonts,
    unit
  );

  const handle = userProfile.username.replace(/^@/, '');
  const greetingName = (
    userProfile.isAuthenticated ? userProfile.displayName : handle || userProfile.displayName
  ).toUpperCase();

  const measureDisplayEm = (text: string): number => {
    ctx.save();
    ctx.font = `800 100px ${fonts.display}`;
    setLetterSpacing(ctx, '0px');
    const width = ctx.measureText(text).width / 100;
    ctx.restore();
    setLetterSpacing(ctx, '0px');
    return Math.max(width, 0.1);
  };

  // 4. Greeting — HEY, NAME
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${(L.greeting.font * unit).toFixed(1)}px ${fonts.label}`;
  setLetterSpacing(ctx, `${L.greeting.trackingEm}em`);
  ctx.fillStyle = theme.greeting;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
  ctx.shadowBlur = 1.2 * unit;
  ctx.shadowOffsetY = 0.3 * unit;
  ctx.fillText(
    truncateTextToWidth(ctx, `HEY, ${greetingName}`, L.greeting.maxWidth * unit),
    cx,
    C.greeting * unit
  );
  ctx.restore();
  setLetterSpacing(ctx, '0px');

  // 5. NATHLEE WRAPPED — measured to fit the same target width as the DOM
  const titleText = 'NATHLEE WRAPPED';
  const titleFontCqw = fitFontCqw(
    measureDisplayEm(titleText),
    L.title.targetWidth,
    L.title.maxFont,
    L.title.minFont
  );
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${(titleFontCqw * unit).toFixed(1)}px ${fonts.display}`;
  setLetterSpacing(ctx, `${L.title.trackingEm}em`);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
  ctx.shadowBlur = 1.8 * unit;
  ctx.shadowOffsetY = 0.45 * unit;
  ctx.fillText(titleText, cx, C.title * unit);
  ctx.restore();
  setLetterSpacing(ctx, '0px');

  // 6. 2026
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${(L.year.font * unit).toFixed(1)}px ${fonts.display}`;
  setLetterSpacing(ctx, `${L.year.trackingEm}em`);
  ctx.fillStyle = theme.accent;
  ctx.shadowColor = theme.glow;
  ctx.shadowBlur = 3 * unit;
  ctx.fillText('2026', cx, C.year * unit);
  ctx.restore();
  setLetterSpacing(ctx, '0px');

  // 7. Real profile / activity meta line
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${(L.meta.font * unit).toFixed(1)}px ${fonts.label}`;
  setLetterSpacing(ctx, `${L.meta.trackingEm}em`);
  ctx.fillStyle = theme.meta;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
  ctx.shadowBlur = 0.8 * unit;
  ctx.shadowOffsetY = 0.2 * unit;
  const metaLine = buildPosterMetaLine(handle, fandomEnergy.score, stats).toUpperCase();
  ctx.fillText(truncateTextToWidth(ctx, metaLine, L.meta.maxWidth * unit), cx, C.meta * unit);
  ctx.restore();
  setLetterSpacing(ctx, '0px');

  // 8. 2×2 grid: Edition · Vibe / Year · Status
  const cells = [
    {
      label: 'EDITION',
      value: era.title.replace(/^The\s+/i, '').replace(/\s+Era$/i, '').toUpperCase(),
    },
    { label: 'VIBE', value: energy.label.toUpperCase() },
    { label: 'YEAR', value: '2026' },
    {
      label: 'STATUS',
      value: personality.title.replace(/^The\s+/i, '').toUpperCase(),
    },
  ];
  cells.forEach((cell, index) => {
    const column = index % 2;
    const row = index < 2 ? 0 : 1;
    const x = C.columnX[column] * unit;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${(L.grid.labelFont * unit).toFixed(1)}px ${fonts.label}`;
    setLetterSpacing(ctx, `${L.grid.labelTrackingEm}em`);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.68)';
    ctx.shadowBlur = 0.8 * unit;
    ctx.shadowOffsetY = 0.2 * unit;
    ctx.fillText(cell.label, x, C.rowLabel[row] * unit);
    ctx.restore();
    setLetterSpacing(ctx, '0px');

    const valueFontCqw = fitFontCqw(
      measureDisplayEm(cell.value),
      L.grid.valueTargetWidth,
      L.grid.maxValueFont,
      L.grid.minValueFont
    );
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${(valueFontCqw * unit).toFixed(1)}px ${fonts.display}`;
    setLetterSpacing(ctx, `${L.grid.valueTrackingEm}em`);
    ctx.fillStyle = theme.accent;
    ctx.shadowColor = theme.glow;
    ctx.shadowBlur = 2.4 * unit;
    ctx.fillText(cell.value, x, C.rowValue[row] * unit);
    ctx.restore();
    setLetterSpacing(ctx, '0px');
  });

  // 9. Horizon globe + NATHLEE UNIVERSE
  drawOriginalGlobe(ctx, theme, fonts);
}

/**
 * Generates an EXACT 1080 × 1920 (9:16) PNG poster matching the on-screen
 * `WrappedPosterCard` preview for both Original Design and AI Reimagined.
 * Original Design draws the selected theme artwork + coordinated accents.
 * Never includes localhost:3000, browser UI, duplicated logos, or clipped text.
 */
export async function renderStoryCardBlob(
  result: WrappedResult,
  _siteLabel: string,
  designMode: WrappedDesignMode,
  userProfile: WrappedUserProfile,
  options?: StoryCardOptions
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading fails.
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  const { era, energy, personality, fandomEnergy, momentLabel } = result;
  const theme = getWrappedPosterTheme(options?.posterTheme);
  const [logoImg, avatarImg, themeBgImg] = await Promise.all([
    loadImage(BRAND_ICON_SRC).catch(() => null),
    userProfile.avatarUrl
      ? loadImage(userProfile.avatarUrl).catch(() => null)
      : Promise.resolve(null),
    designMode === 'original'
      ? loadImage(theme.background).catch(() => null)
      : Promise.resolve(null),
  ]);

  const initials = getInitials(userProfile.displayName);
  const handle = userProfile.username.replace(/^@/, '');
  const greetingName = (
    userProfile.isAuthenticated ? userProfile.displayName : handle || userProfile.displayName
  ).toUpperCase();
  const editionShort = era.title.replace(/^The\s+/i, '').replace(/\s+Era$/i, '').toUpperCase();
  const statusShort = personality.title.replace(/^The\s+/i, '').toUpperCase();

  if (designMode === 'original') {
    drawOriginalStoryPoster(ctx, {
      result,
      userProfile,
      theme,
      stats: options?.stats,
      logoImg,
      avatarImg,
      backgroundImg: themeBgImg,
    });
  } else {
    drawSharedBackdrop(ctx);
    // AI REIMAGINED — editorial layout with identical branding, logo, palette & globe
    const padX = 96;
    const contentW = STORY_WIDTH - padX * 2;

    if (logoImg) {
      drawContainImage(ctx, logoImg, padX + 95, 146, 190, 110);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '700 24px "Commissioner", sans-serif';
    ctx.fillStyle = '#A3E635';
    ctx.fillText('WRAPPED · 2026', STORY_WIDTH - padX, 146);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // User portrait + name block
    drawAvatarRing(ctx, padX + 128, 410, 122, avatarImg, initials);
    const textX = padX + 296;
    ctx.font = '700 24px "Commissioner", sans-serif';
    ctx.fillStyle = '#A5F3C4';
    ctx.fillText(`HEY, ${greetingName}`, textX, 336);

    ctx.font = '800 72px "Barlow Condensed", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      wrapText(ctx, userProfile.displayName.toUpperCase(), contentW - 300)[0] ?? '',
      textX,
      376
    );

    ctx.font = '600 28px "Commissioner", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText(`@${handle}`, textX, 460);

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, 610);
    ctx.lineTo(STORY_WIDTH - padX, 610);
    ctx.stroke();

    // Fan Identity
    ctx.font = '700 24px "Commissioner", sans-serif';
    ctx.fillStyle = '#A3E635';
    ctx.fillText('2026 FAN IDENTITY', padX, 668);

    ctx.font = '800 128px "Barlow Condensed", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    let cy = 716;
    for (const line of wrapText(ctx, personality.title.toUpperCase(), contentW).slice(0, 2)) {
      ctx.fillText(line, padX, cy);
      cy += 118;
    }

    ctx.font = 'italic 600 46px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = '#A5F3C4';
    for (const line of wrapText(ctx, `"${personality.tagline}"`, contentW).slice(0, 2)) {
      ctx.fillText(line, padX, cy + 16);
      cy += 58;
    }

    // Divider
    const metaTop = Math.max(1090, cy + 72);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(padX, metaTop);
    ctx.lineTo(STORY_WIDTH - padX, metaTop);
    ctx.stroke();

    const drawPair = (x: number, y: number, label: string, val: string, color: string) => {
      ctx.font = '600 22px "Commissioner", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText(label, x, y);
      ctx.font = '800 48px "Barlow Condensed", sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(wrapText(ctx, val, contentW / 2 - 20)[0] ?? val, x, y + 34);
    };

    drawPair(padX, metaTop + 44, 'EDITION', editionShort, '#A3E635');
    drawPair(padX + contentW / 2 + 10, metaTop + 44, 'VIBE', energy.label.toUpperCase(), '#A5F3C4');
    drawPair(padX, metaTop + 184, 'YEAR', '2026', '#FFFFFF');
    drawPair(padX + contentW / 2 + 10, metaTop + 184, 'ENERGY', `${fandomEnergy.score}%`, '#A3E635');

    // Highlight
    const hlTop = metaTop + 340;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(padX, hlTop);
    ctx.lineTo(STORY_WIDTH - padX, hlTop);
    ctx.stroke();

    ctx.font = '600 22px "Commissioner", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.fillText('2026 HIGHLIGHT', padX, hlTop + 34);
    ctx.font = '800 50px "Barlow Condensed", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      wrapText(ctx, momentLabel.toUpperCase(), contentW)[0] ?? '',
      padX,
      hlTop + 70
    );

    drawGlowingGlobe(ctx);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode story PNG.'));
      },
      'image/png',
      1
    );
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function canShareFiles(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const testFile = new File(['test'], 'test.png', { type: 'image/png' });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export async function shareStoryImage(
  blob: Blob,
  result: WrappedResult,
  siteLabel: string,
  designMode: WrappedDesignMode = 'original'
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const filename = `nathlee-wrapped-2026-${designMode}-${result.personality.id}.png`;
  const shareText = `My NathLee Wrapped 2026: ${result.personality.title} — ${siteLabel}`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([blob], filename, { type: 'image/png' });
    try {
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'NathLee Wrapped 2026',
          text: shareText,
          files: [file],
        });
        return 'shared';
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  downloadBlob(blob, filename);
  return 'downloaded';
}
