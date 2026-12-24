'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check, Copy, ExternalLink, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FanContentMedia } from '@/components/fancontent/FanContentMedia';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import { EDITORIAL_EASE } from '@/components/EditorialMotion';
import { contentTypeLabel, SOCIAL_PLATFORM_LABELS, platformKeyOf } from '@/lib/fanContent';
import { pauseAndMuteAllVideos } from '@/lib/mediaPlayback';
import type { Creation } from '@/lib/data';
import { userProfileAvatar } from '@/lib/creatorData';

interface FanContentViewerProps {
  creation: Creation;
  queue: Creation[];
  onNavigate: (creation: Creation) => void;
  onClose: () => void;
  saved?: boolean;
  onToggleSave?: () => void;
}

/**
 * Full-screen media viewer for showcase entries. Two columns on desktop
 * (media / attribution), a scrollable single column on mobile.
 */
export function FanContentViewer({
  creation,
  queue,
  onNavigate,
  onClose,
  saved = false,
  onToggleSave,
}: FanContentViewerProps) {
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);

  const list = useMemo(() => (queue.length > 0 ? queue : [creation]), [queue, creation]);
  const currentIndex = Math.max(
    0,
    list.findIndex((item) => item.id === creation.id)
  );
  const count = list.length;

  const platform = platformKeyOf(creation);
  const displayName =
    creation.creatorDisplayName || creation.creatorName || `@${creation.creatorHandle}`;
  const username = creation.creatorUsername || creation.creatorHandle;
  const showDisplayName =
    displayName.replace(/^@/, '').trim().toLowerCase() !==
    username.replace(/^@/, '').trim().toLowerCase();
  const avatarUrl = creation.creatorAvatarUrl || userProfileAvatar(username);
  const creatorHref = creation.creatorProfileUrl || null;
  const related = list.filter((item) => item.id !== creation.id).slice(0, 3);

  // Pause every video and return each one to muted: leaving the viewer (or
  // moving to the next item) must never leave a video playing with sound.
  const stopPlayback = () => {
    pauseAndMuteAllVideos();
  };

  const navigate = (direction: 1 | -1) => {
    if (count < 2) return;
    stopPlayback();
    onNavigate(list[(currentIndex + direction + count) % count]);
  };

  const handleClose = () => {
    stopPlayback();
    onClose();
  };

  useEffect(() => {
    // Opening the viewer stops any tile video that was playing behind it.
    pauseAndMuteAllVideos();
    openerRef.current = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => closeRef.current?.focus(), 40);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
      pauseAndMuteAllVideos();
      openerRef.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        pauseAndMuteAllVideos();
        onClose();
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        if (count < 2) return;
        event.preventDefault();
        pauseAndMuteAllVideos();
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        onNavigate(list[(currentIndex + direction + count) % count]);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [count, currentIndex, list, onNavigate, onClose]);

  const copyCredit = async () => {
    try {
      await navigator.clipboard.writeText(
        `${creation.title} by @${username} (${creation.platform}) - ${creation.platformUrl}`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${creation.title} - media viewer`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      className="fixed inset-0 z-[95] bg-[#050505]/97 text-white backdrop-blur-xl"
      onClick={handleClose}
    >
      <motion.div
        ref={viewerRef}
        initial={reduceMotion ? false : { opacity: 0, scale: 0.985, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.99, y: 8 }}
        transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
        onClick={(event) => event.stopPropagation()}
        className="flex h-full flex-col"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.05]">
              <PlatformMark platform={platform} className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-label text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
              {SOCIAL_PLATFORM_LABELS[platform]}
            </span>
            <span aria-hidden="true" className="h-3 w-px bg-white/20" />
            <span className="font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40 tabular-nums">
              {String(currentIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={handleClose}
            aria-label="Close media viewer"
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white transition-colors hover:border-white/35 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* Media */}
          <div
            className="relative flex min-h-[42vh] items-center justify-center overflow-hidden bg-black/50 lg:col-span-7 lg:min-h-0"
            onTouchStart={(event) => {
              touchStartX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              if (touchStartX.current === null) return;
              const delta =
                (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) < 48) return;
              navigate(delta < 0 ? 1 : -1);
            }}
          >
            <div className="max-h-full w-full overflow-y-auto">
              <FanContentMedia key={creation.id} creation={creation} viewer />
            </div>

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  aria-label="Previous creation"
                  className="absolute left-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur transition-colors hover:border-white/40 hover:bg-white/10"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(1)}
                  aria-label="Next creation"
                  className="absolute right-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur transition-colors hover:border-white/40 hover:bg-white/10"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {/* Attribution panel */}
          <aside className="flex min-h-0 flex-col gap-5 border-t border-white/10 p-5 sm:p-6 lg:col-span-5 lg:overflow-y-auto lg:border-l lg:border-t-0 lg:p-8">
            <div className="flex items-center gap-3">
              <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full border border-white/15 bg-white/[0.05] text-white/70">
                <PlatformMark platform={platform} className="h-4 w-4" />
                {avatarUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none';
                    }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
              </span>
              <div className="min-w-0">
                {showDisplayName && (
                  <p className="truncate font-title text-base font-semibold">{displayName}</p>
                )}
                {creatorHref ? (
                  <a
                    href={creatorHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-0.5 inline-flex items-center gap-1 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-white/50 transition-colors hover:text-white"
                  >
                    @{username}
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </a>
                ) : (
                  <p className="mt-0.5 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-white/50">
                    @{username}
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.14em]">
                <span className="rounded-full border border-white/15 px-2.5 py-1 text-white/60">
                  {contentTypeLabel(creation)}
                </span>
                {creation.addedAgo && (
                  <span className="text-white/35 tabular-nums">{creation.addedAgo}</span>
                )}
              </div>
              <h2
                className={`mt-3 text-white ${
                  creation.category === 'story' || creation.category === 'wattpad'
                    ? 'font-editorial text-3xl font-semibold leading-tight'
                    : 'font-display text-3xl font-bold uppercase leading-[0.98] sm:text-4xl'
                }`}
              >
                {creation.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/60">
                {creation.description || 'No description provided for this entry.'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {creation.platformUrl && (
                <a
                  href={creation.platformUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0A0A0A] transition-transform duration-200 hover:scale-[1.01] active:scale-95"
                >
                  Open original post
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                {onToggleSave && (
                  <button
                    type="button"
                    onClick={onToggleSave}
                    aria-pressed={saved}
                    className={`inline-flex h-10 items-center justify-center gap-2 rounded-full border px-4 font-label text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                      saved
                        ? 'border-nath-pink/60 bg-nath-pink/15 text-nath-pink'
                        : 'border-white/20 text-white/70 hover:border-white/40 hover:text-white'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
                    {saved ? 'Saved' : 'Save'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={copyCredit}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/20 px-4 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-white/70 transition-colors hover:border-white/40 hover:text-white cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Credit'}
                </button>
              </div>
              <p className="text-center font-label text-[8px] font-semibold uppercase leading-relaxed tracking-[0.14em] text-white/30">
                Attribution belongs to the original creator · NathLee does not claim this work
              </p>
            </div>

            {related.length > 0 && (
              <div className="border-t border-white/10 pt-4">
                <span className="font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/40">
                  More in this set
                </span>
                <div className="mt-3 flex flex-col gap-1.5">
                  {related.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item)}
                      className="group flex items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/[0.06] cursor-pointer"
                    >
                      <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
                        {item.image || item.mediaUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image || item.mediaUrl}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <PlatformMark platform={platformKeyOf(item)} className="h-3.5 w-3.5 text-white/50" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-title text-xs font-semibold text-white/80 group-hover:text-white">
                          {item.title}
                        </span>
                        <span className="block truncate font-label text-[9px] uppercase tracking-[0.1em] text-white/35">
                          @{item.creatorUsername || item.creatorHandle}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </motion.div>
    </motion.div>
  );
}
