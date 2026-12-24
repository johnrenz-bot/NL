'use client';

import { useEffect } from 'react';

/**
 * The Spotify Web API status is developer diagnostics, not visitor content.
 * Keep it out of the rendered page and report it to the browser console once.
 */
export function ApiStatusLogger({
  connected,
  message,
}: {
  connected: boolean;
  message?: string;
}) {
  useEffect(() => {
    if (connected || !message) return;
    console.warn(
      '[Nathlee Music] Spotify Web API unavailable. Using the official embed fallback metadata instead.',
      message
    );
  }, [connected, message]);

  return null;
}
