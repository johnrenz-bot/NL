'use client';

import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { Coffee, Heart, LogIn, MessageSquareHeart, Send, Sparkles, Sun, Trash2 } from 'lucide-react';
import { db } from '@/lib/firebase';
import { isPermissionDeniedError, logFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { CAFE_NOTE_MOODS, type CafeNote, type CafeNoteMood } from '@/lib/cafe/data';
import { useUniverse } from '@/components/UniverseContext';
import { useI18n } from '@/components/I18nContext';
import styles from '@/app/cafe/cafe.module.css';

const MAX_NOTE_LENGTH = 400;
const MIN_NOTE_LENGTH = 3;
const COOLDOWN_MS = 15_000;
const COOLDOWN_STORAGE_KEY = 'nathlee_cafe_last_note_at';

const MOOD_ICONS: Record<CafeNoteMood, React.ComponentType<{ className?: string }>> = {
  warm: Coffee,
  appreciation: Heart,
  thought: Sun,
  cheer: Sparkles,
};

const NOTE_ROTATIONS = ['-0.8deg', '0.6deg', '-0.4deg', '0.9deg', '-0.5deg', '0.4deg'];

function tsToIso(val: unknown): string {
  if (!val) return '';
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    const secs = Number((val as { seconds: number }).seconds);
    if (Number.isFinite(secs)) return new Date(secs * 1000).toISOString();
  }
  return '';
}

