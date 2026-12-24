import 'server-only';

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { nathleeLocalMediaEntryFor } from '@/lib/nathleeMedia';

const execFileAsync = promisify(execFile);

export interface LocalVideoPosterResult {
  poster?: string;
  reason?: string;
}

/**
 * Generate (once) a JPEG poster for an approved local video using FFmpeg.
 *
 * This only ever runs for media whose exact registry entry has
 * `permissionConfirmed: true` - it never approves anything itself. The
 * generated poster is cached at public/media/nathlee/thumbs/<postId>.jpg and
 * reused on later runs. Every failure is reported as a reason, so callers can
 * fall back to the official embed instead of failing.
 */
export async function localVideoPosterFor(
  postId: string
): Promise<LocalVideoPosterResult> {
  const entry = nathleeLocalMediaEntryFor(postId);
  if (!entry || entry.mediaKind !== 'video') return {};
  if (entry.permissionConfirmed !== true) {
    return { reason: 'Local video media is not approved yet.' };
  }

  const input = path.join(process.cwd(), 'public', entry.mediaPath.replace(/^\/+/, ''));
  if (!existsSync(input)) return { reason: 'The approved local video file is missing.' };

  const relativeOutput = `/media/nathlee/thumbs/${postId}.jpg`;
  const output = path.join(process.cwd(), 'public', relativeOutput.replace(/^\/+/, ''));
  if (existsSync(output)) return { poster: relativeOutput };

  mkdirSync(path.dirname(output), { recursive: true });
  try {
    await execFileAsync(
      'ffmpeg',
      ['-y', '-i', input, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '4', output],
      { timeout: 30000, windowsHide: true }
    );
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return {
      reason:
        code === 'ENOENT'
          ? 'FFmpeg is not installed on this server.'
          : 'FFmpeg could not generate a poster for this video.',
    };
  }

  return existsSync(output)
    ? { poster: relativeOutput }
    : { reason: 'FFmpeg produced no poster for this video.' };
}
