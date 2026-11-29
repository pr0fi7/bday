"use client";
import { useState } from "react";
import type { Memory, MemoryMedia } from "../content";
import { HAND, INK, SERIF, TYPE } from "./theme";

/** Small perforated postage stamp. */
export function PostStamp({ m, size = 54 }: { m: Memory; size?: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center shrink-0"
      style={{
        width: size,
        height: size * 1.18,
        background: m.color,
        padding: 3,
        WebkitMaskImage: "radial-gradient(circle at 3px 3px, transparent 2px, #000 2.2px)",
        WebkitMaskSize: "6px 6px",
        WebkitMaskPosition: "-3px -3px",
        maskImage: "radial-gradient(circle at 3px 3px, transparent 2px, #000 2.2px)",
        maskSize: "6px 6px",
        maskPosition: "-3px -3px",
      }}
    >
      <div className="w-full h-full flex flex-col items-center justify-center border border-white/70" style={{ background: "rgba(255,255,255,.15)" }}>
        <span style={{ fontSize: size * 0.42 }}>{m.emoji}</span>
        <span className="font-bold text-white" style={{ fontSize: Math.max(7, size * 0.14), fontFamily: SERIF }}>
          POSTA
        </span>
      </div>
    </div>
  );
}

/** Illustrated postcard for a memory without a photo: two bicycles on a country road under a golden sun. */
function BicycleIllustration({ m }: { m: Memory }) {
  const bike = (x: number, s: number) => (
    <g transform={`translate(${x} 70) scale(${s})`} fill="none" stroke="#3b2a1a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="-9" cy="0" r="6.5" />
      <circle cx="9" cy="0" r="6.5" />
      <path d="M-9 0 L-2 -10 L6 -10 L9 0 M-2 -10 L1 0 L6 -10 M-9 0 L1 0 M-4 -13 L0 -13 M6 -10 L5 -14 L8 -14" />
    </g>
  );
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" role="img" aria-label={`Illustration: two bicycles on a country road — ${m.title}`}>
      <defs>
        <linearGradient id={`liya-sky-${m.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc5e8" />
          <stop offset="1" stopColor="#fde9b8" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#liya-sky-${m.id})`} />
      <circle cx="74" cy="24" r="11" fill="#f6c445" />
      <circle cx="74" cy="24" r="15" fill="#f6c445" opacity=".25" />
      <path d="M0 58 Q30 48 55 56 T100 52 V100 H0Z" fill="#c9a43a" />
      <path d="M0 66 Q35 58 70 66 T100 64 V100 H0Z" fill="#e0b84a" />
      {[8, 18, 28, 84, 93].map((x, i) => (
        <path key={i} d={`M${x} ${62 + (i % 2) * 3} q2 -6 4 0`} stroke="#8a6a1c" strokeWidth=".8" fill="none" />
      ))}
      <path d="M40 100 L48 66 L54 66 L68 100Z" fill="#b89a7a" />
      {bike(34, 0.9)}
      {bike(60, 0.9)}
      <text x="50" y="92" textAnchor="middle" fontSize="6.4" fontFamily={SERIF} fontStyle="italic" fill="#3b2a1a">
        just the two of us
      </text>
    </svg>
  );
}

/** One piece of media (image/video) with a graceful illustrated fallback. */
export function MediaBox({ media, m, focus, video = false }: { media: MemoryMedia | null; m: Memory; focus?: string; video?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!media || failed) {
    return media && failed ? (
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2" style={{ background: m.color, color: "#fffaf0" }}>
        <span className="text-4xl">{m.emoji}</span>
        <span className="text-sm" style={{ fontFamily: SERIF }}>{m.title}</span>
      </div>
    ) : (
      <BicycleIllustration m={m} />
    );
  }
  if (media.kind === "video" && video) {
    return (
      <video
        src={media.src}
        poster={media.poster}
        className="absolute inset-0 w-full h-full object-cover"
        muted
        playsInline
        controls
        loop
        preload="none"
        aria-label={media.alt}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={media.kind === "video" ? media.poster ?? media.src : media.src}
      alt={media.alt}
      className="absolute inset-0 w-full h-full object-cover"
      style={{ objectPosition: focus ?? "50% 50%", filter: media.tone }}
      onError={() => setFailed(true)}
      draggable={false}
      loading="lazy"
    />
  );
}

/** The won postcard: photo (or illustration) + its handwritten message. Place name shows once pinned. */
export function Postcard({ m, revealed }: { m: Memory; revealed: boolean }) {
  return (
    <div className="w-full rounded-md shadow-lg overflow-hidden flex flex-col sm:flex-row" style={{ background: "#fbf5e6", color: INK }} data-testid={`postcard-${m.id}`}>
      <div className="relative w-full sm:w-[42%] shrink-0 aspect-[4/3] sm:aspect-auto sm:min-h-[220px] overflow-hidden" style={{ background: m.color }}>
        <MediaBox media={m.photo} m={m} focus={m.focus} />
        <div className="absolute left-0 right-0 bottom-0 px-2 py-1 text-white text-sm font-bold" style={{ background: "linear-gradient(transparent, rgba(0,0,0,.65))", fontFamily: SERIF }}>
          {m.emoji} {m.title}
        </div>
      </div>
      <div className="flex-1 p-3 flex flex-col gap-2 min-w-0">
        <p className="text-[15px] leading-relaxed italic" style={{ fontFamily: HAND }}>
          {m.message}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]" style={{ fontFamily: TYPE }}>
          <span>📅 {m.when}</span>
          <span data-testid={`postcard-place-${m.id}`}>📍 {revealed ? `${m.place}, ${m.country}` : "▒▒▒▒ — pin it on the map"}</span>
        </div>
      </div>
    </div>
  );
}

