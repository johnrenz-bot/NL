'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  fallbackAvatarResolution,
  getApprovedLocalCreatorAvatar,
  localAvatarResolution,
  pendingAvatarResolution,
  recordAvatarResolution,
  PUBLIC_AVATAR_RESOLUTION_PLATFORMS,
  type CreatorAvatarResolution,
} from '@/lib/creatorAvatars';
import { SOCIAL_PLATFORMS, type SocialPlatformId } from '@/lib/socialPlatforms';

interface UseCreatorAvatarInput {
  platform: SocialPlatformId | null;
  username: string;
  profileUrl?: string;
  /** Avatar already stored on the creator record. */
  existingAvatarUrl?: string;
}

interface CacheEntry {
  expiresAt: number;
  value: CreatorAvatarResolution;
}

const CLIENT_CACHE = new Map<string, CacheEntry>();
const INFLIGHT = new Map<string, Promise<CreatorAvatarResolution>>();
const RESOLVED_TTL_MS = 6 * 60 * 60 * 1000;
const NEGATIVE_TTL_MS = 10 * 60 * 1000;

function readClientCache(key: string): CreatorAvatarResolution | null {
  const cached = CLIENT_CACHE.get(key);
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    CLIENT_CACHE.delete(key);
    return null;
  }
  return cached.value;
}

function writeClientCache(key: string, value: CreatorAvatarResolution): void {
  CLIENT_CACHE.set(key, {
    expiresAt: Date.now() + (value.status === 'resolved' ? RESOLVED_TTL_MS : NEGATIVE_TTL_MS),
    value,
  });
}

function normalizeResolution(payload: unknown): CreatorAvatarResolution {
  if (!payload || typeof payload !== 'object') {
    return fallbackAvatarResolution('The platform returned no profile metadata.');
  }
  const data = payload as Partial<CreatorAvatarResolution>;
  const displayName =
    typeof data.displayName === 'string' ? data.displayName.slice(0, 80) : undefined;

  if (
    data.status === 'resolved' &&
    typeof data.avatarUrl === 'string' &&
    data.avatarUrl.startsWith('https://') &&
    data.verifiedForAccount === true
  ) {
    return {
      status: 'resolved',
      avatarUrl: data.avatarUrl,
      displayName,
      source: 'official_metadata',
      sourceLabel:
        typeof data.sourceLabel === 'string' ? data.sourceLabel.slice(0, 80) : 'Official platform metadata',
      verifiedForAccount: true,
      fetchedAt: typeof data.fetchedAt === 'string' ? data.fetchedAt : undefined,
    };
  }

  return {
    status: data.status === 'error' ? 'error' : 'unavailable',
    source: 'nathlee_fallback',
    sourceLabel: 'Nathlee fallback',
    verifiedForAccount: false,
    displayName,
    reason: typeof data.reason === 'string' ? data.reason.slice(0, 240) : undefined,
    fetchedAt: typeof data.fetchedAt === 'string' ? data.fetchedAt : undefined,
  };
}

function startResolution(
  key: string,
  platform: SocialPlatformId,
  username: string,
  profileUrl: string
): Promise<CreatorAvatarResolution> {
  const params = new URLSearchParams({ platform, username, profileUrl });
  const promise = fetch(`/api/creators/avatar?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  })
    .then(async (response) => {
      if (!response.ok) throw new Error(`Avatar lookup failed (${response.status})`);
      return normalizeResolution(await response.json());
    })
    .catch(() =>
      fallbackAvatarResolution('The profile image could not be resolved right now.')
    )
    .finally(() => {
      INFLIGHT.delete(key);
    });
  INFLIGHT.set(key, promise);
  return promise;
}

/**
 * Resolve one creator avatar without repeating lookups.
 * Remote metadata is requested only when the card is near the viewport and
 * only for platforms with an official public metadata path.
 */
export function useCreatorAvatar({
  platform,
  username,
  profileUrl,
  existingAvatarUrl,
}: UseCreatorAvatarInput) {
  const cleanUsername = username.replace(/^@+/, '').trim();
  const key = platform && cleanUsername ? `${platform}:${cleanUsername.toLowerCase()}` : '';

  const seeded = useMemo<CreatorAvatarResolution | null>(() => {
    if (existingAvatarUrl) return recordAvatarResolution(existingAvatarUrl);
    if (platform && cleanUsername) {
      const local = getApprovedLocalCreatorAvatar(platform, cleanUsername);
      if (local) return localAvatarResolution(local);
    }
    return null;
  }, [existingAvatarUrl, platform, cleanUsername]);

  const unsupported = useMemo<CreatorAvatarResolution | null>(() => {
    if (!platform || seeded) return null;
    if (PUBLIC_AVATAR_RESOLUTION_PLATFORMS.includes(platform)) return null;
    return fallbackAvatarResolution(
      `${SOCIAL_PLATFORMS[platform].label} profile images are not publicly available without platform access.`
    );
  }, [platform, seeded]);

  const noSource = useMemo<CreatorAvatarResolution | null>(() => {
    if (seeded || unsupported) return null;
    if (platform && profileUrl) return null;
    return fallbackAvatarResolution('No public profile link is connected for this creator.');
  }, [platform, profileUrl, seeded, unsupported]);

  const cached = key ? readClientCache(key) : null;

  const [state, setState] = useState<{ key: string; value: CreatorAvatarResolution }>(() => ({
    key,
    value: seeded ?? cached ?? unsupported ?? noSource ?? pendingAvatarResolution(),
  }));

  const resolution =
    state.key === key
      ? state.value
      : seeded ?? cached ?? unsupported ?? noSource ?? pendingAvatarResolution();

  const targetRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  const shouldResolve = Boolean(
    !seeded &&
      !cached &&
      !unsupported &&
      platform &&
      profileUrl &&
      key &&
      PUBLIC_AVATAR_RESOLUTION_PLATFORMS.includes(platform)
  );

  useEffect(() => {
    if (!shouldResolve || visible) return;
    const node = targetRef.current;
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
      { rootMargin: '280px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldResolve, visible]);

  useEffect(() => {
    if (!visible || !shouldResolve || !platform || !profileUrl || !key) return;
    let cancelled = false;
    const promise = INFLIGHT.get(key) || startResolution(key, platform, cleanUsername, profileUrl);
    promise.then((value) => {
      if (cancelled) return;
      writeClientCache(key, value);
      setState({ key, value });
    });
    return () => {
      cancelled = true;
    };
  }, [visible, shouldResolve, platform, profileUrl, key, cleanUsername]);

  return {
    ref: targetRef,
    resolution,
    pending: resolution.status === 'pending',
  };
}
