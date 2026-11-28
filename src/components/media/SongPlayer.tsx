"use client";
import { useEffect, useRef, useState } from "react";
import { media } from "@/content/media";
import { FINALE } from "@/content/finale";
import { activeLine, parseLrc, type LyricLine } from "@/lib/lrc";

/** Finale music player with timed lyrics. Works without the mp3 (lyrics run on a virtual clock). */
export function SongPlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const [lines, setLines] = useState<LyricLine[]>(() => parseLrc(FINALE.fallbackLyrics));
  const [missing, setMissing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(media.lyrics)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((t) => {
        const p = parseLrc(t);
        if (p.length) setLines(p);
      })
      .catch(() => {});
  }, []);

  // virtual clock when audio file is missing
  useEffect(() => {
    if (!missing || !playing) return;
    const start = performance.now() - time * 1000;
    const id = setInterval(() => setTime((performance.now() - start) / 1000), 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missing, playing]);

  const idx = activeLine(lines, time);
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-i="${idx}"]`);
    if (el && box.current) box.current.scrollTo({ top: el.offsetTop - box.current.clientHeight / 2 + el.clientHeight / 2, behavior: "smooth" });
  }, [idx]);

  const toggle = () => {
    if (missing) return setPlaying((p) => !p);
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setMissing(true));
    else a.pause();
  };

  const total = missing ? (lines.at(-1)?.t ?? 0) + 5 : duration;

  return (
    <div className="classified-card p-4 flex flex-col" data-testid="song-player">
      <audio
        ref={audio}
        src={media.song}
        preload="auto"
        onError={() => setMissing(true)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <div className="flex items-center gap-3">
        <button className="w-14 h-14 rounded-full bg-brass text-ink text-2xl font-black shrink-0 border border-black shadow-[3px_3px_0_#000] active:translate-y-[2px]" onClick={toggle} data-testid="song-toggle">
          {playing ? "❚❚" : "▶"}
        </button>
        <div className="flex-1 min-w-0">
          <div className="font-display text-xl font-semibold">The Archive Song</div>
          <div className="text-[11px] text-muted font-mono">{missing ? "audio file not found — lyrics only" : "finale.mp3"}</div>
          <input
            type="range"
            min={0}
            max={total || 1}
            step={0.1}
            value={Math.min(time, total || 1)}
            onChange={(e) => {
              const t = Number(e.target.value);
              setTime(t);
              if (!missing && audio.current) audio.current.currentTime = t;
            }}
            className="w-full accent-[#d4a93a]"
          />
        </div>
      </div>
      <div ref={box} className="crt relative mt-3 h-56 overflow-y-auto p-4 space-y-2 text-center">
        {lines.map((l, i) => (
          <p key={i} data-i={i} className={`transition-all font-crt ${i === idx ? "text-3xl text-phosphor" : "text-xl text-phosphor/35"}`}>
            {l.text || "♪"}
          </p>
        ))}
      </div>
    </div>
  );
}
