"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CAFE_PLAYLIST, type CafeTrack } from "@/lib/cafe/data";

type RepeatMode = "off" | "all" | "one";

interface CafePlayerContextValue {
  tracks: CafeTrack[];
  currentIndex: number;
  currentTrack: CafeTrack;
  isPlaying: boolean;
  volume: number; // 0..1
  muted: boolean;
  /** True after the user has initiated / we attempted playback for this session. */
  activated: boolean;
  /** Autoplay was attempted and blocked by the browser; show a tap-to-play prompt. */
  autoplayBlocked: boolean;
  minimized: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  /** Attempt to start background music (called when entering /cafe). Safe to call multiple times. */
  requestAutoplay: () => void;
  /** User-initiated play (from a button) – always works. */
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  playTrack: (index: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setMinimized: (v: boolean) => void;
  closePlayer: () => void;
}

const CafePlayerContext = createContext<CafePlayerContextValue | null>(null);

const STORAGE_KEY = "nathlee_cafe_audio_v1";

function readPrefs(): { volume: number; muted: boolean; index: number } {
  if (typeof window === "undefined") return { volume: 0.55, muted: false, index: 0 };
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { volume: 0.55, muted: false, index: 0 };
    const p = JSON.parse(raw) as Partial<{ volume: number; muted: boolean; index: number }>;
    return {
      volume: typeof p.volume === "number" ? Math.min(1, Math.max(0, p.volume)) : 0.55,
      muted: Boolean(p.muted),
      index: typeof p.index === "number" && p.index >= 0 && p.index < CAFE_PLAYLIST.length ? p.index : 0,
    };
  } catch {
    return { volume: 0.55, muted: false, index: 0 };
  }
}

