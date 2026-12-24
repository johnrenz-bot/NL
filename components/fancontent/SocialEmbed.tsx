'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Loader2, RotateCcw } from 'lucide-react';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import {
  SOCIAL_PLATFORM_LABELS,
  buildTikTokEmbedUrl,
  detectSocialPost,
  type SocialOEmbedResult,
  type SocialPlatformKey,
} from '@/lib/fanContent';

/**
 * Official social embeds only.
 *
 * - X:        `twttr.widgets.createTweet` (widgets.js loaded once). X renders
 *             the post and owns its own height, so no height estimation here.
 * - TikTok:   `tiktok.com/player/v1/{postId}` - the documented player, which
 *             supports both video and image (photo carousel) posts.
 * - Instagram: official `blockquote.instagram-media` + `embed.js` +
 *             `instgrm.Embeds.process()`. No token needed for rendering.
 *
 * Nothing is scraped, downloaded, proxied or authenticated. An iframe load
 * event is never treated as proof that media rendered: X is only marked loaded
 * when `createTweet` returns a rendered widget, TikTok only on its own
 * `onPlayerReady` message, and Instagram only when its script produced a frame.
 */

export type EmbedStatus =
  | 'idle'
  | 'loading'
  | 'loaded'
  | 'unavailable'
  | 'unsupported'
  | 'restricted'
  | 'timeout'
  | 'error';

interface SocialEmbedProps {
  platform: SocialPlatformKey;
  postUrl: string;
  /** Known creator attribution, used only by the compact fallback. */
  creatorLabel?: string;
  className?: string;
  /** Render immediately instead of waiting for the viewport. */
  autoLoad?: boolean;
  /** Hide the built-in "Open original" row when the parent supplies its own. */
  hideMeta?: boolean;
  onStatus?: (status: EmbedStatus) => void;
  onMetadata?: (metadata: SocialOEmbedResult) => void;
}

const LOAD_TIMEOUT_MS = 20000;
const MAX_RETRIES = 2;

const STATUS_LABEL: Record<EmbedStatus, string> = {
  idle: 'Preview',
  loading: 'Loading',
  loaded: 'Embedded',
  unavailable: 'Post unavailable',
  unsupported: 'Not embeddable',
  restricted: 'Embed restricted',
  timeout: 'Taking too long',
  error: 'Embed failed',
};

const STATUS_TONE: Record<EmbedStatus, string> = {
  idle: 'border-white/15 text-white/60',
  loading: 'border-white/20 text-white/60',
  loaded: 'border-emerald-400/40 text-emerald-300',
  unavailable: 'border-white/20 text-white/55',
  unsupported: 'border-white/20 text-white/55',
  restricted: 'border-amber-400/45 text-amber-300',
  timeout: 'border-amber-400/45 text-amber-300',
  error: 'border-red-400/45 text-red-300',
};

/** Terminal states replace the embed with a compact, honest card. */
const TERMINAL: ReadonlyArray<EmbedStatus> = [
  'unavailable',
  'unsupported',
  'restricted',
  'timeout',
  'error',
];

function isTerminal(status: EmbedStatus): boolean {
  return TERMINAL.includes(status);
}

function detailFor(
  status: EmbedStatus,
  platform: SocialPlatformKey,
  metadata: SocialOEmbedResult | null
): string {
  const label = SOCIAL_PLATFORM_LABELS[platform];
  switch (status) {
    case 'unavailable':
      return metadata?.status === 'unavailable' && metadata.reason
        ? metadata.reason
        : 'The original post could not be found. It may have been deleted, made private, or restricted.';
    case 'restricted':
      return platform === 'tiktok'
        ? 'TikTok is limiting playback for this player right now. Open the original post or try again later.'
        : `${label} is restricting this post from being embedded.`;
    case 'unsupported':
      return `This link does not point to a ${label} post that can be embedded.`;
    case 'timeout':
      return 'The platform is taking too long to respond. Open the original post or try again.';
    case 'error':
      return 'The embed could not be loaded. Open the original post to view it.';
    default:
      return '';
  }
}

