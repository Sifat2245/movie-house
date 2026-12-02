"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  LuArrowLeft,
  LuAudioLines,
  LuCast,
  LuLayers,
  LuListVideo,
  LuMaximize,
  LuMinimize,
  LuPause,
  LuPictureInPicture2,
  LuPlay,
  LuRotateCcw,
  LuRotateCw,
  LuSkipForward,
  LuUsers,
  LuVolume2,
  LuVolumeX,
} from "react-icons/lu";
import type { MediaFile, ProbeInfo, TitleCard } from "@/types/catalog";
import SeekBar from "./SeekBar";
import PlayerMenu from "./PlayerMenu";
import PlayerSettings from "./PlayerSettings";
import EpisodePanel from "./EpisodePanel";
import PartyPanel from "./PartyPanel";
import NextUpCard from "./NextUpCard";
import PlaybackError from "./PlaybackError";
import SkipIntroButton from "./SkipIntroButton";
import SubtitleOverlay from "./SubtitleOverlay";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { DEFAULT_INTRO_LENGTH, useIntroSkip } from "@/hooks/useIntroSkip";
import type { WatchParty } from "@/hooks/useWatchParty";
import { streamUrl, subtitleUrl } from "@/services/catalog.service";
import { displayName, formatTime, sectionLabel } from "@/utils/format";
import { parseSubtitles, type Cue } from "@/utils/vtt";
import { cn } from "@/utils/cn";

interface Props {
  title: TitleCard;
  file: MediaFile;
  playlist: MediaFile[];
  next?: MediaFile;
  versions: TitleCard[];
  probe?: ProbeInfo;
  party: WatchParty;
  notify: (text: string) => void;
  onSelect: (key: string) => void;
  onStartParty: (position: number) => Promise<void>;
  onLeaveParty: () => void;
  onBack: () => void;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const VOLUME_KEY = "reelhouse:volume";
const SUB_SIZE_KEY = "reelhouse:sub-size";

type Mode = "direct" | "stream";
type Panel = "episodes" | "party" | null;

export default function VideoPlayer({ title, file, playlist, next, versions, probe, party, notify, onSelect, onStartParty, onLeaveParty, onBack }: Props) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastSaved = useRef(0);
  const autoSkipped = useRef(false);

  const { record, positionOf } = useWatchHistory();
  const intro = useIntroSkip(title.id);

  // Where to start: resume point if there is one.
  const [startAt] = useState(() => {
    const saved = positionOf(title.id, file.key);
    return saved && saved.p > 30 && saved.d && saved.p / saved.d < 0.95 ? saved.p : 0;
  });

  /* ------------------------------------------------ playback engine ---- */
  // Browser-safe files play straight from the FTP server; others go through ffmpeg.
  const [mode, setMode] = useState<Mode>(probe && !probe.browserSafe ? "stream" : "direct");
  const [offset, setOffset] = useState(startAt);
  const [audioTrack, setAudioTrack] = useState(0);
  const wantPlaying = useRef(true);

  // Set once the browser has failed to decode the video itself.
  const [encode, setEncode] = useState(false);
  const src = mode === "direct" ? file.url : streamUrl(file.url, offset, audioTrack, encode);

