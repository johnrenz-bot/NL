/**
 * DP Blast Creator model.
 *
 * The six frame artworks (CIRCLE and STAR openings in the Gehlee, Nathan and
 * NathLee colourways) are square, fully opaque 1024×1024 RGBA posters whose
 * opening is truly transparent. The opening geometry is measured from each
 * frame's own alpha channel when it loads, so the photo is anchored on - and
 * clamped to - the actual hole in every design, and artwork can be replaced
 * without touching any coordinates.
 */

export type DpFrameShape = 'circle' | 'star';

export type DpFrameId =
  | 'gehlee-circle'
  | 'nathan-circle'
  | 'nathlee-circle'
  | 'gehlee-star'
  | 'nathan-star'
  | 'nathlee-star';

export interface DpFrame {
  id: DpFrameId;
  label: string;
  shape: DpFrameShape;
  src: string;
  accent: 'pink' | 'lime' | 'mixed';
}

export const DP_FRAMES: readonly DpFrame[] = [
  {
    id: 'gehlee-circle',
    label: 'Gehlee Pink',
    shape: 'circle',
    src: '/images/profile-frames/NEW/CIRCLE/Gehlee-pink.png',
    accent: 'pink',
  },
  {
    id: 'nathan-circle',
    label: 'Nathan Green',
    shape: 'circle',
    src: '/images/profile-frames/NEW/CIRCLE/Nathan-green.png',
    accent: 'lime',
  },
  {
    id: 'nathlee-circle',
    label: 'NathLee Green & Pink',
    shape: 'circle',
    src: '/images/profile-frames/NEW/CIRCLE/Nathlee-Green&pink.png',
    accent: 'mixed',
  },
  {
    id: 'gehlee-star',
    label: 'Gehlee Pink',
    shape: 'star',
    src: '/images/profile-frames/NEW/STAR/Gehlee-pink.png',
    accent: 'pink',
  },
  {
    id: 'nathan-star',
    label: 'Nathan Green',
    shape: 'star',
    src: '/images/profile-frames/NEW/STAR/Nathan-green.png',
    accent: 'lime',
  },
  {
    id: 'nathlee-star',
    label: 'NathLee Green & Pink',
    shape: 'star',
    src: '/images/profile-frames/NEW/STAR/Nathlee-Green&pink.png',
    accent: 'mixed',
  },
];

export const DP_FRAME_SIZE = 1024;

/**
 * Normalised (0-1) geometry of a frame's transparent opening.
 * `centerX`/`centerY` is the centroid of the opening - the photo is anchored
 * there - and the min/max fields are its bounding box.
 */
