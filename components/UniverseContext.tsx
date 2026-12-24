'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type CollectionReference,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import {
  CollabPost,
  CollectionItem,
  Creation,
  Creator,
  CreatorClaimRecord,
  FanContentStatus,
  PendingSubmission,
  PosterVariant,
  SocialAccountRecord,
  StatsHistoryRecord,
  VerificationAuditRecord,
} from '@/lib/data';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  logOut,
  storage,
} from '@/lib/firebase';
import { getGoogleSignInErrorMessage, signInWithGoogle } from '@/lib/auth/google-login';
import { createClient as createSupabaseBrowserClient } from '@/lib/supabase/client';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { buildExternalKey } from '@/lib/fanContent';
import { handleFirestoreError, isPermissionDeniedError, logFirestoreError, OperationType } from '@/lib/firestoreErrors';
import {
  buildIndexKey,
  isValidPlatformUrl,
  makeSafeDocId,
  NathLeeVerificationStatus,
  normalizeHandle,
  OwnershipStatus,
  PlatformVerificationStatus,
  SOCIAL_PLATFORMS,
  SocialPlatformId,
  STATS_SOURCE_LABELS,
  StatsSource,
  SyncStatus,
} from '@/lib/socialPlatforms';

export type ThemeMode = 'dark' | 'light' | 'system';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  getIdToken: () => Promise<string>;
}

export interface AddCreatorInput {
  handle: string;
  name: string;
  role: string;
  roleFilter: Creator['roleFilter'];
  specialtyTags: string[];
  bio: string;
  location: string;
  joinedDate: string;
  contactEmail?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  nathleeVerificationStatus?: NathLeeVerificationStatus;
  featured?: boolean;
  isDemo?: boolean;
}

export interface LinkSocialAccountInput {
  creatorId: string;
  platform: SocialPlatformId;
  username: string;
  platformAccountId?: string;
  profileUrl: string;
  note?: string;
  manualFollowerCount?: number | null;
  manualStatsSource?: 'creator_submitted' | 'admin_maintained';
  ownershipStatus?: OwnershipStatus;
}

export interface CuratedFanContentInput {
  title: string;
  description: string;
  category: Creation['category'];
  categoryLabel: string;
  fanCategory?: string;
  platformId: string;
  platform: string;
  platformUrl: string;
  externalPostId?: string;
  externalKey?: string;
  creatorHandle: string;
  creatorDisplayName?: string;
  creatorAvatarUrl?: string;
  creatorProfileUrl?: string;
  image?: string;
  publish?: boolean;
}

export interface FanContentModerationPatch {
  status?: FanContentStatus;
  published?: boolean;
  featured?: boolean;
}

export interface SyncApiResponse {
  platform: SocialPlatformId;
  syncStatus: SyncStatus;
  platformAccountId: string | null;
  username: string;
  profileUrl: string | null;
  followerCount: number | null;
  statsSource: StatsSource;
  statsSourceLabel: string;
  platformVerificationStatus: PlatformVerificationStatus;
  message: string;
  fetchedAt: string;
}

interface UniverseContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  user: AuthUser | null;
  authReady: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  loadingData: boolean;
  creations: Creation[];
  /** Every creation record, including unpublished ones (admin only). */
  adminCreations: Creation[];
  creators: Creator[];
  collections: CollectionItem[];
  collabPosts: CollabPost[];
  submissions: PendingSubmission[];
  creatorClaims: CreatorClaimRecord[];
  verificationRecords: VerificationAuditRecord[];
  savedIds: string[];
  toggleSave: (id: string) => void;
  isSaved: (id: string) => boolean;
  joinedChallenge: boolean;
  setJoinedChallenge: (v: boolean) => void;
  submitModalOpen: boolean;
  setSubmitModalOpen: (v: boolean) => void;
  claimModalOpen: boolean;
  setClaimModalOpen: (v: boolean) => void;
  shelfOpen: boolean;
  setShelfOpen: (v: boolean) => void;
  activeCreation: Creation | null;
  /** The filtered set the active creation was opened from (for prev/next in the viewer). */
  activeCreationList: Creation[];
  setActiveCreation: (c: Creation | null, queue?: Creation[]) => void;
  refreshPublicData: () => Promise<void>;
  refreshAdminData: () => Promise<void>;
  addSubmission: (sub: Omit<PendingSubmission, 'id' | 'submittedAt' | 'status' | 'submittedByUid'>) => Promise<boolean>;
  reviewSubmission: (id: string, decision: 'approved' | 'rejected' | 'needs_correction') => Promise<void>;
  uploadFanMedia: (file: File) => Promise<string | null>;
  addCuratedFanContent: (input: CuratedFanContentInput) => Promise<boolean>;
  updateFanContent: (id: string, patch: FanContentModerationPatch) => Promise<void>;
  deleteFanContent: (id: string) => Promise<void>;
  submitCreatorClaim: (claim: Omit<CreatorClaimRecord, 'id' | 'submittedByUid' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  reviewCreatorClaim: (id: string, decision: 'approved' | 'rejected', evidenceNote?: string) => Promise<void>;
  addCreator: (creator: AddCreatorInput) => Promise<string | null>;
  updateCreator: (
    id: string,
    patch: Partial<Pick<Creator, 'name' | 'handle' | 'role' | 'roleFilter' | 'specialtyTags' | 'bio' | 'location' | 'avatarUrl' | 'bannerUrl' | 'nathleeVerificationStatus' | 'featured' | 'worksCount'>>,
    evidenceNote?: string
  ) => Promise<void>;
  deleteCreator: (creatorId: string) => Promise<void>;
  linkSocialAccount: (input: LinkSocialAccountInput) => Promise<{ ok: boolean; error?: string; accountId?: string }>;
  syncSocialAccount: (creatorId: string, account: SocialAccountRecord) => Promise<SyncApiResponse | null>;
  updateSocialAccountManualStats: (
    creatorId: string,
    account: SocialAccountRecord,
    followerCount: number | null,
    source: 'creator_submitted' | 'admin_maintained',
    note: string
  ) => Promise<void>;
  reviewSocialOwnership: (
    creatorId: string,
    account: SocialAccountRecord,
    status: OwnershipStatus,
    evidenceNote: string
  ) => Promise<void>;
  removeSocialAccount: (creatorId: string, account: SocialAccountRecord) => Promise<void>;
  fetchAccountStatsHistory: (creatorId: string, accountId: string) => Promise<StatsHistoryRecord[]>;
  addCollabPost: (post: Omit<CollabPost, 'id' | 'createdAt' | 'authorUid'>) => Promise<boolean>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const UniverseContext = createContext<UniverseContextValue | null>(null);

const STORAGE_KEYS = {
  theme: 'nathlee_theme',
  saved: 'nathlee_saved_ids',
  challenge: 'nathlee_challenge_joined',
};

// Module-level so rapid theme toggles can cancel the previous cross-fade timer.
let themeTransitionTimer: number | null = null;

function tsToIso(val: unknown): string {
  if (!val) return '';
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    const secs = Number((val as { seconds: number }).seconds);
    if (Number.isFinite(secs)) return new Date(secs * 1000).toISOString();
  }
  if (typeof val === 'string') return val;
  return '';
}

function formatAgo(iso: string): string {
  if (!iso) return 'RECENT';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return 'JUST NOW';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}M AGO`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}H AGO`;
  const days = Math.floor(hrs / 24);
  return `${days}D AGO`;
}

function buildMonogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const chars = (parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '');
  return chars.toUpperCase().slice(0, 3) || 'NL';
}

function pickPosterVariant(roleFilter: Creator['roleFilter']): PosterVariant {
  const map: Record<Creator['roleFilter'], PosterVariant> = {
    director: 'monograph-noir',
    editor: 'halftone-pink',
    designer: 'swiss-green',
    writer: 'acoustic-sage',
    artist: 'zine-cobalt',
  };
  return map[roleFilter];
}

/** Firestore rejects `undefined` field values - drop them before writing. */
function compactRecord(payload: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined));
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

