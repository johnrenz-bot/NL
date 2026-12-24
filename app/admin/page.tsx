'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Clock,
  ExternalLink,
  Link2,
  LogIn,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { Creator, SocialAccountRecord } from '@/lib/data';
import {
  formatDateDisplay,
  formatExactFollowerCount,
  isSafeExternalHref,
  NATHLEE_VERIFICATION_LABELS,
  NathLeeVerificationStatus,
  OWNERSHIP_STATUS_LABELS,
  OwnershipStatus,
  PLATFORM_LIST,
  PLATFORM_VERIFICATION_LABELS,
  SOCIAL_PLATFORMS,
  SocialPlatformId,
} from '@/lib/socialPlatforms';

import { EDITORIAL_EASE, SkeletonAdminDashboard } from '@/components/EditorialMotion';
import { FanContentManager } from '@/components/fancontent/FanContentManager';
import { DiscoveryManager } from '@/components/admin/DiscoveryManager';
import { fanCategoryLabel } from '@/lib/fanContent';
import type { IntegrationConnectionStatus } from '@/lib/socialApiState';

interface ApiStatusRow {
  platform: SocialPlatformId;
  label: string;
  apiName: string;
  configured: boolean;
  connectionStatus: IntegrationConnectionStatus;
  authorizationStatus: string;
  supportsPublicLookup: boolean;
  accessNotes: string;
  authMethodLabel: string;
  requiresApproval: boolean;
  requiresPaidPlan: boolean;
  followerStatsAvailability: string;
  permissions: string[];
  developerPortalUrl: string;
  docsUrl: string;
  setupSteps: string[];
  requiredEnvVars: string[];
  lastTestedAt: string | null;
  lastSuccessfulSyncAt: string | null;
  lastMessage: string | null;
  lastError: string | null;
  latencyMs: number | null;
  tokenExpiresAt: string | null;
  sampleAccount?: {
    username: string;
    platformAccountId: string;
    displayName?: string | null;
    followerCount: number | null;
    profileUrl?: string | null;
  } | null;
}

const CONNECTION_STATUS_DISPLAY: Record<
  IntegrationConnectionStatus,
  { label: string; className: string }
> = {
  CONNECTED: {
    label: 'CONNECTED',
    className: 'border-primary/40 text-primary dark:border-secondary/40 dark:text-secondary',
  },
  REQUIRES_AUTHORIZATION: {
    label: 'REQUIRES AUTHORIZATION',
    className: 'border-accent/50 text-light-accent-text dark:text-accent',
  },
  PENDING_APPROVAL: {
    label: 'PENDING APPROVAL',
    className: 'border-accent/50 text-light-accent-text dark:text-accent',
  },
  EXPIRED: {
    label: 'EXPIRED',
    className: 'border-error/50 text-error',
  },
  ERROR: {
    label: 'ERROR',
    className: 'border-error/50 text-error',
  },
  NOT_CONFIGURED: {
    label: 'NOT CONFIGURED',
    className: 'border-light-outline dark:border-outline text-light-on-surface-variant dark:text-on-surface-variant',
  },
};

