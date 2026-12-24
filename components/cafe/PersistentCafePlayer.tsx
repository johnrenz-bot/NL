"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronUp, Coffee, ListMusic, Music2, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { useCafePlayer } from "@/components/cafe/CafePlayerContext";

function EqBars({ playing }: { playing: boolean }) {
  return (
    <span className="flex h-4 items-end gap-[2px]" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="w-[3px] rounded-full bg-[#E8C9A0]"
          style={{
            height: playing ? undefined : 4,
            animation: playing ? `cafe-eq 0.9s ease-in-out ${i * 0.15}s infinite` : "none",
            minHeight: 4,
          }}
        />
      ))}
    </span>
  );
}

export function PersistentCafePlayer() {
  const pathname = usePathname();
  const {
    tracks, currentIndex, currentTrack, isPlaying, volume, muted, activated, autoplayBlocked,
    togglePlay, next, prev, setVolume, toggleMute, minimized, setMinimized, closePlayer, play,
    playTrack, shuffle, repeat, toggleShuffle, cycleRepeat,
  } = useCafePlayer();
  const [showList, setShowList] = useState(false);

  const onCafe = pathname === "/cafe" || pathname.startsWith("/cafe/");

  const showBlockedPrompt = onCafe && autoplayBlocked && !isPlaying;

  if (!activated) return null;
  if (autoplayBlocked && !isPlaying && !onCafe) return null;

  if (showBlockedPrompt) {
    return (
      <div className="fixed bottom-20 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 sm:bottom-6 sm:left-auto sm:right-6 sm:translate-x-0">
        <button
          type="button"
          onClick={play}
          className="group flex w-full items-center gap-4 rounded-[22px] border border-[#E8D2BA]/70 bg-[#FFF8EF]/96 p-4 text-left shadow-[0_24px_60px_-20px_rgba(73,53,45,0.45)] backdrop-blur-xl transition-transform hover:-translate-y-0.5 cursor-pointer dark:border-[#6B4F3D] dark:bg-[#2C1E15]/96"
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#D5A477] text-white shadow-sm transition-transform group-hover:scale-105">
            <Play className="ml-0.5 h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base font-bold text-[#49352D] dark:text-[#FAF2E6]">Tap to play café music ☕</span>
            <span className="mt-0.5 block text-xs text-[#8B6650] dark:text-[#D5BFA6]">Soft background tunes for your cozy visit</span>
          </span>
          <span className="shrink-0 text-2xl" aria-hidden="true">🎶</span>
        </button>
      </div>
    );
  }

  const isCompact = minimized;

  return (
    <aside
      aria-label="Café music player"
      className="fixed bottom-20 right-3 z-[65] w-[calc(100vw-1.5rem)] max-w-[360px] transition-all duration-300 sm:bottom-5 sm:right-5 lg:bottom-6 lg:right-6"
    >
      <div className="overflow-hidden rounded-[22px] border border-[#D9C4AA]/70 bg-[#2C1E15]/96 text-[#FAF4EB] shadow-[0_24px_60px_-20px_rgba(24,14,8,0.75)] backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => setMinimized(!minimized)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
            aria-label={minimized ? "Expand player" : "Collapse player"}
            aria-expanded={!minimized}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#D5A477]/25 text-[#F4C08F]">
              <Music2 className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-title text-xs font-semibold leading-tight text-[#FAF4EB]">
                {currentTrack.title}
              </span>
              <span className="block truncate text-[10px] text-[#E8DCCB]/70">{currentTrack.artist}</span>
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-1">
            <EqBars playing={isPlaying} />
            {!onCafe && (
              <Link href="/cafe#jukebox" title="Back to Café" className="ml-1 grid h-7 w-7 place-items-center rounded-full text-[#E8DCCB]/75 hover:bg-white/10 hover:text-white">
                <Coffee className="h-3.5 w-3.5" />
              </Link>
            )}
            <button type="button" onClick={() => setMinimized(!minimized)} aria-label={minimized ? "Expand player" : "Collapse player"} className="grid h-7 w-7 place-items-center rounded-full text-[#E8DCCB]/75 hover:bg-white/10 hover:text-white cursor-pointer">
              {minimized ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            <button type="button" onClick={closePlayer} aria-label="Close music player" className="grid h-7 w-7 place-items-center rounded-full text-[#E8DCCB]/75 hover:bg-white/10 hover:text-white cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className={`${isCompact ? "hidden" : "block"} px-3.5 py-3`}>
          <div className="flex items-center justify-center gap-2">
            <button type="button" onClick={toggleShuffle} aria-label="Shuffle" aria-pressed={shuffle} className={`grid h-8 w-8 place-items-center rounded-full cursor-pointer transition-colors ${shuffle ? "bg-[#D5A477]/25 text-[#F4C08F]" : "text-[#F3E5D3]/70 hover:bg-white/10 hover:text-white"}`}>
              <Shuffle className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={prev} aria-label="Previous track" className="grid h-9 w-9 place-items-center rounded-full text-[#F3E5D3]/85 hover:bg-white/10 hover:text-white cursor-pointer">
              <SkipBack className="h-4 w-4" />
            </button>
            <button type="button" onClick={togglePlay} aria-label={isPlaying ? "Pause" : "Play"} className="grid h-11 w-11 place-items-center rounded-full bg-[#D5A477] text-[#2C1E15] shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer">
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
            </button>
            <button type="button" onClick={next} aria-label="Next track" className="grid h-9 w-9 place-items-center rounded-full text-[#F3E5D3]/85 hover:bg-white/10 hover:text-white cursor-pointer">
              <SkipForward className="h-4 w-4" />
            </button>
            <button type="button" onClick={cycleRepeat} aria-label={`Repeat ${repeat}`} className={`grid h-8 w-8 place-items-center rounded-full cursor-pointer transition-colors ${repeat !== "off" ? "bg-[#D5A477]/25 text-[#F4C08F]" : "text-[#F3E5D3]/70 hover:bg-white/10 hover:text-white"}`}>
              {repeat === "one" ? <Repeat1 className="h-3.5 w-3.5" /> : <Repeat className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <button type="button" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} className="grid h-7 w-7 place-items-center rounded-full text-[#E8DCCB]/75 hover:bg-white/10 hover:text-white cursor-pointer">
              {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round((muted ? 0 : volume) * 100)}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#D5A477]"
              aria-label="Volume"
            />
            <button
              type="button"
              onClick={() => setShowList((v) => !v)}
              aria-label={showList ? "Hide playlist" : "Show playlist"}
              aria-pressed={showList}
              className={`grid h-7 w-7 place-items-center rounded-full cursor-pointer transition-colors ${showList ? "bg-[#D5A477]/25 text-[#F4C08F]" : "text-[#E8DCCB]/75 hover:bg-white/10 hover:text-white"}`}
              title="Playlist"
            >
              <ListMusic className="h-4 w-4" />
            </button>
          </div>

          {showList && (
            <div className="mt-3 max-h-44 overflow-auto rounded-xl border border-white/10 bg-black/10 p-1.5">
              <p className="px-2 pb-1.5 pt-1 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-[#E8DCCB]/60">Playlist</p>
              {tracks.map((track, idx) => {
                const active = idx === currentIndex;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => playTrack(idx)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors cursor-pointer ${active ? "bg-[#D5A477]/20 text-[#FAF4EB]" : "text-[#E8DCCB]/80 hover:bg-white/5"}`}
                  >
                    <span className="w-4 shrink-0 text-[10px] tabular-nums text-[#E8DCCB]/55">{active && isPlaying ? "♪" : idx + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-[11px] font-medium">{track.title}</span>
                    <span className="shrink-0 text-[10px] text-[#E8DCCB]/50">{track.mood || ""}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <style jsx global>{`
        @keyframes cafe-eq {
          0%, 100% { height: 4px; opacity: 0.5; }
          50% { height: 16px; opacity: 1; }
        }
      `}</style>
    </aside>
  );
}
