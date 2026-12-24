'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Check,
  Download,
  ImagePlus,
  Link2,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_DP_OPENING,
  DEFAULT_DP_TRANSFORM,
  DP_ACCEPTED_TYPES,
  DP_FRAMES,
  DP_MAX_FILE_BYTES,
  DP_ZOOM_MAX,
  DP_ZOOM_MIN,
  clampOffset,
  drawDpBlast,
  loadImage,
  prepareFrame,
  type DpFrameId,
  type DpPreparedFrame,
  type DpTransform,
} from '@/lib/dpBlast';
import { useSupabaseAuth } from '@/components/SupabaseAuthProvider';

type Feedback = { tone: 'ok' | 'error' | 'info'; text: string } | null;

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * DP Blast Creator: pick one of the six profile frames (CIRCLE or STAR in the
 * Gehlee, Nathan and NathLee colourways), add a local photo, position it under
 * the frame's opening and export the composed PNG. Everything happens in the
 * browser - no upload leaves the page.
 */
export function DpBlastCreator() {
  const { profile, user, loading: authLoading } = useSupabaseAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    ox: number;
    oy: number;
  } | null>(null);

  const [frameId, setFrameId] = useState<DpFrameId>('nathlee-circle');
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [photoName, setPhotoName] = useState('');
  const [transform, setTransform] = useState<DpTransform>(DEFAULT_DP_TRANSFORM);
  const [frames, setFrames] = useState<Partial<Record<DpFrameId, DpPreparedFrame>>>({});
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const frame = DP_FRAMES.find((item) => item.id === frameId) ?? DP_FRAMES[0];
  const prepared = frames[frameId] ?? null;
  const opening = prepared?.opening ?? DEFAULT_DP_OPENING;
  const canDownload = Boolean(photo) && Boolean(prepared);

  /* Load every frame once and measure its transparent opening. */
  useEffect(() => {
    let cancelled = false;
    DP_FRAMES.forEach((item) => {
      loadImage(item.src)
        .then((img) => {
          if (cancelled) return;
          const next = prepareFrame(img);
          setFrames((prev) => ({ ...prev, [item.id]: next }));
        })
        .catch(() => {
          /* A missing frame simply leaves the preview without artwork. */
        });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /* Revoke the last object URL when the creator unmounts. */
  useEffect(() => {
    return () => {
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    };
  }, []);

  /* One renderer for the live preview and the exported PNG. */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawDpBlast(ctx, canvas.width, prepared, photo, transform);
  }, [prepared, photo, transform]);

  const applyTransform = useCallback(
    (patch: Partial<DpTransform>) => {
      setTransform((prev) => {
        const next = { ...prev, ...patch };
        if (!photo) return next;
        const clamped = clampOffset(
          { width: photo.naturalWidth, height: photo.naturalHeight },
          next,
          opening
        );
        return { ...next, offsetX: clamped.x, offsetY: clamped.y };
      });
    },
    [photo, opening]
  );

  const handleFile = useCallback(async (file: File | undefined | null) => {
    if (!file) return;
    if (!(DP_ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setFeedback({ tone: 'error', text: 'Please choose a JPG, PNG or WEBP image.' });
      return;
    }
    if (file.size > DP_MAX_FILE_BYTES) {
      setFeedback({ tone: 'error', text: 'That file is over 15 MB. Try a smaller image.' });
      return;
    }
    setBusy(true);
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
      photoUrlRef.current = url;
      setPhoto(img);
      setPhotoName(file.name);
      setTransform(DEFAULT_DP_TRANSFORM);
      setFeedback({ tone: 'ok', text: 'Photo added. Drag it and zoom to frame it.' });
    } catch {
      URL.revokeObjectURL(url);
      setFeedback({ tone: 'error', text: "That image couldn't be read. Try another file." });
    } finally {
      setBusy(false);
    }
  }, []);

  const handleUseProfilePhoto = useCallback(async () => {
    const avatarUrl = profile?.avatar_url ?? (typeof user?.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : null) ?? (typeof user?.user_metadata?.picture === 'string' ? user.user_metadata.picture : null);
    if (!avatarUrl) {
      setFeedback({ tone: 'error', text: 'No profile photo was found on your account.' });
      return;
    }
    setBusy(true);
    try {
      // Load via CORS-capable image element; this avoids storing the image on our servers.
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new window.Image();
        image.crossOrigin = 'anonymous';
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('avatar_load_failed'));
        image.src = avatarUrl;
      });
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
      photoUrlRef.current = null;
      setPhoto(img);
      setPhotoName('Profile photo');
      setTransform(DEFAULT_DP_TRANSFORM);
      setFeedback({ tone: 'ok', text: 'Profile photo loaded. Drag it and zoom to frame it.' });
    } catch {
      setFeedback({ tone: 'error', text: "Your profile photo couldn't be loaded here. Please download it and upload it manually." });
    } finally {
      setBusy(false);
    }
  }, [profile, user]);

  const handleStartOver = useCallback(() => {
    if (photoUrlRef.current) {
      URL.revokeObjectURL(photoUrlRef.current);
      photoUrlRef.current = null;
    }
    setPhoto(null);
    setPhotoName('');
    setTransform(DEFAULT_DP_TRANSFORM);
    setFeedback({ tone: 'info', text: 'Cleared. Start with a frame and a photo.' });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const getBlob = useCallback(
    () =>
      new Promise<Blob | null>((resolve) => {
        const canvas = canvasRef.current;
        if (!canvas) return resolve(null);
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      }),
    []
  );

  const handleDownload = useCallback(async () => {
    const blob = await getBlob();
    if (!blob) {
      setFeedback({ tone: 'error', text: 'Could not render your DP. Please try again.' });
      return;
    }
    downloadBlob(blob, 'nathlee-dp-blast.png');
    setFeedback({ tone: 'ok', text: 'Downloaded nathlee-dp-blast.png.' });
  }, [getBlob]);

  const handleShare = useCallback(async () => {
    const blob = await getBlob();
    if (!blob) {
      setFeedback({ tone: 'error', text: 'Could not render your DP. Please try again.' });
      return;
    }
    const file = new File([blob], 'nathlee-dp-blast.png', { type: 'image/png' });
    const canShareFiles =
      typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });

    if (canShareFiles && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          files: [file],
          title: 'My NathLee DP',
          text: 'Made with the NathLee DP Blast Creator',
        });
        setFeedback({ tone: 'ok', text: 'Shared!' });
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          setFeedback({ tone: 'info', text: 'Sharing cancelled.' });
          return;
        }
        downloadBlob(blob, 'nathlee-dp-blast.png');
        setFeedback({ tone: 'info', text: 'Sharing failed here - downloaded instead.' });
      }
      return;
    }

    downloadBlob(blob, 'nathlee-dp-blast.png');
    setFeedback({
      tone: 'info',
      text: "File sharing isn't supported here, so your DP was downloaded instead.",
    });
  }, [getBlob]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFeedback({ tone: 'ok', text: 'Creator link copied.' });
    } catch {
      setFeedback({ tone: 'error', text: 'Could not copy the link in this browser.' });
    }
  }, []);

  /* ---------------- pointer positioning ---------------- */

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!photo) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      ox: transform.offsetX,
      oy: transform.offsetY,
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    applyTransform({
      offsetX: drag.ox + (event.clientX - drag.startX) / rect.width,
      offsetY: drag.oy + (event.clientY - drag.startY) / rect.height,
    });
  };

  const endDrag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  };

  const feedbackClass =
    feedback?.tone === 'error'
      ? 'border-[#F472B6]/40 bg-[#F472B6]/10 text-[#F9A8D4]'
      : feedback?.tone === 'ok'
        ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#C4F765]'
        : 'border-white/15 bg-white/[0.04] text-white/65';

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:items-start xl:gap-8">
      {/* ---------------- Live preview ---------------- */}
      <div className="order-first xl:order-2 xl:sticky xl:top-28">
        <div className="overflow-hidden rounded-[1.75rem] border border-light-outline-variant/80 bg-light-surface/70 p-3 shadow-[0_24px_70px_-34px_rgba(0,0,0,0.28)] backdrop-blur-sm dark:border-white/10 dark:bg-[#101113]/90 dark:shadow-[0_30px_90px_-40px_rgba(0,0,0,0.75)] sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <div>
              <p className="font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-light-on-surface-variant dark:text-on-surface-variant">Live preview</p>
              <p className="mt-1 font-display text-lg font-bold uppercase tracking-tight text-light-on-surface dark:text-on-surface">{frame.label} <span className="text-light-on-surface-variant dark:text-white/45">· {frame.shape}</span></p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F472B6]/25 bg-[#F472B6]/10 px-2.5 py-1 font-label text-[8.5px] font-bold uppercase tracking-[0.12em] text-[#C85E96] dark:text-[#F9A8D4]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F472B6]" aria-hidden="true" />
              Ready to export
            </span>
          </div>
          <div className="relative aspect-square w-full overflow-hidden rounded-[1.35rem] border border-white/10 bg-[#08090b] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]">
            <canvas
              ref={canvasRef}
              width={1024}
              height={1024}
              role="img"
              aria-label="Live preview of your NathLee DP"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className={`block h-full w-full touch-none select-none ${
                photo ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            />
            {!photo && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/35 px-6 text-center">
                <span className="flex flex-col items-center gap-2.5">
                  <ImagePlus className="h-7 w-7 text-[#A3E635]" aria-hidden="true" />
                  <span className="font-display text-xl font-bold uppercase leading-none text-white">
                    Add a photo
                  </span>
                  <span className="font-label text-[9px] font-semibold uppercase tracking-[0.16em] text-white/50">
                    Your DP will appear inside the frame
                  </span>
                </span>
              </div>
            )}
            {busy && (
              <div className="absolute inset-0 grid place-items-center bg-black/50 backdrop-blur-sm">
                <Loader2 className="h-7 w-7 animate-spin text-[#A3E635]" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-0.5">
            <span className="font-label text-[8.5px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">
              Live preview · 1024 × 1024 · PNG
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 font-label text-[8.5px] font-bold uppercase tracking-[0.12em] text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F472B6]" aria-hidden="true" />
              {frame.label} · {frame.shape}
            </span>
          </div>
        </div>

        {/* ---------------- Actions ---------------- */}
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!canDownload}
            className="nathlee-btn-primary h-12 w-full px-5 text-[11px] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download DP
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleShare}
              disabled={!canDownload}
              className="nathlee-btn-secondary h-11 px-4 text-[10px] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Share DP
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="nathlee-btn-secondary h-11 px-4 text-[10px]"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              Copy link
            </button>
          </div>
          <button
            type="button"
            onClick={handleStartOver}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full font-label text-[9px] font-bold uppercase tracking-[0.14em] text-light-on-surface-variant transition-colors hover:text-light-on-surface dark:text-on-surface-variant dark:hover:text-white"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Start over
          </button>

          {feedback && (
            <p
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${feedbackClass}`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </div>

      {/* ---------------- Steps ---------------- */}
      <div className="flex flex-col gap-5 xl:order-1">
        {/* 01 Frame */}
        <section className="rounded-[1.5rem] border border-light-outline-variant/80 bg-light-surface/65 p-4 shadow-[0_14px_40px_-28px_rgba(0,0,0,0.16)] backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.035] sm:p-5" aria-labelledby="dp-step-frame">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="dp-step-frame"
              className="font-display text-xl font-bold uppercase leading-none text-light-on-surface dark:text-on-surface"
            >
              <span className="mr-2 font-label text-[9px] font-bold tracking-[0.18em] text-[#F472B6]">
                01
              </span>
              Choose your frame
            </h2>
            <span className="font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
              {String(DP_FRAMES.length).padStart(2, '0')} designs
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {DP_FRAMES.map((item) => {
              const active = item.id === frameId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFrameId(item.id)}
                  aria-pressed={active}
                  className={`group relative overflow-hidden rounded-xl border text-left transition-all duration-200 ${
                    active
                      ? 'border-[#F472B6] shadow-[0_0_0_1px_rgba(244,114,182,0.6),0_16px_30px_-18px_rgba(244,114,182,0.7)]'
                      : 'border-light-outline-variant hover:border-[#A3E635]/50 dark:border-white/10'
                  }`}
                >
                  <span className="relative block aspect-square">
                    <Image
                      src={item.src}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 45vw, 170px"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-black/70 px-1.5 py-0.5 font-label text-[7px] font-bold uppercase tracking-[0.12em] text-white/85 backdrop-blur-sm">
                      {item.shape}
                    </span>
                    {active && (
                      <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#F472B6] text-[#0D0D0D]">
                        <Check className="h-3 w-3" strokeWidth={3.2} aria-hidden="true" />
                      </span>
                    )}
                  </span>
                  <span
                    className={`block px-2 py-1.5 font-label text-[8px] font-bold uppercase leading-tight tracking-[0.1em] ${
                      active
                        ? 'text-[#F472B6]'
                        : 'text-light-on-surface dark:text-white/80'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 02 Photo */}
        <section className="rounded-[1.5rem] border border-light-outline-variant/80 bg-light-surface/65 p-4 shadow-[0_14px_40px_-28px_rgba(0,0,0,0.16)] backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.035] sm:p-5" aria-labelledby="dp-step-photo">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="dp-step-photo"
              className="font-display text-xl font-bold uppercase leading-none text-light-on-surface dark:text-on-surface"
            >
              <span className="mr-2 font-label text-[9px] font-bold tracking-[0.18em] text-[#A3E635]">
                02
              </span>
              Add your photo
            </h2>
            {photo && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="font-label text-[8px] font-bold uppercase tracking-[0.14em] text-[#A3E635] hover:underline"
              >
                Replace
              </button>
            )}
          </div>

          {!authLoading && (profile || user) && (
            <div className="mt-3.5 flex items-center justify-between gap-3 rounded-xl border border-light-outline-variant/80 bg-light-surface-container/45 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-nath-mint/80 to-[#4ADE80]/50 font-display text-[10px] font-extrabold uppercase text-[#0A0A0A]">
                  {(profile?.display_name || profile?.username || user?.email || 'N').slice(0, 2)}
                  {(profile?.avatar_url || (typeof user?.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : null) || (typeof user?.user_metadata?.picture === 'string' ? user.user_metadata.picture : null)) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={(profile?.avatar_url || (user?.user_metadata?.avatar_url as string | undefined) || (user?.user_metadata?.picture as string | undefined)) ?? ''}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-light-on-surface dark:text-on-surface">
                    {profile?.display_name || profile?.username || user?.email || 'Signed-in member'}
                  </p>
                  <p className="truncate text-[10px] text-light-on-surface-variant dark:text-on-surface-variant">
                    {profile?.username ? `@${profile.username}` : 'Supabase profile connected'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleUseProfilePhoto()}
                disabled={busy || !(profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture)}
                className="nathlee-btn-secondary h-8 shrink-0 px-3 text-[9px] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Use profile photo
              </button>
            </div>
          )}

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              void handleFile(event.dataTransfer.files?.[0]);
            }}
            className={`mt-3.5 rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
              dragOver
                ? 'border-[#A3E635] bg-[#A3E635]/[0.07]'
                : 'border-light-outline-variant dark:border-white/15'
            }`}
          >
            <Upload className="mx-auto h-5 w-5 text-[#A3E635]" aria-hidden="true" />
            <p className="mt-2 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
              {photo ? photoName : 'Drop an image here'}
            </p>
            <p className="mt-1 text-[10px] text-light-on-surface-variant/80 dark:text-on-surface-variant/70">
              JPG, PNG or WEBP · up to 15 MB · stays on your device
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="nathlee-btn-secondary mt-3 h-9 px-4 text-[9px]"
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              {photo ? 'Choose another' : 'Choose image'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept={DP_ACCEPTED_TYPES.join(',')}
              onChange={(event) => {
                void handleFile(event.target.files?.[0]);
                event.target.value = '';
              }}
              className="sr-only"
              aria-label="Upload your profile photo"
            />
          </div>
        </section>

        {/* 03 Customize */}
        <section className="rounded-[1.5rem] border border-light-outline-variant/80 bg-light-surface/65 p-4 shadow-[0_14px_40px_-28px_rgba(0,0,0,0.16)] backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.035] sm:p-5" aria-labelledby="dp-step-customize">
          <h2
            id="dp-step-customize"
            className="font-display text-xl font-bold uppercase leading-none text-light-on-surface dark:text-on-surface"
          >
            <span className="mr-2 font-label text-[9px] font-bold tracking-[0.18em] text-[#F472B6]">
              03
            </span>
            Customize
          </h2>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded-full border border-light-outline-variant p-0.5 dark:border-white/12"
              role="group"
              aria-label="Photo sizing"
            >
              {(['fill', 'fit'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => applyTransform({ mode })}
                  aria-pressed={transform.mode === mode}
                  disabled={!photo}
                  className={`h-8 rounded-full px-3.5 font-label text-[9px] font-bold uppercase tracking-[0.12em] transition-colors disabled:opacity-40 ${
                    transform.mode === mode
                      ? 'bg-[#A3E635] text-[#0D0D0D]'
                      : 'text-light-on-surface-variant hover:text-light-on-surface dark:text-on-surface-variant dark:hover:text-white'
                  }`}
                >
                  {mode === 'fill' ? 'Fill' : 'Fit'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setTransform(DEFAULT_DP_TRANSFORM)}
              disabled={!photo}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-light-outline-variant px-3 font-label text-[9px] font-bold uppercase tracking-[0.12em] text-light-on-surface-variant transition-colors hover:text-light-on-surface disabled:opacity-40 dark:border-white/12 dark:text-on-surface-variant dark:hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset view
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => applyTransform({ zoom: Math.max(DP_ZOOM_MIN, transform.zoom - 0.1) })}
              disabled={!photo || transform.zoom <= DP_ZOOM_MIN}
              aria-label="Zoom out"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-light-outline-variant text-light-on-surface transition-colors hover:border-[#A3E635]/60 disabled:opacity-40 dark:border-white/12 dark:text-white"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <input
              type="range"
              min={DP_ZOOM_MIN}
              max={DP_ZOOM_MAX}
              step={0.05}
              value={transform.zoom}
              disabled={!photo}
              onChange={(event) => applyTransform({ zoom: Number(event.target.value) })}
              aria-label="Photo zoom"
              className="h-1.5 w-full flex-1 cursor-pointer appearance-none rounded-full bg-light-outline-variant accent-[#A3E635] disabled:opacity-40 dark:bg-white/15"
            />
            <button
              type="button"
              onClick={() => applyTransform({ zoom: Math.min(DP_ZOOM_MAX, transform.zoom + 0.1) })}
              disabled={!photo || transform.zoom >= DP_ZOOM_MAX}
              aria-label="Zoom in"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-light-outline-variant text-light-on-surface transition-colors hover:border-[#A3E635]/60 disabled:opacity-40 dark:border-white/12 dark:text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              className="w-9 shrink-0 text-right font-label text-[9px] font-bold tracking-[0.06em] text-light-on-surface-variant tabular-nums dark:text-on-surface-variant"
              aria-hidden="true"
            >
              {Math.round(transform.zoom * 100)}%
            </span>
          </div>

          <p className="mt-3 flex items-start gap-2 text-[10px] leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#F472B6]" aria-hidden="true" />
            Fit keeps your whole photo visible. Drag to move it, or zoom in to fill
            the opening. The frame always stays on top.
          </p>
        </section>
      </div>
    </div>
  );
}