export default function AdminPage() {
  const {
    user,
    authReady,
    isAdmin,
    signIn,
    signOut,
    creators,
    addCreator,
    updateCreator,
    deleteCreator,
    linkSocialAccount,
    syncSocialAccount,
    updateSocialAccountManualStats,
    reviewSocialOwnership,
    removeSocialAccount,
    submissions,
    reviewSubmission,
    creatorClaims,
    reviewCreatorClaim,
    verificationRecords,
  } = useUniverse();

  const [apiStatuses, setApiStatuses] = useState<ApiStatusRow[]>([]);
  const [loadingApiStatus, setLoadingApiStatus] = useState(false);
  const [testingPlatform, setTestingPlatform] = useState<SocialPlatformId | null>(null);
  const [configurePlatform, setConfigurePlatform] = useState<SocialPlatformId | null>(null);
  const [testTarget, setTestTarget] = useState('');
  const [testFeedback, setTestFeedback] = useState<string | null>(null);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [managingCreatorId, setManagingCreatorId] = useState<string | null>(null);
  const [syncingAccountId, setSyncingAccountId] = useState<string | null>(null);

  // Add creator form (no fake defaults, never auto-verified)
  const [newName, setNewName] = useState('');
  const [newHandle, setNewHandle] = useState('');
  const [newRole, setNewRole] = useState('Video Editor');
  const [newRoleFilter, setNewRoleFilter] = useState<Creator['roleFilter']>('editor');
  const [newLocation, setNewLocation] = useState('');
  const [newBio, setNewBio] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');

  // Edit creator fields inside drawer
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editVerification, setEditVerification] = useState<NathLeeVerificationStatus>('unverified');
  const [editFeatured, setEditFeatured] = useState(false);
  const [editEvidenceNote, setEditEvidenceNote] = useState('');

  // Connect new social account form
  const [connPlatform, setConnPlatform] = useState<SocialPlatformId>('youtube');
  const [connUsername, setConnUsername] = useState('');
  const [connAccountId, setConnAccountId] = useState('');
  const [connUrl, setConnUrl] = useState('');
  const [connNote, setConnNote] = useState('');
  const [connManualCount, setConnManualCount] = useState('');
  const [connManualSource, setConnManualSource] = useState<'admin_maintained' | 'creator_submitted'>('admin_maintained');
  const [connError, setConnError] = useState<string | null>(null);

  // Manual stats correction modal
  const [manualEdit, setManualEdit] = useState<{
    creatorId: string;
    account: SocialAccountRecord;
    countInput: string;
    source: 'admin_maintained' | 'creator_submitted';
    note: string;
  } | null>(null);

  const managingCreator = creators.find((c) => c.id === managingCreatorId) || null;
  const configuringApi = apiStatuses.find((s) => s.platform === configurePlatform) || null;

  const refreshApiStatuses = async () => {
    try {
      const res = await fetch('/api/social/status', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data?.statuses)) {
        setApiStatuses(data.statuses);
      }
    } catch {
      setApiStatuses([]);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    const loadStatuses = async () => {
      try {
        const res = await fetch('/api/social/status', { cache: 'no-store' });
        const data = await res.json();
        if (active && Array.isArray(data?.statuses)) {
          setApiStatuses(data.statuses);
        }
      } catch {
        if (active) setApiStatuses([]);
      } finally {
        if (active) setLoadingApiStatus(false);
      }
    };
    void loadStatuses();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!addModalOpen && !managingCreatorId && !configurePlatform && !manualEdit) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (manualEdit) setManualEdit(null);
      else if (configurePlatform) setConfigurePlatform(null);
      else if (managingCreatorId) setManagingCreatorId(null);
      else if (addModalOpen) setAddModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addModalOpen, managingCreatorId, configurePlatform, manualEdit]);

  const handleTestConnection = async (platform: SocialPlatformId, optionalTarget?: string) => {
    if (!user) return;
    setTestingPlatform(platform);
    setTestFeedback(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/social/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          platform,
          target: optionalTarget?.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTestFeedback(data?.error || data?.message || `Connection test returned HTTP ${res.status}.`);
      } else {
        setTestFeedback(
          data?.sampleAccount
            ? `${data.message} Sample: ${data.sampleAccount.displayName || data.sampleAccount.username} (${
                typeof data.sampleAccount.followerCount === 'number'
                  ? formatExactFollowerCount(data.sampleAccount.followerCount, platform)
                  : 'count unavailable'
              })`
            : data?.message || 'Test completed.'
        );
      }
      await refreshApiStatuses();
    } catch {
      setTestFeedback('Unable to reach the server connection test endpoint.');
    } finally {
      setTestingPlatform(null);
    }
  };

  const openManageCreator = (creator: Creator) => {
    setManagingCreatorId(creator.id);
    setEditName(creator.name);
    setEditRole(creator.role);
    setEditLocation(creator.location);
    setEditBio(creator.bio);
    setEditVerification(creator.nathleeVerificationStatus);
    setEditFeatured(creator.featured);
    setEditEvidenceNote('');
    setConnError(null);
  };

  const handleAddCreator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newHandle.trim()) return;
    await addCreator({
      name: newName.trim(),
      handle: newHandle.trim(),
      role: newRole.trim(),
      roleFilter: newRoleFilter,
      specialtyTags: [newRole.trim()],
      bio: newBio.trim(),
      location: newLocation.trim() || 'Not specified',
      joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      contactEmail: newContactEmail.trim() || undefined,
      nathleeVerificationStatus: 'unverified',
      featured: false,
    });
    setNewName('');
    setNewHandle('');
    setNewLocation('');
    setNewBio('');
    setNewContactEmail('');
    setAddModalOpen(false);
  };

  const handleSaveCreatorDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingCreator) return;
    await updateCreator(
      managingCreator.id,
      {
        name: editName,
        role: editRole,
        location: editLocation,
        bio: editBio,
        nathleeVerificationStatus: editVerification,
        featured: editFeatured,
      },
      editEvidenceNote
    );
    setEditEvidenceNote('');
  };

  const handleConnectAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingCreator) return;
    setConnError(null);

    const parsedManual = connManualCount.trim() === '' ? null : Number(connManualCount.replace(/,/g, ''));
    if (parsedManual !== null && (!Number.isFinite(parsedManual) || parsedManual < 0)) {
      setConnError('Follower count must be a valid non-negative number or left blank.');
      return;
    }

    const res = await linkSocialAccount({
      creatorId: managingCreator.id,
      platform: connPlatform,
      username: connUsername,
      platformAccountId: connAccountId.trim() || undefined,
      profileUrl: connUrl,
      note: connNote,
      manualFollowerCount: parsedManual,
      manualStatsSource: connManualSource,
      ownershipStatus: 'pending_review',
    });

    if (!res.ok) {
      setConnError(res.error || 'Unable to connect social account.');
      return;
    }
    setConnUsername('');
    setConnAccountId('');
    setConnUrl('');
    setConnNote('');
    setConnManualCount('');
  };

  const handleSyncAccount = async (account: SocialAccountRecord) => {
    if (!managingCreator) return;
    setSyncingAccountId(account.id);
    try {
      await syncSocialAccount(managingCreator.id, account);
    } finally {
      setSyncingAccountId(null);
    }
  };

  const handleSaveManualStats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualEdit) return;
    const raw = manualEdit.countInput.trim().replace(/,/g, '');
    const parsed = raw === '' ? null : Number(raw);
    if (parsed !== null && (!Number.isFinite(parsed) || parsed < 0)) return;
    await updateSocialAccountManualStats(
      manualEdit.creatorId,
      manualEdit.account,
      parsed,
      manualEdit.source,
      manualEdit.note
    );
    setManualEdit(null);
  };

  // Exact REAL KPI counts — zero fabricated offsets
  const verifiedCount = creators.filter((c) => c.nathleeVerificationStatus === 'nathlee_verified').length;
  const awaitingCount = creators.filter((c) => c.nathleeVerificationStatus !== 'nathlee_verified').length;
  const pendingSubmissions = submissions.filter((s) => s.status === 'pending');
  const pendingClaims = creatorClaims.filter((c) => c.status === 'pending');

  if (!authReady) {
    return <SkeletonAdminDashboard />;
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 py-20">
        <div className="max-w-lg mx-auto nathlee-card p-8 sm:p-10 text-center flex flex-col items-center gap-4 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-40 rounded-full bg-primary/15 dark:bg-primary/28 blur-3xl" />
          <div className="relative z-10 w-14 h-14 rounded-2xl border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low flex items-center justify-center shadow-sm">
            {user ? (
              <ShieldAlert className="w-7 h-7 text-error" />
            ) : (
              <ShieldCheck className="w-7 h-7 text-primary dark:text-secondary" />
            )}
          </div>
          <h1 className="relative z-10 font-display text-4xl font-bold uppercase text-light-on-surface dark:text-on-surface">
            {user ? 'Admin Access Required' : 'Admin & Verification Sign-In'}
          </h1>
          <p className="relative z-10 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            {user
              ? `Signed in as ${user.email}, which does not have administrator privileges for NATHLEE verification records.`
              : 'Sign in with an authorized NATHLEE administrator Google account to manage creator records, review social ownership claims, and trigger official API synchronization.'}
          </p>
          <div className="relative z-10 flex flex-wrap justify-center gap-3 pt-2">
            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="nathlee-btn-secondary px-5 py-2.5 text-xs cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={signIn}
                className="nathlee-btn-primary px-6 py-2.5 text-xs cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign in with Google</span>
              </button>
            )}
            <Link
              href="/creators"
              className="nathlee-btn-secondary px-5 py-2.5 text-xs"
            >
              View Public Directory
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 py-12 flex flex-col gap-8">
      {/* Real KPI Summary Strip (zero hardcoded offsets) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="nathlee-card p-5 sm:p-6">
          <span className="font-label text-xs font-semibold tracking-wider text-light-on-surface-variant dark:text-on-surface-variant uppercase">
            Total Creators
          </span>
          <p className="font-display text-5xl font-bold text-light-on-surface dark:text-on-surface mt-1.5 tabular-nums">
            {creators.length}
          </p>
        </div>
        <div className="nathlee-card p-5 sm:p-6">
          <span className="font-label text-xs font-semibold tracking-wider text-secondary uppercase">
            NathLee Verified
          </span>
          <p className="font-display text-5xl font-bold text-light-on-surface dark:text-on-surface mt-1.5 tabular-nums">
            {verifiedCount}
          </p>
        </div>
        <div className="nathlee-card p-5 sm:p-6">
          <span className="font-label text-xs font-semibold tracking-wider text-light-accent-text dark:text-accent uppercase">
            Unverified / Pending
          </span>
          <p className="font-display text-5xl font-bold text-light-on-surface dark:text-on-surface mt-1.5 tabular-nums">
            {awaitingCount}
          </p>
        </div>
        <div className="nathlee-card p-5 sm:p-6">
          <span className="font-label text-xs font-semibold tracking-wider text-light-on-surface-variant dark:text-on-surface-variant uppercase">
            Pending Reviews
          </span>
          <p className="font-display text-5xl font-bold text-light-on-surface dark:text-on-surface mt-1.5 tabular-nums">
            {pendingSubmissions.length + pendingClaims.length}
          </p>
        </div>
      </section>

      {/* API Integration Status Dashboard */}
      <section className="nathlee-card p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-light-outline-variant dark:border-outline-variant">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-on-surface uppercase">
              API Integration Status Dashboard
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-on-surface-variant mt-0.5">
              Official server-side APIs only. A platform shows CONNECTED only after a real live authentication test succeeds.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-label text-xs font-semibold text-secondary uppercase">
              Signed in: {user.email}
            </span>
            <button
              type="button"
              onClick={() => void refreshApiStatuses()}
              className="nathlee-btn-secondary h-8 px-3.5 text-[10px]"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {loadingApiStatus ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-44 rounded-xl bg-light-surface-container dark:bg-surface-container-low skeleton-shimmer"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
            {apiStatuses.map((s) => {
              const badge = CONNECTION_STATUS_DISPLAY[s.connectionStatus];
              const isTesting = testingPlatform === s.platform;
              return (
                <div
                  key={s.platform}
                  className="rounded-xl border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-label text-sm font-semibold uppercase">{s.label}</h3>
                        <p className="text-[11px] text-light-on-surface-variant dark:text-on-surface-variant">
                          {s.apiName}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full border font-label text-[10px] font-semibold uppercase whitespace-nowrap ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="text-[11px] flex flex-col gap-1 text-light-on-surface-variant dark:text-on-surface-variant">
                      <p>
                        <strong className="text-light-on-surface dark:text-on-surface">Auth:</strong>{' '}
                        {s.authorizationStatus}
                      </p>
                      <p>
                        <strong className="text-light-on-surface dark:text-on-surface">Follower Stats:</strong>{' '}
                        {s.followerStatsAvailability}
                      </p>
                      <p>
                        <strong className="text-light-on-surface dark:text-on-surface">Permissions:</strong>{' '}
                        {s.permissions.join(' · ')}
                      </p>
                      {s.lastSuccessfulSyncAt && (
                        <p>
                          <strong className="text-light-on-surface dark:text-on-surface">Last Sync:</strong>{' '}
                          {formatDateDisplay(s.lastSuccessfulSyncAt)}
                        </p>
                      )}
                      {s.lastTestedAt && (
                        <p>
                          <strong className="text-light-on-surface dark:text-on-surface">Last Tested:</strong>{' '}
                          {new Date(s.lastTestedAt).toLocaleString()}
                          {typeof s.latencyMs === 'number' && s.latencyMs > 0 ? ` (${s.latencyMs}ms)` : ''}
                        </p>
                      )}
                      {s.lastError && (
                        <p className="text-error leading-snug">
                          <strong>Error:</strong> {s.lastError}
                        </p>
                      )}
                      {!s.lastError && s.lastMessage && (
                        <p className="text-primary dark:text-secondary leading-snug">
                          {s.lastMessage}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant dark:border-outline-variant">
                    <button
                      type="button"
                      disabled={isTesting}
                      onClick={() => void handleTestConnection(s.platform)}
                      className="nathlee-btn-primary h-8 px-3.5 text-[10px]"
                    >
                      <RefreshCw className={`w-3 h-3 ${isTesting ? 'animate-spin' : ''}`} />
                      <span>{isTesting ? 'Testing...' : 'Test Connection'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfigurePlatform(s.platform);
                        setTestTarget('');
                        setTestFeedback(null);
                      }}
                      className="nathlee-btn-secondary h-8 px-3.5 text-[10px]"
                    >
                      <Link2 className="w-3 h-3" />
                      <span>{s.configured ? 'Manage' : 'Configure'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Creator & Verification Management Table */}
      <section className="nathlee-card overflow-hidden">
        <div className="p-6 border-b border-light-outline-variant dark:border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-light-on-surface dark:text-on-surface uppercase">
              Creator &amp; Verification Management
            </h1>
            <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant mt-0.5">
              Connect social accounts, prevent duplicate platform IDs, run official API sync, and manage separate NATHLEE vs. platform verification states.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="nathlee-btn-primary h-10 px-4 text-[11px]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Creator Profile</span>
          </button>
        </div>

        {creators.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant">
              No creator records in Firestore yet. Click &quot;Add Creator Profile&quot; to register a real creator.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-outline-variant font-label text-xs font-semibold tracking-wider text-light-on-surface-variant dark:text-on-surface-variant uppercase">
                  <th className="py-3.5 px-6">Creator</th>
                  <th className="py-3.5 px-4">Connected Accounts</th>
                  <th className="py-3.5 px-4">NathLee Status</th>
                  <th className="py-3.5 px-4">Featured</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-outline-variant text-sm">
                {creators.map((creator) => (
                  <tr key={creator.id} className="hover:bg-light-surface-container/50 dark:hover:bg-surface-container/40 transition-colors">
                    <td className="py-4 px-6">
                      <Link
                        href={`/creators/${creator.handle}`}
                        className="font-title font-semibold text-light-on-surface dark:text-on-surface hover:text-accent"
                      >
                        {creator.name} (@{creator.handle})
                      </Link>
                      <p className="text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                        {creator.role} · Updated {formatDateDisplay(creator.updatedAt)}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-light-on-surface-variant dark:text-on-surface-variant tabular-nums whitespace-nowrap">
                      {creator.connections.length}{' '}
                      {creator.connections.length === 1 ? 'account' : 'accounts'}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`font-label text-xs font-semibold uppercase tracking-wider ${
                          creator.nathleeVerificationStatus === 'nathlee_verified'
                            ? 'text-primary dark:text-secondary'
                            : 'text-light-on-surface-variant dark:text-on-surface-variant'
                        }`}
                      >
                        {NATHLEE_VERIFICATION_LABELS[creator.nathleeVerificationStatus]}
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`font-label text-xs font-semibold uppercase tracking-wider ${
                          creator.featured
                            ? 'text-light-accent-text dark:text-accent'
                            : 'text-light-on-surface-variant dark:text-on-surface-variant'
                        }`}
                      >
                        {creator.featured ? 'Featured' : 'Standard'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openManageCreator(creator)}
                        className="nathlee-btn-primary h-9 px-4 text-[11px]"
                      >
                        Manage
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCreator(creator.id)}
                        aria-label={`Delete ${creator.name}`}
                        className="p-1.5 rounded-full border border-error/40 text-error hover:bg-error/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Creator Claims Queue */}
      <section className="nathlee-card overflow-hidden">
        <div className="p-6 border-b border-light-outline-variant dark:border-outline-variant">
          <h2 className="font-display text-3xl font-bold text-light-on-surface dark:text-on-surface uppercase">
            Creator Ownership Claims Queue
          </h2>
          <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant mt-0.5">
            Review submitted creator identity and social account ownership proofs before linking or verifying.
          </p>
        </div>

        {creatorClaims.length === 0 ? (
          <p className="p-6 text-sm text-light-on-surface-variant dark:text-on-surface-variant">
            No creator ownership claims submitted yet.
          </p>
        ) : (
          <div className="divide-y divide-light-outline-variant dark:divide-outline-variant">
            {creatorClaims.map((claim) => (
              <div key={claim.id} className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-label text-[11px] font-semibold uppercase tracking-wider">
                    <span className="text-secondary">{SOCIAL_PLATFORMS[claim.platform].label}</span>
                    <span aria-hidden="true">·</span>
                    <span>@{claim.requestedHandle}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        claim.status === 'approved'
                          ? 'text-primary dark:text-secondary'
                          : claim.status === 'rejected'
                          ? 'text-error'
                          : 'text-light-accent-text dark:text-accent'
                      }
                    >
                      {claim.status}
                    </span>
                  </div>
                  <h3 className="font-title text-base font-semibold mt-1">
                    {claim.displayName} — @{claim.platformUsername}
                  </h3>
                  <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant mt-0.5">
                    {claim.evidenceNote}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {isSafeExternalHref(claim.profileUrl) && (
                    <a
                      href={claim.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="nathlee-btn-secondary h-8 px-3.5 text-[10px]"
                    >
                      <span>Profile</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {claim.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => reviewCreatorClaim(claim.id, 'approved')}
                        className="nathlee-btn-primary h-9 px-4 text-[11px]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewCreatorClaim(claim.id, 'rejected')}
                        className="px-3.5 py-1.5 rounded-full border border-error/50 text-error font-label text-xs font-semibold uppercase hover:bg-error/10 cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Fan Content Showcase Manager */}
      <DiscoveryManager />

      <FanContentManager />

      {/* Pending Work Submissions Queue */}
      <section className="nathlee-card overflow-hidden">
        <div className="p-6 border-b border-light-outline-variant dark:border-outline-variant">
          <h2 className="font-display text-3xl font-bold text-light-on-surface dark:text-on-surface uppercase">
            Submissions Review Queue
          </h2>
          <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant mt-0.5">
            Approve community-submitted works to publish them to the Discover archive.
          </p>
        </div>

        {submissions.length === 0 ? (
          <p className="p-6 text-sm text-light-on-surface-variant dark:text-on-surface-variant">
            No work submissions awaiting review.
          </p>
        ) : (
          <div className="divide-y divide-light-outline-variant dark:divide-outline-variant">
            {submissions.map((sub) => (
              <div key={sub.id} className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-label text-[11px] font-semibold uppercase tracking-wider">
                    <span className="text-secondary">
                      {fanCategoryLabel(sub.fanCategory, sub.category)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>@{sub.creatorHandle}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sub.platform}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sub.submittedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        sub.status === 'approved'
                          ? 'text-primary dark:text-secondary'
                          : sub.status === 'rejected'
                          ? 'text-error'
                          : 'text-light-accent-text dark:text-accent'
                      }
                    >
                      {sub.status.replace('_', ' ')}
                    </span>
                    <span
                      className={
                        sub.permissionConfirmed
                          ? 'text-primary dark:text-secondary'
                          : 'text-error'
                      }
                    >
                      {sub.permissionConfirmed ? 'Permission confirmed' : 'Permission not confirmed'}
                    </span>
                  </div>
                  <h3 className="font-title text-base font-semibold mt-1">{sub.title}</h3>
                  <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant mt-0.5">
                    {sub.description}
                  </p>
                  {sub.creatorDisplayName && (
                    <p className="mt-1 text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                      Original creator: {sub.creatorDisplayName} (@{sub.creatorHandle})
                    </p>
                  )}
                  {sub.correctionNote && (
                    <p className="mt-1 text-xs text-light-accent-text dark:text-accent">
                      Note: {sub.correctionNote}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {isSafeExternalHref(sub.platformUrl) && (
                    <a
                      href={sub.platformUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="nathlee-btn-secondary h-8 px-3.5 text-[10px]"
                    >
                      <span>{sub.platform}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {sub.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => reviewSubmission(sub.id, 'approved')}
                        className="nathlee-btn-primary h-9 px-4 text-[11px]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve &amp; publish</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewSubmission(sub.id, 'needs_correction')}
                        className="px-3.5 py-1.5 rounded-full border border-light-outline text-light-on-surface-variant font-label text-xs font-semibold uppercase hover:bg-light-surface-container dark:border-outline dark:text-on-surface-variant dark:hover:bg-white/[0.05] cursor-pointer"
                      >
                        Request correction
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewSubmission(sub.id, 'rejected')}
                        className="px-3.5 py-1.5 rounded-full border border-error/50 text-error font-label text-xs font-semibold uppercase hover:bg-error/10 cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Admin Verification Audit Log */}
      {verificationRecords.length > 0 && (
        <section className="nathlee-card p-6 sm:p-7">
          <h2 className="font-display text-2xl font-bold uppercase mb-3">
            Immutable Verification &amp; Correction Log
          </h2>
          <ul className="divide-y divide-light-outline-variant dark:divide-outline-variant text-sm">
            {verificationRecords.slice(0, 15).map((rec) => (
              <li key={rec.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-label text-[11px] font-semibold uppercase text-secondary mr-2">
                    {rec.scope.replace('_', ' ')} · {rec.decision}
                  </span>
                  <span className="text-light-on-surface-variant dark:text-on-surface-variant">
                    {rec.evidenceNote}
                  </span>
                </div>
                <span className="font-label text-[10px] text-light-on-surface-variant dark:text-on-surface-variant tabular-nums">
                  {formatDateDisplay(rec.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Manage Creator & Connected Social Accounts Modal */}
      <AnimatePresence>
        {managingCreator && (
          <motion.div
            key="manage-creator-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 nathlee-modal-backdrop flex items-center justify-center p-4"
            onClick={() => setManagingCreatorId(null)}
          >
            <motion.div
              key="manage-creator-dialog"
              role="dialog"
              aria-modal="true"
              aria-label={`Manage ${managingCreator.name}`}
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl nathlee-modal-surface p-6 sm:p-7 max-h-[90vh] overflow-y-auto flex flex-col gap-6"
            >
            <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-outline-variant pb-3">
              <div>
                <span className="font-label text-xs font-semibold uppercase text-secondary">
                  @{managingCreator.handle}
                </span>
                <h2 className="font-display text-3xl font-bold uppercase">
                  Manage Creator &amp; Socials
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setManagingCreatorId(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-full border border-light-outline dark:border-outline flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Creator Identity & NathLee Verification */}
            <form onSubmit={handleSaveCreatorDetails} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-b border-light-outline-variant dark:border-outline-variant pb-6">
              <div>
                <label className="block font-label text-xs font-semibold uppercase mb-1">Display Name</label>
                <input
                  required
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-label text-xs font-semibold uppercase mb-1">Role / Discipline</label>
                <input
                  required
                  type="text"
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-label text-xs font-semibold uppercase mb-1">Location</label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-label text-xs font-semibold uppercase mb-1">
                  NathLee Verification Status
                </label>
                <select
                  value={editVerification}
                  onChange={(e) => setEditVerification(e.target.value as NathLeeVerificationStatus)}
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                >
                  <option value="unverified">Unverified</option>
                  <option value="pending">Awaiting Verification</option>
                  <option value="nathlee_verified">NathLee Verified</option>
                  <option value="rejected">Verification Rejected</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-label text-xs font-semibold uppercase mb-1">Biography</label>
                <textarea
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm resize-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-label text-xs font-semibold uppercase mb-1">
                  Audit Note (for verification changes)
                </label>
                <input
                  type="text"
                  value={editEvidenceNote}
                  onChange={(e) => setEditEvidenceNote(e.target.value)}
                  placeholder="How identity or ownership was reviewed..."
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={editFeatured}
                    onChange={(e) => setEditFeatured(e.target.checked)}
                    className="w-4 h-4 accent-primary"
                  />
                  <span>Featured in Directory &amp; Spotlight</span>
                </label>
                <button
                  type="submit"
                  className="nathlee-btn-primary h-10 px-5 text-[11px]"
                >
                  Save Creator Info
                </button>
              </div>
            </form>

            {/* Connected Social Accounts List */}
            <div className="flex flex-col gap-3">
              <h3 className="font-display text-2xl font-bold uppercase">
                Connected Social Accounts ({managingCreator.connections.length})
              </h3>
              {managingCreator.connections.length === 0 ? (
                <p className="text-sm text-light-on-surface-variant dark:text-on-surface-variant">
                  No accounts linked yet. Use the form below to connect an official external profile.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {managingCreator.connections.map((conn) => (
                    <div
                      key={conn.id}
                      className="rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low p-4 flex flex-col gap-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 font-label text-xs font-semibold uppercase">
                            <span>{SOCIAL_PLATFORMS[conn.platform].label}</span>
                            <span className="text-secondary">@{conn.username}</span>
                            <span className="text-light-on-surface-variant dark:text-on-surface-variant">
                              · ID: {conn.platformAccountId}
                            </span>
                          </div>
                          <p className="font-display text-2xl font-bold mt-1 tabular-nums">
                            {formatExactFollowerCount(conn.followerCount, conn.platform)}{' '}
                            <span className="font-label text-xs font-normal text-secondary uppercase">
                              ({conn.statsSourceLabel})
                            </span>
                          </p>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-label text-light-on-surface-variant dark:text-on-surface-variant mt-1">
                            <span>{PLATFORM_VERIFICATION_LABELS[conn.platformVerificationStatus]}</span>
                            <span>· {OWNERSHIP_STATUS_LABELS[conn.ownershipStatus]}</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {conn.lastStatsUpdatedAt ? formatDateDisplay(conn.lastStatsUpdatedAt) : 'Not yet updated'}
                            </span>
                          </div>
                          {conn.syncMessage && (
                            <p className="text-xs text-light-on-surface-variant dark:text-on-surface-variant mt-1">
                              {conn.syncMessage}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeSocialAccount(managingCreator.id, conn)}
                          aria-label={`Remove ${conn.platform} account`}
                          className="p-1.5 rounded-full border border-error/40 text-error hover:bg-error/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant dark:border-outline-variant">
                        <button
                          type="button"
                          disabled={syncingAccountId === conn.id}
                          onClick={() => handleSyncAccount(conn)}
                          className="nathlee-btn-primary h-9 px-4 text-[11px]"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${syncingAccountId === conn.id ? 'animate-spin' : ''}`} />
                          <span>{syncingAccountId === conn.id ? 'Syncing...' : 'Sync Official API'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setManualEdit({
                              creatorId: managingCreator.id,
                              account: conn,
                              countInput: conn.followerCount !== null ? String(conn.followerCount) : '',
                              source: 'admin_maintained',
                              note: '',
                            })
                          }
                          className="nathlee-btn-secondary h-9 px-4 text-[10px]"
                        >
                          Manual Correction
                        </button>
                        <select
                          aria-label="Account ownership status"
                          value={conn.ownershipStatus}
                          onChange={(e) =>
                            reviewSocialOwnership(
                              managingCreator.id,
                              conn,
                              e.target.value as OwnershipStatus,
                              `Ownership reviewed in Admin Console.`
                            )
                          }
                          className="rounded-full border border-light-outline dark:border-outline bg-light-surface dark:bg-surface-container px-3 py-1.5 font-label text-[11px] font-semibold uppercase"
                        >
                          <option value="pending_review">Ownership: Pending</option>
                          <option value="verified">Ownership: Verified</option>
                          <option value="rejected">Ownership: Rejected</option>
                          <option value="unverified">Ownership: Unverified</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Connect New Social Account Form */}
            <form
              onSubmit={handleConnectAccount}
              className="rounded-xl border border-light-outline dark:border-outline p-4 flex flex-col gap-3"
            >
              <div className="flex items-center gap-2 font-label text-xs font-semibold uppercase text-secondary">
                <Link2 className="w-4 h-4" />
                <span>Connect Social Media Account</span>
              </div>
              {connError && (
                <p className="text-xs text-error bg-error/10 border border-error/30 rounded-lg px-3 py-2">
                  {connError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={connPlatform}
                  onChange={(e) => setConnPlatform(e.target.value as SocialPlatformId)}
                  className="rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                >
                  {PLATFORM_LIST.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="text"
                  value={connUsername}
                  onChange={(e) => setConnUsername(e.target.value)}
                  placeholder="Username (without @)"
                  className="rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={connAccountId}
                  onChange={(e) => setConnAccountId(e.target.value)}
                  placeholder="Platform Account ID (optional)"
                  className="rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  type="url"
                  value={connUrl}
                  onChange={(e) => setConnUrl(e.target.value)}
                  placeholder={`https://... (${SOCIAL_PLATFORMS[connPlatform].label})`}
                  className="rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={connNote}
                  onChange={(e) => setConnNote(e.target.value)}
                  placeholder="Content note (optional)"
                  className="rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="number"
                  min={0}
                  value={connManualCount}
                  onChange={(e) => setConnManualCount(e.target.value)}
                  placeholder="Manual follower count (leave blank if unavailable)"
                  className="rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                />
                <select
                  value={connManualSource}
                  onChange={(e) => setConnManualSource(e.target.value as 'admin_maintained' | 'creator_submitted')}
                  className="rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                >
                  <option value="admin_maintained">Label: Admin-maintained (Manual)</option>
                  <option value="creator_submitted">Label: Manually provided (Creator)</option>
                </select>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="nathlee-btn-primary h-10 px-5 text-[11px]"
                >
                  Link Account
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manual Stats Correction Modal */}
      <AnimatePresence>
        {manualEdit && (
          <motion.div
            key="manual-edit-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[60] nathlee-modal-backdrop flex items-center justify-center p-4"
            onClick={() => setManualEdit(null)}
          >
            <motion.div
              key="manual-edit-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="Manual follower count correction"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md nathlee-modal-surface p-6 sm:p-7"
            >
            <h3 className="font-display text-2xl font-bold uppercase">
              Manual Stats Correction
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-on-surface-variant mt-1">
              Manually entered counts are strictly labeled as non-API records and logged in history. Leave blank to display &quot;Not available&quot;.
            </p>
            <form onSubmit={handleSaveManualStats} className="mt-4 flex flex-col gap-3">
              <input
                type="number"
                min={0}
                value={manualEdit.countInput}
                onChange={(e) => setManualEdit({ ...manualEdit, countInput: e.target.value })}
                placeholder="Exact follower count (or blank)"
                className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3.5 py-2 text-sm"
              />
              <select
                value={manualEdit.source}
                onChange={(e) =>
                  setManualEdit({
                    ...manualEdit,
                    source: e.target.value as 'admin_maintained' | 'creator_submitted',
                  })
                }
                className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3.5 py-2 text-sm"
              >
                <option value="admin_maintained">Admin-maintained (Manual)</option>
                <option value="creator_submitted">Manually provided (Creator)</option>
              </select>
              <input
                type="text"
                value={manualEdit.note}
                onChange={(e) => setManualEdit({ ...manualEdit, note: e.target.value })}
                placeholder="Reason / verification note"
                className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3.5 py-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManualEdit(null)}
                  className="nathlee-btn-secondary h-9 px-4 text-[11px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="nathlee-btn-primary h-10 px-5 text-[11px]"
                >
                  Save Record
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Creator Modal */}
      <AnimatePresence>
        {addModalOpen && (
          <motion.div
            key="add-creator-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 nathlee-modal-backdrop flex items-center justify-center p-4"
            onClick={() => setAddModalOpen(false)}
          >
            <motion.div
              key="add-creator-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="Add Creator Profile"
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md nathlee-modal-surface p-6 sm:p-7 max-h-[90vh] overflow-y-auto"
            >
            <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-outline-variant pb-3 mb-4">
              <h2 className="font-display text-3xl font-bold uppercase">Add Creator Profile</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full border border-light-outline dark:border-outline flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddCreator} className="flex flex-col gap-3.5">
              <div>
                <label className="block font-label text-xs font-semibold uppercase tracking-wider mb-1">
                  Real Display Name
                </label>
                <input
                  required
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Creator display name"
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-label text-xs font-semibold uppercase tracking-wider mb-1">
                    Handle
                  </label>
                  <input
                    required
                    type="text"
                    value={newHandle}
                    onChange={(e) => setNewHandle(e.target.value)}
                    placeholder="handle"
                    className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-label text-xs font-semibold uppercase tracking-wider mb-1">
                    Discipline
                  </label>
                  <select
                    value={newRoleFilter}
                    onChange={(e) => {
                      const val = e.target.value as Creator['roleFilter'];
                      setNewRoleFilter(val);
                      const labels: Record<Creator['roleFilter'], string> = {
                        director: 'Creative Director',
                        editor: 'Video Editor',
                        designer: 'Graphic Designer',
                        writer: 'AU Writer',
                        artist: 'Digital Artist',
                      };
                      setNewRole(labels[val]);
                    }}
                    className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3 py-2 text-sm"
                  >
                    <option value="director">Director</option>
                    <option value="editor">Editor</option>
                    <option value="designer">Designer</option>
                    <option value="writer">Writer</option>
                    <option value="artist">Artist</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-label text-xs font-semibold uppercase tracking-wider mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="City, Country (optional)"
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-label text-xs font-semibold uppercase tracking-wider mb-1">
                  Biography
                </label>
                <textarea
                  rows={2}
                  value={newBio}
                  onChange={(e) => setNewBio(e.target.value)}
                  placeholder="Short verified bio (optional)"
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3.5 py-2 text-sm resize-none"
                />
              </div>
              <div>
                <label className="block font-label text-xs font-semibold uppercase tracking-wider mb-1">
                  Private Contact Email (Admin-Only PII)
                </label>
                <input
                  type="email"
                  value={newContactEmail}
                  onChange={(e) => setNewContactEmail(e.target.value)}
                  placeholder="Stored securely in isolated private record"
                  className="w-full rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3.5 py-2 text-sm"
                />
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                New profiles always start as Unverified. Link social accounts and review ownership proof inside Manage.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="nathlee-btn-secondary h-9 px-4 text-[11px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="nathlee-btn-primary h-10 px-5 text-[11px]"
                >
                  Create Profile
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Configure & Test Platform API Modal */}
      <AnimatePresence>
        {configuringApi && (
          <motion.div
            key="configure-api-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setConfigurePlatform(null)}
            className="fixed inset-0 z-50 nathlee-modal-backdrop flex items-center justify-center p-4"
          >
            <motion.div
              key="configure-api-dialog"
              role="dialog"
              aria-modal="true"
              aria-label={`${configuringApi.label} API Configuration`}
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl nathlee-modal-surface p-6 sm:p-7 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
            >
            <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant dark:border-outline-variant pb-3">
              <div>
                <h2 className="font-display text-3xl font-bold uppercase text-light-on-surface dark:text-on-surface">
                  {configuringApi.label} — {configuringApi.apiName}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-on-surface-variant mt-0.5">
                  {configuringApi.authMethodLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfigurePlatform(null)}
                className="p-1.5 rounded-full hover:bg-light-background dark:hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full border font-label text-[10px] font-semibold uppercase ${
                  CONNECTION_STATUS_DISPLAY[configuringApi.connectionStatus].className
                }`}
              >
                {CONNECTION_STATUS_DISPLAY[configuringApi.connectionStatus].label}
              </span>
              {configuringApi.requiresPaidPlan && (
                <span className="px-2.5 py-0.5 rounded-full border border-accent/40 font-label text-[10px] font-semibold uppercase text-light-accent-text dark:text-accent">
                  Paid Tier Required
                </span>
              )}
              {configuringApi.requiresApproval && (
                <span className="px-2.5 py-0.5 rounded-full border border-accent/40 font-label text-[10px] font-semibold uppercase text-light-accent-text dark:text-accent">
                  Developer Approval Required
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2 text-xs">
              <p className="font-label font-semibold uppercase tracking-wider text-light-on-surface dark:text-on-surface">
                Required Server-Side Environment Variables (AI Studio Secrets)
              </p>
              <div className="flex flex-wrap gap-2">
                {configuringApi.requiredEnvVars.map((envVar) => (
                  <code
                    key={envVar}
                    className="px-2.5 py-1 rounded-md border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low font-mono text-[11px]"
                  >
                    {envVar}
                  </code>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 text-xs">
              <p className="font-label font-semibold uppercase tracking-wider text-light-on-surface dark:text-on-surface">
                Setup Steps
              </p>
              <ol className="list-decimal list-inside flex flex-col gap-1.5 text-light-on-surface-variant dark:text-on-surface-variant">
                {configuringApi.setupSteps.map((step, i) => (
                  <li key={i} className="leading-snug">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-wrap gap-2">
              {isSafeExternalHref(configuringApi.developerPortalUrl) && (
                <a
                  href={configuringApi.developerPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nathlee-btn-secondary h-9 px-4 text-[11px]"
                >
                  <span>Official Developer Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {isSafeExternalHref(configuringApi.docsUrl) && (
                <a
                  href={configuringApi.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nathlee-btn-secondary h-9 px-4 text-[11px]"
                >
                  <span>API Documentation</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            <div className="pt-3 border-t border-light-outline-variant dark:border-outline-variant flex flex-col gap-2.5">
              <label className="font-label text-xs font-semibold uppercase tracking-wider">
                Live Connection Test (Optional Handle / Channel ID)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={testTarget}
                  onChange={(e) => setTestTarget(e.target.value)}
                  placeholder={
                    configuringApi.platform === 'youtube'
                      ? '@handle, UC... channel ID, or leave blank'
                      : 'Optional test username (or leave blank)'
                  }
                  className="flex-1 rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low px-3.5 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={testingPlatform === configuringApi.platform}
                  onClick={() => void handleTestConnection(configuringApi.platform, testTarget)}
                  className="nathlee-btn-primary h-10 px-5 text-[11px]"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      testingPlatform === configuringApi.platform ? 'animate-spin' : ''
                    }`}
                  />
                  <span>
                    {testingPlatform === configuringApi.platform ? 'Testing...' : 'Test Connection'}
                  </span>
                </button>
              </div>
              {testFeedback && (
                <p className="text-xs rounded-lg border border-light-outline dark:border-outline bg-light-background dark:bg-surface-container-low p-3 text-light-on-surface dark:text-on-surface">
                  {testFeedback}
                </p>
              )}
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
