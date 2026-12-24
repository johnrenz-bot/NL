'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Link2,
  Star,
  Trash2,
} from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { FanContentCard } from '@/components/fancontent/FanContentCard';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import {
  buildExternalKey,
  detectSocialPost,
  FAN_CONTENT_CATEGORIES,
  isArchivePlatform,
} from '@/lib/fanContent';
import type { Creation } from '@/lib/data';

type LibraryFilter = 'all' | 'published' | 'unpublished' | 'featured';

const LIBRARY_FILTERS: Array<{ id: LibraryFilter; label: string }> = [
  { id: 'all', label: 'All entries' },
  { id: 'published', label: 'Published' },
  { id: 'unpublished', label: 'Unpublished' },
  { id: 'featured', label: 'Featured' },
];

export function FanContentManager() {
  const {
    user,
    isAdmin,
    creations,
    adminCreations,
    addCuratedFanContent,
    updateFanContent,
    deleteFanContent,
    showToast,
  } = useUniverse();

  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [fanCategory, setFanCategory] = useState('video-reel');
  const [description, setDescription] = useState('');
  const [publish, setPublish] = useState(true);
  const [saving, setSaving] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('all');

  const detected = detectSocialPost(url);
  const externalKey =
    detected?.postId ? buildExternalKey(detected.platform, detected.postId) : undefined;
  const duplicate = externalKey
    ? creations.find((item) => item.externalKey === externalKey)
    : undefined;
  const option =
    FAN_CONTENT_CATEGORIES.find((item) => item.id === fanCategory) || FAN_CONTENT_CATEGORIES[0];

  const previewCreation: Creation = {
    id: 'curation-preview',
    title: title.trim() || 'Untitled curated post',
    creatorHandle: handle.trim().replace(/^@/, '') || 'creator',
    creatorName: displayName.trim() || `@${handle.trim().replace(/^@/, '') || 'creator'}`,
    category: option.creationCategory,
    categoryLabel: option.label,
    platform: detected?.platformLabel || 'X / Twitter',
    platformUrl: url.trim() || 'https://x.com',
    fandom: 'NATHLEE',
    description:
      description.trim() || 'Original caption and credits will appear with the published entry.',
    savesCount: 0,
    viewsCount: 0,
    addedAgo: 'PREVIEW',
    createdAt: new Date().toISOString().slice(0, 10),
    sourceType: 'external',
    platformId: detected?.platform,
    externalPostId: detected?.postId || undefined,
    creatorDisplayName: displayName.trim() || undefined,
    creatorAvatarUrl: avatarUrl.trim() || undefined,
    creatorUsername: handle.trim().replace(/^@/, '') || undefined,
    status: 'approved',
    published: publish,
  };

  const handleCurate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!url.trim() || !title.trim() || !handle.trim()) {
      showToast('Add the original post link, a title, and the creator handle');
      return;
    }
    if (!detected) {
      showToast('Paste a valid TikTok, Instagram, or X post link');
      return;
    }
    if (!isArchivePlatform(detected.platform)) {
      showToast('Only TikTok, Instagram, and X posts are supported in the archive');
      return;
    }
    setSaving(true);
    try {
      const ok = await addCuratedFanContent({
        title,
        description,
        category: option.creationCategory,
        categoryLabel: option.label,
        fanCategory,
        platformId: detected?.platform || 'other',
        platform: detected?.platformLabel || 'Other',
        platformUrl: url.trim(),
        externalPostId: detected?.postId || undefined,
        externalKey,
        creatorHandle: handle,
        creatorDisplayName: displayName || undefined,
        creatorAvatarUrl: avatarUrl || undefined,
        creatorProfileUrl: detected?.profileUrl || undefined,
        publish,
      });
      if (ok) {
        setUrl('');
        setTitle('');
        setHandle('');
        setDisplayName('');
        setAvatarUrl('');
        setDescription('');
      }
    } finally {
      setSaving(false);
    }
  };

  const libraryItems = adminCreations.filter((item) => {
    if (libraryFilter === 'published') return item.published !== false;
    if (libraryFilter === 'unpublished') return item.published === false;
    if (libraryFilter === 'featured') return Boolean(item.featured);
    return true;
  });

  if (!user || !isAdmin) {
    return (
      <section className="nathlee-card p-6 sm:p-7">
        <h2 className="font-display text-3xl font-bold uppercase text-light-on-surface dark:text-on-surface">
          Fan Content Manager
        </h2>
        <p className="mt-1 text-sm text-light-on-surface-variant dark:text-on-surface-variant">
          Administrator sign-in is required to curate social posts and moderate the showcase.
        </p>
      </section>
    );
  }

  return (
    <section className="nathlee-card overflow-hidden">
      <div className="border-b border-light-outline-variant p-6 dark:border-outline-variant sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="nathlee-eyebrow">Showcase Control</span>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase text-light-on-surface dark:text-on-surface sm:text-4xl">
              Fan Content Manager
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-light-on-surface-variant dark:text-on-surface-variant">
              Curate original TikTok, Instagram, or X posts into the archive, and moderate every
              published entry. Community uploads are reviewed in the queue below.
            </p>
          </div>
          <div className="flex gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.1em]">
            <span className="rounded-full border border-light-outline-variant px-3 py-1.5 dark:border-outline-variant">
              {adminCreations.length} entries
            </span>
            <span className="rounded-full border border-primary/40 px-3 py-1.5 text-primary dark:border-secondary/40 dark:text-secondary">
              {adminCreations.filter((item) => item.published !== false).length} live
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-0 lg:grid-cols-12">
        {/* Curation form */}
        <form
          onSubmit={handleCurate}
          className="flex flex-col gap-4 border-b border-light-outline-variant p-6 dark:border-outline-variant sm:p-7 lg:col-span-7 lg:border-b-0 lg:border-r"
        >
          <div className="flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-accent-text dark:text-accent">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Curate from social media
          </div>

          <div>
            <label htmlFor="curate-url" className="nathlee-field-label">
              Original Post Link · TikTok, Instagram or X
            </label>
            <input
              id="curate-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://x.com/creator/status/..."
              className="nathlee-input"
            />
            {detected && url.trim() && (
              <div className="mt-2 flex flex-wrap items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.1em]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant px-2.5 py-1 text-light-on-surface dark:border-outline-variant dark:text-on-surface">
                  <PlatformMark platform={detected.platform} className="h-3 w-3" />
                  {detected.platformLabel}
                </span>
                <span className={detected.canEmbed ? 'text-primary dark:text-secondary' : 'text-light-accent-text dark:text-accent'}>
                  {detected.canEmbed
                    ? `Post ID ${detected.postId} · official embed ready`
                    : 'No embed available - the source link will still be shown'}
                </span>
              </div>
            )}
            {duplicate && (
              <p className="mt-2 rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-xs text-light-on-surface dark:text-on-surface">
                Already archived as &ldquo;{duplicate.title}&rdquo; - duplicates are blocked.
              </p>
            )}
            {detected && url.trim() && !isArchivePlatform(detected.platform) && (
              <p className="mt-2 rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-xs text-light-on-surface dark:text-on-surface">
                {detected.platformLabel} is not part of the archive. Use a TikTok, Instagram, or X
                post link.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="curate-handle" className="nathlee-field-label">
                Creator Handle
              </label>
              <input
                id="curate-handle"
                type="text"
                value={handle}
                onChange={(event) => setHandle(event.target.value)}
                placeholder="username (no @)"
                className="nathlee-input"
              />
            </div>
            <div>
              <label htmlFor="curate-display" className="nathlee-field-label">
                Display Name · optional
              </label>
              <input
                id="curate-display"
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="As shown on the post"
                className="nathlee-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="curate-avatar" className="nathlee-field-label">
              Avatar URL · optional
            </label>
            <input
              id="curate-avatar"
              type="url"
              value={avatarUrl}
              onChange={(event) => setAvatarUrl(event.target.value)}
              placeholder="https://... (leave blank if unavailable)"
              className="nathlee-input"
            />
          </div>

          <div>
            <label htmlFor="curate-title" className="nathlee-field-label">
              Title
            </label>
            <input
              id="curate-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Short editorial title for the archive"
              className="nathlee-input"
            />
          </div>

          <div>
            <label htmlFor="curate-category" className="nathlee-field-label">
              Category
            </label>
            <select
              id="curate-category"
              value={fanCategory}
              onChange={(event) => setFanCategory(event.target.value)}
              className="nathlee-input"
            >
              {FAN_CONTENT_CATEGORIES.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="curate-caption" className="nathlee-field-label">
              Caption / Notes
            </label>
            <textarea
              id="curate-caption"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Original caption or a short note about the work..."
              className="nathlee-textarea resize-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-light-on-surface dark:text-on-surface">
            <input
              type="checkbox"
              checked={publish}
              onChange={(event) => setPublish(event.target.checked)}
              className="h-4 w-4 accent-[#5E9E6F]"
            />
            Publish immediately in the public showcase
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="submit"
              disabled={saving}
              className={`nathlee-btn-primary h-11 px-6 text-[11px] ${saving ? 'is-loading' : ''}`}
            >
              {saving ? 'Saving…' : duplicate ? 'Duplicate blocked' : 'Add to Showcase'}
            </button>
          </div>
        </form>

        {/* Live preview */}
        <div className="flex flex-col gap-4 p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <span className="font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">
              Live card preview
            </span>
            <span className="inline-flex items-center gap-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant/70 dark:text-on-surface-variant/70">
              <ImageIcon className="h-3 w-3" aria-hidden="true" />
              Embeds load on demand
            </span>
          </div>
          <FanContentCard creation={previewCreation} />
        </div>
      </div>

      {/* Moderation library */}
      <div className="border-t border-light-outline-variant dark:border-outline-variant">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 sm:px-7">
          <h3 className="font-display text-2xl font-bold uppercase text-light-on-surface dark:text-on-surface">
            Showcase Library
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {LIBRARY_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setLibraryFilter(filter.id)}
                aria-pressed={libraryFilter === filter.id}
                className={`rounded-full px-3 py-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                  libraryFilter === filter.id
                    ? 'bg-primary text-on-primary dark:bg-accent dark:text-on-accent'
                    : 'border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface dark:border-outline-variant dark:text-on-surface-variant dark:hover:text-on-surface'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {libraryItems.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-light-on-surface-variant dark:text-on-surface-variant sm:px-7">
            No showcase entries match this filter yet.
          </p>
        ) : (
          <ul className="divide-y divide-light-outline-variant dark:divide-outline-variant">
            {libraryItems.map((item) => {
              const platform = item.platformId as 'x' | 'tiktok' | 'instagram' | 'youtube' | 'other' | undefined;
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container text-light-on-surface dark:border-white/10 dark:bg-white/[0.04] dark:text-on-surface">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.image} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <PlatformMark platform={platform || 'other'} className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.12em]">
                        <span className="text-light-accent-text dark:text-accent">
                          {item.categoryLabel}
                        </span>
                        <span className="text-light-on-surface-variant dark:text-on-surface-variant">
                          @{item.creatorHandle}
                        </span>
                        <span
                          className={
                            item.published === false
                              ? 'rounded-full border border-light-outline px-2 py-0.5 text-light-on-surface-variant dark:border-outline dark:text-on-surface-variant'
                              : 'rounded-full border border-primary/40 px-2 py-0.5 text-primary dark:border-secondary/40 dark:text-secondary'
                          }
                        >
                          {item.published === false ? 'Unpublished' : 'Live'}
                        </span>
                        {item.featured && (
                          <span className="rounded-full border border-accent/50 px-2 py-0.5 text-light-accent-text dark:text-accent">
                            Featured
                          </span>
                        )}
                        {item.status === 'pending' && (
                          <span className="rounded-full border border-accent/50 px-2 py-0.5 text-light-accent-text dark:text-accent">
                            Pending
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate font-title text-sm font-semibold text-light-on-surface dark:text-on-surface">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                        {item.platform} · {item.addedAgo || item.createdAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {item.platformUrl && (
                      <a
                        href={item.platformUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        aria-label="Open original source"
                        className="grid h-8 w-8 place-items-center rounded-full border border-light-outline text-light-on-surface-variant transition-colors hover:text-light-accent-text dark:border-outline dark:text-on-surface-variant dark:hover:text-accent"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => updateFanContent(item.id, { featured: !item.featured })}
                      aria-label={item.featured ? 'Remove from featured' : 'Feature this entry'}
                      aria-pressed={Boolean(item.featured)}
                      className={`grid h-8 w-8 place-items-center rounded-full border transition-colors cursor-pointer ${
                        item.featured
                          ? 'border-accent bg-accent text-on-accent'
                          : 'border-light-outline text-light-on-surface-variant hover:text-light-accent-text dark:border-outline dark:text-on-surface-variant dark:hover:text-accent'
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${item.featured ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateFanContent(item.id, { published: item.published === false })}
                      aria-label={item.published === false ? 'Publish entry' : 'Unpublish entry'}
                      className="grid h-8 w-8 place-items-center rounded-full border border-light-outline text-light-on-surface-variant transition-colors hover:text-light-on-surface dark:border-outline dark:text-on-surface-variant dark:hover:text-on-surface cursor-pointer"
                    >
                      {item.published === false ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remove "${item.title}" permanently from the showcase?`)) {
                          void deleteFanContent(item.id);
                        }
                      }}
                      aria-label="Remove entry"
                      className="grid h-8 w-8 place-items-center rounded-full border border-error/40 text-error transition-colors hover:bg-error/10 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
