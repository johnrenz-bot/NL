'use client';

import { useMemo } from 'react';
import { useUniverse } from '@/components/UniverseContext';
import type { WrappedUserProfile } from './WrappedPosterCard';

/**
 * Resolves the real NathLee profile for Wrapped: signed-in Google profile and
 * matching creator record when available, or a local guest display name.
 * Shared by the landing preview and the interactive story so both always show
 * the same identity.
 */
export function useWrappedUserProfile(guestName = ''): WrappedUserProfile {
  const { user, creators } = useUniverse();

  return useMemo<WrappedUserProfile>(() => {
    if (user) {
      const normalized = (user.displayName || '').trim().toLowerCase();
      const emailPrefix = (user.email || '').split('@')[0]?.toLowerCase() || '';
      const matchedCreator = creators.find(
        (c) =>
          (normalized && c.name.trim().toLowerCase() === normalized) ||
          (emailPrefix && c.handle.replace(/^@/, '').toLowerCase() === emailPrefix)
      );
      const displayName =
        matchedCreator?.name || user.displayName || emailPrefix || 'NathLee Fan';
      const username =
        matchedCreator?.handle ||
        emailPrefix ||
        displayName.toLowerCase().replace(/[^a-z0-9]+/g, '');
      return {
        displayName,
        username,
        avatarUrl: matchedCreator?.avatarUrl || user.photoURL || null,
        role: matchedCreator?.role,
        isAuthenticated: true,
      };
    }

    const cleanGuest = guestName.trim();
    return {
      displayName: cleanGuest || 'NathLee Fan',
      username: cleanGuest
        ? cleanGuest.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18) || 'guest'
        : 'guest',
      avatarUrl: null,
      isAuthenticated: false,
    };
  }, [creators, guestName, user]);
}