function writePrefs(p: { volume: number; muted: boolean; index: number }) {
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

function trackSrc(track: CafeTrack): string {
  return track.file;
}

export function CafePlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const prefs = useRef<{ volume: number; muted: boolean; index: number } | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.55);
  const [muted, setMuted] = useState(false);
  const [activated, setActivated] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("all");
  const autoplayAttemptedRef = useRef(false);
  const indexRef = useRef(0);
  const shuffleRef = useRef(false);
  const repeatRef = useRef<RepeatMode>("all");

  useEffect(() => { shuffleRef.current = shuffle; }, [shuffle]);
  useEffect(() => { repeatRef.current = repeat; }, [repeat]);

  // Read prefs once on mount (client only). Safe one-time hydration from sessionStorage.
  useEffect(() => {
    const p = readPrefs();
    prefs.current = p;
    /* eslint-disable react-hooks/set-state-in-effect -- one-time client hydration from sessionStorage */
    setVolumeState(p.volume);
    setMuted(p.muted);
    setCurrentIndex(p.index);
    /* eslint-enable react-hooks/set-state-in-effect */
    indexRef.current = p.index;
  }, []);

  const pickNextIndex = useCallback((from: number, dir: 1 | -1) => {
    const len = CAFE_PLAYLIST.length;
    if (len <= 1) return 0;
    if (shuffleRef.current) {
      let next = from;
      let guard = 0;
      while (next === from && guard < 8) { next = Math.floor(Math.random() * len); guard++; }
      return next;
    }
    return (from + dir + len) % len;
  }, []);

  // Create the single audio element once
  useEffect(() => {
    if (typeof window === "undefined") return;
    const audio = new Audio();
    audio.preload = "none";
    audio.loop = false;
    audioRef.current = audio;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      if (repeatRef.current === "one") {
        audio.currentTime = 0;
        void audio.play().catch(() => { setAutoplayBlocked(true); setIsPlaying(false); });
        return;
      }
      const nextIndex = pickNextIndex(indexRef.current, 1);
      indexRef.current = nextIndex;
      setCurrentIndex(nextIndex);
      writePrefs({ volume: audio.volume, muted: audio.muted, index: nextIndex });
      const nextTrack = CAFE_PLAYLIST[nextIndex];
      if (nextTrack) {
        audio.src = trackSrc(nextTrack);
        audio.load();
        void audio.play().catch(() => {
          setAutoplayBlocked(true);
          setIsPlaying(false);
        });
      }
    };
    const onError = () => {
      if (CAFE_PLAYLIST.length <= 1) { setIsPlaying(false); return; }
      const nextIndex = pickNextIndex(indexRef.current, 1);
      if (nextIndex === indexRef.current) { setIsPlaying(false); return; }
      indexRef.current = nextIndex;
      setCurrentIndex(nextIndex);
      const nextTrack = CAFE_PLAYLIST[nextIndex];
      if (nextTrack) {
        audio.src = trackSrc(nextTrack);
        audio.load();
        void audio.play().catch(() => setIsPlaying(false));
      }
    };

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, [pickNextIndex]);

  // Sync volume/mute to element
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = volume;
    a.muted = muted;
  }, [volume, muted]);

  const loadAndPlay = useCallback(async (index: number) => {
    const a = audioRef.current;
    const track = CAFE_PLAYLIST[index];
    if (!a || !track) return;
    const wasSame = indexRef.current === index && !!a.src;
    indexRef.current = index;
    setCurrentIndex(index);
    setActivated(true);
    writePrefs({ volume: a.volume, muted: a.muted, index });
    if (!wasSame || !a.src) {
      a.src = trackSrc(track);
      a.load();
    }
    try {
      await a.play();
      setAutoplayBlocked(false);
    } catch {
      setAutoplayBlocked(true);
      setIsPlaying(false);
    }
  }, []);

  const requestAutoplay = useCallback(() => {
    if (autoplayAttemptedRef.current) return;
    autoplayAttemptedRef.current = true;
    const a = audioRef.current;
    const idx = indexRef.current;
    const track = CAFE_PLAYLIST[idx];
    if (!a || !track) return;
    if (!a.paused) { setActivated(true); return; }
    a.volume = prefs.current?.volume ?? 0.55;
    a.muted = prefs.current?.muted ?? false;
    a.src = trackSrc(track);
    a.load();
    setActivated(true);
    void a.play().then(() => {
      setAutoplayBlocked(false);
    }).catch(() => {
      setAutoplayBlocked(true);
      setIsPlaying(false);
    });
  }, []);

  const play = useCallback(() => { void loadAndPlay(indexRef.current); }, [loadAndPlay]);
  const pause = useCallback(() => { audioRef.current?.pause(); }, []);
  const togglePlay = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) void loadAndPlay(indexRef.current);
    else a.pause();
  }, [loadAndPlay]);

  const next = useCallback(() => {
    const ni = pickNextIndex(indexRef.current, 1);
    void loadAndPlay(ni);
  }, [loadAndPlay, pickNextIndex]);

  const prev = useCallback(() => {
    const ni = pickNextIndex(indexRef.current, -1);
    void loadAndPlay(ni);
  }, [loadAndPlay, pickNextIndex]);

  const playTrack = useCallback((index: number) => {
    if (index < 0 || index >= CAFE_PLAYLIST.length) return;
    void loadAndPlay(index);
  }, [loadAndPlay]);

  const setVolume = useCallback((v: number) => {
    const nv = Math.min(1, Math.max(0, v));
    setVolumeState(nv);
    if (audioRef.current) { audioRef.current.volume = nv; if (nv > 0 && audioRef.current.muted) { audioRef.current.muted = false; setMuted(false); } }
    writePrefs({ volume: nv, muted: audioRef.current?.muted ?? muted, index: indexRef.current });
  }, [muted]);

  const toggleMute = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    a.muted = !a.muted;
    setMuted(a.muted);
    writePrefs({ volume: a.volume, muted: a.muted, index: indexRef.current });
  }, []);

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(() => {
    setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off"));
  }, []);

  const closePlayer = useCallback(() => {
    const a = audioRef.current;
    if (a) { a.pause(); a.src = ""; }
    setIsPlaying(false);
    setActivated(false);
    setAutoplayBlocked(false);
    setMinimized(false);
    autoplayAttemptedRef.current = false;
  }, []);

  const value = useMemo<CafePlayerContextValue>(() => ({
    tracks: CAFE_PLAYLIST,
    currentIndex,
    currentTrack: CAFE_PLAYLIST[currentIndex] ?? CAFE_PLAYLIST[0],
    isPlaying,
    volume,
    muted,
    activated,
    autoplayBlocked,
    minimized,
    shuffle,
    repeat,
    requestAutoplay,
    play,
    pause,
    togglePlay,
    next,
    prev,
    playTrack,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    setMinimized,
    closePlayer,
  }), [currentIndex, isPlaying, volume, muted, activated, autoplayBlocked, minimized, shuffle, repeat, requestAutoplay, play, pause, togglePlay, next, prev, playTrack, setVolume, toggleMute, toggleShuffle, cycleRepeat, closePlayer]);

  return <CafePlayerContext.Provider value={value}>{children}</CafePlayerContext.Provider>;
}

export function useCafePlayer(): CafePlayerContextValue {
  const ctx = useContext(CafePlayerContext);
  if (!ctx) {
    const fallback: CafePlayerContextValue = {
      tracks: CAFE_PLAYLIST,
      currentIndex: 0,
      currentTrack: CAFE_PLAYLIST[0],
      isPlaying: false,
      volume: 0.55,
      muted: false,
      activated: false,
      autoplayBlocked: false,
      minimized: false,
      shuffle: false,
      repeat: "all",
      requestAutoplay: () => {},
      play: () => {},
      pause: () => {},
      togglePlay: () => {},
      next: () => {},
      prev: () => {},
      playTrack: () => {},
      setVolume: () => {},
      toggleMute: () => {},
      toggleShuffle: () => {},
      cycleRepeat: () => {},
      setMinimized: () => {},
      closePlayer: () => {},
    };
    return fallback;
  }
  return ctx;
}