/* -------------------------------------------------------------------------
 * Script loaders. Both are loaded once per session and shared by every card,
 * so a page with many posts never injects duplicate scripts.
 * ---------------------------------------------------------------------- */

interface XWidgetsApi {
  widgets: {
    createTweet(
      id: string,
      target: HTMLElement,
      options?: Record<string, unknown>
    ): Promise<HTMLElement | undefined>;
  };
  ready(callback: (api: XWidgetsApi) => void): void;
}

interface InstagramEmbedsApi {
  Embeds: { process: () => void };
}

declare global {
  interface Window {
    twttr?: XWidgetsApi;
    instgrm?: InstagramEmbedsApi;
  }
}

let xWidgetsPromise: Promise<XWidgetsApi> | null = null;

function loadXWidgets(): Promise<XWidgetsApi> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.twttr?.widgets) return Promise.resolve(window.twttr);
  if (xWidgetsPromise) return xWidgetsPromise;

  xWidgetsPromise = new Promise<XWidgetsApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-nathlee-x-widgets]');
    const script = existing ?? document.createElement('script');

    const finish = () => {
      const api = window.twttr;
      if (!api?.widgets) {
        reject(new Error('X widgets unavailable'));
        return;
      }
      api.ready((readyApi) => resolve(readyApi));
    };
    const fail = () => reject(new Error('X widgets failed to load'));

    if (existing) {
      if (window.twttr?.widgets) {
        finish();
        return;
      }
      script.addEventListener('load', finish, { once: true });
      script.addEventListener('error', fail, { once: true });
      return;
    }

    script.src = 'https://platform.twitter.com/widgets.js';
    script.async = true;
    script.charset = 'utf-8';
    script.dataset.nathleeXWidgets = 'true';
    script.addEventListener('load', finish, { once: true });
    script.addEventListener('error', fail, { once: true });
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    // Allow a later retry to inject the script again.
    xWidgetsPromise = null;
    throw error;
  });

  return xWidgetsPromise;
}

let instagramEmbedsPromise: Promise<void> | null = null;

function loadInstagramEmbeds(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.instgrm?.Embeds) return Promise.resolve();
  if (instagramEmbedsPromise) return instagramEmbedsPromise;

  instagramEmbedsPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://www.instagram.com/embed.js';
    script.async = true;
    script.dataset.nathleeInstagramEmbeds = 'true';
    script.addEventListener(
      'load',
      () => {
        if (window.instgrm?.Embeds) resolve();
        else reject(new Error('Instagram embeds unavailable'));
      },
      { once: true }
    );
    script.addEventListener('error', () => reject(new Error('Instagram embeds failed')), {
      once: true,
    });
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    instagramEmbedsPromise = null;
    throw error;
  });

  return instagramEmbedsPromise;
}

/* -------------------------------------------------------------------------
 * oEmbed metadata is shared between every card showing the same post. It is
 * supplementary only (fallback caption + attribution) - it never gates the
 * official embed, because oEmbed and the player support different formats.
 * ---------------------------------------------------------------------- */
const OEMBED_CACHE = new Map<string, SocialOEmbedResult>();
const OEMBED_IN_FLIGHT = new Map<string, Promise<SocialOEmbedResult>>();

function lookupOEmbed(postUrl: string, platform: SocialPlatformKey): Promise<SocialOEmbedResult> {
  const cached = OEMBED_CACHE.get(postUrl);
  if (cached) return Promise.resolve(cached);
  const pending = OEMBED_IN_FLIGHT.get(postUrl);
  if (pending) return pending;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  const request = fetch(`/api/social/oembed?url=${encodeURIComponent(postUrl)}`, {
    signal: controller.signal,
    cache: 'no-cache',
  })
    .then(async (response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as SocialOEmbedResult;
      if (data.status !== 'error') OEMBED_CACHE.set(postUrl, data);
      return data;
    })
    .catch(
      (): SocialOEmbedResult => ({
        platform,
        postId: null,
        status: 'error',
        reason: 'Embed metadata could not be loaded.',
        fetchedAt: new Date().toISOString(),
      })
    )
    .finally(() => {
      clearTimeout(timer);
      OEMBED_IN_FLIGHT.delete(postUrl);
    });

  OEMBED_IN_FLIGHT.set(postUrl, request);
  return request;
}

