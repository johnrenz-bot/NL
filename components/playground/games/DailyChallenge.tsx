'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { Check, Clipboard, RotateCcw } from 'lucide-react';

const CHALLENGES = [
  ['One-color story', 'Find three things around you in one color. Give your mini collection a title.'],
  ['Tiny soundtrack', 'Pick a song for the next ten minutes of your day. What scene does it turn ordinary life into?'],
  ['Frame it differently', 'Take a photo of a familiar object from a new angle. Keep it just for you if you like.'],
  ['Two-world mix', 'Pair two things that normally do not go together. Give the new combination a name.'],
  ['A note to later', 'Write one sentence you would like future-you to remember about today.'],
  ['Color moodboard', 'Choose a color, then spot three textures or shapes that belong in its moodboard.'],
  ['Make a tiny thing', 'Doodle, fold, arrange, or remix something for two minutes. Finished is optional; beginning counts.'],
] as const;
const STORAGE_KEY = 'nathlee.playground.daily.v1';

function todayKey(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function challengeFor(key: string) { const day = Number(key.replaceAll('-', '')); return CHALLENGES[day % CHALLENGES.length]; }
const DAILY_EVENT = 'nathlee-daily-challenge-updated';
function subscribeDaily(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(DAILY_EVENT, onChange);
  return () => { window.removeEventListener('storage', onChange); window.removeEventListener(DAILY_EVENT, onChange); };
}
function getDailySnapshot(key: string) { try { return window.localStorage.getItem(STORAGE_KEY) === key; } catch { return false; } }

export function DailyChallenge() {
  const today = todayKey();
  const getSnapshot = useCallback(() => getDailySnapshot(today), [today]);
  const done = useSyncExternalStore(subscribeDaily, getSnapshot, () => false);
  const [note, setNote] = useState('');
  const challenge = challengeFor(today);
  const complete = () => { try { window.localStorage.setItem(STORAGE_KEY, today); } catch { /* The challenge remains playable without storage. */ } window.dispatchEvent(new Event(DAILY_EVENT)); };
  const reset = () => { try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* No-op when storage is unavailable. */ } window.dispatchEvent(new Event(DAILY_EVENT)); };
  return <div className="relative overflow-hidden rounded-3xl border border-light-outline-variant bg-light-surface-container/70 p-5 dark:border-white/10 dark:bg-[#11120E] sm:p-8"><div aria-hidden="true" className="absolute -right-12 -top-12 h-52 w-52 rounded-full bg-primary/10 blur-3xl dark:bg-accent/10"/><div className="relative"><span className="nathlee-eyebrow"><Clipboard className="h-3 w-3"/>Today’s little dare</span><div className="mt-2 flex flex-wrap items-end justify-between gap-2"><h3 className="font-display text-4xl font-bold uppercase leading-none text-light-on-surface dark:text-on-surface">{challenge[0]}</h3><span className="font-label text-[10px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-on-surface-variant">{today ?? 'A fresh prompt'}</span></div><p className="mt-3 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">{challenge[1]}</p><label className="mt-4 block"><span className="font-label text-[9px] font-bold uppercase tracking-widest text-light-on-surface-variant dark:text-on-surface-variant">Optional note · stays on this screen</span><textarea value={note} onChange={(event) => setNote(event.target.value.slice(0, 180))} maxLength={180} rows={2} placeholder="A word, a color, a tiny idea…" className="mt-1.5 w-full resize-y rounded-xl border border-light-outline bg-light-surface px-3 py-2.5 text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-outline dark:bg-black/20 dark:text-on-surface dark:placeholder:text-on-surface-variant"/></label><div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" onClick={done ? reset : complete} className={`inline-flex h-11 items-center gap-2 rounded-full px-5 font-label text-[10px] font-bold uppercase tracking-wider transition ${done ? 'border border-primary/40 bg-primary/10 text-primary dark:text-accent' : 'nathlee-btn-primary'}`}>{done ? <><RotateCcw className="h-3.5 w-3.5"/>Undo today</> : <><Check className="h-3.5 w-3.5"/>I gave it a go</>}</button>{done && <span className="text-xs font-semibold text-primary dark:text-accent" role="status">Nice. Today’s prompt is checked off on this device.</span>}</div><p className="mt-4 text-[10px] text-light-on-surface-variant dark:text-on-surface-variant">A small prompt, not a competition. Completion is saved locally; there are no rankings or participation counts.</p></div></div>;
}
