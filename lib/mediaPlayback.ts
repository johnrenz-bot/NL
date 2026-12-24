/**
 * Shared mute/pause helpers for archive videos.
 *
 * Rules (tiles and viewer):
 * - every video starts muted;
 * - unmuting one video mutes every other video on the page;
 * - leaving the viewport, closing the viewer, or navigating returns a video
 *   to muted.
 */

/** Mute every other video on the page, leaving `current` untouched. */
export function muteOtherVideos(current: HTMLVideoElement | null): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('video').forEach((video) => {
    if (video !== current && !video.muted) video.muted = true;
  });
}

/** Pause and mute every video on the page (optionally sparing one). */
export function pauseAndMuteAllVideos(except?: HTMLVideoElement | null): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('video').forEach((video) => {
    if (video === except) return;
    if (!video.paused) video.pause();
    if (!video.muted) video.muted = true;
  });
}
