'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Play,
  Share2,
  X,
  Users,
} from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { CreatorPlatformMark } from '@/components/creators/CreatorPlatformMark';
import { creatorMonogram } from '@/lib/creatorAvatars';
import { CREATORS, getCreatorByUsername, userProfileAvatar, creatorIdForUsername } from '@/lib/creatorData';
import { buildCreatorDirectory, entryDisplayName, entryMatchesUsername, entryProfileHref, primaryAccountFor } from '@/lib/creatorDirectory';
import { normalizeCreatorUsername } from '@/lib/creatorIdentity';
import { isSafeHttpUrl } from '@/lib/fanContent';
import { cn } from '@/lib/utils';
import { SOCIAL_PLATFORMS, type SocialPlatformId } from '@/lib/socialPlatforms';

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * One entry of the shared preview. Only `src` (or `content`) is required; the
 * information panel renders whatever metadata a page can supply and hides the
 * rest, so no field is ever invented.
 */
export interface ImagePreviewItem {
  id?: string;
  /** Large source rendered in the viewer and reused for the ambient backdrop. */
  src: string;
  alt?: string;
  /** Smaller source already loaded on the page, used only if `src` fails. */
  fallbackSrc?: string;
  mediaType?: 'photo' | 'video';
  /** Playable video source (mp4). Rendered instead of the image when present. */
  videoSrc?: string;
  /** Custom stage content (official embeds). Takes precedence over media. */
  content?: React.ReactNode;
  title?: string;
  /** Stable id of the creator in lib/creatorData.ts, when known. */
  creatorId?: string;
  creatorName?: string;
  creatorHandle?: string;
  creatorAvatarUrl?: string;
  /** In-site creator profile (preferred). */
  creatorProfileHref?: string;
  /** Original platform account/profile URL. */
  creatorProfileUrl?: string;
  /** Whether this media has a credited creator. */
  creatorCredited?: boolean;
  /** Platform id (x / tiktok / instagram ...) for the post. */
  platform?: string;
  /** Creator's primary platform id for the credit row. */
  creatorPlatform?: string;
  /** Human label for the creator's platform. */
  creatorPlatformLabel?: string;
  platformLabel?: string;
  description?: string;
  /** Original post, enables "View on X" and attribution. */
  sourceUrl?: string;
  sourceLabel?: string;
  /** Id used by the site-wide saved shelf. */
  saveId?: string;
  /** Path (or absolute URL) copied by Share. Defaults to the current page. */
  shareUrl?: string;
  width?: number;
  height?: number;
  /** Publication date, when available. */
  createdAt?: string;
}

interface PreviewState {
  items: ImagePreviewItem[];
  index: number;
  direction: 1 | -1;
}

interface ImagePreviewContextValue {
  openImage: (src: string, alt?: string) => void;
  openGallery: (items: ImagePreviewItem[], startIndex?: number) => void;
  openFromTrigger: (trigger: HTMLElement) => void;
  close: () => void;
  isOpen: boolean;
}

const ImagePreviewContext = createContext<ImagePreviewContextValue | null>(null);

const EMPTY_CONTEXT: ImagePreviewContextValue = {
  openImage: () => {},
  openGallery: () => {},
  openFromTrigger: () => {},
  close: () => {},
  isOpen: false,
};

const subscribeNoop = () => () => {};

/** True only after client hydration, so the portal never renders on the server. */
function useMounted(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
}

export function useImagePreview(): ImagePreviewContextValue {
  return useContext(ImagePreviewContext) ?? EMPTY_CONTEXT;
}

/* -------------------------------------------------------------------------- */
/*  Source helpers                                                            */
/* -------------------------------------------------------------------------- */

