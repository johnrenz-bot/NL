/**
 * Server-side Spotify integration entry point.
 * Client components should import only from '@/lib/spotify/types' or
 * '@/lib/spotify/reference' so no server code enters their bundle.
 */
export * from './types';
export * from './reference';
export * from './config';
export * from './errors';
export * from './auth';
export * from './service';
export * from './session';