function mapCreationDoc(id: string, w: Record<string, unknown>): Creation {
  const createdIso = tsToIso(w.createdAt);
  const mediaKind = optionalString(w.mediaKind);
  const status = optionalString(w.status);
  return {
    id,
    title: String(w.title || ''),
    creatorHandle: String(w.creatorHandle || ''),
    creatorName: String(w.creatorName || ''),
    category: (w.category || 'art') as Creation['category'],
    categoryLabel: String(w.categoryLabel || ''),
    platform: String(w.platform || ''),
    platformUrl: String(w.platformUrl || ''),
    fandom: String(w.fandom || 'NATHLEE'),
    description: String(w.description || ''),
    savesCount: typeof w.savesCount === 'number' ? w.savesCount : 0,
    viewsCount: typeof w.viewsCount === 'number' ? w.viewsCount : 0,
    featured: Boolean(w.featured),
    addedAgo: formatAgo(createdIso),
    createdAt: createdIso ? createdIso.slice(0, 10) : '',
    image: optionalString(w.image),
    posterVariant: w.posterVariant as PosterVariant | undefined,
    posterCode: optionalString(w.posterCode),
    duration: optionalString(w.duration),
    editType: w.editType as Creation['editType'] | undefined,
    storyTags: Array.isArray(w.storyTags) ? (w.storyTags as Creation['storyTags']) : undefined,
    storyStatus: w.storyStatus as Creation['storyStatus'] | undefined,
    storySubgenre: optionalString(w.storySubgenre),
    language: optionalString(w.language),
    chapters: typeof w.chapters === 'number' ? w.chapters : undefined,
    sourceType: w.sourceType as Creation['sourceType'],
    fanCategory: optionalString(w.fanCategory),
    platformId: optionalString(w.platformId),
    externalPostId: optionalString(w.externalPostId),
    externalKey: optionalString(w.externalKey),
    creatorUsername: optionalString(w.creatorUsername),
    creatorDisplayName: optionalString(w.creatorDisplayName),
    creatorAvatarUrl: optionalString(w.creatorAvatarUrl),
    creatorProfileUrl: optionalString(w.creatorProfileUrl),
    mediaUrl: optionalString(w.mediaUrl),
    mediaKind: mediaKind as Creation['mediaKind'],
    status: status as Creation['status'],
    published: w.published !== false,
    curatedByAdmin: Boolean(w.curatedByAdmin),
    submittedByUid: optionalString(w.submittedByUid),
    submittedByHandle: optionalString(w.submittedByHandle),
    permissionConfirmed: Boolean(w.permissionConfirmed),
  };
}

// Firestore rules allow public list reads only with a positive limit <= 100,
// so pagination walks the collection in rule-compliant pages.
const PUBLIC_PAGE_SIZE = 100;
const PUBLIC_DOC_CAP = 2000;

/**
 * Read every publicly visible record instead of silently stopping at the
 * first page. Creator profiles derive their galleries from these records, so
 * a fixed `limit(100)` could hide older published works.
 */
async function getAllPublicDocs(
  collectionRef: CollectionReference<DocumentData>
): Promise<QueryDocumentSnapshot<DocumentData>[]> {
  const docs: QueryDocumentSnapshot<DocumentData>[] = [];
  let last: QueryDocumentSnapshot<DocumentData> | undefined;

  while (docs.length < PUBLIC_DOC_CAP) {
    const pageSize = Math.min(PUBLIC_PAGE_SIZE, PUBLIC_DOC_CAP - docs.length);
    const snapshot = last
      ? await getDocs(query(collectionRef, startAfter(last), limit(pageSize)))
      : await getDocs(query(collectionRef, limit(pageSize)));
    docs.push(...snapshot.docs);
    if (snapshot.size < pageSize) break;
    last = snapshot.docs[snapshot.docs.length - 1];
  }

  return docs;
}