const MIN_IMAGE_EDGE = 100;
const PREVIEW_WIDTH = 1920;
const SWIPE_THRESHOLD_PX = 52;
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Images that are branding or game sprites never open in the photo viewer. */
function isExcludedSource(src: string): boolean {
  if (!src) return true;
  if (src.startsWith('data:')) return true;
  if (/\/images\/Logo\//i.test(src)) return true;
  if (/\/images\/Game\/Character\//i.test(src)) return true;
  if (/\/images\/Game\/hero\/GameLogo/i.test(src)) return true;
  return false;
}

/** Read the underlying asset URL from a Next.js `/_next/image` request. */
function decodeNextImageSource(src: string): string {
  const match = /[?&]url=([^&]+)/.exec(src);
  if (!match) return src;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return src;
  }
}

/** Ask the optimizer for its 1920px variant of the same asset. */
function upgradeNextImageUrl(src: string): string {
  if (!src.includes('/_next/image')) return src;
  try {
    const base = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
    const url = new URL(src, base);
    if (url.pathname !== '/_next/image' || !url.searchParams.has('url')) return src;
    const width = Number(url.searchParams.get('w') || '0');
    if (Number.isFinite(width) && width > 0 && width < PREVIEW_WIDTH) {
      url.searchParams.set('w', String(PREVIEW_WIDTH));
    }
    return /^https?:\/\//i.test(src) ? url.toString() : `${url.pathname}${url.search}`;
  } catch {
    return src;
  }
}

function getRawSource(img: HTMLImageElement): string {
  return img.currentSrc || img.getAttribute('src') || '';
}

function toPreviewItem(img: HTMLImageElement): ImagePreviewItem | null {
  const current = getRawSource(img);
  if (!current) return null;
  const large = upgradeNextImageUrl(current);
  const meta = (img.closest('[data-preview-meta]') as HTMLElement | null)?.dataset ?? img.dataset;
  const creatorHandle = meta.previewHandle || img.dataset.previewHandle || undefined;
  const creatorAvatarUrl = meta.previewAvatar || img.dataset.previewAvatar || undefined;
  const creatorName = meta.previewCreatorName || img.dataset.previewCreatorName || undefined;
  const creatorProfileHref = meta.previewHref || img.dataset.previewHref || undefined;
  const creatorProfileUrl = meta.previewProfileUrl || img.dataset.previewProfileUrl || undefined;
  const platform = meta.previewPlatform || img.dataset.previewPlatform || undefined;
  const creatorPlatformLabel = meta.previewCreatorPlatformLabel || img.dataset.previewCreatorPlatformLabel || undefined;
  const creatorCredited = (meta.previewCredited || img.dataset.previewCredited) === 'true'
    ? true
    : (meta.previewCredited || img.dataset.previewCredited) === 'false'
      ? false
      : undefined;
  return {
    src: large,
    alt: img.alt || '',
    title: img.dataset.previewTitle || img.alt || undefined,
    creatorId: meta.previewCreatorId || img.dataset.previewCreatorId || undefined,
    creatorName,
    creatorHandle,
    creatorAvatarUrl,
    creatorProfileHref,
    creatorProfileUrl,
    creatorCredited,
    platform,
    creatorPlatform: platform,
    creatorPlatformLabel,
    platformLabel: img.dataset.previewSource || meta.previewSource || undefined,
    description: img.dataset.previewDescription || meta.previewDescription || undefined,
    sourceUrl: meta.previewSourceUrl || img.dataset.previewSourceUrl || undefined,
    saveId: img.dataset.previewSaveId || meta.previewSaveId || undefined,
    ...(large !== current ? { fallbackSrc: current } : {}),
  };
}

/**
 * Decides whether an <img> participates in the universal preview.
 * Explicit opt-in via `data-lightbox="true" | "include"`; everything else must
 * be a large, real content image outside navigation and interactive chrome.
 */
function isEligibleImage(img: HTMLImageElement, mode: 'click' | 'gallery'): boolean {
  if (img.dataset.noLightbox === 'true') return false;
  if (img.closest('[data-nl-lightbox-root]')) return false;

  const rawSource = getRawSource(img);
  if (!rawSource) return false;
  if (isExcludedSource(rawSource) || isExcludedSource(decodeNextImageSource(rawSource))) {
    return false;
  }
  if (img.getAttribute('aria-hidden') === 'true') return false;

  const optIn = img.dataset.lightbox;
  if (optIn === 'false' || optIn === 'exclude') return false;

  if (optIn === 'true' || optIn === 'include') {
    if (optIn === 'include' && mode === 'click') return false;
    if (img.closest('[role="dialog"]')) return false;
  } else {
    if (img.getAttribute('alt') === '') return false;
    if (
      img.closest(
        'header, nav, footer, [role="dialog"], [data-no-lightbox="true"], [aria-hidden="true"]'
      )
    ) {
      return false;
    }
    if (img.closest('a[href], button')) return false;
  }

  const rect = img.getBoundingClientRect();
  if (rect.width < MIN_IMAGE_EDGE || rect.height < MIN_IMAGE_EDGE) return false;

  if (
    img.complete &&
    img.naturalWidth > 0 &&
    img.naturalWidth < MIN_IMAGE_EDGE &&
    img.naturalHeight < MIN_IMAGE_EDGE
  ) {
    return false;
  }

  return true;
}

function findGalleryScope(el: Element): ParentNode {
  return (
    el.closest('[data-lightbox-gallery]') ??
    el.closest('section') ??
    el.closest('main') ??
    document.body
  );
}

function buildGallery(scope: ParentNode, activeImg: HTMLImageElement | null): PreviewState | null {
  const nodes = Array.from(scope.querySelectorAll<HTMLImageElement>('img')).filter((el) =>
    isEligibleImage(el, 'gallery')
  );

  const activeSource = activeImg ? getRawSource(activeImg) : '';
  const items: ImagePreviewItem[] = [];
  const seen = new Set<string>();
  let targetIndex = -1;

  for (const node of nodes) {
    const item = toPreviewItem(node);
    if (!item) continue;

    const isTarget = Boolean(
      activeImg && (node === activeImg || (activeSource && getRawSource(node) === activeSource))
    );

    if (seen.has(item.src)) {
      if (isTarget && targetIndex === -1) {
        targetIndex = items.findIndex((entry) => entry.src === item.src);
      }
      continue;
    }

    seen.add(item.src);
    if (isTarget && targetIndex === -1) targetIndex = items.length;
    items.push(item);
  }

  if (items.length === 0) {
    if (!activeImg) return null;
    const item = toPreviewItem(activeImg);
    return item ? { items: [item], index: 0, direction: 1 } : null;
  }

  return { items, index: targetIndex < 0 ? 0 : targetIndex, direction: 1 };
}

function findImageForTrigger(trigger: HTMLElement): HTMLImageElement | null {
  if (trigger instanceof HTMLImageElement) return trigger;
  const host =
    trigger.closest<HTMLElement>('[data-lightbox-card], article, li') ?? trigger.parentElement;
  if (!host) return null;
  const candidates = Array.from(host.querySelectorAll<HTMLImageElement>('img'));
  return candidates.find((img) => isEligibleImage(img, 'gallery')) ?? null;
}

/* -------------------------------------------------------------------------- */
/*  Main image transition variants                                            */
/* -------------------------------------------------------------------------- */

const IMAGE_VARIANTS: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction >= 0 ? 34 : -34 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction >= 0 ? -34 : 34 }),
};

/* -------------------------------------------------------------------------- */
/*  Viewer                                                                    */
/* -------------------------------------------------------------------------- */

export interface ImagePreviewViewerProps {
  items: ImagePreviewItem[];
  index: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
  direction?: 1 | -1;
  /**
   * Optional wider pool for "More From This Creator" (e.g. the full Discover
   * feed while `items` is filtered). Falls back to `items`.
   */
  moreItems?: ImagePreviewItem[];
  /** Select one "More From This Creator" entry in place (keeps the viewer open). */
  onMoreSelect?: (item: ImagePreviewItem) => void;
}

const SOCIAL_PLATFORM_IDS: ReadonlyArray<SocialPlatformId> = [
  'x',
  'tiktok',
  'instagram',
  'youtube',
  'facebook',
  'pinterest',
  'tumblr',
];

