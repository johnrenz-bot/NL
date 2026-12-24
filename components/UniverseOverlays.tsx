'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  BadgeCheck,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Link2,
  LogIn,
  LogOut,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useUniverse } from '@/components/UniverseContext';
import { useI18n } from '@/components/I18nContext';
import { ArtworkFrame } from '@/components/ArtworkFrame';
import { PlatformMark } from '@/components/fancontent/PlatformMark';
import { FanContentViewer } from '@/components/fancontent/FanContentViewer';
import { EDITORIAL_EASE } from '@/components/EditorialMotion';
import { Modal, Drawer } from '@/components/ui/Modal';
import {
  buildExternalKey,
  detectSocialPost,
  FAN_CONTENT_CATEGORIES,
  isArchivePlatform,
  isFanContentCreation,
} from '@/lib/fanContent';
import {
  isSafeExternalHref,
  PLATFORM_LIST,
  SocialPlatformId,
} from '@/lib/socialPlatforms';

function SignInPrompt({
  icon,
  text,
  onSignIn,
}: {
  icon: React.ReactNode;
  text: string;
  onSignIn: () => void | Promise<void>;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center gap-5 px-6 py-10 text-center sm:px-10">
      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-light-outline bg-light-background text-primary shadow-sm dark:border-outline dark:bg-surface-container-low dark:text-accent">
        {icon}
      </span>
      <p className="max-w-sm text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
        {text}
      </p>
      <button type="button" onClick={() => void onSignIn()} className="nathlee-btn-primary h-11 px-6 text-[11px]">
        <LogIn className="h-4 w-4" />
        <span>{t('common.signInGoogle')}</span>
      </button>
    </div>
  );
}

function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-xl border border-error/35 bg-error/10 px-3.5 py-2.5 text-xs leading-relaxed text-light-on-surface dark:text-on-surface"
    >
      {message}
    </div>
  );
}

