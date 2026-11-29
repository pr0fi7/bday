"use client";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { media } from "@/content/media";
import { FINALE } from "@/content/finale";
import { activeLine, parseLrc, type LyricLine } from "@/lib/lrc";

/**
 * The finale song. ONE audio element per tab (module singleton), so it keeps playing when the host navigates
 * /host → /finale, and can be driven by organizer commands. Only host screens ever call play().
 * Works without the mp3: lyrics then run on a virtual clock ("lyrics only").
 */
interface SongState {
  playing: boolean;
  time: number;
  duration: number;
  missing: boolean;
  blocked: boolean; // browser refused autoplay → needs a tap
}
export const useSong = create<SongState>(() => ({ playing: false, time: 0, duration: 0, missing: false, blocked: false }));

let audio: HTMLAudioElement | null = null;
let clock: ReturnType<typeof setInterval> | null = null;
let clockStart = 0;

function el(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (audio) return audio;
  audio = new Audio();
  audio.preload = "auto";
  audio.src = media.song;
  audio.addEventListener("error", () => {
    const wasPlaying = useSong.getState().playing;
    useSong.setState({ missing: true });
    if (wasPlaying) startClock();
  });
  audio.addEventListener("timeupdate", () => !useSong.getState().missing && useSong.setState({ time: audio!.currentTime }));
  audio.addEventListener("loadedmetadata", () => useSong.setState({ duration: audio!.duration || 0 }));
  audio.addEventListener("play", () => useSong.setState({ playing: true, blocked: false }));
  audio.addEventListener("pause", () => !useSong.getState().missing && useSong.setState({ playing: false }));
  audio.addEventListener("ended", () => useSong.setState({ playing: false }));
  return audio;
}
function startClock() {
  stopClock();
  clockStart = performance.now() - useSong.getState().time * 1000;
  useSong.setState({ playing: true });
  clock = setInterval(() => useSong.setState({ time: (performance.now() - clockStart) / 1000 }), 200);
}
function stopClock() {
  if (clock) clearInterval(clock);
  clock = null;
}

export const songControl = {
  /** create the element early so a missing file is detected before the finale */
  preload() {
    el();
  },
  play() {
    const a = el();
    if (useSong.getState().missing || !a) return startClock();
    a.play().catch((e: unknown) => {
      if (e instanceof DOMException && e.name === "NotAllowedError") useSong.setState({ blocked: true });
      else {
        useSong.setState({ missing: true });
        startClock();
      }
    });
  },
  pause() {
    stopClock();
    audio?.pause();
    useSong.setState({ playing: false });
  },
  toggle() {
    if (useSong.getState().playing) songControl.pause();
    else songControl.play();
  },
  seek(t: number) {
    useSong.setState({ time: t });
    if (useSong.getState().missing) {
      if (clock) startClock();
    } else if (audio) audio.currentTime = t;
  },
  /** "skip broken media": abandon the audio file, keep lyrics running */
  skipToLyrics() {
    const wasPlaying = useSong.getState().playing;
    audio?.pause();
    useSong.setState({ missing: true });
    if (wasPlaying) startClock();
  },
};

/** Drop organizer notes ("[ORGANIZER: …]") from lyrics — never show placeholders to guests. */
function clean(lines: LyricLine[]) {
  return lines.filter((l) => !/\[?ORGANIZER/i.test(l.text));
}

export function SongPlayer({ compact = false }: { compact?: boolean }) {
  const { playing, time, duration, missing, blocked } = useSong();
  const [lines, setLines] = useState<LyricLine[]>(() => clean(parseLrc(FINALE.fallbackLyrics)));
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    songControl.preload();
    fetch(media.lyrics)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((t) => {
        const p = clean(parseLrc(t));
        if (p.length) setLines(p);
      })
      .catch(() => {});
  }, []);

  const idx = activeLine(lines, time);
  useEffect(() => {
    const e = box.current?.querySelector<HTMLElement>(`[data-i="${idx}"]`);
    if (e && box.current) box.current.scrollTo({ top: e.offsetTop - box.current.clientHeight / 2 + e.clientHeight / 2, behavior: "smooth" });
  }, [idx]);

  const total = missing ? (lines.at(-1)?.t ?? 0) + 5 : duration;
  const status = missing ? "audio file not available — lyrics only" : blocked ? "browser blocked autoplay — press ▶" : playing ? "playing on this screen" : "ready";

  return (
    <div className={`classified-card ${compact ? "p-3" : "p-4"} flex flex-col`} data-testid={compact ? "song-mini" : "song-player"}>
      <div className="flex items-center gap-3">
        <button
          className={`${compact ? "w-11 h-11 text-lg" : "w-14 h-14 text-2xl"} rounded-full bg-brass text-ink font-black shrink-0 border border-black shadow-[3px_3px_0_#000] active:translate-y-[2px]`}
          onClick={songControl.toggle}
          aria-label={playing ? "Pause song" : "Play song"}
          data-testid={compact ? "song-mini-toggle" : "song-toggle"}
        >
          {playing ? "❚❚" : "▶"}
        </button>
        <div className="flex-1 min-w-0">
          <div className={`font-display ${compact ? "text-base" : "text-xl"} font-semibold`}>The Archive Song</div>
          <div className="text-[11px] text-muted font-mono truncate">{status}</div>
          <input
            type="range"
            min={0}
            max={total || 1}
            step={0.1}
            value={Math.min(time, total || 1)}
            onChange={(e) => songControl.seek(Number(e.target.value))}
            className="w-full accent-[#d4a93a]"
            aria-label="Song position"
          />
        </div>
      </div>
      {!compact && (
        <div ref={box} className="crt relative mt-3 h-56 overflow-y-auto p-4 space-y-2 text-center">
          {lines.map((l, i) => (
            <p key={i} data-i={i} className={`transition-all font-crt ${i === idx ? "text-3xl text-phosphor" : "text-xl text-phosphor/35"}`}>
              {l.text || "♪"}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
