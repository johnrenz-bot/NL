'use client';

import React, { useCallback, useMemo } from 'react';
import { useUniverse } from '@/components/UniverseContext';
import { SocialEmbed } from '@/components/fancontent/SocialEmbed';
import { ImagePreviewViewer, type ImagePreviewItem } from '@/components/ImagePreview';
import { approvedLocalMediaForPost } from '@/lib/discoverMedia';
import { isSafeHttpUrl } from '@/lib/fanContent';
import type { DiscoverPost, PublishedDiscoveredPost } from '@/lib/discoverPosts';
import {
  CREATORS,
  postsToCreatorPosts,
  userProfileAvatar,
  type CreatorPost,
} from '@/lib/creatorData';
import {
  buildCreatorDirectory,
  entryDisplayName,
  entryMatchesUsername,
  entryProfileHref,
  primaryAccountFor,
  type CreatorDirectoryEntry,
} from '@/lib/creatorDirectory';
import { normalizeCreatorUsername } from '@/lib/creatorIdentity';
import { SOCIAL_PLATFORMS } from '@/lib/socialPlatforms';

interface DiscoverPostPreviewProps {
  post: DiscoverPost | null;
  /** Navigation pool for the viewer's prev / next arrows (e.g. filtered feed). */
  posts: DiscoverPost[];
  /**
   * Broader pool used only for "More From This Creator" (e.g. the full feed).
   * Defaults to `posts` so callers with a single creator's gallery need no extra prop.
   */
  morePosts?: DiscoverPost[];
  /** Auto-discovered records so creator resolution matches /creators. */
  discoveredRecords?: PublishedDiscoveredPost[];
  onSelectPost: (post: DiscoverPost) => void;
  onClose: () => void;
}

function usernameFromFilename(...values: Array<string | null | undefined>): string | undefined {
  for (const value of values) {
    if (!value) continue;
    // Artwork filenames commonly embed creator handles like "@username.png".
    const match = /@([a-zA-Z0-9._-]+)/.exec(value);
    if (match?.[1]) return match[1];
  }
  return undefined;
}

function resolveCreatorEntry(
  post: DiscoverPost,
  directory: CreatorDirectoryEntry[]
): CreatorDirectoryEntry | undefined {
  const handle = (post.creatorHandle || '').replace(/^@+/, '').trim();
  if (handle) {
    const byHandle = directory.find((entry) => entryMatchesUsername(entry, handle));
    if (byHandle) return byHandle;
  }

  const creatorId = (post.creatorId || '').trim();
  if (creatorId) {
    const byId = directory.find(
      (entry) =>
        entry.id === creatorId ||
        (entry.creatorHandle &&
          normalizeCreatorUsername(entry.creatorHandle) === normalizeCreatorUsername(creatorId.replace(/^creator-/, '')))
    );
    if (byId) return byId;
  }

  const filenameHandle = usernameFromFilename(post.thumbnailUrl, post.url, post.title);
  if (filenameHandle) {
    const byFilename = directory.find((entry) => entryMatchesUsername(entry, filenameHandle));
    if (byFilename) return byFilename;
  }

  return undefined;
}

function toPreviewItem(
  post: DiscoverPost,
  creatorPost?: CreatorPost,
  creatorEntry?: CreatorDirectoryEntry
): ImagePreviewItem {
  const localMedia = approvedLocalMediaForPost(post.platform, post.postId);
  const imageSrc =
    post.thumbnailUrl ||
    (localMedia?.mediaType === 'image' ? localMedia.mediaPath : undefined);
  const videoSrc = localMedia?.mediaType === 'video' ? localMedia.mediaPath : undefined;
  const handle = (post.creatorHandle || '').replace(/^@+/, '').trim();
  const filenameHandle = usernameFromFilename(post.thumbnailUrl, post.url, post.title) || '';
  const primaryAccount = creatorEntry ? primaryAccountFor(creatorEntry) : undefined;
  const resolvedHandle = (primaryAccount?.username || handle || filenameHandle || '').replace(/^@+/, '').trim();
  const creatorLabel =
    post.creatorDisplayName?.trim() || (resolvedHandle ? `@${resolvedHandle}` : 'Original creator');
  const externalProfile = isSafeHttpUrl(post.creatorProfileUrl || '')
    ? post.creatorProfileUrl!.trim()
    : isSafeHttpUrl(primaryAccount?.profileUrl || '')
      ? primaryAccount!.profileUrl.trim()
      : undefined;
  const inSiteProfileHref = creatorEntry
    ? entryProfileHref(creatorEntry)
    : post.creatorProfileHref || (resolvedHandle ? `/creators/${encodeURIComponent(normalizeCreatorUsername(resolvedHandle))}` : undefined);
  const creatorHref = inSiteProfileHref || externalProfile;

  const directoryName = creatorEntry ? entryDisplayName(creatorEntry) : undefined;
  const registeredName = creatorPost?.creatorName?.trim();
  const realDisplayName =
    post.creatorDisplayName?.trim() ||
    (directoryName &&
    normalizeCreatorUsername(directoryName) !== normalizeCreatorUsername(resolvedHandle)
      ? directoryName
      : undefined) ||
    (registeredName &&
    normalizeCreatorUsername(registeredName) !== normalizeCreatorUsername(resolvedHandle)
      ? registeredName
      : undefined);

  const creatorPlatform = primaryAccount?.platform || post.platform;
  const creatorPlatformLabel =
    SOCIAL_PLATFORMS[creatorPlatform as keyof typeof SOCIAL_PLATFORMS]?.label ||
    post.platformLabel;
  const credited = Boolean(resolvedHandle || realDisplayName || creatorEntry || post.creatorAvatarUrl || creatorPost?.avatar);

  return {
    id: post.id,
    src: imageSrc || '',
    alt: post.title || `Artwork by ${creatorLabel}`,
    mediaType: videoSrc ? 'video' : 'photo',
    videoSrc,
    content:
      !imageSrc && !videoSrc ? (
        <SocialEmbed
          platform={post.platform}
          postUrl={post.url}
          creatorLabel={creatorLabel}
          hideMeta
          autoLoad
        />
      ) : undefined,
    title: post.title,
    creatorId: creatorEntry?.id || creatorPost?.creatorId || post.creatorId,
    creatorName: realDisplayName,
    creatorHandle: resolvedHandle || undefined,
    creatorAvatarUrl:
      creatorEntry?.avatarUrl || creatorPost?.avatar || post.creatorAvatarUrl || userProfileAvatar(resolvedHandle),
    creatorProfileHref: creatorHref,
    creatorProfileUrl: externalProfile,
    creatorCredited: credited,
    platform: post.platform,
    creatorPlatform,
    creatorPlatformLabel,
    platformLabel: post.platformLabel,
    description: post.description,
    sourceUrl: isSafeHttpUrl(post.url) ? post.url.trim() : undefined,
    sourceLabel: post.platform === 'x' ? 'View on X' : `View on ${post.platformLabel}`,
    saveId: post.id,
    shareUrl: `/discover?item=${encodeURIComponent(post.id)}`,
    width: post.width,
    height: post.height,
    createdAt: post.createdAt,
  };
}