  const [playing, setPlaying] = useState(false);
  const [rawTime, setRawTime] = useState(0);
  const [mediaDuration, setMediaDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [waiting, setWaiting] = useState(true);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [controls, setControls] = useState(true);
  const [panel, setPanel] = useState<Panel>(party.code ? "party" : null);
  const [flash, setFlash] = useState<"play" | "pause" | "back" | "fwd" | null>(null);
  const [error, setError] = useState(false);
  const [nextDismissed, setNextDismissed] = useState(false);
  const [canCast, setCanCast] = useState(false);

  const base = mode === "stream" ? offset : 0;
  const time = base + rawTime;
  const duration = mode === "stream" ? probe?.duration || mediaDuration + offset : mediaDuration || probe?.duration || 0;
  const name = displayName(title);
  const isEpisode = title.kind === "series" && (file.episode !== undefined || file.season !== undefined);
  const episodeLabel = file.season ? `S${file.season} · E${file.episode ?? "?"}` : playlist.length > 1 ? file.label : "";

  /* ---------------------------------------------------- subtitles ---- */
  const [localSubs, setLocalSubs] = useState<{ label: string; cues: Cue[] }[]>([]);
  const subtitleOptions = useMemo(() => [...file.subtitles.map((s) => ({ label: s.label })), ...localSubs.map((s) => ({ label: s.label }))], [file.subtitles, localSubs]);
  const [subIndex, setSubIndex] = useState(file.subtitles.length ? 0 : -1);
  const [cues, setCues] = useState<Cue[]>([]);
  const [subOffset, setSubOffset] = useState(0);
  const [subSize, setSubSize] = useState(1.4);

  useEffect(() => {
    const saved = Number(localStorage.getItem(SUB_SIZE_KEY));
    if (saved) {
      const t = setTimeout(() => setSubSize(saved), 0);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (subIndex < 0) {
      Promise.resolve().then(() => !cancelled && setCues([]));
    } else if (subIndex < file.subtitles.length) {
      fetch(subtitleUrl(file.subtitles[subIndex].url))
        .then((r) => (r.ok ? r.text() : ""))
        .then((txt) => !cancelled && setCues(parseSubtitles(txt)))
        .catch(() => !cancelled && setCues([]));
    } else {
      const local = localSubs[subIndex - file.subtitles.length];
      Promise.resolve().then(() => !cancelled && setCues(local?.cues ?? []));
    }
    return () => {
      cancelled = true;
    };
  }, [subIndex, file.subtitles, localSubs]);

  const loadSubtitleFile = async (f: File) => {
    const parsed = parseSubtitles(await f.text());
    if (!parsed.length) return notify("Couldn't read any subtitles in that file.");
    setLocalSubs((prev) => [...prev, { label: f.name.replace(/\.(srt|vtt)$/i, "").slice(0, 40), cues: parsed }]);
    setSubIndex(file.subtitles.length + localSubs.length);
    notify(`Loaded ${parsed.length} subtitle lines`);
  };

  /* ----------------------------------------------------- progress ---- */
  const save = useCallback(
    (force = false) => {
      const v = video.current;
      if (!v || !duration || !Number.isFinite(duration)) return;
      const t = base + v.currentTime;
      if (!force && Math.abs(t - lastSaved.current) < 5) return;
      lastSaved.current = t;
      record({
        id: title.id,
        card: title,
        fileKey: file.key,
        fileLabel: file.season ? `S${file.season} E${file.episode ?? ""}` : file.label,
        position: t,
        duration,
      });
    },
    [record, title, file, duration, base],
  );
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => () => saveRef.current(true), []);

  /* ------------------------------------------------ media setup ------ */
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const savedVol = Number(localStorage.getItem(VOLUME_KEY) ?? 1);
    v.volume = Number.isFinite(savedVol) ? savedVol : 1;
    const remote = (v as HTMLVideoElement & { remote?: { watchAvailability: (cb: (a: boolean) => void) => Promise<number> } }).remote;
    remote?.watchAvailability((a) => setCanCast(a)).catch(() => {});
  }, []);

  // A new source (first load, seek in converted mode, audio switch) should keep playing.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    setError(false);
    if (wantPlaying.current) v.play().catch(() => setPlaying(false));
  }, [src]);

  const onLoadedMetadata = () => {
    const v = video.current!;
    setMediaDuration(v.duration);
    if (mode === "direct" && startAt && v.currentTime < 1) v.currentTime = startAt;
  };

  /* ------------------------------------------------- controls -------- */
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

  /** Low-level seek used by both the user and the party sync. */
  const seekAbs = useCallback(
    (t: number) => {
      const v = video.current;
      if (!v) return;
      const target = Math.max(0, Math.min(duration ? duration - 1 : t, t));
      if (mode === "direct") v.currentTime = target;
      else {
        wantPlaying.current = !v.paused;
        setRawTime(0);
        setOffset(target);
      }
    },
    [mode, duration],
  );

  const userSeek = useCallback(
    (t: number) => {
      // Learn where this show's intro ends from manual skips early in an episode.
      if (isEpisode && time < 240 && t - time > 15 && t < 420) intro.learn(t);
      seekAbs(t);
      poke();
      setTimeout(() => party.broadcast({ position: t }), 50);
    },
    [isEpisode, time, intro, seekAbs, poke, party],
  );

  const togglePlay = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      wantPlaying.current = true;
      void v.play();
      showFlash("play");
      party.broadcast({ playing: true });
    } else {
      wantPlaying.current = false;
      v.pause();
      showFlash("pause");
      party.broadcast({ playing: false });
    }
    poke();
  }, [poke, showFlash, party]);

  const seekBy = useCallback(
    (delta: number) => {
      userSeek(time + delta);
      showFlash(delta < 0 ? "back" : "fwd");
    },
    [time, userSeek, showFlash],
  );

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

  const togglePip = useCallback(async () => {
    const v = video.current;
    if (!v || !document.pictureInPictureEnabled) return;
    if (document.pictureInPictureElement) await document.exitPictureInPicture();
    else await v.requestPictureInPicture().catch(() => notify("Picture-in-picture isn't available here."));
  }, [notify]);

  const cast = useCallback(() => {
    const v = video.current as (HTMLVideoElement & { remote?: { prompt: () => Promise<void> } }) | null;
    v?.remote?.prompt().catch(() => {});
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const playNext = useCallback(() => {
    if (!next) return;
    save(true);
    party.broadcast({ fileKey: next.key, position: 0, playing: true });
    onSelect(next.key);
  }, [next, onSelect, save, party]);

  const introEnd = intro.learnedEnd ?? DEFAULT_INTRO_LENGTH;
  const skipIntro = useCallback(() => {
    userSeek(intro.learnedEnd ?? time + DEFAULT_INTRO_LENGTH);
  }, [intro.learnedEnd, time, userSeek]);

  const switchAudio = (i: number) => {
    const t = time;
    wantPlaying.current = !video.current?.paused;
    setAudioTrack(i);
    if (i === 0 && probe?.browserSafe) {
      setMode("direct");
      setTimeout(() => video.current && (video.current.currentTime = t), 300);
    } else {
      setMode("stream");
      setOffset(t);
    }
    notify(`Audio: ${probe?.audio[i]?.language ?? probe?.audio[i]?.title ?? `Track ${i + 1}`}`);
  };

  // Let the watch party drive this player.
  useEffect(() => {
    party.bind({
      fileKey: file.key,
      getTime: () => (mode === "stream" ? offset : 0) + (video.current?.currentTime ?? 0),
      isPlaying: () => Boolean(video.current && !video.current.paused),
      play: () => {
        wantPlaying.current = true;
        void video.current?.play();
      },
      pause: () => {
        wantPlaying.current = false;
        video.current?.pause();
      },
      seek: seekAbs,
    });
    return () => party.bind(null);
  }, [party, file.key, mode, offset, seekAbs]);

  // Auto-skip a learned intro once per episode, if the viewer turned it on.
  const maybeAutoSkip = (t: number) => {
    if (!isEpisode || !intro.auto || !intro.learnedEnd || autoSkipped.current) return;
    if (t > 2 && t < intro.learnedEnd - 5) {
      autoSkipped.current = true;
      seekAbs(intro.learnedEnd);
      notify("Intro skipped");
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type !== "range") return;
      if (e.target instanceof HTMLTextAreaElement || e.metaKey || e.ctrlKey || e.altKey) return;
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
          seekBy(e.key === "j" ? -10 : e.shiftKey ? -30 : -10);
          break;
        case "arrowright":
        case "l":
          e.preventDefault();
          seekBy(e.key === "l" ? 10 : e.shiftKey ? 30 : 10);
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
        case "p":
          void togglePip();
          break;
        case "c":
          if (subtitleOptions.length) setSubIndex((c) => (c >= 0 ? -1 : 0));
          poke();
          break;
        case "s":
          if (isEpisode && time < 400) skipIntro();
          break;
        case "n":
          playNext();
          break;
        case "escape":
          if (panel) setPanel(null);
          break;
        case "backspace":
          if (!panel) onBack();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, seekBy, changeVolume, toggleMute, toggleFullscreen, togglePip, playNext, poke, subtitleOptions.length, panel, isEpisode, time, skipIntro, onBack]);

  const remaining = duration - time;
  const showNextUp = Boolean(next) && !nextDismissed && duration > 0 && remaining < 30 && remaining > 0;
  const showSkip = isEpisode && !error && time > 3 && time < Math.min(introEnd - 3, 400) && (!intro.auto || !intro.learnedEnd);
  const chromeVisible = (controls || !playing) && !error;

  return (
    <div
      ref={shell}
      className={cn("relative h-dvh w-full select-none overflow-hidden bg-black", !chromeVisible && "cursor-none")}
      onMouseMove={poke}
      onTouchStart={poke}
    >
      <video
        ref={video}
        src={src}
        className="absolute inset-0 size-full"
        playsInline
        preload="auto"
        disableRemotePlayback={mode === "stream"}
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
          setRawTime(e.currentTarget.currentTime);
          maybeAutoSkip(base + e.currentTarget.currentTime);
          save();
        }}
        onProgress={(e) => {
          const v = e.currentTarget;
          if (v.buffered.length) setBuffered(base + v.buffered.end(v.buffered.length - 1));
        }}
        onLoadedMetadata={onLoadedMetadata}
        onDurationChange={(e) => setMediaDuration(e.currentTarget.duration)}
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
          if (mode === "direct" || !encode) {
            // The browser can't decode it: have the server re-encode from where we were.
            const t = time;
            setMode("stream");
            setEncode(true);
            setOffset(t);
            notify("Converting this file for your browser…");
          } else {
            setError(true);
            setWaiting(false);
          }
        }}
      />

      <SubtitleOverlay cues={cues} time={time} offset={subOffset} size={subSize} raised={chromeVisible} />

      {/* Letterbox reveal when the film starts */}
      <motion.div className="pointer-events-none absolute inset-x-0 top-0 z-30 bg-black" initial={{ height: "50%" }} animate={{ height: 0 }} transition={{ duration: 0.9, ease: [0.7, 0, 0.2, 1] }} />
      <motion.div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-black" initial={{ height: "50%" }} animate={{ height: 0 }} transition={{ duration: 0.9, ease: [0.7, 0, 0.2, 1] }} />

      <AnimatePresence>
        {waiting && !error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="flex flex-col items-center gap-3">
              <span className="size-14 animate-spin rounded-full border-[3px] border-white/15 border-t-gold" />
              {mode === "stream" && <p className="text-sm text-cream/60">Converting on the server…</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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

      <AnimatePresence>
        {chromeVisible && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/85 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/90 to-transparent" />

            <div className="absolute inset-x-0 top-0 flex items-center gap-4 p-4 sm:p-6">
              <button onClick={onBack} className="grid size-11 place-items-center rounded-full hover:bg-white/10" aria-label="Back">
                <LuArrowLeft className="size-6" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-display text-2xl font-extrabold uppercase leading-none sm:text-3xl">{name}</p>
                <p className="mt-1 truncate text-sm text-cream/70">
                  {[episodeLabel, mode === "stream" ? "Converted by server" : null, party.code ? `Party ${party.code} · ${party.members.length} watching` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 px-4 pb-4 sm:px-6 sm:pb-6">
              <SeekBar time={time} duration={duration} buffered={buffered} onSeek={userSeek} />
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
                <span className="ml-2 hidden text-sm tabular-nums text-cream/80 sm:inline">
                  {formatTime(time)} <span className="text-cream/40">/ {formatTime(duration)}</span>
                </span>

                <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5">
                  {next && (
                    <IconBtn label="Next episode (n)" onClick={playNext}>
                      <LuSkipForward className="size-6" />
                    </IconBtn>
                  )}
                  {playlist.length > 1 && (
                    <IconBtn label="Episodes" onClick={() => setPanel((p) => (p === "episodes" ? null : "episodes"))} active={panel === "episodes"}>
                      <LuListVideo className="size-6" />
                    </IconBtn>
                  )}
                  {(probe?.audio.length ?? 0) > 1 && (
                    <PlayerMenu
                      label="Audio"
                      icon={<LuAudioLines className="size-6" />}
                      value={audioTrack}
                      options={probe!.audio.map((a) => ({
                        value: a.index,
                        label: a.language ?? a.title ?? `Track ${a.index + 1}`,
                        hint: `${a.codec.toUpperCase()} · ${a.channels > 2 ? `${a.channels - 1}.1` : "stereo"}`,
                      }))}
                      onChange={switchAudio}
                    />
                  )}
                  {versions.length > 0 && (
                    <PlayerMenu
                      label="Version"
                      icon={<LuLayers className="size-6" />}
                      value="current"
                      options={[
                        { value: "current", label: "This version", hint: [title.quality, ...title.tags.filter((t) => t !== "WEB" && t !== "BluRay")].filter(Boolean).join(" · ") || sectionLabel(title.section) },
                        ...versions.map((v) => ({
                          value: v.id,
                          label: sectionLabel(v.section),
                          hint: [v.quality, ...v.tags.filter((t) => t !== "WEB" && t !== "BluRay")].filter(Boolean).join(" · ") || undefined,
                        })),
                      ]}
                      onChange={(id) => {
                        if (id !== "current") router.push(`/watch/${id}`);
                      }}
                    />
                  )}
                  <PlayerSettings
                    subtitles={subtitleOptions}
                    active={subIndex}
                    onSelect={setSubIndex}
                    onLoadFile={loadSubtitleFile}
                    offset={subOffset}
                    onOffset={setSubOffset}
                    size={subSize}
                    onSize={(v) => {
                      setSubSize(v);
                      localStorage.setItem(SUB_SIZE_KEY, String(v));
                    }}
                  />
                  <PlayerMenu
                    label="Playback speed"
                    icon={<span className="w-8 text-sm font-bold">{speed}x</span>}
                    value={speed}
                    options={SPEEDS.map((s) => ({ value: s, label: s === 1 ? "Normal" : `${s}x` }))}
                    onChange={(s) => {
                      if (video.current) video.current.playbackRate = s;
                    }}
                  />
                  {isEpisode && (
                    <IconBtn label={intro.auto ? "Auto-skip intros: on" : "Auto-skip intros: off"} onClick={() => {
                      intro.setAuto(!intro.auto);
                      notify(intro.auto ? "Auto-skip intros off" : "Auto-skip intros on (after you skip one manually)");
                    }} active={intro.auto}>
                      <span className="text-[10px] font-black leading-none">SKIP<br />AUTO</span>
                    </IconBtn>
                  )}
                  <IconBtn label="Watch party" onClick={() => setPanel((p) => (p === "party" ? null : "party"))} active={panel === "party" || Boolean(party.code)}>
                    <LuUsers className={cn("size-6", party.code && "text-gold")} />
                  </IconBtn>
                  {canCast && mode === "direct" && (
                    <IconBtn label="Cast to TV" onClick={cast}>
                      <LuCast className="size-6" />
                    </IconBtn>
                  )}
                  <IconBtn label="Picture in picture (p)" onClick={() => void togglePip()}>
                    <LuPictureInPicture2 className="size-6" />
                  </IconBtn>
                  <IconBtn label="Fullscreen (f)" onClick={toggleFullscreen}>
                    {fullscreen ? <LuMinimize className="size-6" /> : <LuMaximize className="size-6" />}
                  </IconBtn>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{showSkip && <SkipIntroButton onSkip={skipIntro} learned={Boolean(intro.learnedEnd)} />}</AnimatePresence>

      <AnimatePresence>
        {showNextUp && next && <NextUpCard title={title} next={next} remaining={remaining} onPlay={playNext} onDismiss={() => setNextDismissed(true)} />}
      </AnimatePresence>

      <AnimatePresence>
        {panel === "episodes" && (
          <EpisodePanel
            title={title}
            playlist={playlist}
            currentKey={file.key}
            onSelect={(k) => {
              setPanel(null);
              save(true);
              party.broadcast({ fileKey: k, position: 0, playing: true });
              onSelect(k);
            }}
            onClose={() => setPanel(null)}
          />
        )}
        {panel === "party" && (
          <PartyPanel party={party} onStart={() => onStartParty(time)} onLeave={onLeaveParty} onClose={() => setPanel(null)} />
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