export function UniverseOverlays() {
  const {
    user,
    isAdmin,
    signIn,
    signOut,
    submitModalOpen,
    setSubmitModalOpen,
    claimModalOpen,
    setClaimModalOpen,
    shelfOpen,
    setShelfOpen,
    activeCreation,
    activeCreationList,
    setActiveCreation,
    creations,
    savedIds,
    toggleSave,
    isSaved,
    addSubmission,
    uploadFanMedia,
    submitCreatorClaim,
    toastMessage,
    showToast,
  } = useUniverse();

  // Submit Creation form
  const [submitMode, setSubmitMode] = useState<'upload' | 'link'>('upload');
  const [title, setTitle] = useState('');
  const [creatorHandle, setCreatorHandle] = useState('');
  const [fanCategory, setFanCategory] = useState('video-reel');
  const [platform, setPlatform] = useState('X / Twitter');
  const [platformUrl, setPlatformUrl] = useState('');
  const [creatorDisplayName, setCreatorDisplayName] = useState('');
  const [creatorAvatarUrl, setCreatorAvatarUrl] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [permissionConfirmed, setPermissionConfirmed] = useState(false);
  const [description, setDescription] = useState('');
  const [submittingWork, setSubmittingWork] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Creator Verification Claim form
  const [claimName, setClaimName] = useState('');
  const [claimHandle, setClaimHandle] = useState('');
  const [claimRole, setClaimRole] = useState('Video Editor');
  const [claimPlatform, setClaimPlatform] = useState<SocialPlatformId>('x');
  const [claimUsername, setClaimUsername] = useState('');
  const [claimUrl, setClaimUrl] = useState('');
  const [claimEvidence, setClaimEvidence] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [claimError, setClaimError] = useState('');

  const [copied, setCopied] = useState(false);
  const submitFileRef = useRef<HTMLInputElement>(null);

  const savedCreations = savedIds
    .map((id) => creations.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const memberHandle =
    (user?.displayName || user?.email?.split('@')[0] || 'nathlee-member')
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '')
      .slice(0, 40) || 'nathlee-member';

  const detectedLink = detectSocialPost(platformUrl);

  const handleUrlChange = (value: string) => {
    setPlatformUrl(value);
    const detected = detectSocialPost(value);
    if (detected) {
      setPlatform(detected.platformLabel);
      if (detected.username) setCreatorHandle(detected.username);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingWork) return;
    if (!title.trim()) {
      setSubmitError('Please add a title for the creation.');
      return;
    }
    if (submitMode === 'link') {
      if (!platformUrl.trim() || !platformUrl.trim().startsWith('https://')) {
        setSubmitError('Paste a valid https:// link to the original post.');
        return;
      }
      const linkPlatform = detectSocialPost(platformUrl);
      if (!linkPlatform) {
        setSubmitError('Paste a TikTok, Instagram, or X post link - or upload the original file.');
        return;
      }
      if (!isArchivePlatform(linkPlatform.platform)) {
        setSubmitError(
          `The archive accepts TikTok, Instagram, and X links only. Upload original work instead.`
        );
        return;
      }
      if (!creatorHandle.trim()) {
        setSubmitError('Add the original creator handle - links are credited to them, not to you.');
        return;
      }
    } else if (!mediaFile) {
      setSubmitError('Choose an image or video file to upload.');
      return;
    }
    if (!permissionConfirmed) {
      setSubmitError('Please confirm you have permission to submit this work.');
      return;
    }

    setSubmitError('');
    setSubmittingWork(true);
    try {
      let mediaUrl: string | undefined;
      let mediaKind: 'image' | 'video' | undefined;

      if (submitMode === 'upload' && mediaFile) {
        const uploaded = await uploadFanMedia(mediaFile);
        if (!uploaded) {
          setSubmitError('The upload failed. Try a smaller file or paste a public media URL.');
          return;
        }
        mediaUrl = uploaded;
        mediaKind = mediaFile.type.startsWith('video/') ? 'video' : 'image';
      }

      const option =
        FAN_CONTENT_CATEGORIES.find((item) => item.id === fanCategory) || FAN_CONTENT_CATEGORIES[0];
      const detected = detectSocialPost(platformUrl);
      const externalKey =
        detected?.postId ? buildExternalKey(detected.platform, detected.postId) : undefined;

      const ok = await addSubmission({
        title: title.trim(),
        creatorHandle: submitMode === 'link' ? creatorHandle.trim().replace(/^@/, '') : memberHandle,
        category: option.creationCategory,
        platform:
          submitMode === 'link' ? detected?.platformLabel || platform : 'NathLee Community Upload',
        platformUrl: submitMode === 'link' ? platformUrl.trim() : mediaUrl || '',
        description: description.trim() || `${option.label} submitted to the NathLee showcase.`,
        fanCategory,
        sourceType: submitMode === 'link' ? 'external' : 'upload',
        platformId: submitMode === 'link' ? detected?.platform : undefined,
        externalPostId: detected?.postId || undefined,
        externalKey,
        creatorDisplayName:
          submitMode === 'link'
            ? creatorDisplayName.trim() || undefined
            : user?.displayName || undefined,
        creatorAvatarUrl:
          submitMode === 'link'
            ? creatorAvatarUrl.trim() || undefined
            : user?.photoURL || undefined,
        creatorProfileUrl: detected?.profileUrl || undefined,
        mediaUrl,
        mediaKind: submitMode === 'link' ? 'embed' : mediaKind,
        permissionConfirmed: true,
        submittedByHandle: memberHandle,
      });
      if (ok) {
        setTitle('');
        setCreatorHandle('');
        setCreatorDisplayName('');
        setCreatorAvatarUrl('');
        setPlatformUrl('');
        setDescription('');
        setMediaFile(null);
        if (submitFileRef.current) submitFileRef.current.value = '';
        setPermissionConfirmed(false);
        setSubmitModalOpen(false);
      } else {
        setSubmitError('We could not send your submission. Please check the details and try again.');
      }
    } catch {
      setSubmitError('Something went wrong while sending your submission. Please try again.');
    } finally {
      setSubmittingWork(false);
    }
  };

  const handleClaimForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingClaim) return;
    if (!claimName.trim() || !claimHandle.trim() || !claimUsername.trim() || !claimUrl.trim()) {
      setClaimError('Please complete your name, handle, platform username, and profile URL.');
      return;
    }
    if (!claimUrl.trim().startsWith('https://')) {
      setClaimError('The profile URL must start with https://');
      return;
    }
    setClaimError('');
    setSubmittingClaim(true);
    try {
      const ok = await submitCreatorClaim({
        displayName: claimName.trim(),
        requestedHandle: claimHandle.trim(),
        role: claimRole.trim(),
        platform: claimPlatform,
        platformUsername: claimUsername.trim(),
        profileUrl: claimUrl.trim(),
        evidenceNote:
          claimEvidence.trim() ||
          'Creator requested manual ownership review by NATHLEE administrators.',
      });
      if (ok) {
        setClaimName('');
        setClaimHandle('');
        setClaimUsername('');
        setClaimUrl('');
        setClaimEvidence('');
        setClaimModalOpen(false);
      } else {
        setClaimError('We could not submit your verification request. Please check the details.');
      }
    } catch {
      setClaimError('Something went wrong while sending your request. Please try again.');
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleCopyCredit = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast('Attribution credit copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Copy unavailable in this browser');
    }
  };

  return (
    <>
      {/* Submit Creation Modal */}
      <Modal
        open={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        size="lg"
        eyebrow="Archive Submission"
        title="Submit Creation"
        label="Submit a creation"
      >
        {!user ? (
          <SignInPrompt
            icon={<ShieldCheck className="h-6 w-6" />}
            text="Sign in with Google so your submission is tied to your account and can be reviewed before it appears in the archive."
            onSignIn={signIn}
          />
        ) : (
          <form onSubmit={handleSubmitForm} className="flex flex-col gap-4 px-5 py-5 sm:px-7 sm:py-6" noValidate>
            <div
              role="tablist"
              aria-label="Submission type"
              className="grid grid-cols-2 gap-1 rounded-full border border-light-outline-variant bg-light-surface-container/60 p-1 dark:border-outline-variant dark:bg-white/[0.03]"
            >
              {[
                { id: 'upload' as const, label: 'Upload original', icon: Upload },
                { id: 'link' as const, label: 'Link a social post', icon: Link2 },
              ].map((mode) => {
                const Icon = mode.icon;
                const active = submitMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSubmitMode(mode.id)}
                    className={`inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-full font-label text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                      active
                        ? 'bg-[#0A0A0A] text-white shadow-sm dark:bg-white dark:text-[#0A0A0A]'
                        : 'text-light-on-surface-variant hover:text-light-on-surface dark:text-on-surface-variant dark:hover:text-on-surface'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {mode.label}
                  </button>
                );
              })}
            </div>

            {submitMode === 'upload' ? (
              <>
                <div>
                  <label htmlFor="submit-file" className="nathlee-field-label">
                    Media File · image or video, max 25 MB
                  </label>
                  <input
                    ref={submitFileRef}
                    id="submit-file"
                    type="file"
                    accept="image/*,video/*"
                    onChange={(event) => setMediaFile(event.target.files?.[0] ?? null)}
                    className="nathlee-input !h-auto !py-2.5 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-primary file:px-3 file:py-1.5 file:font-label file:text-[10px] file:font-semibold file:uppercase file:tracking-[0.1em] file:text-on-primary dark:file:bg-accent dark:file:text-on-accent"
                  />
                  {mediaFile && (
                    <p className="mt-1.5 text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                      {mediaFile.name} · {(mediaFile.size / 1024 / 1024).toFixed(1)} MB
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-light-outline-variant bg-light-surface-container/60 px-3.5 py-3 dark:border-outline-variant dark:bg-white/[0.025]">
                  <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-nath-mint/80 to-[#4ADE80]/50 font-display text-xs font-extrabold uppercase text-[#0A0A0A]">
                    {memberHandle.slice(0, 2)}
                    {user?.photoURL && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.photoURL}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                  </span>
                  <div className="min-w-0">
                    <span className="block font-label text-[9px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">
                      Submitting as
                    </span>
                    <span className="block truncate font-title text-sm font-semibold text-light-on-surface dark:text-on-surface">
                      @{memberHandle}
                      {user?.displayName ? ` · ${user.displayName}` : ''}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="submit-url" className="nathlee-field-label">
                    Original Post Link · TikTok, Instagram or X
                  </label>
                  <input
                    id="submit-url"
                    type="url"
                    value={platformUrl}
                    onChange={(event) => handleUrlChange(event.target.value)}
                    placeholder="https://x.com/creator/status/..."
                    className="nathlee-input"
                  />
                  {detectedLink && platformUrl.trim() && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.1em]">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant px-2.5 py-1 text-light-on-surface dark:border-outline-variant dark:text-on-surface">
                        <PlatformMark platform={detectedLink.platform} className="h-3 w-3" />
                        {detectedLink.platformLabel}
                      </span>
                      <span
                        className={
                          detectedLink.canEmbed
                            ? 'text-primary dark:text-secondary'
                            : 'text-light-accent-text dark:text-accent'
                        }
                      >
                        {detectedLink.canEmbed
                          ? 'Official embed available'
                          : 'Embed unavailable - the source link will still be shown'}
                      </span>
                    </div>
                  )}
                  {detectedLink && platformUrl.trim() && !isArchivePlatform(detectedLink.platform) && (
                    <p className="mt-2 text-xs leading-relaxed text-light-accent-text dark:text-accent">
                      {detectedLink.platformLabel} links are not part of this archive. Use TikTok,
                      Instagram, or X - or upload the original file.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="submit-handle" className="nathlee-field-label">
                      Original Creator Handle
                    </label>
                    <input
                      id="submit-handle"
                      type="text"
                      value={creatorHandle}
                      onChange={(event) => setCreatorHandle(event.target.value)}
                      placeholder="username (no @)"
                      className="nathlee-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="submit-display" className="nathlee-field-label">
                      Creator Display Name · optional
                    </label>
                    <input
                      id="submit-display"
                      type="text"
                      value={creatorDisplayName}
                      onChange={(event) => setCreatorDisplayName(event.target.value)}
                      placeholder="As shown on the original post"
                      className="nathlee-input"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="submit-avatar" className="nathlee-field-label">
                    Creator Avatar URL · optional
                  </label>
                  <input
                    id="submit-avatar"
                    type="url"
                    value={creatorAvatarUrl}
                    onChange={(event) => setCreatorAvatarUrl(event.target.value)}
                    placeholder="https://... (leave blank if unknown)"
                    className="nathlee-input"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="submit-title" className="nathlee-field-label">
                Work Title
              </label>
              <input
                id="submit-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Exact title of the original work"
                className="nathlee-input"
              />
            </div>

            <div>
              <label htmlFor="submit-category" className="nathlee-field-label">
                Content Category
              </label>
              <select
                id="submit-category"
                value={fanCategory}
                onChange={(event) => setFanCategory(event.target.value)}
                className="nathlee-input"
              >
                {FAN_CONTENT_CATEGORIES.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="submit-description" className="nathlee-field-label">
                Short Synopsis / Credits
              </label>
              <textarea
                id="submit-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the work and credit original collaborators..."
                className="nathlee-textarea resize-none"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-light-outline-variant bg-light-surface-container/60 px-3.5 py-3 text-xs leading-relaxed text-light-on-surface-variant dark:border-outline-variant dark:bg-white/[0.025] dark:text-on-surface-variant">
              <input
                type="checkbox"
                checked={permissionConfirmed}
                onChange={(event) => setPermissionConfirmed(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#5E9E6F]"
              />
              <span>
                I confirm I have permission to submit this work, that the creator attribution is
                accurate, and that I am not claiming someone else&apos;s work as my own.
              </span>
            </label>

            <div className="flex items-start gap-2.5 rounded-xl border border-light-outline-variant bg-light-surface-container/60 px-3.5 py-3 text-xs leading-relaxed text-light-on-surface-variant dark:border-outline-variant dark:bg-white/[0.025] dark:text-on-surface-variant">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary dark:text-secondary" />
              <span>
                All submissions start as pending and require administrator review before appearing
                in the public archive.
              </span>
            </div>

            <FormError message={submitError} />

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                className="nathlee-btn-secondary h-11 px-5 text-[11px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingWork}
                aria-busy={submittingWork}
                className={`nathlee-btn-primary relative h-11 px-6 text-[11px] ${submittingWork ? 'is-loading' : ''}`}
              >
                {submittingWork ? 'Sending…' : 'Send for Review'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Creator Verification / Profile Claim Modal */}
      <Modal
        open={claimModalOpen}
        onClose={() => setClaimModalOpen(false)}
        size="lg"
        eyebrow="Creator Onboarding"
        title="Claim Creator Profile"
        label="Request creator profile verification"
      >
        {!user ? (
          <SignInPrompt
            icon={<BadgeCheck className="h-6 w-6" />}
            text="Sign in with Google to submit your real creator profile and external social account for NATHLEE ownership review."
            onSignIn={signIn}
          />
        ) : (
          <form onSubmit={handleClaimForm} className="flex flex-col gap-4 px-5 py-5 sm:px-7 sm:py-6" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="claim-name" className="nathlee-field-label">
                  Real Display Name
                </label>
                <input
                  id="claim-name"
                  required
                  type="text"
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  placeholder="Your public creator name"
                  className="nathlee-input"
                />
              </div>
              <div>
                <label htmlFor="claim-handle" className="nathlee-field-label">
                  NATHLEE Handle
                </label>
                <input
                  id="claim-handle"
                  required
                  type="text"
                  value={claimHandle}
                  onChange={(e) => setClaimHandle(e.target.value)}
                  placeholder="yourhandle"
                  className="nathlee-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="claim-role" className="nathlee-field-label">
                  Primary Discipline
                </label>
                <input
                  id="claim-role"
                  required
                  type="text"
                  value={claimRole}
                  onChange={(e) => setClaimRole(e.target.value)}
                  placeholder="e.g., Video Editor"
                  className="nathlee-input"
                />
              </div>
              <div>
                <label htmlFor="claim-platform" className="nathlee-field-label">
                  Social Platform
                </label>
                <select
                  id="claim-platform"
                  value={claimPlatform}
                  onChange={(e) => setClaimPlatform(e.target.value as SocialPlatformId)}
                  className="nathlee-input"
                >
                  {PLATFORM_LIST.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="claim-username" className="nathlee-field-label">
                  Platform Username
                </label>
                <input
                  id="claim-username"
                  required
                  type="text"
                  value={claimUsername}
                  onChange={(e) => setClaimUsername(e.target.value)}
                  placeholder="@username"
                  className="nathlee-input"
                />
              </div>
              <div>
                <label htmlFor="claim-url" className="nathlee-field-label">
                  Original Profile URL
                </label>
                <input
                  id="claim-url"
                  required
                  type="url"
                  value={claimUrl}
                  onChange={(e) => setClaimUrl(e.target.value)}
                  placeholder="https://..."
                  className="nathlee-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="claim-evidence" className="nathlee-field-label">
                Ownership Verification Note
              </label>
              <textarea
                id="claim-evidence"
                rows={3}
                value={claimEvidence}
                onChange={(e) => setClaimEvidence(e.target.value)}
                placeholder="Explain how admins can confirm ownership (e.g., bio link, pinned verification post, or portfolio backlink)."
                className="nathlee-textarea resize-none"
              />
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-light-outline-variant bg-light-surface-container/60 px-3.5 py-3 text-xs leading-relaxed text-light-on-surface-variant dark:border-outline-variant dark:bg-white/[0.025] dark:text-on-surface-variant">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary dark:text-secondary" />
              <span>
                Submitting a request never grants verification automatically. Follower counts come
                only from official platform data or are clearly labeled as manually reviewed.
              </span>
            </div>

            <FormError message={claimError} />

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setClaimModalOpen(false)}
                className="nathlee-btn-secondary h-11 px-5 text-[11px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingClaim}
                aria-busy={submittingClaim}
                className={`nathlee-btn-primary relative h-11 px-6 text-[11px] ${submittingClaim ? 'is-loading' : ''}`}
              >
                {submittingClaim ? 'Sending…' : 'Request Verification'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Saved Shelf & Account Drawer */}
      <Drawer
        open={shelfOpen}
        onClose={() => setShelfOpen(false)}
        label="Saved shelf"
        width="max-w-md"
      >
        <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant px-6 py-5 dark:border-outline-variant">
          <div>
            <span className="nathlee-eyebrow">Local Archive Shelf</span>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase leading-none text-light-on-surface tabular-nums dark:text-on-surface">
              Saved Works ({savedCreations.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShelfOpen(false)}
            aria-label="Close shelf drawer"
            className="nathlee-btn-icon shrink-0"
          >
            <span aria-hidden="true" className="text-lg leading-none">×</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5">
          {savedCreations.length === 0 ? (
            <div className="flex flex-col items-center gap-3.5 px-4 py-14 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl border border-light-outline bg-light-background text-light-on-surface-variant dark:border-outline dark:bg-surface-container-low dark:text-on-surface-variant">
                <Bookmark className="h-6 w-6" />
              </span>
              <p className="font-display text-2xl font-bold uppercase text-light-on-surface dark:text-on-surface">
                Your shelf is waiting
              </p>
              <p className="max-w-xs text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                Save stories, edits, or designs across the archive to keep them here — even after you close the tab.
              </p>
              <Link
                href="/discover"
                onClick={() => setShelfOpen(false)}
                className="nathlee-btn-primary mt-2 h-10 px-5 text-[11px]"
              >
                Explore Archive
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {savedCreations.map((item) => (
                <div
                  key={item.id}
                  className="group flex gap-3.5 rounded-2xl border border-light-outline-variant bg-light-background/70 p-2.5 transition-colors hover:border-light-accent-text/35 dark:border-white/[0.07] dark:bg-white/[0.025] dark:hover:border-accent/35"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShelfOpen(false);
                      setActiveCreation(item);
                    }}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-xl cursor-pointer"
                    aria-label={`Open ${item.title}`}
                  >
                    <ArtworkFrame
                      src={item.image}
                      alt={item.title}
                      variant={item.posterVariant}
                      code={item.posterCode}
                    />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                    <div>
                      <span className="font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-secondary">
                        {item.categoryLabel} · @{item.creatorHandle}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShelfOpen(false);
                          setActiveCreation(item);
                        }}
                        className="mt-0.5 block w-full truncate text-left font-title text-sm font-semibold text-light-on-surface transition-colors hover:text-light-accent-text dark:text-on-surface dark:hover:text-accent cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {isSafeExternalHref(item.platformUrl) ? (
                        <a
                          href={item.platformUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-label text-[10px] font-semibold uppercase tracking-wider text-light-accent-text hover:underline dark:text-accent"
                        >
                          <span>{item.platform}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSave(item.id)}
                        aria-label={`Remove ${item.title} from shelf`}
                        className="grid h-8 w-8 place-items-center rounded-full text-light-on-surface-variant transition-colors hover:bg-error/10 hover:text-error dark:text-on-surface-variant cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2.5 border-t border-light-outline-variant px-5 py-5 dark:border-outline-variant">
          {user ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-light-outline-variant bg-light-surface-container/50 p-3 dark:border-white/[0.07] dark:bg-white/[0.025]">
              <div className="min-w-0">
                <p className="truncate font-title text-sm font-semibold text-light-on-surface dark:text-on-surface">
                  {user.displayName || 'Signed-in Account'}
                </p>
                <p className="truncate text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                  {user.email} {isAdmin ? '· Admin' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="nathlee-btn-secondary h-9 shrink-0 px-3 !text-[10px]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              className="nathlee-btn-primary h-11 w-full px-5 text-[11px]"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign in with Google</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setShelfOpen(false);
                setClaimModalOpen(true);
              }}
              className="nathlee-btn-secondary h-10 px-3 !text-[10px]"
            >
              Claim Profile
            </button>
            <Link
              href="/admin"
              onClick={() => setShelfOpen(false)}
              className="nathlee-btn-secondary h-10 px-3 !text-[10px]"
            >
              Admin Desk
            </Link>
          </div>
        </div>
      </Drawer>

      {/* Fullscreen fan-content media viewer */}
      <AnimatePresence>
        {activeCreation && isFanContentCreation(activeCreation) && (
          <FanContentViewer
            key={activeCreation.id}
            creation={activeCreation}
            queue={activeCreationList}
            onNavigate={(next) => setActiveCreation(next)}
            onClose={() => setActiveCreation(null)}
            saved={isSaved(activeCreation.id)}
            onToggleSave={() => toggleSave(activeCreation.id)}
          />
        )}
      </AnimatePresence>

      {/* Fullscreen Creation Detail Lightbox (non-showcase dossiers) */}
      <Modal
        open={Boolean(activeCreation) && !(activeCreation && isFanContentCreation(activeCreation))}
        onClose={() => setActiveCreation(null)}
        label={activeCreation?.title || 'Creation details'}
        size="2xl"
        hideClose
        className="!p-0 overflow-hidden"
      >
        {activeCreation && (
          <div className="grid max-h-[90dvh] grid-cols-1 md:grid-cols-12">
            <div className="relative min-h-[240px] bg-background md:col-span-7 md:min-h-[440px]">
              <ArtworkFrame
                src={activeCreation.image}
                alt={activeCreation.title}
                variant={activeCreation.posterVariant}
                code={activeCreation.posterCode}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/20 bg-black/45 px-3 py-1 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-md">
                  {activeCreation.categoryLabel}
                </span>
                {activeCreation.duration && (
                  <span className="rounded-full border border-white/20 bg-black/45 px-2.5 py-1 font-label text-[10px] font-semibold tabular-nums text-white backdrop-blur-md">
                    {activeCreation.duration}
                  </span>
                )}
              </div>
              <span className="absolute bottom-4 left-4 font-editorial text-2xl italic text-white/85">
                {activeCreation.platform}
              </span>
            </div>

            <div className="flex max-h-[calc(90dvh-240px)] flex-col justify-between gap-6 overflow-y-auto p-5 md:col-span-5 md:max-h-[90dvh] md:p-7">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="font-label text-[11px] font-semibold uppercase tracking-[0.16em] text-light-accent-text dark:text-accent">
                    {activeCreation.fandom} · {activeCreation.platform}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCreation(null)}
                    aria-label="Close lightbox"
                    className="nathlee-btn-icon !h-9 !w-9 shrink-0"
                  >
                    <span aria-hidden="true" className="text-lg leading-none">×</span>
                  </button>
                </div>

                <h2
                  className={`mt-3 text-light-on-surface dark:text-on-surface ${
                    activeCreation.category === 'story' || activeCreation.category === 'wattpad'
                      ? 'font-editorial text-3xl font-semibold leading-tight sm:text-4xl'
                      : 'font-display text-4xl font-bold uppercase leading-[0.95]'
                  }`}
                >
                  {activeCreation.title}
                </h2>

                <p className="mt-2.5 font-label text-xs font-semibold uppercase tracking-[0.08em] text-secondary">
                  By{' '}
                  <Link
                    href={`/creators/${activeCreation.creatorHandle}`}
                    onClick={() => setActiveCreation(null)}
                    className="underline-offset-4 hover:text-light-accent-text hover:underline dark:hover:text-accent"
                  >
                    @{activeCreation.creatorHandle}
                  </Link>
                </p>

                <p className="mt-4 text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                  {activeCreation.description}
                </p>

                <div className="mt-5 flex items-center gap-5 border-t border-light-outline-variant pt-4 text-xs text-light-on-surface-variant tabular-nums dark:border-outline-variant dark:text-on-surface-variant">
                  <span>
                    <strong className="text-light-on-surface dark:text-on-surface">
                      {(activeCreation.savesCount + (isSaved(activeCreation.id) ? 1 : 0)).toLocaleString()}
                    </strong>{' '}
                    Saves
                  </span>
                  <span>
                    <strong className="text-light-on-surface dark:text-on-surface">
                      {activeCreation.viewsCount.toLocaleString()}
                    </strong>{' '}
                    Views
                  </span>
                  <span>{activeCreation.addedAgo}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                {isSafeExternalHref(activeCreation.platformUrl) && (
                  <a
                    href={activeCreation.platformUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="nathlee-btn-primary h-11 w-full px-5 text-[11px]"
                  >
                    <span>Open Original on {activeCreation.platform}</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSave(activeCreation.id)}
                    aria-pressed={isSaved(activeCreation.id)}
                    className={`h-10 px-4 text-[11px] ${
                      isSaved(activeCreation.id)
                        ? 'nathlee-btn-primary !bg-accent !text-on-accent'
                        : 'nathlee-btn-secondary'
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${isSaved(activeCreation.id) ? 'fill-current' : ''}`}
                    />
                    {isSaved(activeCreation.id) ? 'Saved' : 'Save to Shelf'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyCredit(
                        `${activeCreation.title} by @${activeCreation.creatorHandle} (${activeCreation.platform})`
                      )
                    }
                    className="nathlee-btn-secondary h-10 px-4 text-[11px]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Credit'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            role="status"
            aria-live="polite"
            className="fixed bottom-24 left-1/2 z-[90] inline-flex max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/12 bg-[#111111]/95 px-4 py-2.5 text-white shadow-[0_20px_50px_-16px_rgba(0,0,0,0.7)] backdrop-blur-xl lg:bottom-7"
          >
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="truncate font-label text-[11px] font-semibold uppercase tracking-[0.08em]">
              {toastMessage}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