/**
 * Bridge between the Discover data model and the shared ImagePreview viewer.
 * Used by /discover, the home exhibition wall and creator profiles so every
 * entry point renders the exact same preview.
 *
 * Creator identity is resolved through the same directory data used by /creators
 * (registry records + curated credits + archive/discovered accounts), matched by
 * creator username/id. Static registry data remains as a fallback.
 */
export function DiscoverPostPreview({
  post,
  posts,
  morePosts,
  discoveredRecords = [],
  onSelectPost,
  onClose,
}: DiscoverPostPreviewProps) {
  const { creators, creations } = useUniverse();
  const isOpen = Boolean(post);
  const creatorDirectory = useMemo(
    () => (isOpen ? buildCreatorDirectory(creators, creations, discoveredRecords) : []),
    [isOpen, creators, creations, discoveredRecords]
  );

  const previewPosts = useMemo(() => {
    if (!post) return [];
    return posts.some((item) => item.id === post.id)
      ? posts
      : [post, ...posts.filter((item) => item.id !== post.id)];
  }, [post, posts]);

  const previewCreatorPosts = useMemo(
    () => (previewPosts.length > 0 ? postsToCreatorPosts(previewPosts, CREATORS) : []),
    [previewPosts]
  );
  const previewCreatorEntries = useMemo(
    () => previewPosts.map((item) => resolveCreatorEntry(item, creatorDirectory)),
    [previewPosts, creatorDirectory]
  );

  const items = useMemo<ImagePreviewItem[]>(
    () =>
      previewPosts.map((item, idx) =>
        toPreviewItem(item, previewCreatorPosts[idx], previewCreatorEntries[idx])
      ),
    [previewPosts, previewCreatorPosts, previewCreatorEntries]
  );

  const moreSource = morePosts && morePosts.length > 0 ? morePosts : posts;
  const reusePreviewItems = isOpen && moreSource === previewPosts;
  const moreCreatorPosts = useMemo(
    () =>
      !isOpen || reusePreviewItems ? [] : postsToCreatorPosts(moreSource, CREATORS),
    [isOpen, reusePreviewItems, moreSource]
  );
  const moreCreatorEntries = useMemo(
    () =>
      !isOpen || reusePreviewItems
        ? []
        : moreSource.map((item) => resolveCreatorEntry(item, creatorDirectory)),
    [isOpen, reusePreviewItems, moreSource, creatorDirectory]
  );
  const moreItems = useMemo<ImagePreviewItem[]>(
    () =>
      !isOpen
        ? []
        : reusePreviewItems
          ? items
          : moreSource.map((item, idx) =>
              toPreviewItem(item, moreCreatorPosts[idx], moreCreatorEntries[idx])
            ),
    [isOpen, reusePreviewItems, items, moreSource, moreCreatorPosts, moreCreatorEntries]
  );

  const handleMoreSelect = useCallback(
    (item: ImagePreviewItem) => {
      const target =
        moreSource.find((candidate) => candidate.id === item.id) ||
        (post && post.id === item.id ? post : undefined);
      if (target) onSelectPost(target);
    },
    [moreSource, onSelectPost, post]
  );

  const index = Math.max(
    0,
    previewPosts.findIndex((item) => item.id === post?.id)
  );

  if (!post || items.length === 0) return null;

  return (
    <ImagePreviewViewer
      items={items}
      index={index}
      moreItems={moreItems}
      onMoreSelect={handleMoreSelect}
      onIndexChange={(next) => {
        const target = previewPosts[next];
        if (target) onSelectPost(target);
      }}
      onClose={onClose}
    />
  );
}
