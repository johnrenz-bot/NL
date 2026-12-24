'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  ExternalLink,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import type {
  DiscoveredPostRecord,
  DiscoveryConfig,
  DiscoveryKeywordEntry,
  DiscoveryPlatform,
  DiscoveryRunSummary,
  DiscoverySubject,
} from '@/lib/discovery/types';

interface DiscoveryStats {
  totalDiscovered: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  unavailableCount: number;
  uniqueCreators: number;
}

const PLATFORM_LABELS: Record<DiscoveryPlatform, string> = {
  tiktok: 'TikTok',
  x: 'X / Twitter',
  instagram: 'Instagram',
};

const PLATFORM_NOTES: Record<DiscoveryPlatform, string> = {
  tiktok: 'Public search index + official free TikTok oEmbed (title, creator, thumbnail).',
  x: 'Public search index + official free X oEmbed (caption, author, embed).',
  instagram: 'Public search index + official embed fallback (oEmbed metadata needs Meta token).',
};

function formatTime(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

export function DiscoveryManager() {
  const { user, isAdmin } = useUniverse();

  const [config, setConfig] = useState<DiscoveryConfig | null>(null);
  const [stats, setStats] = useState<DiscoveryStats | null>(null);
  const [runs, setRuns] = useState<DiscoveryRunSummary[]>([]);
  const [posts, setPosts] = useState<DiscoveredPostRecord[]>([]);
  const [postFilter, setPostFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; message: string } | null>(null);

  const [newKeyword, setNewKeyword] = useState('');
  const [newKeywordSubject, setNewKeywordSubject] = useState<DiscoverySubject>('nathlee');

  const [editingPost, setEditingPost] = useState<DiscoveredPostRecord | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSubject, setEditSubject] = useState<DiscoverySubject>('nathlee');
  const [editCreatorUsername, setEditCreatorUsername] = useState('');
  const [editCreatorDisplayName, setEditCreatorDisplayName] = useState('');
  const [editCreatorProfileUrl, setEditCreatorProfileUrl] = useState('');

  const authFetch = useCallback(
    async (input: string, init?: RequestInit) => {
      const token = await user?.getIdToken();
      if (!token) throw new Error('Admin authentication required.');
      return fetch(input, {
        ...init,
        headers: {
          ...(init?.headers || {}),
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      });
    },
    [user]
  );

  const loadAll = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const [statusRes, postsRes] = await Promise.all([
        authFetch('/api/discovery/status'),
        authFetch(`/api/discovery/posts?status=${postFilter}`),
      ]);
      const statusData = await statusRes.json();
      const postsData = await postsRes.json();
      if (!statusRes.ok) throw new Error(statusData.error || 'Failed to load discovery status.');
      if (!postsRes.ok) throw new Error(postsData.error || 'Failed to load discovered posts.');
      setConfig(statusData.config);
      setStats(statusData.stats);
      setRuns(Array.isArray(statusData.runs) ? statusData.runs : []);
      setPosts(Array.isArray(postsData.posts) ? postsData.posts : []);
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to load discovery data.',
      });
    } finally {
      setLoading(false);
    }
  }, [authFetch, isAdmin, postFilter, user]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    let active = true;
    (async () => {
      try {
        const [statusRes, postsRes] = await Promise.all([
          authFetch('/api/discovery/status'),
          authFetch(`/api/discovery/posts?status=${postFilter}`),
        ]);
        const statusData = await statusRes.json();
        const postsData = await postsRes.json();
        if (!active) return;
        if (!statusRes.ok) throw new Error(statusData.error || 'Failed to load discovery status.');
        if (!postsRes.ok) throw new Error(postsData.error || 'Failed to load discovered posts.');
        setConfig(statusData.config);
        setStats(statusData.stats);
        setRuns(Array.isArray(statusData.runs) ? statusData.runs : []);
        setPosts(Array.isArray(postsData.posts) ? postsData.posts : []);
      } catch (err) {
        if (!active) return;
        setFeedback({
          kind: 'error',
          message: err instanceof Error ? err.message : 'Unable to load discovery data.',
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, isAdmin, postFilter, user]);

  const handleRunDiscovery = async (platforms?: DiscoveryPlatform[]) => {
    setRunning(true);
    setFeedback(null);
    try {
      const res = await authFetch('/api/discovery/run', {
        method: 'POST',
        body: JSON.stringify(platforms ? { platforms } : {}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Discovery run failed.');
      const s = data.summary as DiscoveryRunSummary | undefined;
      setFeedback({
        kind: s?.status === 'error' ? 'error' : 'ok',
        message: s
          ? `Run ${s.status}: ${s.newPosts} new post(s), ${s.duplicatesSkipped} duplicate(s) skipped, ${s.newCreators} new creator(s), ${s.failedRequests} failed request(s).`
          : 'Discovery run completed.',
      });
      await loadAll();
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Discovery run failed.',
      });
    } finally {
      setRunning(false);
    }
  };

  const persistConfig = async (patch: Partial<DiscoveryConfig>) => {
    if (!config) return;
    setSavingConfig(true);
    setFeedback(null);
    try {
      const res = await authFetch('/api/discovery/config', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save configuration.');
      setConfig(data.config);
      setFeedback({ kind: 'ok', message: 'Discovery settings saved.' });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to save discovery settings.',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddKeyword = async () => {
    if (!config) return;
    const term = newKeyword.trim();
    if (term.length < 2) return;
    if (config.keywords.some((k) => k.term.toLowerCase() === term.toLowerCase())) {
      setFeedback({ kind: 'error', message: `"${term}" is already in the keyword list.` });
      return;
    }
    const nextKeywords: DiscoveryKeywordEntry[] = [
      ...config.keywords,
      { term, enabled: true, subjectHint: newKeywordSubject },
    ];
    setNewKeyword('');
    await persistConfig({ keywords: nextKeywords });
  };

  const handleToggleKeyword = async (term: string) => {
    if (!config) return;
    const nextKeywords = config.keywords.map((k) =>
      k.term === term ? { ...k, enabled: !k.enabled } : k
    );
    await persistConfig({ keywords: nextKeywords });
  };

  const handleRemoveKeyword = async (term: string) => {
    if (!config) return;
    const nextKeywords = config.keywords.filter((k) => k.term !== term);
    await persistConfig({ keywords: nextKeywords });
  };

  const handleModerate = async (
    post: DiscoveredPostRecord,
    status: 'approved' | 'rejected' | 'pending'
  ) => {
    setFeedback(null);
    try {
      const res = await authFetch(`/api/discovery/posts/${encodeURIComponent(post.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update post status.');
      setFeedback({
        kind: data.warning ? 'error' : 'ok',
        message: data.warning
          ? `Status set to ${status} (warning: ${data.warning})`
          : `Post marked as ${status}.`,
      });
      await loadAll();
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to update post.',
      });
    }
  };

  const handleDeletePost = async (id: string) => {
    setFeedback(null);
    try {
      const res = await authFetch(`/api/discovery/posts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete post.');
      await loadAll();
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete post.',
      });
    }
  };

  const openEdit = (post: DiscoveredPostRecord) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditSubject(post.subject);
    setEditCreatorUsername(post.creator.username);
    setEditCreatorDisplayName(post.creator.displayName || '');
    setEditCreatorProfileUrl(post.creator.profileUrl || '');
  };

  const saveEdit = async () => {
    if (!editingPost) return;
    setFeedback(null);
    try {
      const res = await authFetch(
        `/api/discovery/posts/${encodeURIComponent(editingPost.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: editTitle.trim(),
            subject: editSubject,
            creatorUsername: editCreatorUsername.trim(),
            creatorDisplayName: editCreatorDisplayName.trim(),
            creatorProfileUrl: editCreatorProfileUrl.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save metadata.');
      setEditingPost(null);
      setFeedback({ kind: 'ok', message: 'Post metadata updated.' });
      await loadAll();
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to save metadata.',
      });
    }
  };

  if (!isAdmin) return null;

  return (
    <section className="nathlee-card p-6 sm:p-7 flex flex-col gap-6" id="automated-discovery">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="nathlee-eyebrow">Automated Social Discovery · Zero Paid APIs</span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight mt-1 text-light-on-surface dark:text-on-surface">
            Discovery Engine &amp; Moderation
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-light-on-surface-variant dark:text-on-surface-variant max-w-2xl">
            Discovers publicly indexed NathLee, Nathan, and Gehlee posts across TikTok, X, and
            Instagram without paid API keys. New discoveries enter pending approval by default.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading || running}
            className="nathlee-btn-secondary h-10 px-3.5 text-[10px]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => void handleRunDiscovery()}
            disabled={running}
            className="nathlee-btn-primary h-10 px-4 text-[10px]"
          >
            <Play className={`h-3.5 w-3.5 ${running ? 'animate-pulse' : ''}`} />
            <span>{running ? 'Running Discovery…' : 'Run Discovery Now'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            feedback.kind === 'error'
              ? 'border-error/40 bg-error/10 text-error'
              : 'border-primary/40 bg-primary/10 text-primary dark:text-secondary'
          }`}
        >
          {feedback.kind === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <Check className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Status overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-light-outline-variant bg-light-surface-container/60 p-3.5 dark:border-outline-variant dark:bg-white/[0.03]">
          <span className="font-label text-[10px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-on-surface-variant">
            Engine Status
          </span>
          <p className="mt-1 font-display text-lg font-bold uppercase text-light-on-surface dark:text-on-surface">
            {config?.status || 'idle'}
          </p>
          <p className="mt-1 text-[11px] text-light-on-surface-variant dark:text-on-surface-variant">
            Last success: {formatTime(config?.lastSuccessAt)}
          </p>
        </div>
        <div className="rounded-xl border border-light-outline-variant bg-light-surface-container/60 p-3.5 dark:border-outline-variant dark:bg-white/[0.03]">
          <span className="font-label text-[10px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-on-surface-variant">
            Pending Review
          </span>
          <p className="mt-1 font-display text-lg font-bold tabular-nums text-primary dark:text-accent">
            {stats?.pendingCount ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-light-on-surface-variant dark:text-on-surface-variant">
            Approved: {stats?.approvedCount ?? 0} · Total: {stats?.totalDiscovered ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-light-outline-variant bg-light-surface-container/60 p-3.5 dark:border-outline-variant dark:bg-white/[0.03]">
          <span className="font-label text-[10px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-on-surface-variant">
            Identified Creators
          </span>
          <p className="mt-1 font-display text-lg font-bold tabular-nums text-light-on-surface dark:text-on-surface">
            {stats?.uniqueCreators ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-light-on-surface-variant dark:text-on-surface-variant">
            Duplicates skipped: {config?.lastSummary?.duplicatesSkipped ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-light-outline-variant bg-light-surface-container/60 p-3.5 dark:border-outline-variant dark:bg-white/[0.03]">
          <span className="font-label text-[10px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-on-surface-variant flex items-center gap-1">
            <Clock className="h-3 w-3" /> Next Scheduled
          </span>
          <p className="mt-1 text-xs font-semibold text-light-on-surface dark:text-on-surface">
            {formatTime(config?.nextRunAt)}
          </p>
          <p className="mt-1 text-[11px] text-light-on-surface-variant dark:text-on-surface-variant">
            Every {config?.intervalMinutes ?? 360} min · Failed: {config?.lastSummary?.failedRequests ?? 0}
          </p>
        </div>
      </div>

      {/* Platform toggles + schedule settings */}
      {config && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {(['tiktok', 'x', 'instagram'] as DiscoveryPlatform[]).map((platform) => {
            const setting = config.enabledPlatforms[platform];
            return (
              <div
                key={platform}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-light-outline-variant p-4 dark:border-outline-variant"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-xs font-bold uppercase tracking-wider text-light-on-surface dark:text-on-surface">
                      {PLATFORM_LABELS[platform]}
                    </span>
                    <button
                      type="button"
                      disabled={savingConfig}
                      onClick={() =>
                        void persistConfig({
                          enabledPlatforms: {
                            ...config.enabledPlatforms,
                            [platform]: { ...setting, enabled: !setting.enabled },
                          },
                        })
                      }
                      className={`rounded-full border px-2.5 py-0.5 font-label text-[10px] font-semibold uppercase cursor-pointer ${
                        setting.enabled
                          ? 'border-primary/50 bg-primary/10 text-primary dark:text-secondary'
                          : 'border-light-outline text-light-on-surface-variant dark:border-outline dark:text-on-surface-variant'
                      }`}
                    >
                      {setting.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                    {PLATFORM_NOTES[platform]}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] font-label uppercase tracking-wider text-light-on-surface-variant dark:text-on-surface-variant">
                    Max {setting.maxResultsPerKeyword}/keyword
                  </span>
                  <button
                    type="button"
                    disabled={running || !setting.enabled}
                    onClick={() => void handleRunDiscovery([platform])}
                    className="font-label text-[10px] font-semibold uppercase tracking-wider text-primary hover:underline disabled:opacity-40 cursor-pointer dark:text-accent"
                  >
                    Run {PLATFORM_LABELS[platform]}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Automation options & keywords */}
      {config && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 border-t border-light-outline-variant pt-5 dark:border-outline-variant">
          <div className="lg:col-span-5 flex flex-col gap-3">
            <h3 className="font-label text-xs font-bold uppercase tracking-wider text-light-on-surface dark:text-on-surface">
              Publishing &amp; Schedule
            </h3>
            <label className="flex items-center justify-between gap-3 rounded-xl border border-light-outline-variant p-3 text-xs cursor-pointer dark:border-outline-variant">
              <span>
                <strong className="block text-light-on-surface dark:text-on-surface">
                  Auto-publish discovered posts
                </strong>
                <span className="text-[11px] text-light-on-surface-variant dark:text-on-surface-variant">
                  Off by default. When enabled, verified hits publish immediately.
                </span>
              </span>
              <input
                type="checkbox"
                checked={config.autoPublish}
                disabled={savingConfig}
                onChange={(e) => void persistConfig({ autoPublish: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
            </label>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-light-outline-variant p-3 text-xs dark:border-outline-variant">
              <span className="text-light-on-surface-variant dark:text-on-surface-variant">
                Schedule interval (minutes)
              </span>
              <select
                value={config.intervalMinutes}
                disabled={savingConfig}
                onChange={(e) =>
                  void persistConfig({ intervalMinutes: Number(e.target.value) })
                }
                className="nathlee-input !w-auto !py-1.5 !text-xs"
              >
                <option value={60}>Every 1 hour</option>
                <option value={180}>Every 3 hours</option>
                <option value={360}>Every 6 hours</option>
                <option value={720}>Every 12 hours</option>
                <option value={1440}>Daily</option>
              </select>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-3">
            <h3 className="font-label text-xs font-bold uppercase tracking-wider text-light-on-surface dark:text-on-surface">
              Search Keywords &amp; Hashtags ({config.keywords.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddKeyword();
                  }
                }}
                placeholder="Add keyword or #hashtag…"
                className="nathlee-input !h-9 flex-1 min-w-[180px] !text-xs"
              />
              <select
                value={newKeywordSubject}
                onChange={(e) => setNewKeywordSubject(e.target.value as DiscoverySubject)}
                aria-label="Subject hint"
                className="nathlee-input !h-9 !w-auto !text-xs"
              >
                <option value="nathlee">NathLee</option>
                <option value="nathan">Nathan</option>
                <option value="gehlee">Gehlee</option>
              </select>
              <button
                type="button"
                disabled={savingConfig || newKeyword.trim().length < 2}
                onClick={() => void handleAddKeyword()}
                className="nathlee-btn-secondary h-9 px-3 text-[10px]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {config.keywords.map((kw) => (
                <span
                  key={kw.term}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] ${
                    kw.enabled
                      ? 'border-primary/40 bg-primary/8 text-light-on-surface dark:text-on-surface'
                      : 'border-light-outline-variant opacity-55 line-through dark:border-outline-variant'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void handleToggleKeyword(kw.term)}
                    className="cursor-pointer"
                    title="Click to enable/disable keyword"
                  >
                    {kw.term}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemoveKeyword(kw.term)}
                    aria-label={`Remove keyword ${kw.term}`}
                    className="ml-0.5 text-light-on-surface-variant hover:text-error cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Moderation queue */}
      <div className="border-t border-light-outline-variant pt-5 dark:border-outline-variant">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-label text-xs font-bold uppercase tracking-wider text-light-on-surface dark:text-on-surface">
            Discovered Posts Queue
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPostFilter(tab)}
                className={`rounded-full border px-3 py-1 font-label text-[10px] font-semibold uppercase tracking-wider cursor-pointer ${
                  postFilter === tab
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-light-outline-variant text-light-on-surface-variant dark:border-outline-variant dark:text-on-surface-variant'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {posts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-light-outline-variant p-6 text-center text-xs text-light-on-surface-variant dark:border-outline-variant dark:text-on-surface-variant">
            No {postFilter === 'all' ? '' : `${postFilter} `}discovered posts yet. Run discovery
            above to search publicly indexed content.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:border-outline-variant dark:text-on-surface-variant">
                  <th className="py-2 pr-3">Post</th>
                  <th className="py-2 px-3">Platform / Subject</th>
                  <th className="py-2 px-3">Creator</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60 dark:divide-outline-variant/60">
                {posts.map((post) => (
                  <tr key={post.id} className="align-top">
                    <td className="py-3 pr-3 max-w-xs">
                      <p className="font-semibold text-light-on-surface dark:text-on-surface line-clamp-2">
                        {post.title}
                      </p>
                      <a
                        href={post.normalizedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-secondary hover:underline"
                      >
                        <span className="truncate max-w-[220px]">{post.normalizedUrl}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                      <p className="mt-0.5 text-[10px] text-light-on-surface-variant dark:text-on-surface-variant">
                        Source: {post.discoverySource} · &ldquo;{post.discoveryKeyword}&rdquo;
                      </p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="block font-semibold uppercase text-[10px]">
                        {PLATFORM_LABELS[post.platform]}
                      </span>
                      <span className="text-[10px] capitalize text-light-on-surface-variant dark:text-on-surface-variant">
                        {post.subject} · {post.metadataStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="block font-semibold">@{post.creator.username}</span>
                      {post.creator.displayName && (
                        <span className="block text-[10px] text-light-on-surface-variant dark:text-on-surface-variant">
                          {post.creator.displayName}
                        </span>
                      )}
                      <span className="text-[10px] text-light-on-surface-variant dark:text-on-surface-variant">
                        via {post.creator.verifiedSource}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-block rounded-full border border-light-outline-variant px-2 py-0.5 font-label text-[9px] font-semibold uppercase dark:border-outline-variant">
                        {post.status}
                      </span>
                      {post.availabilityStatus !== 'available' &&
                        post.availabilityStatus !== 'unknown' && (
                          <span className="mt-1 block text-[10px] text-error">
                            {post.availabilityStatus}
                          </span>
                        )}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {post.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => void handleModerate(post, 'approved')}
                            title="Approve & publish"
                            className="rounded-lg border border-primary/40 px-2 py-1 text-[10px] font-semibold text-primary hover:bg-primary/10 cursor-pointer dark:text-secondary"
                          >
                            Approve
                          </button>
                        )}
                        {post.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => void handleModerate(post, 'rejected')}
                            title="Reject"
                            className="rounded-lg border border-light-outline-variant px-2 py-1 text-[10px] font-semibold text-light-on-surface-variant hover:border-error/40 hover:text-error cursor-pointer dark:border-outline-variant"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(post)}
                          title="Edit metadata"
                          aria-label="Edit metadata"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-light-outline-variant text-light-on-surface-variant hover:text-primary cursor-pointer dark:border-outline-variant"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePost(post.id)}
                          title="Delete discovered record"
                          aria-label="Delete discovered record"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-light-outline-variant text-light-on-surface-variant hover:text-error cursor-pointer dark:border-outline-variant"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Execution history */}
      {runs.length > 0 && (
        <div className="border-t border-light-outline-variant pt-5 dark:border-outline-variant">
          <h3 className="mb-2.5 font-label text-xs font-bold uppercase tracking-wider text-light-on-surface dark:text-on-surface">
            Recent Execution History
          </h3>
          <div className="flex flex-col gap-2">
            {runs.slice(0, 6).map((run) => (
              <div
                key={run.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-light-outline-variant/70 px-3.5 py-2 text-[11px] dark:border-outline-variant/70"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-label text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border border-light-outline-variant dark:border-outline-variant">
                    {run.trigger} · {run.status}
                  </span>
                  <span className="tabular-nums text-light-on-surface-variant dark:text-on-surface-variant">
                    {formatTime(run.startedAt)}
                  </span>
                  <span>
                    +{run.newPosts} new · {run.duplicatesSkipped} dup · +{run.newCreators} creators ·{' '}
                    {run.failedRequests} failed
                  </span>
                </div>
                {run.errors.length > 0 && (
                  <span className="text-error truncate max-w-xs" title={run.errors.join(' | ')}>
                    {run.errors[0]}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inline metadata edit modal */}
      {editingPost && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="nathlee-card w-full max-w-md p-6 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-lg font-bold uppercase">Edit Metadata</h4>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="grid h-8 w-8 place-items-center rounded-full hover:bg-light-surface-container cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="text-xs font-semibold">
              Title
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="nathlee-input mt-1 !text-xs"
              />
            </label>
            <label className="text-xs font-semibold">
              Subject
              <select
                value={editSubject}
                onChange={(e) => setEditSubject(e.target.value as DiscoverySubject)}
                className="nathlee-input mt-1 !text-xs"
              >
                <option value="nathlee">NathLee</option>
                <option value="nathan">Nathan</option>
                <option value="gehlee">Gehlee</option>
              </select>
            </label>
            <label className="text-xs font-semibold">
              Creator Username
              <input
                value={editCreatorUsername}
                onChange={(e) => setEditCreatorUsername(e.target.value)}
                className="nathlee-input mt-1 !text-xs"
              />
            </label>
            <label className="text-xs font-semibold">
              Creator Display Name
              <input
                value={editCreatorDisplayName}
                onChange={(e) => setEditCreatorDisplayName(e.target.value)}
                className="nathlee-input mt-1 !text-xs"
              />
            </label>
            <label className="text-xs font-semibold">
              Creator Profile URL
              <input
                value={editCreatorProfileUrl}
                onChange={(e) => setEditCreatorProfileUrl(e.target.value)}
                className="nathlee-input mt-1 !text-xs"
              />
            </label>
            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="nathlee-btn-secondary h-9 px-4 text-[10px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveEdit()}
                className="nathlee-btn-primary h-9 px-4 text-[10px]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