export function SocialEmbed({
  platform,
  postUrl,
  creatorLabel,
  className = '',
  autoLoad = false,
  hideMeta = false,
  onStatus,
  onMetadata,
}: SocialEmbedProps) {
  const detected = useMemo(() => detectSocialPost(postUrl), [postUrl]);
  const postId = detected?.postId ?? null;
  const genericEmbedUrl = detected?.embedUrl ?? null;
  const platformLabel = SOCIAL_PLATFORM_LABELS[platform];

  const rootRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  const onStatusRef = useRef(onStatus);
  const onMetadataRef = useRef(onMetadata);
  useEffect(() => {
    onStatusRef.current = onStatus;
  }, [onStatus]);
  useEffect(() => {
    onMetadataRef.current = onMetadata;
  }, [onMetadata]);

  const [visible, setVisible] = useState(autoLoad);
  const [attempt, setAttempt] = useState(0);
  const [retries, setRetries] = useState(0);
  const [status, setStatus] = useState<EmbedStatus>('idle');
  const [metadata, setMetadata] = useState<SocialOEmbedResult | null>(null);
  const [detail, setDetail] = useState<string | null>(null);

  // "idle" means "activated but no result yet"; it is presented as loading.
  const effectiveStatus: EmbedStatus = !postId
    ? 'unsupported'
    : status === 'idle' && visible
      ? 'loading'
      : status;

  useEffect(() => {
    onStatusRef.current?.(effectiveStatus);
  }, [effectiveStatus]);

  // Start loading a little before the card scrolls into view.
  useEffect(() => {
    if (visible) return;
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  // Supplementary attribution for the compact fallback. Never blocks the embed.
  useEffect(() => {
    if (!visible || !postId) return;
    let active = true;
    void lookupOEmbed(postUrl, platform).then((result) => {
      if (!active) return;
      setMetadata(result);
      onMetadataRef.current?.(result);
    });
    return () => {
      active = false;
    };
  }, [visible, postUrl, platform, postId]);

  // X and Instagram are rendered imperatively by their own official scripts.
  useEffect(() => {
    if (!visible || !postId) return;
    if (platform !== 'x' && platform !== 'instagram') return;
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let done = false;
    let timer: number | undefined;
    let poll: number | undefined;

    host.replaceChildren();

    const stop = () => {
      if (timer) window.clearTimeout(timer);
      if (poll) window.clearInterval(poll);
      timer = undefined;
      poll = undefined;
    };
    const succeed = () => {
      if (cancelled || done) return;
      done = true;
      stop();
      setStatus('loaded');
    };
    const fail = (next: EmbedStatus, message?: string) => {
      if (cancelled || done) return;
      done = true;
      stop();
      host.replaceChildren();
      setStatus(next);
      setDetail(message ?? null);
    };
    /*
     * Both X and Instagram size the frame themselves once the post document
     * has painted. A zero-height frame (or no frame at all) is not ready, so
     * readiness is the platform's own non-zero render, never a bare load event.
     */
    const startPolling = () => {
      const check = () => {
        if (cancelled || done) return;
        const frame = host.querySelector('iframe');
        if (frame && frame.getBoundingClientRect().height > 0) succeed();
      };
      check();
      if (!done && !poll) poll = window.setInterval(check, 250);
    };

    timer = window.setTimeout(() => {
      if (cancelled || done) return;
      // A widget that exists but has not been sized yet is still working - X's
      // embed can be slow on a cold cache. Give it one more window before
      // calling it "Taking too long"; no frame at all means it never started.
      if (host.querySelector('iframe')) {
        timer = window.setTimeout(() => fail('timeout'), 25000);
        return;
      }
      fail('timeout');
    }, LOAD_TIMEOUT_MS);

    if (platform === 'x') {
      startPolling();
      loadXWidgets()
        .then((api) => {
          if (cancelled) return undefined;
          // X owns the rendered height; never set one from our side.
          return api.widgets.createTweet(postId, host, {
            theme: 'dark',
            dnt: true,
            lang: 'en',
          });
        })
        .then((element) => {
          if (cancelled) {
            element?.remove();
            return;
          }
          if (!element) {
            fail(
              'unavailable',
              'X did not return this post. It may be deleted, private, or restricted from embedding.'
            );
          }
        })
        .catch(() => fail('error'));
    } else {
      // Official Instagram embed markup (the same markup its Embed button
      // produces). embed.js replaces it with the responsive post frame.
      const blockquote = document.createElement('blockquote');
      blockquote.className = 'instagram-media';
      blockquote.setAttribute('data-instgrm-permalink', postUrl);
      blockquote.setAttribute('data-instgrm-version', '14');
      blockquote.style.margin = '0 auto';
      const link = document.createElement('a');
      link.href = postUrl;
      link.target = '_blank';
      link.rel = 'noreferrer noopener';
      link.textContent = 'View this post on Instagram';
      blockquote.appendChild(link);
      host.appendChild(blockquote);

      loadInstagramEmbeds()
        .then(() => {
          if (cancelled) return;
          window.instgrm?.Embeds.process();
          startPolling();
        })
        .catch(() => fail('error'));
    }

    return () => {
      cancelled = true;
      stop();
      host.replaceChildren();
    };
  }, [visible, postId, platform, postUrl, attempt]);

  // TikTok: the official player iframe reports its own readiness.
  useEffect(() => {
    if (platform !== 'tiktok' || !visible || !postId) return;
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      setStatus('timeout');
    }, LOAD_TIMEOUT_MS);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://www.tiktok.com') return;
      const frame = frameRef.current;
      if (!frame || event.source !== frame.contentWindow) return;

      let payload: unknown = event.data;
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload);
        } catch {
          return;
        }
      }
      if (!payload || typeof payload !== 'object') return;

      const record = payload as Record<string, unknown>;
      const type = typeof record.type === 'string' ? record.type : '';

      if (type === 'onPlayerReady') {
        settled = true;
        window.clearTimeout(timer);
        setStatus('loaded');
        return;
      }
      if (type === 'onPlayerError') {
        const value = record.value;
        const info =
          value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
        const errorType = typeof info.errorType === 'string' ? info.errorType : '';
        const errorCode = typeof info.errorCode === 'number' ? info.errorCode : undefined;
        settled = true;
        window.clearTimeout(timer);
        if (errorType === 'TOO_MANY_REQUESTS') {
          setStatus('restricted');
          setDetail(null);
        } else {
          const code = errorType
            ? `${errorType.replace(/_/g, ' ').toLowerCase()}${errorCode ? ` · code ${errorCode}` : ''}`
            : errorCode
              ? `code ${errorCode}`
              : '';
          setStatus('error');
          setDetail(code ? `TikTok could not play this post (${code}).` : null);
        }
      }
    };

    window.addEventListener('message', onMessage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
    };
  }, [platform, visible, postId, attempt]);

  // Plain official iframes (YouTube and other oEmbed players).
  useEffect(() => {
    if (platform === 'x' || platform === 'tiktok' || platform === 'instagram') return;
    if (!visible || !genericEmbedUrl) return;
    const timer = window.setTimeout(() => {
      setStatus((current) => (current === 'loaded' ? current : 'timeout'));
    }, LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [platform, visible, genericEmbedUrl, attempt]);

  const terminal = isTerminal(effectiveStatus);
  const canRetry =
    Boolean(postId) && retries < MAX_RETRIES && (effectiveStatus === 'timeout' ||
      effectiveStatus === 'error' ||
      effectiveStatus === 'restricted');

  const retry = () => {
    setRetries((count) => count + 1);
    setDetail(null);
    setStatus('idle');
    setAttempt((count) => count + 1);
  };

  const caption = metadata?.caption || metadata?.title;
  const author = metadata?.authorName || creatorLabel;
  const fallbackDetail = detail || detailFor(effectiveStatus, platform, metadata);
  const externalLinkLabel =
    platform === 'tiktok'
      ? detected?.mediaKind === 'video'
        ? 'Watch on TikTok'
        : 'View on TikTok'
      : platform === 'instagram'
        ? 'View on Instagram'
        : platform === 'x'
          ? 'View on X'
          : 'Open original';

  return (
    <div ref={rootRef} className={className} data-embed-status={effectiveStatus}>
      <div className="overflow-hidden rounded-[1.15rem] border border-white/10 bg-[#0A0A0A]">
        {terminal ? (
          /* Compact fallback: platform, known creator, caption, reason, link. */
          <div className="flex flex-col gap-3 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white/70">
                <PlatformMark platform={platform} className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-title text-[13px] font-semibold text-white">
                  {author || platformLabel}
                </p>
                <p className="mt-0.5 truncate font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-white/40">
                  {platformLabel}
                </p>
              </div>
            </div>

            {caption && (
              <p className="line-clamp-3 text-sm leading-relaxed text-white/60">{caption}</p>
            )}

            <p
              className={`w-fit rounded-full border px-2.5 py-1 font-label text-[7px] font-semibold uppercase tracking-[0.12em] ${STATUS_TONE[effectiveStatus]}`}
            >
              {STATUS_LABEL[effectiveStatus]}
            </p>
            <p className="font-label text-[9px] font-semibold uppercase leading-relaxed tracking-[0.1em] text-white/35">
              {fallbackDetail}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={postUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-[#0A0A0A]"
              >
                {externalLinkLabel}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              {canRetry && (
                <button
                  type="button"
                  onClick={retry}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 px-3.5 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-white/80 transition-colors hover:border-white/40 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Try again
                </button>
              )}
            </div>
          </div>
        ) : !visible ? (
          <div className="flex min-h-[140px] w-full items-center justify-center gap-2 bg-white/[0.02]">
            <PlatformMark platform={platform} className="h-4 w-4 text-white/25" />
            <span className="font-label text-[8px] font-semibold uppercase tracking-[0.18em] text-white/25">
              Loads automatically
            </span>
          </div>
        ) : platform === 'x' || platform === 'instagram' ? (
          <div
            ref={hostRef}
            className="nathlee-embed-host w-full"
            data-embed-platform={platform}
          />
        ) : platform === 'tiktok' ? (
          <div className="relative aspect-[325/578] w-full bg-black">
            <iframe
              ref={frameRef}
              key={`${postId}-${attempt}`}
              src={buildTikTokEmbedUrl(postId as string)}
              title={`Official ${platformLabel} post${creatorLabel ? ` by ${creatorLabel}` : ''}`}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full bg-black"
              style={{ colorScheme: 'dark' }}
            />
          </div>
        ) : genericEmbedUrl ? (
          <div className="relative aspect-video w-full bg-black">
            <iframe
              key={`${postId}-${attempt}`}
              src={genericEmbedUrl}
              title={`Official ${platformLabel} post${creatorLabel ? ` by ${creatorLabel}` : ''}`}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              onLoad={() => setStatus('loaded')}
              onError={() => setStatus('error')}
              className="absolute inset-0 h-full w-full bg-black"
            />
          </div>
        ) : (
          <div className="flex min-h-[140px] w-full items-center justify-center bg-white/[0.02]">
            <Loader2 className="h-4 w-4 animate-spin text-white/30" aria-hidden="true" />
          </div>
        )}

        {!terminal && effectiveStatus === 'loading' && (
          <div className="flex items-center justify-center gap-2 border-t border-white/5 px-3 py-2 text-white/40">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            <span className="font-label text-[8px] font-semibold uppercase tracking-[0.16em]">
              Loading {platformLabel}
            </span>
          </div>
        )}
      </div>

      {!hideMeta && !terminal && (
        <div className="flex items-center justify-end px-4 py-2">
          <a
            href={postUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 font-label text-[8px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant underline-offset-4 transition-colors hover:text-light-accent-text hover:underline dark:text-white/45 dark:hover:text-white"
          >
            Open original
            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