function formatNoteDate(iso: string, locale: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const intlLocale = locale === 'ko' ? 'ko-KR' : locale === 'fil' ? 'en-PH' : 'en-US';
  return date.toLocaleDateString(intlLocale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function LittleNotes() {
  const { user, isAdmin, signIn, showToast } = useUniverse();
  const { locale, t } = useI18n();

  const [notes, setNotes] = useState<CafeNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [message, setMessage] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [mood, setMood] = useState<CafeNoteMood>('warm');
  const [posting, setPosting] = useState(false);
  const [formError, setFormError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchNotes() {
      try {
        const q = query(
          collection(db, 'cafeNotes'),
          orderBy('createdAt', 'desc'),
          limit(100)
        );
        const snap = await getDocs(q);
        if (cancelled) return;
        const rows: CafeNote[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const rawMood = String(d.mood || 'warm');
          const safeMood = (CAFE_NOTE_MOODS as readonly string[]).includes(rawMood)
            ? (rawMood as CafeNoteMood)
            : 'warm';
          return {
            id: docSnap.id,
            message: String(d.message || ''),
            authorName: String(d.authorName || ''),
            authorUid: String(d.authorUid || ''),
            mood: safeMood,
            createdAt: tsToIso(d.createdAt),
          };
        });
        setNotes(rows);
        setLoadError('');
      } catch (err) {
        if (cancelled) return;
        if (isPermissionDeniedError(err)) {
          logFirestoreError(err, OperationType.LIST, 'cafeNotes');
          setLoadError('Little Notes require updated Firestore security rules to be deployed before notes can load.');
        } else {
          console.error('Failed loading cafeNotes:', err);
          setLoadError(t('cafe.notes.errorLoad'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void fetchNotes();
    return () => {
      cancelled = true;
    };
  }, [t]);

  const getMoodLabel = (m: CafeNoteMood): string => {
    switch (m) {
      case 'appreciation':
        return t('cafe.notes.mood.appreciation');
      case 'thought':
        return t('cafe.notes.mood.thought');
      case 'cheer':
        return t('cafe.notes.mood.cheer');
      default:
        return t('cafe.notes.mood.warm');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');

    if (!user) {
      setFormError(t('cafe.notes.signInPrompt'));
      return;
    }
    if (!user.emailVerified) {
      setFormError(t('cafe.notes.verifyEmail'));
      return;
    }

    const trimmed = message.trim();
    if (trimmed.length < MIN_NOTE_LENGTH) {
      setFormError(t('cafe.notes.tooShort'));
      return;
    }
    if (trimmed.length > MAX_NOTE_LENGTH) {
      setFormError(t('cafe.notes.tooLong', { max: MAX_NOTE_LENGTH }));
      return;
    }

    // Simple client-side spam protection cooldown
    try {
      const lastPosted = Number(localStorage.getItem(COOLDOWN_STORAGE_KEY) || '0');
      const elapsed = Date.now() - lastPosted;
      if (lastPosted > 0 && elapsed < COOLDOWN_MS) {
        const seconds = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
        setFormError(t('cafe.notes.cooldown', { seconds }));
        return;
      }
    } catch {
      // Ignore storage failures
    }

    const safeName =
      authorName.trim().slice(0, 60) ||
      user.displayName?.trim().slice(0, 60) ||
      t('cafe.notes.anonymous');

    setPosting(true);
    try {
      const docRef = await addDoc(collection(db, 'cafeNotes'), {
        message: trimmed,
        authorName: safeName,
        authorUid: user.uid,
        mood,
        createdAt: serverTimestamp(),
      });

      try {
        localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
      } catch {
        // Ignore
      }

      const optimistic: CafeNote = {
        id: docRef.id,
        message: trimmed,
        authorName: safeName,
        authorUid: user.uid,
        mood,
        createdAt: new Date().toISOString(),
      };
      setNotes((prev) => [optimistic, ...prev]);
      setMessage('');
      showToast(t('cafe.notes.posted'));
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        logFirestoreError(err, OperationType.CREATE, 'cafeNotes');
      } else {
        console.error('Failed posting cafe note:', err);
      }
      setFormError(t('cafe.notes.errorPost'));
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (note: CafeNote) => {
    if (!user) return;
    if (!isAdmin && user.uid !== note.authorUid) return;
    if (!window.confirm(t('cafe.notes.deleteConfirm'))) return;

    setDeletingId(note.id);
    try {
      await deleteDoc(doc(db, 'cafeNotes', note.id));
      setNotes((prev) => prev.filter((item) => item.id !== note.id));
      showToast(t('cafe.notes.deleted'));
    } catch (err) {
      console.error('Failed deleting cafe note:', err);
      showToast(t('cafe.notes.errorDelete'));
    } finally {
      setDeletingId(null);
    }
  };

  const countText =
    notes.length === 1
      ? t('cafe.notes.countOne')
      : t('cafe.notes.count', { count: notes.length });

  return (
    <section id="notes" className={`scroll-mt-24 ${styles.section} ${styles.sectionCream}`}>
      <div className="nathlee-shell">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className={styles.cafePill}>
              <MessageSquareHeart className="h-3.5 w-3.5 text-[#C97A42]" aria-hidden="true" />
              {t('cafe.notes.eyebrow')}
            </span>
            <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-[0.95] text-[#2C1D13] dark:text-[#FAF2E6] sm:text-5xl">
              {t('cafe.notes.title')}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#785D48] dark:text-[#C8B097] sm:text-[15px]">
              {t('cafe.notes.description')}
            </p>
          </div>
          {!loading && !loadError && (
            <span className="shrink-0 font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785D48] dark:text-[#C8B097]">
              {countText}
            </span>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Composer Card */}
          <div className={`${styles.cafeCard} p-5 sm:p-6 lg:col-span-4`}>
            {!user ? (
              <div className="flex flex-col items-center gap-4 py-6 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#C97A42]/15 text-[#C97A42]">
                  <MessageSquareHeart className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-sm leading-relaxed text-[#785D48] dark:text-[#C8B097]">
                  {t('cafe.notes.signInPrompt')}
                </p>
                <button
                  type="button"
                  onClick={() => void signIn()}
                  className={`${styles.cafeBtnPrimary} h-11 px-5 text-xs uppercase`}
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>{t('common.signInGoogle')}</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="cafe-note-name"
                    className="mb-1.5 block font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-[#785D48] dark:text-[#C8B097]"
                  >
                    {t('cafe.notes.namePlaceholder')}
                  </label>
                  <input
                    id="cafe-note-name"
                    type="text"
                    maxLength={60}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder={user.displayName || t('cafe.notes.anonymous')}
                    className="h-10 w-full rounded-xl border border-[#D6C3AB]/70 bg-[#FFFCF7] px-3.5 text-sm text-[#2C1D13] outline-none transition-colors placeholder:text-[#A48B73] focus:border-[#C97A42] dark:border-[#4C3525] dark:bg-[#231811] dark:text-[#FAF2E6] dark:placeholder:text-[#8E755F]"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-[#785D48] dark:text-[#C8B097]">
                    {t('cafe.notes.moodLabel')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CAFE_NOTE_MOODS.map((item) => {
                      const Icon = MOOD_ICONS[item];
                      const active = mood === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setMood(item)}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                            active
                              ? 'border-[#C97A42] bg-[#C97A42] text-[#FFFAF4]'
                              : 'border-[#D6C3AB]/70 bg-[#FAF4EB] text-[#785D48] hover:border-[#C97A42]/60 dark:border-[#4C3525] dark:bg-[#241912] dark:text-[#C8B097]'
                          }`}
                        >
                          <Icon className="h-3 w-3" aria-hidden="true" />
                          <span>{getMoodLabel(item)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="cafe-note-message"
                      className="font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-[#785D48] dark:text-[#C8B097]"
                    >
                      {t('cafe.notes.title')}
                    </label>
                    <span className="font-label text-[10px] tabular-nums text-[#9B8168] dark:text-[#A99077]">
                      {message.length}/{MAX_NOTE_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="cafe-note-message"
                    rows={4}
                    maxLength={MAX_NOTE_LENGTH}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder={t('cafe.notes.placeholder')}
                    className="w-full resize-none rounded-xl border border-[#D6C3AB]/70 bg-[#FFFCF7] p-3.5 text-sm leading-relaxed text-[#2C1D13] outline-none transition-colors placeholder:text-[#A48B73] focus:border-[#C97A42] dark:border-[#4C3525] dark:bg-[#231811] dark:text-[#FAF2E6] dark:placeholder:text-[#8E755F]"
                  />
                </div>

                {formError && (
                  <p role="alert" className="rounded-xl border border-[#C97A42]/40 bg-[#C97A42]/10 px-3 py-2 text-xs text-[#7A3F16] dark:text-[#F4C49B]">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={posting}
                  className={`${styles.cafeBtnPrimary} h-11 w-full px-5 text-xs uppercase`}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{posting ? t('cafe.notes.posting') : t('cafe.notes.post')}</span>
                </button>
              </form>
            )}
          </div>

          {/* Notes Board */}
          <div className="lg:col-span-8">
            {loading ? (
              <div className={`${styles.cafeCard} p-10 text-center text-sm text-[#785D48] dark:text-[#C8B097]`}>
                {t('cafe.notes.loading')}
              </div>
            ) : loadError ? (
              <div className={`${styles.cafeCard} p-8 text-center`}>
                <p className="text-sm text-[#785D48] dark:text-[#C8B097]">{loadError}</p>
              </div>
            ) : notes.length === 0 ? (
              <div className={`${styles.cafeCard} border-dashed p-10 text-center`}>
                <Coffee className="mx-auto h-7 w-7 text-[#C97A42]/70" aria-hidden="true" />
                <p className="mt-3 text-sm text-[#785D48] dark:text-[#C8B097]">
                  {t('cafe.notes.empty')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {notes.map((note, idx) => {
                  const Icon = MOOD_ICONS[note.mood];
                  const canDelete = Boolean(user && (isAdmin || user.uid === note.authorUid));
                  const rotation = NOTE_ROTATIONS[idx % NOTE_ROTATIONS.length];
                  return (
                    <article
                      key={note.id}
                      style={{ transform: `rotate(${rotation})` }}
                      className={`${styles.noteCard} flex flex-col justify-between gap-4 p-5`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C97A42]/14 px-2.5 py-1 font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9E5624] dark:text-[#F0B382]">
                            <Icon className="h-3 w-3" aria-hidden="true" />
                            <span>{getMoodLabel(note.mood)}</span>
                          </span>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleDelete(note)}
                              disabled={deletingId === note.id}
                              aria-label={t('common.delete')}
                              title={t('common.delete')}
                              className="grid h-7 w-7 place-items-center rounded-full text-[#8B7158] transition-colors hover:bg-[#C97A42]/15 hover:text-[#9E5624] cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        {/* User-generated content: intentionally NOT auto-translated */}
                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#3A2618] dark:text-[#F4E8D8]">
                          {note.message}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-[#D6C3AB]/45 pt-3 text-xs text-[#8C7056] dark:border-white/10 dark:text-[#B99E83]">
                        <span className="truncate font-semibold">{note.authorName}</span>
                        {note.createdAt && (
                          <span className="shrink-0 text-[11px] tabular-nums">
                            {formatNoteDate(note.createdAt, locale)}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