export function UniverseProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('system');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [loadingData, setLoadingData] = useState(true);
  const [creations, setCreations] = useState<Creation[]>([]);
  const [adminCreations, setAdminCreations] = useState<Creation[]>([]);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [collabPosts, setCollabPosts] = useState<CollabPost[]>([]);
  const [submissions, setSubmissions] = useState<PendingSubmission[]>([]);
  const [creatorClaims, setCreatorClaims] = useState<CreatorClaimRecord[]>([]);
  const [verificationRecords, setVerificationRecords] = useState<VerificationAuditRecord[]>([]);

  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [joinedChallenge, setJoinedChallengeState] = useState(false);

  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [activeCreation, setActiveCreationState] = useState<Creation | null>(null);
  const [activeCreationList, setActiveCreationList] = useState<Creation[]>([]);
  const setActiveCreation = useCallback((creation: Creation | null, queue?: Creation[]) => {
    setActiveCreationState(creation);
    if (creation) setActiveCreationList(queue && queue.length ? queue : [creation]);
  }, []);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Restore UI-only preferences (theme, local saved shelf, challenge toggle)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = (mode: ThemeMode) => {
      const isDark = mode === 'dark' || (mode === 'system' && media.matches);
      const root = document.documentElement;
      root.classList.toggle('dark', isDark);
      root.style.colorScheme = isDark ? 'dark' : 'light';
    };

    const applyPrefs = () => {
      let savedTheme: ThemeMode = 'system';
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.theme);
        if (stored === 'dark' || stored === 'light' || stored === 'system') {
          savedTheme = stored;
        }

        const sIds = localStorage.getItem(STORAGE_KEYS.saved);
        if (sIds) {
          const parsed = JSON.parse(sIds);
          if (Array.isArray(parsed)) setSavedIds(parsed.filter((x) => typeof x === 'string'));
        }
        const sChal = localStorage.getItem(STORAGE_KEYS.challenge);
        if (sChal === 'true') setJoinedChallengeState(true);
      } catch {
        // Ignore storage failures; fall back to system preference
      }
      setThemeState(savedTheme);
      applyTheme(savedTheme);
      setHydrated(true);
    };

    const onMediaChange = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.theme);
        if (stored !== 'dark' && stored !== 'light') {
          applyTheme('system');
        }
      } catch {
        applyTheme('system');
      }
    };

    const rafId = requestAnimationFrame(applyPrefs);
    media.addEventListener('change', onMediaChange);
    return () => {
      cancelAnimationFrame(rafId);
      media.removeEventListener('change', onMediaChange);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIds));
      localStorage.setItem(STORAGE_KEYS.challenge, String(joinedChallenge));
    } catch {
      // Ignore
    }
  }, [hydrated, savedIds, joinedChallenge]);

  // Auth listener & admin verification check (race-safe with monotonic token).
  // Primary sign-in is Supabase Google OAuth (shared implementation). Firebase auth is
  // also observed to preserve existing Firebase-admin workflows where a Firebase session exists.
  useEffect(() => {
    let active = true;
    let authSeq = 0;
    const supabase = createSupabaseBrowserClient();

    const applyAuthState = async (args: {
      firebaseUser: import('firebase/auth').User | null;
      supabaseUser: { id: string; email?: string | null; email_confirmed_at?: string | null; user_metadata?: Record<string, unknown> } | null;
      supabaseAccessToken: string | null;
    }) => {
      const seq = ++authSeq;
      const { firebaseUser, supabaseUser, supabaseAccessToken } = args;

      if (!firebaseUser && !supabaseUser) {
        if (!active || seq !== authSeq) return;
        setUser(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const email = firebaseUser?.email ?? supabaseUser?.email ?? null;
      const displayName =
        firebaseUser?.displayName ??
        (typeof supabaseUser?.user_metadata?.full_name === 'string' ? supabaseUser.user_metadata.full_name : null) ??
        (typeof supabaseUser?.user_metadata?.name === 'string' ? supabaseUser.user_metadata.name : null);
      const photoURL =
        firebaseUser?.photoURL ??
        (typeof supabaseUser?.user_metadata?.avatar_url === 'string' ? supabaseUser.user_metadata.avatar_url : null) ??
        (typeof supabaseUser?.user_metadata?.picture === 'string' ? supabaseUser.user_metadata.picture : null);
      const emailVerified = !!firebaseUser?.emailVerified || !!supabaseUser?.email_confirmed_at;

      const authUser: AuthUser = {
        uid: firebaseUser?.uid ?? supabaseUser?.id ?? '',
        email,
        displayName,
        photoURL,
        emailVerified,
        getIdToken: async () => {
          if (firebaseUser) return firebaseUser.getIdToken();
          if (supabaseAccessToken) return supabaseAccessToken;
          const { data } = await supabase.auth.getSession();
          const token = data.session?.access_token;
          if (!token) throw new Error('Authentication token unavailable. Please sign in again.');
          return token;
        },
      };

      if (!active || seq !== authSeq) return;
      setUser(authUser);

      // Admin: Firebase bootstrap/admin-doc OR Supabase profile role.
      let nextIsAdmin = false;
      if (
        firebaseUser?.emailVerified &&
        firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
      ) {
        nextIsAdmin = true;
      } else if (firebaseUser) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          if (active && seq === authSeq) {
            nextIsAdmin = adminSnap.exists() && !!firebaseUser.emailVerified;
          }
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            logFirestoreError(err, OperationType.GET, `admins/${firebaseUser.uid}`);
          }
        }
      }

      if (!nextIsAdmin && supabaseUser) {
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', supabaseUser.id)
            .maybeSingle();
          if (active && seq === authSeq) {
            nextIsAdmin = (profile as { role?: string } | null)?.role === 'admin';
          }
        } catch {
          // Ignore profile role lookup failures; Firebase admin result (if any) stands.
        }
      }

      if (!active || seq !== authSeq) return;
      setIsAdmin(nextIsAdmin);
      setAuthReady(true);
    };

    let lastFirebaseUser: import('firebase/auth').User | null = null;
    let lastSupabaseUser: { id: string; email?: string | null; email_confirmed_at?: string | null; user_metadata?: Record<string, unknown> } | null = null;
    let lastSupabaseAccessToken: string | null = null;

    const sync = () => {
      void applyAuthState({
        firebaseUser: lastFirebaseUser,
        supabaseUser: lastSupabaseUser,
        supabaseAccessToken: lastSupabaseAccessToken,
      });
    };

    const unsubFirebase = onAuthStateChanged(auth, (nextUser) => {
      lastFirebaseUser = nextUser;
      sync();
    });

    void supabase.auth.getSession().then(({ data }) => {
      lastSupabaseUser = (data.session?.user as typeof lastSupabaseUser) ?? null;
      lastSupabaseAccessToken = data.session?.access_token ?? null;
      sync();
    });

    const { data: supabaseListener } = supabase.auth.onAuthStateChange((_event, session) => {
      lastSupabaseUser = (session?.user as typeof lastSupabaseUser) ?? null;
      lastSupabaseAccessToken = session?.access_token ?? null;
      sync();
    });

    return () => {
      active = false;
      unsubFirebase();
      supabaseListener.subscription.unsubscribe();
    };
  }, []);

  const refreshPublicData = useCallback(async () => {
    setLoadingData(true);
    try {
      // Fetch independent top-level collections in parallel instead of a waterfall.
      const [creatorDocs, creationDocs, colsSnap, collabSnap] = await Promise.all([
        getAllPublicDocs(collection(db, 'creators')),
        getAllPublicDocs(collection(db, 'creations')),
        getDocs(query(collection(db, 'collections'), limit(50))),
        getDocs(query(collection(db, 'collabPosts'), limit(50))),
      ]);

      // Creators + their connected social accounts
      const loadedCreators: Creator[] = await Promise.all(
        creatorDocs.map(async (cDoc) => {
          const d = cDoc.data();
          const creatorId = cDoc.id;
          let accounts: SocialAccountRecord[] = [];
          try {
            const acctsSnap = await getDocs(
              query(
                collection(db, 'creators', creatorId, 'socialAccounts'),
                where('creatorId', '==', creatorId),
                limit(20)
              )
            );
            accounts = acctsSnap.docs.map((aDoc) => {
              const a = aDoc.data();
              return {
                id: aDoc.id,
                creatorId: String(a.creatorId || creatorId),
                platform: a.platform as SocialPlatformId,
                platformAccountId: String(a.platformAccountId || ''),
                username: String(a.username || ''),
                profileUrl: String(a.profileUrl || ''),
                followerCount:
                  typeof a.followerCount === 'number' && Number.isFinite(a.followerCount)
                    ? a.followerCount
                    : null,
                statsSource: (a.statsSource || 'unavailable') as StatsSource,
                statsSourceLabel: String(
                  a.statsSourceLabel || STATS_SOURCE_LABELS[(a.statsSource || 'unavailable') as StatsSource]
                ),
                platformVerificationStatus: (a.platformVerificationStatus || 'unknown') as PlatformVerificationStatus,
                ownershipStatus: (a.ownershipStatus || 'unverified') as OwnershipStatus,
                syncStatus: (a.syncStatus || 'manual') as SyncStatus,
                syncMessage: String(a.syncMessage || ''),
                note: typeof a.note === 'string' ? a.note : undefined,
                lastStatsUpdatedAt: a.lastStatsUpdatedAt ? tsToIso(a.lastStatsUpdatedAt) : null,
                createdAt: tsToIso(a.createdAt),
                updatedAt: tsToIso(a.updatedAt),
              };
            });
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              logFirestoreError(err, OperationType.LIST, `creators/${creatorId}/socialAccounts`);
            } else {
              console.warn(`Failed loading social accounts for ${creatorId}:`, err);
            }
          }

          return {
            id: creatorId,
            handle: String(d.handle || ''),
            name: String(d.name || ''),
            role: String(d.role || ''),
            roleFilter: (d.roleFilter || 'artist') as Creator['roleFilter'],
            specialtyTags: Array.isArray(d.specialtyTags) ? d.specialtyTags.map(String) : [],
            bio: String(d.bio || ''),
            location: String(d.location || ''),
            joinedDate: String(d.joinedDate || ''),
            nathleeVerificationStatus: (d.nathleeVerificationStatus || 'unverified') as NathLeeVerificationStatus,
            featured: Boolean(d.featured),
            worksCount: typeof d.worksCount === 'number' ? d.worksCount : 0,
            avatarUrl: typeof d.avatarUrl === 'string' && d.avatarUrl ? d.avatarUrl : undefined,
            bannerUrl: typeof d.bannerUrl === 'string' && d.bannerUrl ? d.bannerUrl : undefined,
            posterVariant: (d.posterVariant || 'monograph-noir') as PosterVariant,
            monogram: String(d.monogram || buildMonogram(String(d.name || 'NL'))),
            isDemo: Boolean(d.isDemo),
            createdAt: tsToIso(d.createdAt),
            updatedAt: tsToIso(d.updatedAt),
            connections: accounts,
          };
        })
      );
      setCreators(loadedCreators);

      // Creations - only approved, published entries reach the public archive
      const loadedCreations: Creation[] = creationDocs
        .map((wDoc) => mapCreationDoc(wDoc.id, wDoc.data()))
        .filter(
          (item) =>
            item.published !== false &&
            item.status !== 'pending' &&
            item.status !== 'rejected' &&
            item.status !== 'needs_correction'
        );
      loadedCreations.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setCreations(loadedCreations);

      const creationsById = new Map<string, Creation>(
        loadedCreations.map((w) => [w.id, w])
      );

      // Collections
      const loadedCols: CollectionItem[] = colsSnap.docs.map((cDoc) => {
        const c = cDoc.data();
        const ids = Array.isArray(c.creationIds) ? c.creationIds.map(String) : [];
        return {
          id: cDoc.id,
          title: String(c.title || ''),
          curatorHandle: String(c.curatorHandle || ''),
          description: String(c.description || ''),
          era: String(c.era || ''),
          image: typeof c.image === 'string' && c.image ? c.image : undefined,
          creationIds: ids,
          worksCount: ids.length,
          contributorsCount: new Set(
            ids
              .map((id) => creationsById.get(id)?.creatorHandle)
              .filter((h): h is string => Boolean(h))
          ).size,
          createdAt: tsToIso(c.createdAt),
        };
      });
      setCollections(loadedCols);

      // Collab posts
      const loadedCollabs: CollabPost[] = collabSnap.docs.map((pDoc) => {
        const p = pDoc.data();
        const iso = tsToIso(p.createdAt);
        return {
          id: pDoc.id,
          lookingFor: String(p.lookingFor || ''),
          title: String(p.title || ''),
          authorHandle: String(p.authorHandle || ''),
          authorUid: String(p.authorUid || ''),
          details: String(p.details || ''),
          createdAt: iso
            ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
            : 'Recent',
        };
      });
      setCollabPosts(loadedCollabs);
    } catch (error) {
      if (isPermissionDeniedError(error)) {
        logFirestoreError(error, OperationType.LIST, 'public_collections');
      } else {
        console.error('Failed loading public Firestore data:', error);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!authReady || !isAdmin) {
      setSubmissions([]);
      setCreatorClaims([]);
      setVerificationRecords([]);
      setAdminCreations([]);
      return;
    }

    try {
      // Use getAllPublicDocs for creations so every page respects
      // firestore.rules' `request.query.limit <= 100` constraint (previously limit(200)
      // caused Missing or insufficient permissions for admins).
      const [subsSnap, claimsSnap, auditSnap, adminCreationDocs] = await Promise.all([
        getDocs(query(collection(db, 'submissions'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'creatorClaims'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'verificationRecords'), orderBy('createdAt', 'desc'), limit(100))),
        getAllPublicDocs(collection(db, 'creations')),
      ]);

      setAdminCreations(
        adminCreationDocs
          .map((d) => mapCreationDoc(d.id, d.data()))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      );

      setSubmissions(
        subsSnap.docs.map((d) => {
          const s = d.data();
          const iso = tsToIso(s.createdAt);
          return {
            id: d.id,
            title: String(s.title || ''),
            creatorHandle: String(s.creatorHandle || ''),
            category: (s.category || 'art') as Creation['category'],
            platform: String(s.platform || ''),
            platformUrl: String(s.platformUrl || ''),
            description: String(s.description || ''),
            submittedByUid: String(s.submittedByUid || ''),
            submittedAt: iso
              ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : 'Recent',
            status: (s.status || 'pending') as PendingSubmission['status'],
            fanCategory: optionalString(s.fanCategory),
            sourceType: s.sourceType as PendingSubmission['sourceType'],
            platformId: optionalString(s.platformId),
            externalPostId: optionalString(s.externalPostId),
            externalKey: optionalString(s.externalKey),
            creatorDisplayName: optionalString(s.creatorDisplayName),
            creatorAvatarUrl: optionalString(s.creatorAvatarUrl),
            creatorProfileUrl: optionalString(s.creatorProfileUrl),
            mediaUrl: optionalString(s.mediaUrl),
            mediaKind: optionalString(s.mediaKind) as PendingSubmission['mediaKind'],
            permissionConfirmed: Boolean(s.permissionConfirmed),
            submittedByHandle: optionalString(s.submittedByHandle),
            correctionNote: optionalString(s.correctionNote),
          };
        })
      );

      setCreatorClaims(
        claimsSnap.docs.map((d) => {
          const c = d.data();
          return {
            id: d.id,
            displayName: String(c.displayName || ''),
            requestedHandle: String(c.requestedHandle || ''),
            role: String(c.role || ''),
            platform: c.platform as SocialPlatformId,
            platformUsername: String(c.platformUsername || ''),
            profileUrl: String(c.profileUrl || ''),
            evidenceNote: String(c.evidenceNote || ''),
            submittedByUid: String(c.submittedByUid || ''),
            status: (c.status || 'pending') as CreatorClaimRecord['status'],
            createdAt: tsToIso(c.createdAt),
            updatedAt: tsToIso(c.updatedAt),
          };
        })
      );

      setVerificationRecords(
        auditSnap.docs.map((d) => {
          const r = d.data();
          return {
            id: d.id,
            creatorId: String(r.creatorId || ''),
            accountId: typeof r.accountId === 'string' ? r.accountId : undefined,
            scope: r.scope as VerificationAuditRecord['scope'],
            decision: r.decision as VerificationAuditRecord['decision'],
            reviewerUid: String(r.reviewerUid || ''),
            evidenceNote: String(r.evidenceNote || ''),
            createdAt: tsToIso(r.createdAt),
          };
        })
      );
    } catch (error) {
      if (isPermissionDeniedError(error)) {
        logFirestoreError(error, OperationType.LIST, 'admin_queues');
        showToast('Admin permissions required to load moderation queues.');
      } else {
        console.error('Failed loading admin Firestore data:', error);
      }
      setSubmissions([]);
      setCreatorClaims([]);
      setVerificationRecords([]);
      setAdminCreations([]);
    }
  }, [authReady, isAdmin, showToast]);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      void refreshPublicData();
    });
    return () => cancelAnimationFrame(rafId);
  }, [refreshPublicData]);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      if (authReady && isAdmin) {
        void refreshAdminData();
      } else if (authReady && !isAdmin) {
        setSubmissions([]);
        setCreatorClaims([]);
        setVerificationRecords([]);
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [authReady, isAdmin, refreshAdminData]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, mode);
    } catch {
      // Ignore
    }
    const root = document.documentElement;
    const isDark =
      mode === 'dark' ||
      (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (themeTransitionTimer !== null) {
      window.clearTimeout(themeTransitionTimer);
      themeTransitionTimer = null;
    }
    if (reduceMotion) {
      root.classList.remove('nl-theme-transition');
      root.classList.toggle('dark', isDark);
    } else {
      root.classList.add('nl-theme-transition');
      root.classList.toggle('dark', isDark);
      themeTransitionTimer = window.setTimeout(() => {
        root.classList.remove('nl-theme-transition');
        themeTransitionTimer = null;
      }, 380);
    }
    root.style.colorScheme = isDark ? 'dark' : 'light';
  }, []);

  const signIn = useCallback(async () => {
    try {
      // Use the single shared Supabase Google OAuth implementation.
      const next = typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}${window.location.hash}`
        : '/';
      await signInWithGoogle(next);
      // Browser redirects on success.
    } catch (err) {
      const message = getGoogleSignInErrorMessage(err);
      console.error('[auth] Google sign-in failed', err);
      showToast(message);
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    const errors: unknown[] = [];
    try {
      await createSupabaseBrowserClient().auth.signOut();
    } catch (err) {
      errors.push(err);
    }
    try {
      await logOut();
    } catch (err) {
      // Firebase session may not exist when signed in via Supabase; ignore.
      if (errors.length === 0) {
        console.warn('[auth] Firebase sign-out skipped/failed after Supabase sign-out', err);
      }
    }
    if (errors.length > 0) {
      console.error('[auth] Sign-out failed', errors[0]);
      showToast('Unable to sign out completely. Please try again.');
      return;
    }
    showToast('Signed out');
  }, [showToast]);

  const toggleSave = useCallback((id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [id, ...prev];
      showToast(exists ? 'Removed from your Saved Shelf' : 'Saved to your Shelf');
      return next;
    });
  }, [showToast]);

  const savedIdSet = useMemo(() => new Set(savedIds), [savedIds]);
  const isSaved = useCallback((id: string) => savedIdSet.has(id), [savedIdSet]);

  const setJoinedChallenge = useCallback((v: boolean) => {
    setJoinedChallengeState(v);
    showToast(v ? 'Joined Street × Album Comeback Challenge' : 'Left challenge');
  }, [showToast]);

  const writeAuditRecord = async (
    creatorId: string,
    scope: VerificationAuditRecord['scope'],
    decision: VerificationAuditRecord['decision'],
    evidenceNote: string,
    accountId?: string
  ) => {
    if (!user) return;
    const recordId = makeSafeDocId('ver', `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    const payload: Record<string, unknown> = {
      creatorId,
      scope,
      decision,
      reviewerUid: user.uid,
      evidenceNote: evidenceNote.trim().slice(0, 600) || 'Admin action recorded.',
      createdAt: serverTimestamp(),
    };
    if (accountId) payload.accountId = accountId;
    await setDoc(doc(db, 'verificationRecords', recordId), payload);
  };

  const addCreator = async (input: AddCreatorInput): Promise<string | null> => {
    if (!user || !isAdmin) {
      showToast('Administrator sign-in required');
      return null;
    }

    const cleanHandle = normalizeHandle(input.handle).toLowerCase();
    if (!/^[a-z0-9._-]{2,40}$/.test(cleanHandle)) {
      showToast('Handle must be 2–40 letters, numbers, dots, underscores, or hyphens.');
      return null;
    }

    const duplicate = creators.find((c) => c.handle.toLowerCase() === cleanHandle);
    if (duplicate) {
      showToast(`Creator @${cleanHandle} already exists.`);
      return null;
    }

    const creatorId = makeSafeDocId('cr', cleanHandle);
    const status: NathLeeVerificationStatus = input.nathleeVerificationStatus || 'unverified';
    const tags = input.specialtyTags
      .map((t) => t.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 10);

    try {
      await setDoc(doc(db, 'creators', creatorId), {
        handle: cleanHandle,
        name: input.name.trim().slice(0, 80),
        role: input.role.trim().slice(0, 80),
        roleFilter: input.roleFilter,
        specialtyTags: tags,
        bio: input.bio.trim().slice(0, 1200),
        location: input.location.trim().slice(0, 80) || 'Not specified',
        joinedDate: input.joinedDate.trim().slice(0, 32) || new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        nathleeVerificationStatus: status,
        featured: Boolean(input.featured),
        worksCount: 0,
        avatarUrl: input.avatarUrl?.trim().slice(0, 500) || '',
        bannerUrl: input.bannerUrl?.trim().slice(0, 500) || '',
        posterVariant: pickPosterVariant(input.roleFilter),
        monogram: buildMonogram(input.name),
        isDemo: Boolean(input.isDemo),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (input.contactEmail?.trim()) {
        await setDoc(doc(db, 'creators', creatorId, 'private', 'contact'), {
          contactEmail: input.contactEmail.trim().slice(0, 160),
          updatedAt: serverTimestamp(),
        });
      }

      await writeAuditRecord(
        creatorId,
        'creator_identity',
        status === 'nathlee_verified' ? 'nathlee_verified' : status,
        'Initial creator record created via Admin Console.'
      );

      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast(`Created @${cleanHandle} profile`);
      return creatorId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `creators/${creatorId}`);
    }
  };

  const updateCreator = async (
    id: string,
    patch: Partial<Pick<Creator, 'name' | 'handle' | 'role' | 'roleFilter' | 'specialtyTags' | 'bio' | 'location' | 'avatarUrl' | 'bannerUrl' | 'nathleeVerificationStatus' | 'featured' | 'worksCount'>>,
    evidenceNote?: string
  ) => {
    if (!user || !isAdmin) {
      showToast('Administrator sign-in required');
      return;
    }
    const existing = creators.find((c) => c.id === id);
    if (!existing) return;

    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.name !== undefined) {
      payload.name = patch.name.trim().slice(0, 80);
      payload.monogram = buildMonogram(patch.name);
    }
    if (patch.handle !== undefined) payload.handle = normalizeHandle(patch.handle).toLowerCase().slice(0, 40);
    if (patch.role !== undefined) payload.role = patch.role.trim().slice(0, 80);
    if (patch.roleFilter !== undefined) payload.roleFilter = patch.roleFilter;
    if (patch.specialtyTags !== undefined) payload.specialtyTags = patch.specialtyTags.map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 10);
    if (patch.bio !== undefined) payload.bio = patch.bio.trim().slice(0, 1200);
    if (patch.location !== undefined) payload.location = patch.location.trim().slice(0, 80);
    if (patch.avatarUrl !== undefined) payload.avatarUrl = patch.avatarUrl.trim().slice(0, 500);
    if (patch.bannerUrl !== undefined) payload.bannerUrl = patch.bannerUrl.trim().slice(0, 500);
    if (patch.nathleeVerificationStatus !== undefined) payload.nathleeVerificationStatus = patch.nathleeVerificationStatus;
    if (patch.featured !== undefined) payload.featured = patch.featured;
    if (patch.worksCount !== undefined) payload.worksCount = Math.max(0, Math.floor(patch.worksCount));

    try {
      await updateDoc(doc(db, 'creators', id), payload);
      if (
        patch.nathleeVerificationStatus !== undefined &&
        patch.nathleeVerificationStatus !== existing.nathleeVerificationStatus
      ) {
        await writeAuditRecord(
          id,
          'creator_identity',
          patch.nathleeVerificationStatus,
          evidenceNote || `Verification updated from ${existing.nathleeVerificationStatus} to ${patch.nathleeVerificationStatus}.`
        );
      }
      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast('Creator record saved');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `creators/${id}`);
    }
  };

  const deleteCreator = async (creatorId: string) => {
    if (!user || !isAdmin) return;
    const target = creators.find((c) => c.id === creatorId);
    try {
      if (target) {
        const batch = writeBatch(db);
        for (const conn of target.connections) {
          batch.delete(doc(db, 'creators', creatorId, 'socialAccounts', conn.id));
          if (conn.platformAccountId) {
            batch.delete(doc(db, 'socialAccountIndex', buildIndexKey(conn.platform, conn.platformAccountId)));
          }
        }
        batch.delete(doc(db, 'creators', creatorId));
        await batch.commit();
      } else {
        await deleteDoc(doc(db, 'creators', creatorId));
      }
      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast('Creator record removed');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `creators/${creatorId}`);
    }
  };

  const linkSocialAccount = async (
    input: LinkSocialAccountInput
  ): Promise<{ ok: boolean; error?: string; accountId?: string }> => {
    if (!user || !isAdmin) {
      return { ok: false, error: 'Administrator sign-in required.' };
    }

    const cleanUsername = normalizeHandle(input.username);
    if (!cleanUsername) {
      return { ok: false, error: 'Please provide the exact platform username.' };
    }

    if (!isValidPlatformUrl(input.platform, input.profileUrl)) {
      return {
        ok: false,
        error: `Profile URL must be a valid https:// link on ${SOCIAL_PLATFORMS[input.platform].label}.`,
      };
    }

    const platformAccountId = (input.platformAccountId || cleanUsername).trim().slice(0, 128);
    const indexKey = buildIndexKey(input.platform, platformAccountId);
    const accountId = makeSafeDocId('acc', `${input.platform}_${platformAccountId}`);

    const hasManualCount =
      typeof input.manualFollowerCount === 'number' &&
      Number.isFinite(input.manualFollowerCount) &&
      input.manualFollowerCount >= 0;

    const statsSource: StatsSource = hasManualCount
      ? input.manualStatsSource || 'admin_maintained'
      : 'unavailable';

    const ownershipStatus: OwnershipStatus = input.ownershipStatus || 'pending_review';

    try {
      await runTransaction(db, async (tx) => {
        const indexRef = doc(db, 'socialAccountIndex', indexKey);
        const indexSnap = await tx.get(indexRef);
        if (indexSnap.exists()) {
          const existingOwner = indexSnap.data();
          throw new Error(
            `DUPLICATE_ACCOUNT:This ${SOCIAL_PLATFORMS[input.platform].label} account (${platformAccountId}) is already linked to creator record "${existingOwner.creatorId}".`
          );
        }

        const acctRef = doc(db, 'creators', input.creatorId, 'socialAccounts', accountId);
        tx.set(acctRef, {
          creatorId: input.creatorId,
          platform: input.platform,
          platformAccountId,
          username: cleanUsername,
          profileUrl: input.profileUrl.trim(),
          followerCount: hasManualCount ? Math.round(input.manualFollowerCount!) : null,
          statsSource,
          statsSourceLabel: STATS_SOURCE_LABELS[statsSource],
          platformVerificationStatus: 'unknown',
          ownershipStatus,
          syncStatus: hasManualCount ? 'manual' : 'credentials_missing',
          syncMessage: hasManualCount
            ? 'Manually recorded value — not retrieved from official API.'
            : 'Awaiting official API sync or manual record.',
          note: (input.note || '').trim().slice(0, 240),
          lastStatsUpdatedAt: hasManualCount ? serverTimestamp() : null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(indexRef, {
          creatorId: input.creatorId,
          accountId,
          platform: input.platform,
          platformAccountId,
          username: cleanUsername,
          createdAt: serverTimestamp(),
        });
      });

      if (hasManualCount) {
        const histId = makeSafeDocId('hist', `${Date.now()}`);
        await setDoc(
          doc(db, 'creators', input.creatorId, 'socialAccounts', accountId, 'statsHistory', histId),
          {
            creatorId: input.creatorId,
            accountId,
            platform: input.platform,
            followerCount: Math.round(input.manualFollowerCount!),
            previousFollowerCount: null,
            statsSource,
            note: `Initial ${STATS_SOURCE_LABELS[statsSource].toLowerCase()} entry.`,
            recordedAt: serverTimestamp(),
          }
        );
      }

      await writeAuditRecord(
        input.creatorId,
        'social_ownership',
        ownershipStatus === 'pending_review' ? 'pending' : ownershipStatus,
        `Linked ${SOCIAL_PLATFORMS[input.platform].label} @${cleanUsername} (ID: ${platformAccountId}).`,
        accountId
      );

      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast(`Connected ${SOCIAL_PLATFORMS[input.platform].label} @${cleanUsername}`);
      return { ok: true, accountId };
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('DUPLICATE_ACCOUNT:')) {
        return { ok: false, error: error.message.replace('DUPLICATE_ACCOUNT:', '') };
      }
      handleFirestoreError(error, OperationType.WRITE, `creators/${input.creatorId}/socialAccounts`);
    }
  };

  const syncSocialAccount = async (
    creatorId: string,
    account: SocialAccountRecord
  ): Promise<SyncApiResponse | null> => {
    if (!user || !isAdmin) {
      showToast('Administrator sign-in required');
      return null;
    }

    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/social/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          platform: account.platform,
          username: account.username,
          platformAccountId: account.platformAccountId,
        }),
      });

      const data = (await res.json()) as SyncApiResponse & { error?: string };
      if (!res.ok) {
        showToast(data.error || 'Sync request failed');
        return null;
      }

      const acctRef = doc(db, 'creators', creatorId, 'socialAccounts', account.id);
      const updatePayload: Record<string, unknown> = {
        syncStatus: data.syncStatus,
        syncMessage: data.message.slice(0, 300),
        updatedAt: serverTimestamp(),
      };

      // Only overwrite follower count when official API returned a legitimate numeric value
      if (data.syncStatus === 'synced' && typeof data.followerCount === 'number') {
        updatePayload.followerCount = data.followerCount;
        updatePayload.statsSource = 'official_api';
        updatePayload.statsSourceLabel = STATS_SOURCE_LABELS.official_api;
        updatePayload.lastStatsUpdatedAt = serverTimestamp();
        if (data.platformAccountId) updatePayload.platformAccountId = data.platformAccountId;
        if (data.profileUrl && isValidPlatformUrl(account.platform, data.profileUrl)) {
          updatePayload.profileUrl = data.profileUrl;
        }
        if (data.platformVerificationStatus) {
          updatePayload.platformVerificationStatus = data.platformVerificationStatus;
        }

        const histId = makeSafeDocId('hist', `${Date.now()}`);
        await setDoc(
          doc(db, 'creators', creatorId, 'socialAccounts', account.id, 'statsHistory', histId),
          {
            creatorId,
            accountId: account.id,
            platform: account.platform,
            followerCount: data.followerCount,
            previousFollowerCount: account.followerCount,
            statsSource: 'official_api',
            note: data.message.slice(0, 300),
            recordedAt: serverTimestamp(),
          }
        );
      }

      await updateDoc(acctRef, updatePayload);
      await refreshPublicData();
      showToast(data.syncStatus === 'synced' ? 'Official API stats synced' : data.message);
      return data;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `creators/${creatorId}/socialAccounts/${account.id}`);
    }
  };

  const updateSocialAccountManualStats = async (
    creatorId: string,
    account: SocialAccountRecord,
    followerCount: number | null,
    source: 'creator_submitted' | 'admin_maintained',
    note: string
  ) => {
    if (!user || !isAdmin) return;
    const validCount =
      typeof followerCount === 'number' && Number.isFinite(followerCount) && followerCount >= 0
        ? Math.round(followerCount)
        : null;
    const resolvedSource: StatsSource = validCount !== null ? source : 'unavailable';

    try {
      await updateDoc(doc(db, 'creators', creatorId, 'socialAccounts', account.id), {
        followerCount: validCount,
        statsSource: resolvedSource,
        statsSourceLabel: STATS_SOURCE_LABELS[resolvedSource],
        syncStatus: validCount !== null ? 'manual' : 'credentials_missing',
        syncMessage: note.trim().slice(0, 300) || (validCount !== null ? 'Manually updated by administrator.' : 'Follower count cleared — not available.'),
        lastStatsUpdatedAt: validCount !== null ? serverTimestamp() : null,
        updatedAt: serverTimestamp(),
      });

      const histId = makeSafeDocId('hist', `${Date.now()}`);
      await setDoc(
        doc(db, 'creators', creatorId, 'socialAccounts', account.id, 'statsHistory', histId),
        {
          creatorId,
          accountId: account.id,
          platform: account.platform,
          followerCount: validCount,
          previousFollowerCount: account.followerCount,
          statsSource: resolvedSource,
          note: note.trim().slice(0, 300) || `Manual update (${STATS_SOURCE_LABELS[resolvedSource]})`,
          recordedAt: serverTimestamp(),
        }
      );

      await writeAuditRecord(
        creatorId,
        'stats_correction',
        'updated',
        note.trim() || `Updated ${account.platform} follower count manually to ${validCount ?? 'Not available'}.`,
        account.id
      );

      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast('Manual statistics record saved (labeled as non-API)');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `creators/${creatorId}/socialAccounts/${account.id}`);
    }
  };

  const reviewSocialOwnership = async (
    creatorId: string,
    account: SocialAccountRecord,
    status: OwnershipStatus,
    evidenceNote: string
  ) => {
    if (!user || !isAdmin) return;
    try {
      await updateDoc(doc(db, 'creators', creatorId, 'socialAccounts', account.id), {
        ownershipStatus: status,
        updatedAt: serverTimestamp(),
      });
      await writeAuditRecord(
        creatorId,
        'social_ownership',
        status === 'pending_review' ? 'pending' : status,
        evidenceNote.trim() || `Ownership status changed to ${status}.`,
        account.id
      );
      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast(`Social account ownership updated: ${status.replace('_', ' ')}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `creators/${creatorId}/socialAccounts/${account.id}`);
    }
  };

  const removeSocialAccount = async (creatorId: string, account: SocialAccountRecord) => {
    if (!user || !isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'creators', creatorId, 'socialAccounts', account.id));
      if (account.platformAccountId) {
        batch.delete(doc(db, 'socialAccountIndex', buildIndexKey(account.platform, account.platformAccountId)));
      }
      await batch.commit();
      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast(`Removed ${SOCIAL_PLATFORMS[account.platform].label} @${account.username}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `creators/${creatorId}/socialAccounts/${account.id}`);
    }
  };

  const fetchAccountStatsHistory = useCallback(
    async (creatorId: string, accountId: string): Promise<StatsHistoryRecord[]> => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'creators', creatorId, 'socialAccounts', accountId, 'statsHistory'),
            where('creatorId', '==', creatorId),
            where('accountId', '==', accountId),
            orderBy('recordedAt', 'desc'),
            limit(25)
          )
        );
        return snap.docs.map((d) => {
          const h = d.data();
          return {
            id: d.id,
            creatorId: String(h.creatorId || creatorId),
            accountId: String(h.accountId || accountId),
            platform: h.platform as SocialPlatformId,
            followerCount: typeof h.followerCount === 'number' ? h.followerCount : null,
            previousFollowerCount:
              typeof h.previousFollowerCount === 'number' ? h.previousFollowerCount : null,
            statsSource: (h.statsSource || 'unavailable') as StatsSource,
            note: String(h.note || ''),
            recordedAt: tsToIso(h.recordedAt),
          };
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.LIST,
          `creators/${creatorId}/socialAccounts/${accountId}/statsHistory`
        );
      }
    },
    []
  );

  const addSubmission = async (
    sub: Omit<PendingSubmission, 'id' | 'submittedAt' | 'status' | 'submittedByUid'>
  ): Promise<boolean> => {
    if (!user) {
      showToast('Please sign in with Google to submit a creation');
      return false;
    }
    const cleanUrl = sub.platformUrl.trim();
    if (!cleanUrl.startsWith('https://')) {
      showToast('Please provide a valid https:// link to the original work');
      return false;
    }
    if (!sub.permissionConfirmed) {
      showToast('Please confirm you have permission to submit this work');
      return false;
    }
    const subId = makeSafeDocId('sub', `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    try {
      await setDoc(
        doc(db, 'submissions', subId),
        compactRecord({
          title: sub.title.trim().slice(0, 160),
          creatorHandle: normalizeHandle(sub.creatorHandle).slice(0, 60),
          category: sub.category,
          platform: sub.platform.trim().slice(0, 60),
          platformUrl: cleanUrl.slice(0, 500),
          description: sub.description.trim().slice(0, 1000),
          submittedByUid: user.uid,
          status: 'pending',
          fanCategory: sub.fanCategory?.trim().slice(0, 60),
          sourceType: sub.sourceType,
          platformId: sub.platformId?.slice(0, 20),
          externalPostId: sub.externalPostId?.slice(0, 60),
          externalKey: sub.externalKey?.slice(0, 120),
          creatorDisplayName: sub.creatorDisplayName?.trim().slice(0, 80),
          creatorAvatarUrl: sub.creatorAvatarUrl?.trim().slice(0, 500),
          creatorProfileUrl: sub.creatorProfileUrl?.trim().slice(0, 500),
          mediaUrl: sub.mediaUrl?.trim().slice(0, 500),
          mediaKind: sub.mediaKind,
          permissionConfirmed: true,
          submittedByHandle: sub.submittedByHandle?.slice(0, 60),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      if (isAdmin) await refreshAdminData();
      showToast('Submission sent to the Admin review queue');
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `submissions/${subId}`);
    }
  };

  const reviewSubmission = async (
    id: string,
    decision: 'approved' | 'rejected' | 'needs_correction'
  ) => {
    if (!user || !isAdmin) return;
    const sub = submissions.find((s) => s.id === id);
    try {
      await updateDoc(
        doc(db, 'submissions', id),
        compactRecord({
          status: decision,
          correctionNote:
            decision === 'needs_correction'
              ? 'A moderator requested corrections. Please resubmit with the updated details.'
              : undefined,
          updatedAt: serverTimestamp(),
        })
      );

      if (decision === 'approved' && sub) {
        const categoryLabels: Record<Creation['category'], string> = {
          design: 'GRAPHIC DESIGN',
          edit: 'VIDEO EDIT',
          story: 'AU STORY',
          art: 'FAN ART',
          photo: 'PHOTOGRAPHY',
          merch: 'MERCHANDISE',
          project: 'PROJECTS',
          wattpad: 'AU STORY',
        };

        const externalKey =
          sub.externalKey ||
          (sub.platformId && sub.externalPostId
            ? buildExternalKey(sub.platformId, sub.externalPostId)
            : undefined);

        // Never publish the same external post twice.
        if (externalKey) {
          const duplicate = await getDocs(
            query(collection(db, 'creations'), where('externalKey', '==', externalKey), limit(1))
          );
          if (!duplicate.empty) {
            showToast('That post is already published in the archive');
            await refreshAdminData();
            return;
          }
        }

        const creationId = makeSafeDocId('work', `${Date.now()}`);
        await setDoc(
          doc(db, 'creations', creationId),
          compactRecord({
            title: sub.title,
            creatorHandle: normalizeHandle(sub.creatorHandle),
            creatorName: sub.creatorDisplayName || `@${normalizeHandle(sub.creatorHandle)}`,
            category: sub.category,
            categoryLabel: categoryLabels[sub.category],
            platform: sub.platform,
            platformUrl: sub.platformUrl,
            fandom: 'NATHLEE',
            description: sub.description,
            savesCount: 0,
            viewsCount: 0,
            featured: false,
            posterVariant: sub.category === 'story' ? 'acoustic-sage' : 'swiss-green',
            posterCode: 'ARCHIVE',
            image: sub.mediaKind === 'image' ? sub.mediaUrl : undefined,
            sourceType: sub.sourceType || 'external',
            fanCategory: sub.fanCategory,
            platformId: sub.platformId,
            externalPostId: sub.externalPostId,
            externalKey,
            creatorUsername: sub.creatorHandle,
            creatorDisplayName: sub.creatorDisplayName,
            creatorAvatarUrl: sub.creatorAvatarUrl,
            creatorProfileUrl: sub.creatorProfileUrl,
            mediaUrl: sub.mediaUrl,
            mediaKind: sub.mediaKind || (sub.mediaUrl ? 'image' : 'embed'),
            status: 'approved',
            published: true,
            curatedByAdmin: false,
            submittedByUid: sub.submittedByUid,
            submittedByHandle: sub.submittedByHandle,
            permissionConfirmed: Boolean(sub.permissionConfirmed),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast(
        decision === 'approved'
          ? 'Submission approved and published'
          : decision === 'needs_correction'
            ? 'Correction requested from submitter'
            : 'Submission marked rejected'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `submissions/${id}`);
    }
  };

  const uploadFanMedia = async (file: File): Promise<string | null> => {
    if (!user) {
      showToast('Sign in to upload media');
      return null;
    }
    if (file.size >= 25 * 1024 * 1024) {
      showToast('Media must be smaller than 25 MB');
      return null;
    }
    if (!/^(image|video)\//.test(file.type)) {
      showToast('Upload an image or video file');
      return null;
    }
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
      const objectRef = ref(storage, `fanContent/${user.uid}/${Date.now()}-${safeName}`);
      await uploadBytes(objectRef, file, { contentType: file.type });
      const url = await getDownloadURL(objectRef);
      showToast('Media uploaded');
      return url;
    } catch (error) {
      console.error('Fan media upload failed:', error);
      showToast('Upload failed - you can paste a public media URL instead');
      return null;
    }
  };

  const addCuratedFanContent = async (input: CuratedFanContentInput): Promise<boolean> => {
    if (!user || !isAdmin) {
      showToast('Administrator sign-in required');
      return false;
    }
    if (!input.title.trim() || !input.platformUrl.trim()) {
      showToast('Title and original post link are required');
      return false;
    }
    if (!input.platformUrl.trim().startsWith('https://')) {
      showToast('Original post link must start with https://');
      return false;
    }
    const externalKey = input.externalKey?.trim() || undefined;
    if (externalKey) {
      const duplicate = await getDocs(
        query(collection(db, 'creations'), where('externalKey', '==', externalKey), limit(1))
      );
      if (!duplicate.empty) {
        showToast('That post is already in the archive');
        return false;
      }
    }

    const creationId = makeSafeDocId('work', `${Date.now()}`);
    const creatorHandle = normalizeHandle(input.creatorHandle) || 'unknown';
    try {
      await setDoc(
        doc(db, 'creations', creationId),
        compactRecord({
          title: input.title.trim().slice(0, 160),
          creatorHandle,
          creatorName: input.creatorDisplayName?.trim().slice(0, 80) || `@${creatorHandle}`,
          category: input.category,
          categoryLabel: input.categoryLabel.trim().slice(0, 40),
          platform: input.platform.trim().slice(0, 60),
          platformUrl: input.platformUrl.trim().slice(0, 500),
          fandom: 'NATHLEE',
          description: input.description.trim().slice(0, 1000),
          savesCount: 0,
          viewsCount: 0,
          featured: false,
          posterVariant: input.category === 'story' ? 'acoustic-sage' : 'swiss-green',
          posterCode: 'ARCHIVE',
          image: input.image,
          sourceType: 'external',
          fanCategory: input.fanCategory,
          platformId: input.platformId,
          externalPostId: input.externalPostId,
          externalKey,
          creatorUsername: normalizeHandle(input.creatorHandle).slice(0, 60),
          creatorDisplayName: input.creatorDisplayName?.trim().slice(0, 80),
          creatorAvatarUrl: input.creatorAvatarUrl?.trim().slice(0, 500),
          creatorProfileUrl: input.creatorProfileUrl?.trim().slice(0, 500),
          mediaKind: 'embed',
          status: 'approved',
          published: input.publish !== false,
          curatedByAdmin: true,
          permissionConfirmed: true,
          submittedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast(input.publish === false ? 'Draft added to the showcase library' : 'Curated post added to the showcase');
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `creations/${creationId}`);
    }
  };

  const updateFanContent = async (id: string, patch: FanContentModerationPatch) => {
    if (!user || !isAdmin) return;
    try {
      await updateDoc(
        doc(db, 'creations', id),
        compactRecord({
          status: patch.status,
          published: patch.published,
          featured: patch.featured,
          updatedAt: serverTimestamp(),
        })
      );
      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast('Showcase entry updated');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `creations/${id}`);
    }
  };

  const deleteFanContent = async (id: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'creations', id));
      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast('Showcase entry removed');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `creations/${id}`);
    }
  };

  const submitCreatorClaim = async (
    claim: Omit<CreatorClaimRecord, 'id' | 'submittedByUid' | 'status' | 'createdAt' | 'updatedAt'>
  ): Promise<boolean> => {
    if (!user) {
      showToast('Please sign in with Google to submit a creator verification request');
      return false;
    }
    if (!isValidPlatformUrl(claim.platform, claim.profileUrl)) {
      showToast(`Profile URL must be a valid https:// link on ${SOCIAL_PLATFORMS[claim.platform].label}.`);
      return false;
    }
    const cleanHandle = normalizeHandle(claim.requestedHandle).toLowerCase();
    if (!/^[a-z0-9._-]{2,40}$/.test(cleanHandle)) {
      showToast('Requested handle must be 2–40 letters, numbers, dots, underscores, or hyphens.');
      return false;
    }
    const claimId = makeSafeDocId('clm', `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    try {
      await setDoc(doc(db, 'creatorClaims', claimId), {
        displayName: claim.displayName.trim().slice(0, 80),
        requestedHandle: cleanHandle,
        role: claim.role.trim().slice(0, 80),
        platform: claim.platform,
        platformUsername: normalizeHandle(claim.platformUsername).slice(0, 100),
        profileUrl: claim.profileUrl.trim().slice(0, 500),
        evidenceNote: claim.evidenceNote.trim().slice(0, 600),
        submittedByUid: user.uid,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (isAdmin) await refreshAdminData();
      showToast('Creator verification request submitted for admin review');
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `creatorClaims/${claimId}`);
    }
  };

  const reviewCreatorClaim = async (
    id: string,
    decision: 'approved' | 'rejected',
    evidenceNote?: string
  ) => {
    if (!user || !isAdmin) return;
    const claim = creatorClaims.find((c) => c.id === id);
    try {
      await updateDoc(doc(db, 'creatorClaims', id), {
        status: decision,
        evidenceNote: (evidenceNote || claim?.evidenceNote || '').slice(0, 600),
        updatedAt: serverTimestamp(),
      });

      if (decision === 'approved' && claim) {
        // Ensure a creator record exists — never invent follower counts or auto-claim platform verification
        const existingCreator = creators.find(
          (c) => c.handle.toLowerCase() === claim.requestedHandle.toLowerCase()
        );
        const creatorId =
          existingCreator?.id ||
          (await addCreator({
            handle: claim.requestedHandle,
            name: claim.displayName,
            role: claim.role,
            roleFilter: 'artist',
            specialtyTags: [claim.role],
            bio: '',
            location: 'Not specified',
            joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
            nathleeVerificationStatus: 'nathlee_verified',
            featured: false,
          }));

        if (creatorId) {
          await linkSocialAccount({
            creatorId,
            platform: claim.platform,
            username: claim.platformUsername,
            profileUrl: claim.profileUrl,
            note: 'Linked from approved creator ownership claim.',
            ownershipStatus: 'verified',
          });
        }
      }

      await Promise.all([refreshPublicData(), refreshAdminData()]);
      showToast(decision === 'approved' ? 'Claim approved and creator profile linked' : 'Claim rejected');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `creatorClaims/${id}`);
    }
  };

  const addCollabPost = async (
    post: Omit<CollabPost, 'id' | 'createdAt' | 'authorUid'>
  ): Promise<boolean> => {
    if (!user) {
      showToast('Please sign in with Google to post on the Collaboration Board');
      return false;
    }
    const postId = makeSafeDocId('col', `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    try {
      await setDoc(doc(db, 'collabPosts', postId), {
        lookingFor: post.lookingFor.trim().slice(0, 60),
        title: post.title.trim().slice(0, 140),
        authorHandle: normalizeHandle(post.authorHandle).slice(0, 60),
        authorUid: user.uid,
        details: post.details.trim().slice(0, 400),
        createdAt: serverTimestamp(),
      });
      await refreshPublicData();
      showToast('Collaboration call posted to the board');
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `collabPosts/${postId}`);
    }
  };

  // Note: mutation callbacks defined above close over current state intentionally;
  // memoizing on the reactive state & stable callbacks prevents unrelated re-renders.
  const contextValue = useMemo<UniverseContextValue>(
    () => ({
      theme,
      setTheme,
      user,
      authReady,
      isAdmin,
      signIn,
      signOut: signOutUser,
      loadingData,
      creations,
      adminCreations,
      creators,
      collections,
      collabPosts,
      submissions,
      creatorClaims,
      verificationRecords,
      savedIds,
      toggleSave,
      isSaved,
      joinedChallenge,
      setJoinedChallenge,
      submitModalOpen,
      setSubmitModalOpen,
      claimModalOpen,
      setClaimModalOpen,
      shelfOpen,
      setShelfOpen,
      activeCreation,
      activeCreationList,
      setActiveCreation,
      refreshPublicData,
      refreshAdminData,
      addSubmission,
      reviewSubmission,
      uploadFanMedia,
      addCuratedFanContent,
      updateFanContent,
      deleteFanContent,
      submitCreatorClaim,
      reviewCreatorClaim,
      addCreator,
      updateCreator,
      deleteCreator,
      linkSocialAccount,
      syncSocialAccount,
      updateSocialAccountManualStats,
      reviewSocialOwnership,
      removeSocialAccount,
      fetchAccountStatsHistory,
      addCollabPost,
      toastMessage,
      showToast,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      theme,
      setTheme,
      user,
      authReady,
      isAdmin,
      signIn,
      signOutUser,
      loadingData,
      creations,
      adminCreations,
      creators,
      collections,
      collabPosts,
      submissions,
      creatorClaims,
      verificationRecords,
      savedIds,
      toggleSave,
      isSaved,
      joinedChallenge,
      setJoinedChallenge,
      submitModalOpen,
      claimModalOpen,
      shelfOpen,
      activeCreation,
      activeCreationList,
      setActiveCreation,
      refreshPublicData,
      refreshAdminData,
      toastMessage,
      showToast,
    ]
  );

  return (
    <UniverseContext.Provider value={contextValue}>
      {children}
    </UniverseContext.Provider>
  );
}

export function useUniverse() {
  const ctx = useContext(UniverseContext);
  if (!ctx) {
    throw new Error('useUniverse must be used inside UniverseProvider');
  }
  return ctx;
}
