"use client";

import React from "react";
import { ExternalLink, Music2, Pause, Play, Repeat, Repeat1, Shuffle, SkipForward, Volume2, VolumeX } from "lucide-react";
import { CAFE_SPOTIFY_PLAYLIST } from "@/lib/cafe/data";
import { useCafePlayer } from "@/components/cafe/CafePlayerContext";
import { useI18n } from "@/components/I18nContext";
import styles from "@/app/cafe/cafe.module.css";

function MiniEq({ active }: { active: boolean }) {
  return (
    <span className={styles.miniEq} aria-hidden="true">
      {[0,1,2,3].map((i) => <span key={i} style={{ animationPlayState: active ? "running" : "paused", animationDelay: `${i * 0.12}s` }} />)}
    </span>
  );
}

export function CafeJukebox() {
  const { t } = useI18n();
  const {
    tracks, currentIndex, isPlaying, togglePlay, playTrack, next,
    muted, volume, toggleMute, setVolume, currentTrack,
    shuffle, repeat, toggleShuffle, cycleRepeat,
  } = useCafePlayer();

  return (
    <section id="jukebox" className={`${styles.section} ${styles.sectionCream}`}>
      <div className="nathlee-shell">
        <div className={styles.sectionHeadRow}>
          <div>
            <span className={styles.cafePill}><Music2 className="h-3.5 w-3.5" style={{ color: "#C97A42" }} aria-hidden="true" />{t("cafe.jukebox.eyebrow")}</span>
            <h2 className={styles.sectionTitle}>{t("cafe.jukebox.title")}</h2>
            <p className={styles.sectionDesc}>{t("cafe.jukebox.description")}</p>
          </div>
          <a href={CAFE_SPOTIFY_PLAYLIST.playlistUrl} target="_blank" rel="noopener noreferrer" className={styles.spotifyLink}>
            <span>{t("cafe.playlist.openSpotify")}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className={styles.jukeboxLayout}>
          <div className={styles.jukeboxNow}>
            <div className={styles.jukeboxDisc} aria-hidden="true">
              <div className={`${styles.jukeboxDiscInner} ${isPlaying ? styles.jukeboxDiscSpin : ""}`}>
                <div className={styles.jukeboxDiscGrooves} />
                <div className={styles.jukeboxDiscLabel}>
                  <span>☕</span>
                </div>
              </div>
              <div className={styles.jukeboxArm} style={{ transform: isPlaying ? "rotate(18deg)" : "rotate(-8deg)" }} />
            </div>
            <p className={styles.jukeboxNowLabel}>{isPlaying ? t("cafe.jukebox.nowPlaying") : t("cafe.jukebox.ready")}</p>
            <p className={styles.jukeboxNowTitle}>{currentTrack.title}</p>
            <p className={styles.jukeboxNowArtist}>{currentTrack.artist}</p>

            <div className={styles.jukeboxControls}>
              <button
                type="button"
                onClick={toggleShuffle}
                className={`${styles.jukeboxIconBtn} ${shuffle ? styles.jukeboxIconBtnActive : ""}`}
                aria-label={shuffle ? "Shuffle on" : "Shuffle off"}
                aria-pressed={shuffle}
                title="Shuffle"
              >
                <Shuffle className="h-4 w-4" />
              </button>
              <button type="button" onClick={togglePlay} className={styles.jukeboxPlayBtn} aria-label={isPlaying ? "Pause" : "Play"}>
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
              </button>
              <button type="button" onClick={next} className={styles.jukeboxSkipBtn} aria-label="Next track">
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={cycleRepeat}
                className={`${styles.jukeboxIconBtn} ${repeat !== "off" ? styles.jukeboxIconBtnActive : ""}`}
                aria-label={`Repeat: ${repeat}`}
                title={`Repeat: ${repeat}`}
              >
                {repeat === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
              </button>
            </div>

            <div className={styles.jukeboxVolume}>
              <button type="button" onClick={toggleMute} className={styles.jukeboxVolIcon} aria-label={muted ? "Unmute" : "Mute"}>
                {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input type="range" min={0} max={100} value={Math.round((muted ? 0 : volume) * 100)} onChange={(e) => setVolume(Number(e.target.value) / 100)} className={styles.volumeRange} aria-label="Volume" />
            </div>
          </div>

          <div className={styles.trackList}>
            <div className={styles.playlistPanelHead}>
              <span className={styles.playlistPanelTitle}>Playlist</span>
              <span className={styles.playlistPanelMeta}>{tracks.length} tracks · {shuffle ? "Shuffle on" : "In order"} · Repeat {repeat}</span>
            </div>
            {tracks.map((track, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => playTrack(idx)}
                  className={`${styles.trackRow} ${active ? styles.trackRowActive : ""}`}
                  aria-pressed={active}
                  aria-label={`Play ${track.title}`}
                >
                  <span className={styles.trackIndex}>
                    {active && isPlaying ? <MiniEq active={true} /> : <span className={styles.trackNum}>{idx + 1}</span>}
                  </span>
                  <span className={styles.trackMeta}>
                    <span className={styles.trackTitle}>{track.title}</span>
                    <span className={styles.trackArtist}>{track.artist}{track.mood ? ` · ${track.mood}` : ""}</span>
                  </span>
                  <span className={styles.trackAction} aria-hidden="true">
                    {active && isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </span>
                </button>
              );
            })}
            <p className={styles.trackNote}>
              {t("cafe.jukebox.note")} <span className={styles.trackNoteCode}>Add MP3s to <code>public/music/</code> and list them in <code>lib/cafe/data.ts</code> (CAFE_PLAYLIST).</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
