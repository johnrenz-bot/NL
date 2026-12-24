import { normalizeHandle } from './socialPlatforms';

/**
 * One canonical creator identity shared by /discover, /creators and every
 * creator profile.
 *
 * A creator is matched by their actual username - never by a display name.
 * The same username written as `@shonovar`, `shonovar`, ` @Shonovar ` or with
 * stray zero-width characters resolves to one key: `shonovar`.
 */

const INVISIBLE_CHARACTERS = /[\u200B-\u200D\uFEFF]/g;

/** Canonical, case-insensitive creator key. Empty when no username exists. */
export function normalizeCreatorUsername(raw: string | null | undefined): string {
  let value = (raw || '').replace(INVISIBLE_CHARACTERS, '');
  // Dynamic route segments can arrive percent-encoded (%40handle).
  try {
    value = decodeURIComponent(value);
  } catch {
    // Malformed escape sequences are kept as-is rather than throwing.
  }
  return normalizeHandle(value).toLowerCase();
}

/** Canonical in-site creator profile path for a username, if one exists. */
export function creatorProfileHref(raw: string | null | undefined): string | undefined {
  const key = normalizeCreatorUsername(raw);
  return key ? `/creators/${encodeURIComponent(key)}` : undefined;
}

/** Unique canonical usernames from any mix of handles and aliases. */
export function creatorAliases(
  ...values: Array<string | null | undefined | Array<string | null | undefined>>
): string[] {
  const aliases = new Set<string>();
  for (const value of values) {
    if (Array.isArray(value)) {
      for (const nested of value) {
        const key = normalizeCreatorUsername(nested);
        if (key) aliases.add(key);
      }
      continue;
    }
    const key = normalizeCreatorUsername(value);
    if (key) aliases.add(key);
  }
  return Array.from(aliases);
}

/** True only when both values are real usernames with the same identity. */
export function creatorMatches(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  const key = normalizeCreatorUsername(a);
  return Boolean(key) && key === normalizeCreatorUsername(b);
}

/**
 * Search input normalization: `@Shonovar ` becomes `shonovar`, so typing an
 * optional @ prefix never hides a creator.
 */
export function normalizeCreatorSearchQuery(raw: string): string {
  return (raw || '').trim().replace(/^@+/, '').toLowerCase();
}
