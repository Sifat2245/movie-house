"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  LuArrowLeft,
  LuCaptions,
  LuListVideo,
  LuMaximize,
  LuMinimize,
  LuPause,
  LuPlay,
  LuRotateCcw,
  LuRotateCw,
  LuSkipForward,
  LuVolume2,
  LuVolumeX,
} from "react-icons/lu";
import type { MediaFile, TitleCard } from "@/types/catalog";
import SeekBar from "./SeekBar";
import PlayerMenu from "./PlayerMenu";
import EpisodePanel from "./EpisodePanel";
import NextUpCard from "./NextUpCard";
import PlaybackError from "./PlaybackError";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { subtitleUrl } from "@/services/catalog.service";
import { displayName, formatTime } from "@/utils/format";
import { cn } from "@/utils/cn";

interface Props {
  title: TitleCard;
  file: MediaFile;
  playlist: MediaFile[];
  next?: MediaFile;
  onSelect: (key: string) => void;
  onBack: () => void;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const VOLUME_KEY = "reelhouse:volume";

export default function VideoPlayer({ title, file, playlist, next, onSelect, onBack }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastSaved = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [waiting, setWaiting] = useState(true);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [captions, setCaptions] = useState<number>(-1);
  const [fullscreen, setFullscreen] = useState(false);
  const [controls, setControls] = useState(true);
  const [panel, setPanel] = useState(false);
  const [flash, setFlash] = useState<"play" | "pause" | "back" | "fwd" | null>(null);
  const [error, setError] = useState(false);
  const [nextDismissed, setNextDismissed] = useState(false);

  const { record, positionOf } = useWatchHistory();
  const name = displayName(title);
  const episodeLabel = file.season ? `S${file.season} · E${file.episode ?? "?"}` : playlist.length > 1 ? file.label : "";

  /* ---------------------------------------------------------- progress -- */
  const save = useCallback(
    (force = false) => {
      const v = video.current;
      if (!v || !v.duration || !Number.isFinite(v.duration)) return;
      if (!force && Math.abs(v.currentTime - lastSaved.current) < 5) return;
      lastSaved.current = v.currentTime;
      record({
        id: title.id,
        card: title,
        fileKey: file.key,
        fileLabel: file.season ? `S${file.season} E${file.episode ?? ""}` : file.label,
        position: v.currentTime,
        duration: v.duration,
      });
    },
    [record, title, file],
  );

  useEffect(() => () => save(true), [save]);

  /* ------------------------------------------------------- media setup -- */
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const savedVol = Number(localStorage.getItem(VOLUME_KEY) ?? 1);
    v.volume = Number.isFinite(savedVol) ? savedVol : 1;
    setVolume(v.volume);
    v.play().catch(() => setPlaying(false));
  }, []);

  const onLoadedMetadata = () => {
    const v = video.current!;
    setDuration(v.duration);
    const saved = positionOf(title.id, file.key);
    if (saved && saved.p > 30 && saved.d && saved.p / saved.d < 0.95) v.currentTime = saved.p;
    // Turn on English subtitles by default when available.
    if (file.subtitles.length) setCaptions(0);
  };

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    for (let i = 0; i < v.textTracks.length; i++) {
      v.textTracks[i].mode = i === captions ? "showing" : "hidden";
    }
  }, [captions]);

  /* ---------------------------------------------------------- controls -- */
  const poke = useCallback(() => {
    setControls(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (!video.current?.paused) setControls(false);
    }, 3000);
  }, []);

  const showFlash = useCallback((f: "play" | "pause" | "back" | "fwd") => {
    setFlash(f);
    setTimeout(() => setFlash(null), 500);
  }, []);

  const togglePlay = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      showFlash("play");
    } else {
      v.pause();
      showFlash("pause");
    }
    poke();
  }, [poke, showFlash]);

  const seekBy = useCallback(
    (delta: number) => {
      const v = video.current;
      if (!v) return;
      v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta));
      showFlash(delta < 0 ? "back" : "fwd");
      poke();
    },
    [poke, showFlash],
  );

  const seekTo = (t: number) => {
    if (video.current) video.current.currentTime = t;
    poke();
  };

  const changeVolume = useCallback((val: number) => {
    const v = video.current;
    if (!v) return;
    v.volume = Math.max(0, Math.min(1, val));
    v.muted = v.volume === 0;
    localStorage.setItem(VOLUME_KEY, String(v.volume));
  }, []);

  const toggleMute = useCallback(() => {
    const v = video.current;
    if (v) v.muted = !v.muted;
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void shell.current?.requestFullscreen();
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const playNext = useCallback(() => {
    if (next) {
      save(true);
      onSelect(next.key);
    }
  }, [next, onSelect, save]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type !== "range") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const v = video.current;
      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "arrowleft":
        case "j":
          e.preventDefault();
          seekBy(e.key === "j" ? -10 : -5 * (e.shiftKey ? 6 : 2));
          break;
        case "arrowright":
        case "l":
          e.preventDefault();
          seekBy(e.key === "l" ? 10 : 5 * (e.shiftKey ? 6 : 2));
          break;
        case "arrowup":
          e.preventDefault();
          if (v) changeVolume(v.volume + 0.1);
          poke();
          break;
        case "arrowdown":
          e.preventDefault();
          if (v) changeVolume(v.volume - 0.1);
          poke();
          break;
        case "m":
          toggleMute();
          poke();
          break;
        case "f":
          toggleFullscreen();
          break;
        case "c":
          if (file.subtitles.length) setCaptions((c) => (c >= 0 ? -1 : 0));
          poke();
          break;
        case "n":
          playNext();
          break;
        case "escape":
          if (panel) setPanel(false);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, seekBy, changeVolume, toggleMute, toggleFullscreen, playNext, poke, file.subtitles.length, panel]);

  const remaining = duration - time;
  const showNextUp = Boolean(next) && !nextDismissed && duration > 0 && remaining < 30 && remaining > 0;

  return (
    <div
      ref={shell}
      className={cn("relative h-dvh w-full select-none overflow-hidden bg-black", !controls && playing && "cursor-none")}
      onMouseMove={poke}
      onTouchStart={poke}
    >
      <video
        ref={video}
        src={file.url}
        className="absolute inset-0 size-full"
        playsInline
        preload="auto"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onPlay={() => {
          setPlaying(true);
          poke();
        }}
        onPause={() => {
          setPlaying(false);
          setControls(true);
          save(true);
        }}
        onTimeUpdate={(e) => {
          setTime(e.currentTarget.currentTime);
          save();
        }}
        onProgress={(e) => {
          const v = e.currentTarget;
          if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
        }}
        onLoadedMetadata={onLoadedMetadata}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onWaiting={() => setWaiting(true)}
        onCanPlay={() => setWaiting(false)}
        onPlaying={() => setWaiting(false)}
        onVolumeChange={(e) => {
          setVolume(e.currentTarget.volume);
          setMuted(e.currentTarget.muted);
        }}
        onRateChange={(e) => setSpeed(e.currentTarget.playbackRate)}
        onEnded={() => {
          save(true);
          if (next) playNext();
        }}
        onError={() => {
          setError(true);
          setWaiting(false);
        }}
      >
        {file.subtitles.map((s, i) => (
          <track key={s.url} kind="subtitles" src={subtitleUrl(s.url)} label={s.label} srcLang={i === 0 ? "en" : undefined} />
        ))}
      </video>

      {/* Buffering */}
      <AnimatePresence>
        {waiting && !error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="size-14 animate-spin rounded-full border-[3px] border-white/15 border-t-gold" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center flash on play/pause/seek */}
      <AnimatePresence>
        {flash && (
          <motion.div
            key={flash}
            initial={{ opacity: 0.9, scale: 0.7 }}
            animate={{ opacity: 0, scale: 1.3 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-none absolute inset-0 grid place-items-center"
          >
            <span className="grid size-20 place-items-center rounded-full bg-black/50 backdrop-blur">
              {flash === "play" && <LuPlay className="ml-1 size-9 fill-current" />}
              {flash === "pause" && <LuPause className="size-9 fill-current" />}
              {flash === "back" && <LuRotateCcw className="size-8" />}
              {flash === "fwd" && <LuRotateCw className="size-8" />}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {error && <PlaybackError title={title} file={file} onBack={onBack} />}

      {/* Chrome */}
      <AnimatePresence>
        {(controls || !playing) && !error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/80 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/90 to-transparent" />

            <div className="absolute inset-x-0 top-0 flex items-center gap-4 p-4 sm:p-6">
              <button onClick={onBack} className="grid size-11 place-items-center rounded-full hover:bg-white/10" aria-label="Back">
                <LuArrowLeft className="size-6" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-display text-2xl font-extrabold uppercase leading-none sm:text-3xl">{name}</p>
                {episodeLabel && <p className="mt-1 truncate text-sm text-cream/70">{episodeLabel}</p>}
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 px-4 pb-4 sm:px-6 sm:pb-6">
              <SeekBar time={time} duration={duration} buffered={buffered} onSeek={seekTo} />
              <div className="mt-2 flex items-center gap-1 sm:gap-2">
                <IconBtn label={playing ? "Pause (k)" : "Play (k)"} onClick={togglePlay}>
                  {playing ? <LuPause className="size-7 fill-current" /> : <LuPlay className="size-7 fill-current" />}
                </IconBtn>
                <IconBtn label="Back 10s (j)" onClick={() => seekBy(-10)}>
                  <LuRotateCcw className="size-6" />
                </IconBtn>
                <IconBtn label="Forward 10s (l)" onClick={() => seekBy(10)}>
                  <LuRotateCw className="size-6" />
                </IconBtn>
                <div className="group/vol flex items-center">
                  <IconBtn label="Mute (m)" onClick={toggleMute}>
                    {muted || volume === 0 ? <LuVolumeX className="size-6" /> : <LuVolume2 className="size-6" />}
                  </IconBtn>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => changeVolume(Number(e.target.value))}
                    className="player-range w-0 opacity-0 transition-all duration-300 group-hover/vol:w-24 group-hover/vol:opacity-100 focus:w-24 focus:opacity-100"
                    aria-label="Volume"
                  />
                </div>
                <span className="ml-2 text-sm tabular-nums text-cream/80">
                  {formatTime(time)} <span className="text-cream/40">/ {formatTime(duration)}</span>
                </span>

                <div className="ml-auto flex items-center gap-1 sm:gap-2">
                  {next && (
                    <IconBtn label="Next episode (n)" onClick={playNext}>
                      <LuSkipForward className="size-6" />
                    </IconBtn>
                  )}
                  {playlist.length > 1 && (
                    <IconBtn label="Episodes" onClick={() => setPanel((p) => !p)} active={panel}>
                      <LuListVideo className="size-6" />
                    </IconBtn>
                  )}
                  {file.subtitles.length > 0 && (
                    <PlayerMenu
                      label="Subtitles (c)"
                      icon={<LuCaptions className={cn("size-6", captions >= 0 && "text-gold")} />}
                      value={captions}
                      options={[{ value: -1, label: "Off" }, ...file.subtitles.map((s, i) => ({ value: i, label: s.label }))]}
                      onChange={setCaptions}
                    />
                  )}
                  <PlayerMenu
                    label="Playback speed"
                    icon={<span className="w-8 text-sm font-bold">{speed}x</span>}
                    value={speed}
                    options={SPEEDS.map((s) => ({ value: s, label: s === 1 ? "Normal" : `${s}x` }))}
                    onChange={(s) => {
                      if (video.current) video.current.playbackRate = s;
                    }}
                  />
                  <IconBtn label="Fullscreen (f)" onClick={toggleFullscreen}>
                    {fullscreen ? <LuMinimize className="size-6" /> : <LuMaximize className="size-6" />}
                  </IconBtn>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showNextUp && next && (
          <NextUpCard title={title} next={next} remaining={remaining} onPlay={playNext} onDismiss={() => setNextDismissed(true)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {panel && (
          <EpisodePanel
            title={title}
            playlist={playlist}
            currentKey={file.key}
            onSelect={(k) => {
              setPanel(false);
              save(true);
              onSelect(k);
            }}
            onClose={() => setPanel(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function IconBtn({ label, onClick, children, active }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "grid size-11 place-items-center rounded-full text-cream/90 transition-[background-color,transform] hover:scale-110 hover:bg-white/10 hover:text-cream active:scale-95",
        active && "bg-white/15",
      )}
    >
      {children}
    </button>
  );
}