/** Polaroid for the timeline: photo/illustration, title and its date ticket. */
export function Polaroid({ m, aspect = "1 / 1" }: { m: Memory; aspect?: string }) {
  return (
    <div className="bg-white p-1.5 pb-0 shadow-md">
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: aspect, background: m.color }}>
        <MediaBox media={m.photo} m={m} focus={m.focus} />
      </div>
      <div className="py-1.5 text-center text-[13px] leading-tight" style={{ fontFamily: HAND, color: INK }}>
        {m.title}
      </div>
    </div>
  );
}

/** Extra photos / clips of a memory (shown once its postcard is pinned). */
export function Extras({ m }: { m: Memory }) {
  if (m.extras.length === 0) return null;
  return (
    <div className="flex flex-col gap-2" data-testid={`extras-${m.id}`}>
      <p className="text-[13px] font-bold" style={{ fontFamily: TYPE }}>
        Also in the archive
      </p>
      <div className="grid grid-cols-2 gap-2">
        {m.extras.map((x) => (
          <figure key={x.src} className="flex flex-col gap-1 min-w-0">
            <div className="relative w-full overflow-hidden rounded" style={{ aspectRatio: "3 / 4", background: m.color }}>
              <MediaBox media={x} m={m} video />
            </div>
            <figcaption className="text-[13px] italic leading-snug" style={{ fontFamily: HAND }}>
              {x.caption}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export function Passport({ memories, stamped }: { memories: Memory[]; stamped: (id: string) => boolean }) {
  return (
    <div className="rounded-xl overflow-hidden shadow-xl" style={{ background: "#1f3a5f" }} data-testid="passport">
      <div className="px-4 py-2 flex items-center justify-between gap-2" style={{ color: "#e8c66a", fontFamily: SERIF }}>
        <span className="text-xs tracking-[.25em] font-bold">PASSPORT</span>
        <span className="text-[11px] tracking-widest opacity-80">MEMORY ARCHIVE · LIIA</span>
      </div>
      <div className="m-2 mt-0 rounded-lg p-2 sm:p-3 grid grid-cols-2 gap-2 sm:gap-3" style={{ background: "#f4ecd6", backgroundImage: "repeating-linear-gradient(0deg, rgba(31,58,95,.05) 0 1px, transparent 1px 8px)" }}>
        {memories.map((m, i) => {
          const on = stamped(m.id);
          return (
            <div key={m.id} className="min-h-[72px] flex items-center justify-center">
              {on ? (
                <div
                  className="w-full h-full rounded-lg border-[3px] flex flex-col items-center justify-center text-center p-1"
                  style={{ borderColor: m.color, color: m.color, transform: `rotate(${[-5, 4, -3, 6][i % 4]}deg)`, fontFamily: TYPE }}
                  data-testid={`passport-stamp-${m.id}`}
                >
                  <span className="text-lg leading-none">{m.emoji}</span>
                  <span className="text-[13px] font-black uppercase leading-tight">{m.mapLabel}</span>
                  <span className="text-[11px] font-bold">{m.country} · {m.when}</span>
                </div>
              ) : (
                <div className="w-full h-full min-h-[72px] rounded-lg border-2 border-dashed flex items-center justify-center text-[11px] tracking-widest" style={{ borderColor: "#1f3a5f44", color: "#1f3a5f88", fontFamily: TYPE }}>
                  VISA Nº{i + 1}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