function extractHandleFromText(...values: Array<string | undefined>): string | undefined {
  for (const value of values) {
    if (!value) continue;
    const match = /@([a-zA-Z0-9._-]+)/.exec(value);
    if (match?.[1]) return match[1];
  }
  return undefined;
}

function enrichPreviewItem(
  item: ImagePreviewItem,
  directory: ReturnType<typeof buildCreatorDirectory>
): ImagePreviewItem {
  const rawHandle = (item.creatorHandle || '').replace(/^@+/, '').trim() || extractHandleFromText(item.src, item.title, item.description, item.alt) || '';
  const creatorEntry = rawHandle
    ? directory.find((entry) => entryMatchesUsername(entry, rawHandle))
    : item.creatorId
      ? directory.find((entry) => entry.id === item.creatorId)
      : undefined;
  const staticCreator = rawHandle ? getCreatorByUsername(CREATORS, rawHandle) : undefined;
  const primaryAccount = creatorEntry ? primaryAccountFor(creatorEntry) : undefined;
  const resolvedHandle = (primaryAccount?.username || rawHandle || staticCreator?.username || '').replace(/^@+/, '').trim();
  const directoryName = creatorEntry ? entryDisplayName(creatorEntry) : undefined;
  const realName =
    item.creatorName?.trim() ||
    (directoryName && normalizeCreatorUsername(directoryName) !== normalizeCreatorUsername(resolvedHandle) ? directoryName : undefined) ||
    (staticCreator?.name && normalizeCreatorUsername(staticCreator.name) !== normalizeCreatorUsername(resolvedHandle) ? staticCreator.name : undefined);
  const avatarUrl = item.creatorAvatarUrl || creatorEntry?.avatarUrl || staticCreator?.avatar || userProfileAvatar(resolvedHandle);
  const profileHref = item.creatorProfileHref || (creatorEntry ? entryProfileHref(creatorEntry) : undefined) || (resolvedHandle ? `/creators/${encodeURIComponent(normalizeCreatorUsername(resolvedHandle))}` : undefined);
  const profileUrl = item.creatorProfileUrl || primaryAccount?.profileUrl || staticCreator?.profileUrl;
  const creatorPlatform = item.creatorPlatform || primaryAccount?.platform || staticCreator?.platform || item.platform;
  const creatorPlatformLabel = item.creatorPlatformLabel || (creatorPlatform ? SOCIAL_PLATFORMS[creatorPlatform as keyof typeof SOCIAL_PLATFORMS]?.label : undefined) || item.platformLabel;
  const credited = item.creatorCredited === true || Boolean(resolvedHandle || realName || avatarUrl || creatorEntry || staticCreator);

  // Only enrich; never invent names. If nothing reliable exists and not explicitly credited, leave as-is.
  if (!credited && item.creatorCredited !== false) return item;

  return {
    ...item,
    creatorId: item.creatorId || creatorEntry?.id || staticCreator?.id || creatorIdForUsername(resolvedHandle),
    creatorName: realName,
    creatorHandle: resolvedHandle || item.creatorHandle,
    creatorAvatarUrl: avatarUrl,
    creatorProfileHref: profileHref || item.creatorProfileHref,
    creatorProfileUrl: isSafeHttpUrl(profileUrl || '') ? profileUrl : item.creatorProfileUrl,
    creatorPlatform,
    creatorPlatformLabel,
    creatorCredited: credited,
  };
}

/** Resolve the platform id used by the creator platform badge / icon. */
function platformIdForItem(item: ImagePreviewItem | null): SocialPlatformId | null {
  if (!item) return null;
  const raw = (item.platform || '').trim().toLowerCase();
  if ((SOCIAL_PLATFORM_IDS as ReadonlyArray<string>).includes(raw)) {
    return raw as SocialPlatformId;
  }
  const label = (item.platformLabel || '').toLowerCase();
  if (label.includes('tiktok')) return 'tiktok';
  if (label.includes('instagram')) return 'instagram';
  if (label.includes('youtube')) return 'youtube';
  if (label.includes('facebook')) return 'facebook';
  if (label.includes('pinterest')) return 'pinterest';
  if (label.includes('tumblr')) return 'tumblr';
  if (label.includes('x') || label.includes('twitter')) return 'x';
  return null;
}