export interface DpOpening {
  centerX: number;
  centerY: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Used before a frame has loaded (the whole canvas is treated as open). */
export const DEFAULT_DP_OPENING: DpOpening = {
  centerX: 0.5,
  centerY: 0.5,
  minX: 0,
  minY: 0,
  maxX: 1,
  maxY: 1,
};

export interface DpPreparedFrame {
  image: HTMLImageElement;
  opening: DpOpening;
}

export interface DpTransform {
  mode: 'fill' | 'fit';
  zoom: number;
  /** Offsets as a fraction of the canvas size (0.1 = 10%). */
  offsetX: number;
  offsetY: number;
}

/**
 * Natural starting view: the whole photo is visible (fit) at its actual 1×
 * scale, centred - not blown up to cover the canvas. `fill` is opt-in.
 */
export const DEFAULT_DP_TRANSFORM: DpTransform = {
  mode: 'fit',
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

/** 1 is fit-to-canvas; below 1 shrinks the photo, above 1 zooms in. */
export const DP_ZOOM_MIN = 0.5;
export const DP_ZOOM_MAX = 3;
export const DP_ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const DP_MAX_FILE_BYTES = 15 * 1024 * 1024;

/** Loads an image element from a URL. */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image: ${src}`));
    img.src = src;
  });
}

/**
 * Measures a frame's transparent opening from its alpha channel. The frame
 * artwork already has a transparent hole, so nothing needs clearing - this
 * only records where the hole is so photos line up with it.
 */
export function prepareFrame(img: HTMLImageElement): DpPreparedFrame {
  const w = img.naturalWidth || DP_FRAME_SIZE;
  const h = img.naturalHeight || DP_FRAME_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { image: img, opening: DEFAULT_DP_OPENING };
  ctx.drawImage(img, 0, 0, w, h);

  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  let count = 0;
  let sumX = 0;
  let sumY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] < 16) {
        count++;
        sumX += x;
        sumY += y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!count) return { image: img, opening: DEFAULT_DP_OPENING };

  return {
    image: img,
    opening: {
      centerX: sumX / count / w,
      centerY: sumY / count / h,
      minX: minX / w,
      minY: minY / h,
      maxX: (maxX + 1) / w,
      maxY: (maxY + 1) / h,
    },
  };
}

/** The photo's on-canvas size (as a fraction of the canvas) for a transform. */
export function photoBox(
  photo: { width: number; height: number },
  transform: DpTransform
): { w: number; h: number } {
  const base =
    transform.mode === 'fill'
      ? Math.max(1 / photo.width, 1 / photo.height)
      : Math.min(1 / photo.width, 1 / photo.height);
  const scale = base * transform.zoom;
  return { w: photo.width * scale, h: photo.height * scale };
}

/**
 * Offset limits for one axis. When the photo is large enough to cover the
 * opening's bounding box it is kept covering it (no gaps inside the opening);
 * otherwise its centre must stay over that box so the photo can't be lost.
 */
function axisLimits(
  size: number,
  anchor: number,
  boxMin: number,
  boxMax: number
): [number, number] {
  if (size >= boxMax - boxMin) {
    return [boxMax - anchor - size / 2, boxMin - anchor + size / 2];
  }
  return [boxMin - anchor, boxMax - anchor];
}

export function clampOffset(
  photo: { width: number; height: number },
  transform: DpTransform,
  opening: DpOpening = DEFAULT_DP_OPENING
): { x: number; y: number } {
  const { w, h } = photoBox(photo, transform);
  const [minX, maxX] = axisLimits(w, opening.centerX, opening.minX, opening.maxX);
  const [minY, maxY] = axisLimits(h, opening.centerY, opening.minY, opening.maxY);
  return {
    x: Math.max(minX, Math.min(maxX, transform.offsetX)),
    y: Math.max(minY, Math.min(maxY, transform.offsetY)),
  };
}

/**
 * Paints one DP: photo first, then the frame on top. The frames already have
 * a transparent opening, so the photo shows straight through the artwork's
 * own alpha. Used for both the live preview and the exported PNG so they can
 * never drift apart.
 */
export function drawDpBlast(
  ctx: CanvasRenderingContext2D,
  size: number,
  frame: DpPreparedFrame | null,
  photo: HTMLImageElement | null,
  transform: DpTransform
): void {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#08090b';
  ctx.fillRect(0, 0, size, size);

  const opening = frame?.opening ?? DEFAULT_DP_OPENING;

  if (photo) {
    const photoSize = { width: photo.naturalWidth, height: photo.naturalHeight };
    const { w, h } = photoBox(photoSize, transform);
    // Clamp while drawing too, so a smaller opening (e.g. after switching
    // from STAR to CIRCLE) can never leave a gap inside the frame.
    const offset = clampOffset(photoSize, transform, opening);
    const drawW = w * size;
    const drawH = h * size;
    const x = size * opening.centerX + offset.x * size - drawW / 2;
    const y = size * opening.centerY + offset.y * size - drawH / 2;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, x, y, drawW, drawH);
  }

  if (frame) {
    ctx.drawImage(frame.image, 0, 0, size, size);
  }
  ctx.restore();
}
