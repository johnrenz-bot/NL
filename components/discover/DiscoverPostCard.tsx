'use client';

import React, { useCallback, useState } from 'react';
import { Bookmark, Info, Play } from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { DiscoverThumbnail } from '@/components/discover/DiscoverThumbnail';
import { approvedLocalMediaForPost } from '@/lib/discoverMedia';
import type { DiscoverPost } from '@/lib/discoverPosts';
import { userProfileAvatar } from '@/lib/creatorData';
import { creatorProfileHref as creatorProfileHrefFor, normalizeCreatorUsername } from '@/lib/creatorIdentity';

/**
 * Editorial Discover gallery card modeled on `/nathlee`'s PhotoGallery tiles:
 * rounded-[1.15rem] frames, natural aspect ratios, subtle borders, rich
 * hover elevation & zoom and full light/dark theme compatibility.
 *
 * The card is image-first: title, creator handle and platform stay in the
 * media detail modal, never in the visible tile. Video posts get one small
 * play cue over the real preview image.
 */
export function DiscoverPostCard({
  post,
  onOpen,
  className = '',
}: {
  post: DiscoverPost;
  onOpen: (post: DiscoverPost) => void;
  className?: string;
}) {
  const { isSaved, toggleSave } = useUniverse();
  const [hoverPreview, setHoverPreview] = useState(false);
  const [dynamicRatio, setDynamicRatio] = useState<number | null>(null);
  const [hasRemoteThumb, setHasRemoteThumb] = useState(false);
  const [displayedImageSrc, setDisplayedImageSrc] = useState<string | null>(null);

  const localMedia = approvedLocalMediaForPost(post.platform, post.postId);
  const saved = isSaved(post.id);
  const username = (post.creatorHandle || '').replace(/^@+/, '').trim();
  const title = (post.title || '').trim();
  const creatorLabel = username ? `@${username}` : 'the original creator';
  const creatorName =
    post.creatorDisplayName?.trim() &&
    normalizeCreatorUsername(post.creatorDisplayName) !== normalizeCreatorUsername(username)
      ? post.creatorDisplayName.trim()
      : undefined;
  const creatorAvatarUrl = post.creatorAvatarUrl || userProfileAvatar(username) || undefined;
  const creatorProfileHref = post.creatorProfileHref || creatorProfileHrefFor(username) || undefined;
  const creatorProfileUrl = post.creatorProfileUrl || undefined;
  const creatorCredited = Boolean(username || creatorName || creatorAvatarUrl);
  const isSelfHostedVideo = localMedia?.mediaType === 'video';
  const hasRealImage = Boolean(post.thumbnailUrl) || Boolean(localMedia) || hasRemoteThumb;

  const handleAspectRatio = useCallback((ratio: number) => {
    if (Number.isFinite(ratio) && ratio > 0.3 && ratio < 3.5) {
      setDynamicRatio(ratio);
    }
  }, []);

  const handleResolvedThumbnail = useCallback(() => {
    setHasRemoteThumb(true);
  }, []);

  const mediaAspectRatio = dynamicRatio
    ? String(dynamicRatio)
    : post.width && post.height
      ? `${post.width} / ${post.height}`
      : hasRealImage
        ? post.platform === 'tiktok'
          ? '4 / 5'
          : '4 / 3'
        : '4 / 5';

  return (
    <article
      className={`group relative mb-4 break-inside-avoid sm:mb-5 ${className}`}
      data-discover-card={post.id}
      data-discover-platform={post.platform}
      data-preview-meta=""
      data-preview-handle={username || undefined}
      data-preview-creator-name={creatorName}
      data-preview-avatar={creatorAvatarUrl}
      data-preview-href={creatorProfileHref}
      data-preview-profile-url={creatorProfileUrl}
      data-preview-platform={post.platform}
      data-preview-source={post.platformLabel}
      data-preview-creator-platform-label={post.platformLabel}
      data-preview-source-url={post.url}
      data-preview-save-id={post.id}
      data-preview-description={post.description || undefined}
      data-preview-credited={creatorCredited ? 'true' : 'false'}
      onMouseEnter={() => {
        if (isSelfHostedVideo) setHoverPreview(true);
      }}
      onMouseLeave={() => {
        if (isSelfHostedVideo) setHoverPreview(false);
      }}
    >
      <div className="overflow-hidden rounded-[1.15rem] border border-light-outline-variant/80 bg-light-surface-container shadow-[var(--shadow-card)] transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-[var(--shadow-card-hover)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 dark:border-white/10 dark:bg-white/[0.04]">
        <div
          className="relative w-full overflow-hidden"
          style={{ aspectRatio: mediaAspectRatio }}
        >
          <DiscoverThumbnail
            post={post}
            localMedia={localMedia}
            previewPlaying={hoverPreview}
            onAspectRatio={handleAspectRatio}
            onResolvedThumbnail={handleResolvedThumbnail}
            onDisplayedImageChange={setDisplayedImageSrc}
          />

          {/* Unobtrusive play cue over the actual video preview */}
          {hasRealImage && post.mediaType === 'video' && (
            <span className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
              <span className="grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/45 text-white shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)] backdrop-blur-sm transition-transform duration-300 ease-out group-hover:scale-105">
                <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
              </span>
            </span>
          )}

          {/* Subtle source indicator for automatically discovered posts */}
          {post.source === 'discovered' && (
            <span
              title="Automatically discovered public post"
              className="pointer-events-none absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/55 px-2.5 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-sm"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" aria-hidden="true" />
              Auto
            </span>
          )}

          {/* Save to shelf button */}
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              toggleSave(post.id);
            }}
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove ${title || 'artwork'} by ${creatorLabel} from saved`
                : `Save ${title || 'artwork'} by ${creatorLabel}`
            }
            className={`absolute left-3 top-3 z-30 grid h-9 w-9 cursor-pointer place-items-center rounded-full border backdrop-blur transition-all duration-200 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-white ${
              saved
                ? 'border-accent/60 bg-accent text-on-accent opacity-100'
                : 'border-white/20 bg-black/45 text-white/90 hover:bg-black/75 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>

          {/* Primary card trigger: the actual displayed artwork opens the
              fullscreen image preview. Cards without a resolvable image keep
              their original whole-card post preview trigger. */}
          {displayedImageSrc ? (
            <>
              <button
                type="button"
                data-lightbox-item=""
                aria-haspopup="dialog"
                aria-label={`Open image preview by ${creatorLabel}`}
                className="absolute inset-0 z-20 h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
              />

              {/* Post details stay one click away, styled like the save control */}
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpen(post);
                }}
                aria-haspopup="dialog"
                aria-label={`View details for ${title || 'artwork'} by ${creatorLabel}`}
                title="View details"
                className="absolute bottom-3 right-3 z-20 grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-white/20 bg-black/45 text-white/90 backdrop-blur transition-all duration-200 hover:bg-black/75 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-white [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100"
              >
                <Info className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOpen(post)}
              aria-haspopup="dialog"
              aria-label={`Open ${post.mediaType} preview by ${creatorLabel}`}
              className="absolute inset-0 z-20 h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            />
          )}
        </div>
      </div>
    </article>
  );
}
