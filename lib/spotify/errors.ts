import type { SpotifyErrorPayload } from './types';

/**
 * A safe, user-facing Spotify failure. Messages never include tokens,
 * client secrets, or raw platform payloads.
 */
export class SpotifyError extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryAfter?: number;

  constructor(code: string, message: string, status = 502, retryAfter?: number) {
    super(message);
    this.name = 'SpotifyError';
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export function normalizeSpotifyError(error: unknown): {
  status: number;
  payload: SpotifyErrorPayload;
} {
  if (error instanceof SpotifyError) {
    return {
      status: error.status,
      payload: {
        error: {
          code: error.code,
          message: error.message,
          status: error.status,
          ...(error.retryAfter !== undefined ? { retryAfter: error.retryAfter } : {}),
        },
      },
    };
  }

  return {
    status: 502,
    payload: {
      error: {
        code: 'spotify_unavailable',
        message: 'Spotify is unavailable right now. Please try again shortly.',
        status: 502,
      },
    },
  };
}