function formatPostDate(raw: string | undefined): string {
  if (!raw) return '';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Shared fullscreen preview UI used by the site-wide provider and by pages
 * that own their own open state (e.g. /discover deep links).
 *
 * Gemini-inspired: image-derived blurred backdrop, one centered uncropped
 * image, circular back button and a circular info button that reveals the
 * metadata panel (right side on desktop, bottom sheet on mobile).
 */
export function ImagePreviewViewer({
  items,
  index,
  onClose,
  onIndexChange,
  direction = 1,
  moreItems,
  onMoreSelect,
}: ImagePreviewViewerProps) {
  const { isSaved, toggleSave } = useUniverse();
  const reduceMotion = useReducedMotion();
  const reduced = Boolean(reduceMotion);
  const mounted = useMounted();

  const total = items.length;
  const safeIndex = total > 0 ? ((index % total) + total) % total : 0;
  const current = total > 0 ? items[safeIndex] : null;
  const hasPrev = total > 1;
  const hasNext = total > 1;

  const [infoOpen, setInfoOpen] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [failedSources, setFailedSources] = useState<Record<string, true>>({});
  const [zoomed, setZoomed] = useState(false);
  const [copied, setCopied] = useState(false);

  const backButtonRef = useRef<HTMLButtonElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const sheetTouchRef = useRef<{ startY: number; moved: boolean } | null>(null);
  const suppressSheetClickRef = useRef(false);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  const goPrev = useCallback(() => {
    if (total < 2) return;
    setZoomed(false);
    setCopied(false);
    onIndexChange((safeIndex - 1 + total) % total);
  }, [onIndexChange, safeIndex, total]);

  const goNext = useCallback(() => {
    if (total < 2) return;
    setZoomed(false);
    setCopied(false);
    onIndexChange((safeIndex + 1) % total);
  }, [onIndexChange, safeIndex, total]);

  // Keyboard shortcuts read the latest handlers without re-binding listeners.
  const keyHandlersRef = useRef({ onClose, goPrev, goNext });
  useEffect(() => {
    keyHandlersRef.current = { onClose, goPrev, goNext };
  });

  // Scroll lock + focus restore, mounted once for the viewer's lifetime.
  useEffect(() => {
    if (!mounted) return;
    const body = document.body;
    const html = document.documentElement;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = window.setTimeout(() => {
      backButtonRef.current?.focus({ preventScroll: true });
    }, 30);

    return () => {
      window.clearTimeout(focusTimer);
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [mounted]);

  // Keyboard shortcuts (Escape / arrows / Tab focus trap).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      const handlers = keyHandlersRef.current;
      if (event.key === 'Escape') {
        event.preventDefault();
        handlers.onClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlers.goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handlers.goNext();
      } else if (event.key === 'Tab') {
        const root = backButtonRef.current?.closest('[data-nl-lightbox-root]');
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>('button, a[href], input, select, [tabindex="0"]')
        ).filter((node) => node.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Preload neighbours so navigation and the backdrop crossfade feel instant.
  useEffect(() => {
    if (total < 2 || typeof window === 'undefined') return;
    for (const neighbour of [
      items[(safeIndex + 1) % total],
      items[(safeIndex - 1 + total) % total],
    ]) {
      if (!neighbour?.src) continue;
      const preloader = new window.Image();
      preloader.decoding = 'async';
      preloader.src = neighbour.src;
    }
  }, [items, safeIndex, total]);

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    suppressClickRef.current = false;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const horizontal = Math.abs(dx);
    if (horizontal < SWIPE_THRESHOLD_PX || horizontal <= Math.abs(dy) * 1.15) return;
    suppressClickRef.current = true;
    if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 450);
    if (dx < 0) goNext();
    else goPrev();
  };

  const handleShare = async () => {
    if (!current || typeof window === 'undefined') return;
    const target = current.shareUrl
      ? /^https?:\/\//i.test(current.shareUrl)
        ? current.shareUrl
        : `${window.location.origin}${current.shareUrl}`
      : window.location.href;
    try {
      await navigator.clipboard.writeText(target);
      setCopied(true);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable: leave the label unchanged.
    }
  };

  const dialogLabel = current?.title
    ? `Image preview: ${current.title}`
    : current?.alt
      ? `Image preview: ${current.alt}`
      : 'Image preview';

  const displaySrc =
    current && failedSources[current.src] && current.fallbackSrc
      ? current.fallbackSrc
      : current?.src ?? '';

  const handleImageError = () => {
    if (!current?.fallbackSrc || failedSources[current.src]) return;
    setFailedSources((prev) => ({ ...prev, [current.src]: true }));
  };

  const hasCreatorData = Boolean(current?.creatorName || current?.creatorHandle || current?.creatorAvatarUrl);
  const creatorHandle = current?.creatorHandle;
  const creatorName = current?.creatorName;
  const showCreatorAttribution = current?.creatorCredited === true || hasCreatorData;
  const showCreatorMissing = current?.creatorCredited === false;

  // Current image key: drives the panel content fade when the active image changes.
  // Per-image state (copied / zoomed) is reset by the navigation handlers instead
  // of an effect so no cascading render is triggered.
  const currentKey = current ? current.id || current.src : '';

  // Posts from the same creator, excluding the current one, for "More From This Creator".
  // `moreItems` lets pages pass the full feed while arrows stay on the filtered list.
  const morePool = moreItems && moreItems.length > 0 ? moreItems : items;
  const moreFromCreator = useMemo(() => {
    if (!current || !hasCreatorData) return [];
    const key = normalizeCreatorUsername(creatorHandle || creatorName);
    if (!key) return [];
    return morePool
      .filter((item) => {
        if (item === current) return false;
        if (item.id && current.id) return item.id !== current.id;
        return item.src !== current.src;
      })
      .filter((item) => {
        const itemKey = normalizeCreatorUsername(item.creatorHandle || item.creatorName);
        return Boolean(itemKey) && itemKey === key;
      })
      .slice(0, 6);
  }, [morePool, hasCreatorData, creatorHandle, creatorName, current]);

  if (!mounted || !current) return null;

  const saved = current.saveId ? isSaved(current.saveId) : false;
  const handle = (current.creatorHandle || '').replace(/^@+/, '').trim();
  const profileLink = current.creatorProfileHref || current.creatorProfileUrl || '';
  const sourceHref = current.sourceUrl?.trim() || '';
  const isVideo = current.mediaType === 'video' && Boolean(current.videoSrc);
  const typeLabel = isVideo ? 'Video' : current.content ? 'Embed' : 'Photo';
  const dateLabel = formatPostDate(current.createdAt);
  const platformId = platformIdForItem(current);
  const platformLabel = current.platformLabel?.trim() || '';

  // Only show a display name when it is a real name different from the handle;
  // otherwise the single @username is shown instead of repeating it twice.
  const rawCreatorName = creatorName?.trim() || '';
  const hasRealName =
    Boolean(rawCreatorName) &&
    normalizeCreatorUsername(rawCreatorName) !== normalizeCreatorUsername(handle) &&
    rawCreatorName.replace(/^@+/, '').trim().length > 0;
  const primaryName = hasRealName
    ? rawCreatorName
    : handle
      ? `@${handle}`
      : rawCreatorName || 'Creator';
  const avatarInitials = creatorMonogram(hasRealName ? rawCreatorName : undefined, handle || rawCreatorName);

  const isInternalProfile = profileLink.startsWith('/');
  const isExternalProfile = /^https?:\/\//i.test(profileLink);
  const profileLinkClass =
    'block truncate font-display text-[1.3rem] font-extrabold leading-[1.15] tracking-tight text-white transition-colors hover:text-[#F472B6]';

  const renderProfileLink = (className: string, children: React.ReactNode) => {
    if (!profileLink) return <span className={className}>{children}</span>;
    if (isInternalProfile) {
      return (
        <Link href={profileLink} className={cn(className, 'cursor-pointer')}>
          {children}
        </Link>
      );
    }
    if (isExternalProfile) {
      return (
        <a
          href={profileLink}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(className, 'cursor-pointer')}
        >
          {children}
        </a>
      );
    }
    return <span className={className}>{children}</span>;
  };

  const hasPostMeta = Boolean(current.title || dateLabel || current.description);
  const validProfileLink = isInternalProfile || isExternalProfile;
  const showVisitProfile = Boolean(profileLink) && validProfileLink;
  const hasSourceLink = Boolean(sourceHref) && /^https?:\/\//i.test(sourceHref);
  const showSeparateUsername = Boolean(handle) && hasRealName;
  const usernameDisplay = handle ? `@${handle}` : '';
  const displayPlatform = platformLabel || platformId || '';

  const platformBadge = displayPlatform ? (
    <span className="inline-flex min-w-0 max-w-full shrink-0 items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2 py-0.5 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-white/70">
      {platformId && <CreatorPlatformMark platform={platformId} className="h-3 w-3 shrink-0" />}
      <span className="truncate">{displayPlatform}</span>
    </span>
  ) : null;

  const visitProfileClass =
    'inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#5E9E6F] px-4 py-2.5 font-label text-[10px] font-bold uppercase tracking-[0.14em] text-[#06120b] shadow-[0_12px_30px_-14px_rgba(94,158,111,0.9)] transition-all duration-300 hover:bg-[#6DB07F] hover:shadow-[0_14px_34px_-12px_rgba(94,158,111,0.85)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E9E6F]';

  const handleSheetTouchStart = (event: React.TouchEvent<HTMLButtonElement>) => {
    if (event.touches.length !== 1) {
      sheetTouchRef.current = null;
      return;
    }
    const touch = event.touches[0];
    sheetTouchRef.current = { startY: touch.clientY, moved: false };
  };

  const handleSheetTouchMove = (event: React.TouchEvent<HTMLButtonElement>) => {
    const start = sheetTouchRef.current;
    if (!start || event.touches.length !== 1) return;
    if (Math.abs(event.touches[0].clientY - start.startY) > 10) start.moved = true;
  };

  const handleSheetTouchEnd = (event: React.TouchEvent<HTMLButtonElement>) => {
    const start = sheetTouchRef.current;
    sheetTouchRef.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const deltaY = touch.clientY - start.startY;
    if (start.moved) {
      suppressSheetClickRef.current = true;
      if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = window.setTimeout(() => {
        suppressSheetClickRef.current = false;
        suppressTimerRef.current = null;
      }, 350);
    }
    if (deltaY <= -24) setSheetExpanded(true);
    else if (deltaY >= 24) setSheetExpanded(false);
  };

  const handleSheetToggle = () => {
    if (suppressSheetClickRef.current) {
      suppressSheetClickRef.current = false;
      return;
    }
    setSheetExpanded((previous) => !previous);
  };

  const handleMoreSelect = (item: ImagePreviewItem) => {
    setZoomed(false);
    setCopied(false);
    if (onMoreSelect) {
      onMoreSelect(item);
      return;
    }
    const targetIndex = items.findIndex(
      (candidate) =>
        candidate === item ||
        (Boolean(item.id) && candidate.id === item.id) ||
        candidate.src === item.src
    );
    if (targetIndex >= 0) onIndexChange(targetIndex);
  };

  const infoPanel = (
    <motion.aside
      key="nl-preview-info"
      initial={{ opacity: 0, x: reduced ? 0 : 28 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: reduced ? 0 : 28 }}
      transition={{ duration: reduced ? 0 : 0.26, ease: EASE_OUT }}
      aria-label="Image information"
      onTouchStart={(event) => event.stopPropagation()}
      onTouchEnd={(event) => event.stopPropagation()}
      onTouchCancel={(event) => event.stopPropagation()}
      style={{ touchAction: 'pan-y' }}
      className={cn(
        'absolute inset-x-0 bottom-0 z-40 flex flex-col overflow-hidden rounded-t-[1.75rem] border-t border-white/12 bg-[#0a0c0f]/90 text-white shadow-[0_-30px_90px_-30px_rgba(0,0,0,0.95),0_0_80px_-44px_rgba(94,158,111,0.45)] backdrop-blur-2xl',
        'transition-[max-height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
        sheetExpanded ? 'max-h-[88dvh]' : 'max-h-[58dvh]',
        'lg:bottom-4 lg:left-auto lg:right-4 lg:top-20 lg:max-h-none lg:w-[23.25rem] lg:rounded-2xl lg:border lg:border-white/12'
      )}
    >
      {/* Ambient green / pink glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 z-0 h-56 w-56 rounded-full bg-[#5E9E6F]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 z-0 h-48 w-48 rounded-full bg-[#F472B6]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 z-0 h-px bg-gradient-to-r from-transparent via-[#5E9E6F]/50 to-transparent"
      />

      {/* Mobile bottom-sheet handle: tap or swipe up / down to expand / collapse */}
      <div className="relative z-10 flex items-center gap-2 px-3 pb-1 pt-2 lg:hidden">
        <span aria-hidden="true" className="h-8 w-8 shrink-0" />
        <button
          type="button"
          onClick={handleSheetToggle}
          onTouchStart={handleSheetTouchStart}
          onTouchMove={handleSheetTouchMove}
          onTouchEnd={handleSheetTouchEnd}
          onTouchCancel={() => {
            sheetTouchRef.current = null;
          }}
          aria-expanded={sheetExpanded}
          aria-controls="nl-preview-info-body"
          aria-label={sheetExpanded ? 'Collapse details' : 'Expand details'}
          style={{ touchAction: 'none' }}
          className="flex min-w-0 flex-1 cursor-grab touch-none select-none flex-col items-center gap-1.5 rounded-xl py-1 text-white/65 transition-colors active:cursor-grabbing"
        >
          <span aria-hidden="true" className="h-1 w-10 rounded-full bg-white/35" />
          <span className="inline-flex items-center gap-1 font-label text-[9px] font-bold uppercase tracking-[0.2em]">
            {sheetExpanded ? 'Collapse' : 'Details'}
            {sheetExpanded ? (
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
            )}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setInfoOpen(false)}
          aria-label="Close information panel"
          className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 transition-colors hover:bg-white/15 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div
        id="nl-preview-info-body"
        className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(1.15rem+env(safe-area-inset-bottom))] pt-1.5 lg:px-5 lg:pb-5 lg:pt-4"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentKey || 'current'}
            initial={{ opacity: 0, y: reduced ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -6 }}
            transition={{ duration: reduced ? 0 : 0.2, ease: EASE_OUT }}
            className="flex flex-col"
          >
            {/* 1. Post information: title, type, date, description */}
            {(hasPostMeta || true) && (
              <div className="flex flex-col gap-2">
                {current.title && (
                  <h2 className="font-display text-[1.02rem] font-bold leading-snug tracking-tight text-white">
                    {current.title}
                  </h2>
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#5E9E6F]/35 bg-[#5E9E6F]/15 px-2 py-0.5 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-[#B7F0CB]">
                    {isVideo ? (
                      <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                    ) : (
                      <ImageIcon className="h-2.5 w-2.5" aria-hidden="true" />
                    )}
                    {typeLabel}
                  </span>
                  {dateLabel && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-white/65">
                      <CalendarDays className="h-2.5 w-2.5" aria-hidden="true" />
                      {dateLabel}
                    </span>
                  )}
                </div>
                {current.description && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-white/60">
                    {current.description}
                  </p>
                )}
              </div>
            )}

            {/* 2. Creator attribution (below title/type) */}
            {(showCreatorAttribution || showCreatorMissing) && (
            <div className="mt-3.5 border-t border-white/[0.08] pt-3.5">
              <p className="mb-2.5 font-label text-[9px] font-bold uppercase tracking-[0.2em] text-white/45">
                Created by
              </p>
              {showCreatorAttribution ? (
                <div className="flex items-start gap-3">
                  {renderProfileLink(
                    'relative block shrink-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E9E6F]',
                    <>
                      <span className="relative block h-14 w-14 rounded-full">
                        <span aria-hidden="true" className="nl-avatar-ring absolute inset-0 rounded-full" />
                        <span className="absolute inset-[3px] overflow-hidden rounded-full bg-[#101214]">
                          {current.creatorAvatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element -- creator avatars are local profile files or arbitrary external URLs
                            <img
                              src={current.creatorAvatarUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover object-center"
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_30%_20%,rgba(94,158,111,0.45),transparent_62%),radial-gradient(circle_at_75%_80%,rgba(244,114,182,0.4),transparent_60%),#0d0f11] font-display text-lg font-extrabold tracking-tight text-[#A5F3C4]"
                            >
                              {avatarInitials}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="sr-only">View {primaryName} profile</span>
                    </>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="min-w-0">
                      {renderProfileLink(
                        'block truncate font-display text-[1.05rem] font-extrabold leading-[1.2] tracking-tight text-white transition-colors hover:text-[#F472B6]',
                        primaryName
                      )}
                    </div>
                    {showSeparateUsername &&
                      renderProfileLink(
                        'mt-0.5 inline-block max-w-full truncate font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A5F3C4] transition-colors hover:text-[#F472B6]',
                        usernameDisplay
                      )}
                    <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
                      {(current.creatorPlatformLabel || platformLabel) && (
                        <span className="inline-flex min-w-0 max-w-full shrink-0 items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2 py-0.5 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-white/70">
                          {(current.creatorPlatform || platformId) && (
                            <CreatorPlatformMark
                              platform={(current.creatorPlatform || platformId) as SocialPlatformId}
                              className="h-3 w-3 shrink-0"
                            />
                          )}
                          <span className="truncate">{current.creatorPlatformLabel || platformLabel}</span>
                        </span>
                      )}
                      {showVisitProfile && (
                        isInternalProfile ? (
                          <Link
                            href={profileLink}
                            className="inline-flex items-center gap-1 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white/75 transition-colors hover:text-[#A5F3C4]"
                          >
                            View profile
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        ) : (
                          <a
                            href={profileLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white/75 transition-colors hover:text-[#A5F3C4]"
                          >
                            View profile
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )
                      )}
                    </div>
                    {isInternalProfile && isSafeHttpUrl(current.creatorProfileUrl || '') && (
                      <a
                        href={current.creatorProfileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white/60 transition-colors hover:text-[#A5F3C4]"
                      >
                        Original platform account
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    {!isInternalProfile && isExternalProfile && isSafeHttpUrl(current.creatorProfileUrl || '') && current.creatorProfileUrl !== profileLink && (
                      <a
                        href={current.creatorProfileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white/60 transition-colors hover:text-[#A5F3C4]"
                      >
                        Original platform account
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/12 bg-white/[0.03] px-3 py-3">
                  <p className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-white/55">
                    Creator not credited
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-white/40">
                    This media does not have an assigned creator record yet.
                  </p>
                </div>
              )}
            </div>
            )}

            {/* 3. Actions: original post + share (side-by-side) */}
            <div className="mt-3.5 flex items-center gap-2 border-t border-white/[0.08] pt-3.5">
              {hasSourceLink && (
                <a
                  href={sourceHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/18 bg-white/[0.06] px-2.5 py-2.5 font-label text-[9px] font-semibold uppercase tracking-[0.09em] text-white transition-all duration-300 hover:border-white/35 hover:bg-white/[0.12] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">View Original Post</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleShare}
                aria-live="polite"
                className="inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/18 bg-white/[0.06] px-2.5 py-2.5 font-label text-[9px] font-semibold uppercase tracking-[0.09em] text-white transition-all duration-300 hover:border-white/35 hover:bg-white/[0.12] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Share'}</span>
              </button>
            </div>

            {/* 4. More From This Creator (same normalized username) */}
            {hasCreatorData && moreFromCreator.length > 0 && (
              <div className="mt-3.5 border-t border-white/[0.08] pt-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="font-label text-[9px] font-bold uppercase tracking-[0.2em] text-white/50">
                    More From This Creator
                  </span>
                  <span className="font-label text-[9px] font-semibold tabular-nums text-white/35">
                    {moreFromCreator.length}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {moreFromCreator.map((item) => {
                    const itemSrc = item.src;
                    return (
                      <button
                        key={item.id || itemSrc}
                        type="button"
                        onClick={() => handleMoreSelect(item)}
                        aria-label={`Open ${item.title || 'post'} by @${handle || current.creatorName || 'this creator'}`}
                        className="group relative aspect-[4/5] cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-[#0b0c10]/60 transition-all duration-300 hover:border-[#5E9E6F]/45 hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E9E6F]"
                      >
                        {itemSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element -- grid thumbnails reuse the already-resolved preview source
                          <img
                            src={itemSrc}
                            alt={item.alt || ''}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center opacity-80 transition-all duration-300 group-hover:scale-105 group-hover:opacity-100"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center">
                            <ImageIcon className="h-5 w-5 text-white/30" aria-hidden="true" />
                          </span>
                        )}
                        {item.mediaType === 'video' && (
                          <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white">
                            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.aside>
  );

  return createPortal(
    <div
      data-nl-lightbox-root=""
      data-nl-lightbox-open=""
      data-nl-lightbox-index={safeIndex}
      data-nl-lightbox-count={total}
      data-nl-lightbox-src={current.src}
      role="dialog"
      aria-modal="true"
      aria-label={dialogLabel}
      className="fixed inset-0 z-[200] select-none overflow-hidden bg-[#070707] text-white"
      style={{ touchAction: 'pan-y', overscrollBehavior: 'contain' }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStartRef.current = null;
      }}
      onDragStart={(event) => event.preventDefault()}
    >
      {/* Ambient backdrop — blurred duplicate of the active image */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.div
            key={current.src || safeIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.55, ease: 'easeInOut' }}
            className="absolute inset-0"
          >
            {displaySrc ? (
              // eslint-disable-next-line @next/next/no-img-element -- backdrop duplicates the exact resolved source under a blur filter
              <img
                src={displaySrc}
                alt=""
                draggable={false}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  transform: 'scale(1.3)',
                  filter: 'blur(80px) brightness(0.45) saturate(1.3)',
                }}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.1) 24%, rgba(0,0,0,0.1) 76%, rgba(0,0,0,0.6) 100%), linear-gradient(180deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.04) 24%, rgba(0,0,0,0.04) 76%, rgba(0,0,0,0.45) 100%)',
          }}
        />
      </div>

      {/* Circular back button, upper-left */}
      <button
        ref={backButtonRef}
        type="button"
        data-nl-lightbox-back=""
        aria-label="Close image preview"
        onClick={onClose}
        className="absolute left-4 top-4 z-30 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/40 text-white shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)] backdrop-blur-md transition-[transform,background-color,border-color] duration-200 hover:scale-105 hover:border-white/30 hover:bg-black/65 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80 sm:left-6 sm:top-6"
      >
        <ArrowLeft className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </button>

      {/* Counter */}
      {total > 1 && (
        <span className="pointer-events-none absolute left-1/2 top-5 z-30 -translate-x-1/2 rounded-full border border-white/12 bg-black/35 px-3 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.16em] text-white/70 tabular-nums backdrop-blur-md sm:top-7">
          {safeIndex + 1} / {total}
        </span>
      )}

      {/* Circular info button, upper-right */}
      <button
        type="button"
        aria-label={infoOpen ? 'Hide image information' : 'Show image information'}
        aria-expanded={infoOpen}
        onClick={() => {
          setSheetExpanded(false);
          setInfoOpen((prev) => !prev);
        }}
        className={`absolute right-4 top-4 z-30 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border text-white shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)] backdrop-blur-md transition-[transform,background-color,border-color] duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80 sm:right-6 sm:top-6 ${
          infoOpen
            ? 'border-white/40 bg-white/20'
            : 'border-white/15 bg-black/40 hover:border-white/30 hover:bg-black/65'
        }`}
      >
        <Info className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </button>

      {/* Main media, centered and uncropped */}
      <div
        className={`absolute inset-0 z-10 flex items-center justify-center px-4 pb-4 pt-16 transition-[padding] duration-300 sm:px-10 sm:pt-20 ${
          infoOpen ? 'lg:pr-[25.5rem]' : ''
        }`}
      >
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={safeIndex}
            custom={direction}
            variants={IMAGE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduced ? 0 : 0.34, ease: EASE_OUT }}
            className={`flex h-full w-full items-center justify-center ${
              zoomed ? 'overflow-auto' : 'overflow-hidden'
            }`}
          >
            {current.content ? (
              <div className="max-h-full w-full max-w-3xl overflow-y-auto">{current.content}</div>
            ) : isVideo ? (
              <video
                src={current.videoSrc}
                poster={current.src || undefined}
                controls
                autoPlay
                playsInline
                className="max-h-full max-w-full rounded-xl shadow-[0_32px_90px_rgba(0,0,0,0.65)] sm:rounded-2xl"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- viewer renders resolved full-resolution sources without fixed dimensions
              <img
                src={displaySrc}
                alt={current.alt || ''}
                draggable={false}
                decoding="async"
                onError={handleImageError}
                onClick={() => setZoomed((prev) => !prev)}
                className={`h-auto w-auto rounded-xl object-contain shadow-[0_32px_90px_rgba(0,0,0,0.65)] select-none sm:rounded-2xl ${
                  zoomed
                    ? 'max-h-none max-w-none cursor-zoom-out'
                    : 'max-h-full max-w-full cursor-zoom-in'
                }`}
                style={
                  zoomed && current.width && current.height
                    ? { aspectRatio: `${current.width} / ${current.height}` }
                    : undefined
                }
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Subtle prev / next controls */}
      {hasPrev && (
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous image"
          className="absolute left-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-md transition-colors hover:bg-black/70 sm:left-6"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
      {hasNext && (
        <button
          type="button"
          onClick={goNext}
          aria-label="Next image"
          className="absolute right-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-md transition-colors hover:bg-black/70 sm:right-6"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      <AnimatePresence>{infoOpen && infoPanel}</AnimatePresence>
    </div>,
    document.body
  );
}

/* -------------------------------------------------------------------------- */
/*  Global provider                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Site-wide preview provider. Every eligible content image on every route
 * opens the same shared viewer through one delegated document listener; pages
 * can also open it explicitly with full metadata via `useImagePreview()`.
 */
export function ImagePreviewProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PreviewState | null>(null);
  const historyPushedRef = useRef(false);
  const { creators, creations } = useUniverse();
  const creatorDirectory = useMemo(() => buildCreatorDirectory(creators, creations), [creators, creations]);
  const resolvedState = useMemo(() => {
    if (!state) return null;
    return {
      ...state,
      items: state.items.map((item) => enrichPreviewItem(item, creatorDirectory)),
    };
  }, [state, creatorDirectory]);

  const isOpen = state !== null;

  const pushHistoryEntry = useCallback(() => {
    if (typeof window === 'undefined' || historyPushedRef.current) return;
    try {
      const current = window.history.state;
      const base = current && typeof current === 'object' ? { ...current } : {};
      window.history.pushState({ ...base, __nlLightbox: true }, '');
      historyPushedRef.current = true;
    } catch {
      historyPushedRef.current = false;
    }
  }, []);

  const closeInternal = useCallback((fromPopState = false) => {
    setState(null);
    if (fromPopState) {
      historyPushedRef.current = false;
      return;
    }
    if (typeof window === 'undefined' || !historyPushedRef.current) return;
    historyPushedRef.current = false;
    const current = window.history.state as { __nlLightbox?: boolean } | null;
    if (current && current.__nlLightbox === true) {
      try {
        window.history.back();
      } catch {
        /* history unavailable: closing still succeeded visually */
      }
    }
  }, []);

  const openGallery = useCallback(
    (items: ImagePreviewItem[], startIndex = 0) => {
      const cleaned = items.filter(
        (item): item is ImagePreviewItem =>
          Boolean(item) && (typeof item.src === 'string' || Boolean(item.content))
      );
      if (cleaned.length === 0) return;
      const requested = Number.isFinite(startIndex) ? Math.floor(startIndex) : 0;
      const index = Math.max(0, Math.min(cleaned.length - 1, requested));
      setState({ items: cleaned, index, direction: 1 });
      pushHistoryEntry();
    },
    [pushHistoryEntry]
  );

  const openImage = useCallback(
    (src: string, alt = '') => {
      if (!src) return;
      const large = upgradeNextImageUrl(src);
      openGallery(
        [{ src: large, alt, ...(large !== src ? { fallbackSrc: src } : {}) }],
        0
      );
    },
    [openGallery]
  );

  const openFromTrigger = useCallback(
    (trigger: HTMLElement) => {
      const itemEl = trigger.closest<HTMLElement>('[data-lightbox-item]') ?? trigger;
      const activeImg = findImageForTrigger(itemEl);
      if (activeImg) {
        const gallery = buildGallery(findGalleryScope(itemEl), activeImg);
        if (gallery) openGallery(gallery.items, gallery.index);
        return;
      }
      const src = itemEl.dataset.lightboxSrc;
      if (!src) return;
      const large = upgradeNextImageUrl(src);
      openGallery(
        [
          {
            src: large,
            alt: itemEl.dataset.lightboxAlt || '',
            ...(large !== src ? { fallbackSrc: src } : {}),
          },
        ],
        0
      );
    },
    [openGallery]
  );

  const openFromImage = useCallback(
    (img: HTMLImageElement) => {
      const gallery = buildGallery(findGalleryScope(img), img);
      if (gallery) openGallery(gallery.items, gallery.index);
    },
    [openGallery]
  );

  const close = useCallback(() => closeInternal(false), [closeInternal]);

  const goToIndex = useCallback((next: number) => {
    setState((prev) =>
      prev ? { ...prev, index: next, direction: next > prev.index ? 1 : -1 } : prev
    );
  }, []);

  // Delegated listeners: cursor hint + capture click opening the preview.
  useEffect(() => {
    const handlePointerOver = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement)) return;
      if (target.closest('[data-nl-lightbox-root]')) return;
      if (isEligibleImage(target, 'click')) {
        if (target.style.cursor !== 'zoom-in') target.style.cursor = 'zoom-in';
      } else if (target.style.cursor === 'zoom-in') {
        target.style.cursor = '';
      }
    };

    const handleClickCapture = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-nl-lightbox-root]')) return;

      let img: HTMLImageElement | null = null;
      let trigger: HTMLElement | null = null;

      if (target instanceof HTMLImageElement) {
        if (!isEligibleImage(target, 'click')) return;
        img = target;
      } else {
        trigger = target.closest<HTMLElement>('[data-lightbox-item]');
        if (!trigger) return;
      }

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      if (trigger) openFromTrigger(trigger);
      else if (img) openFromImage(img);
    };

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('click', handleClickCapture, true);
    return () => {
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('click', handleClickCapture, true);
    };
  }, [openFromImage, openFromTrigger]);

  // Browser Back/Forward closes the viewer without leaving the page.
  useEffect(() => {
    if (!isOpen) return;
    const onPopState = () => {
      historyPushedRef.current = false;
      setState(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isOpen]);

  const contextValue = useMemo<ImagePreviewContextValue>(
    () => ({ openImage, openGallery, openFromTrigger, close, isOpen }),
    [openImage, openGallery, openFromTrigger, close, isOpen]
  );

  return (
    <ImagePreviewContext.Provider value={contextValue}>
      {children}
      {resolvedState && (
        <ImagePreviewViewer
          items={resolvedState.items}
          index={resolvedState.index}
          direction={resolvedState.direction}
          onClose={close}
          onIndexChange={goToIndex}
        />
      )}
    </ImagePreviewContext.Provider>
  );
}
