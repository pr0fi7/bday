"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CLIP_BY_ID, clipVideoSrc, TRANSITION_LEN, type ClipId, type TransitionId } from "./data";
import { locate, type TimelineItem } from "./logic";
import { SceneSvg } from "./Scenes";

// ─────────── optional real footage: /media/missions/yaroslav_taiwan/clip-<n>.mp4 ───────────
const probeCache = new Map<number, Promise<boolean>>();
function probe(n: number): Promise<boolean> {
  let p = probeCache.get(n);
  if (!p) {
    p = fetch(clipVideoSrc(n), { method: "HEAD" })
      .then((r) => r.ok && (r.headers.get("content-type") ?? "").includes("video"))
      .catch(() => false);
    probeCache.set(n, p);
  }
  return p;
}

function useHasVideo(n: number) {
  const [has, setHas] = useState(false);
  useEffect(() => {
    let alive = true;
    probe(n).then((v) => alive && setHas(v));
    return () => {
      alive = false;
    };
  }, [n]);
  return [has, setHas] as const;
}

/** A single frame of a clip at source time t: real mp4 if present, else the animated placeholder. */
export function ClipFrame({ clip, t, playing = false, className = "" }: { clip: ClipId; t: number; playing?: boolean; className?: string }) {
  const def = CLIP_BY_ID[clip];
  const [hasVideo, setHasVideo] = useHasVideo(def.n);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (Math.abs(v.currentTime - t) > 0.25) v.currentTime = t;
    if (playing && v.paused) v.play().catch(() => {});
    if (!playing && !v.paused) v.pause();
  }, [t, playing, hasVideo]);
  if (hasVideo)
    return (
      <video
        ref={ref}
        src={clipVideoSrc(def.n)}
        muted
        playsInline
        preload="auto"
        className={`object-cover ${className}`}
        onError={() => setHasVideo(false)}
      />
    );
  return <SceneSvg clip={clip} t={t} className={className} />;
}

function starPolygon(p: number) {
  const r = p * 160; // percentage radius, overshoots to cover corners
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${50 + Math.cos(a) * rr}% ${50 + Math.sin(a) * rr}%`);
  }
  return `polygon(${pts.join(",")})`;
}

const layer: CSSProperties = { position: "absolute", inset: 0 };

/** Composited program frame at sequence time T, including transitions. */
export function ProgramFrame({
  items,
  transitions,
  T,
  playing,
}: {
  items: readonly TimelineItem[];
  transitions: readonly TransitionId[];
  T: number;
  playing: boolean;
}) {
  const loc = locate(items, T);
  if (!loc)
    return (
      <div className="absolute inset-0 flex items-center justify-center font-mono text-xs text-white/40 bg-black">
        NO SEQUENCE · drag clips onto V1
      </div>
    );
  const cur = items[loc.index];
  const tr = loc.index > 0 ? transitions[loc.index - 1] : "cut";
  const inTransition = tr && tr !== "cut" && loc.offset < TRANSITION_LEN;
  const curFrame = <ClipFrame clip={cur.clipId} t={loc.local} playing={playing} className="w-full h-full" />;
  if (!inTransition) return <div style={layer}>{curFrame}</div>;

  const prev = items[loc.index - 1];
  const p = loc.offset / TRANSITION_LEN;
  const prevFrame = <ClipFrame clip={prev.clipId} t={prev.out} className="w-full h-full" />;
  let prevStyle: CSSProperties = { ...layer };
  let curStyle: CSSProperties = { ...layer };
  switch (tr) {
    case "dissolve":
      curStyle = { ...curStyle, opacity: p };
      break;
    case "whip":
      prevStyle = { ...prevStyle, transform: `translateX(${-p * 100}%)`, filter: `blur(${6 * Math.sin(p * Math.PI) + 1}px)` };
      curStyle = { ...curStyle, transform: `translateX(${(1 - p) * 100}%)`, filter: `blur(${6 * Math.sin(p * Math.PI)}px)` };
      break;
    case "wipe":
      curStyle = { ...curStyle, clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
      break;
    case "star":
      curStyle = { ...curStyle, clipPath: starPolygon(p) };
      break;
  }
  return (
    <div style={{ ...layer, overflow: "hidden" }}>
      <div style={prevStyle}>{prevFrame}</div>
      <div style={curStyle}>{curFrame}</div>
    </div>
  );
}
