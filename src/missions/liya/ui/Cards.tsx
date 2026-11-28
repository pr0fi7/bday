"use client";
import { useState } from "react";
import type { Memory } from "../content";
import { formatCoords } from "../geo";
import { parseDate, season } from "../timeline";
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

/** Two-sided travel postcard. City name is hidden until the card has been pinned. */
export function Postcard({ m, revealed, startBack = false }: { m: Memory; revealed: boolean; startBack?: boolean }) {
  const [back, setBack] = useState(startBack);
  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setBack((b) => !b)}
        className="block w-full text-left rounded-md shadow-lg overflow-hidden"
        style={{ aspectRatio: "3 / 2", transform: "rotate(-0.6deg)" }}
        data-testid={`postcard-${m.id}`}
        aria-label="Flip postcard"
      >
        {!back ? (
          <div
            className="relative w-full h-full flex flex-col items-center justify-center text-center p-3"
            style={{ background: `linear-gradient(160deg, ${m.color}, ${m.color}cc 55%, #f6eedb)`, color: "#fffaf0" }}
          >
            <div className="absolute inset-2 border-2 border-white/60 rounded" />
            <div style={{ fontSize: 46, lineHeight: 1 }}>{m.emoji}</div>
            <div className="mt-1 text-xs tracking-[.3em] uppercase" style={{ fontFamily: SERIF }}>
              Greetings from
            </div>
            <div className="text-2xl sm:text-3xl font-black italic drop-shadow" style={{ fontFamily: SERIF }}>
              {revealed ? m.city : "▒▒▒▒▒▒"}
            </div>
            <div className="absolute bottom-2 right-3 text-[10px] opacity-80">tap to flip ↻</div>
          </div>
        ) : (
          <div className="relative w-full h-full grid grid-cols-[1.35fr_1fr] gap-2 p-2.5 sm:p-3" style={{ background: "#fbf5e6", color: INK }}>
            <div className="overflow-hidden text-[11px] sm:text-[13px] leading-snug border-r pr-2" style={{ fontFamily: HAND, borderColor: INK + "33" }}>
              {m.message}
            </div>
            <div className="flex flex-col items-end gap-1 min-w-0">
              <div className="flex items-start gap-1">
                <div
                  className="rounded-full border-2 flex flex-col items-center justify-center text-center -rotate-12"
                  style={{ width: 66, height: 66, borderColor: "#6b3b2acc", color: "#6b3b2a", fontFamily: TYPE }}
                  data-testid={`postmark-${m.id}`}
                >
                  <span className="text-[7px] font-bold leading-tight">{formatCoords(m).split(" ")[0]}</span>
                  <span className="text-[7px] font-bold leading-tight">{formatCoords(m).split(" ")[1]}</span>
                  <span className="text-[6px] leading-tight opacity-80">★ POSTED ★</span>
                </div>
                <PostStamp m={m} size={40} />
              </div>
              <div className="text-[9px] sm:text-[10px] leading-tight text-right" style={{ fontFamily: SERIF }}>
                <b>Landmark:</b> {m.landmarkClue}
              </div>
              <div className="text-[9px] sm:text-[10px] italic leading-tight text-right opacity-80" style={{ fontFamily: SERIF }}>
                “{m.riddle}”
              </div>
            </div>
          </div>
        )}
      </button>
    </div>
  );
}

/** Polaroid: real photo if present, otherwise an illustrated scene. */
export function Polaroid({ m, showCity }: { m: Memory; showCity: boolean }) {
  const [failed, setFailed] = useState(false);
  const p = parseDate(m.date);
  const s = season(p?.mo ?? 6).name;
  const sky = s === "Winter" ? ["#bcd3e6", "#eef4f8"] : s === "Summer" ? ["#f6b26b", "#fde6b0"] : s === "Spring" ? ["#a7d3c9", "#f4e6ee"] : ["#d98e5b", "#f3d8b0"];
  return (
    <div className="bg-white p-1.5 pb-0 shadow-md" style={{ transform: "rotate(-1deg)" }}>
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: "1 / 1", background: sky[1] }}>
        {!failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.photo} alt={m.title} className="absolute inset-0 w-full h-full object-cover" onError={() => setFailed(true)} draggable={false} />
        ) : (
          <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" aria-hidden>
            <defs>
              <linearGradient id={`sky-${m.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={sky[0]} />
                <stop offset="1" stopColor={sky[1]} />
              </linearGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#sky-${m.id})`} />
            {s === "Winter" ? (
              [12, 30, 52, 70, 86, 22, 64].map((x, i) => <circle key={i} cx={x} cy={10 + ((i * 17) % 40)} r="1.5" fill="#fff" />)
            ) : (
              <circle cx="78" cy="22" r="10" fill="#fff3c4" opacity="0.9" />
            )}
            <path d="M0 72 Q25 58 50 70 T100 66 V100 H0Z" fill={m.color} opacity="0.55" />
            <path d="M0 82 Q30 72 60 82 T100 80 V100 H0Z" fill={m.color} opacity="0.85" />
            <text x="50" y="62" fontSize="30" textAnchor="middle">
              {m.emoji}
            </text>
          </svg>
        )}
      </div>
      <div className="py-1.5 text-center text-[11px] sm:text-xs leading-tight" style={{ fontFamily: HAND, color: INK }}>
        {m.title}
        {showCity && <div className="text-[10px] opacity-60">{m.city}</div>}
      </div>
    </div>
  );
}

export function Passport({ memories, stamped }: { memories: Memory[]; stamped: (id: string) => boolean }) {
  return (
    <div className="rounded-xl overflow-hidden shadow-xl" style={{ background: "#1f3a5f" }} data-testid="passport">
      <div className="px-4 py-2 flex items-center justify-between" style={{ color: "#e8c66a", fontFamily: SERIF }}>
        <span className="text-xs tracking-[.25em] font-bold">PASSPORT</span>
        <span className="text-[10px] tracking-widest opacity-80">MEMORY ARCHIVE · Nº LIYA-0001</span>
      </div>
      <div className="m-2 mt-0 rounded-lg p-3 grid grid-cols-2 gap-3" style={{ background: "#f4ecd6", backgroundImage: "repeating-linear-gradient(0deg, rgba(31,58,95,.05) 0 1px, transparent 1px 8px)" }}>
        {memories.map((m, i) => {
          const on = stamped(m.id);
          return (
            <div key={m.id} className="aspect-[4/3] flex items-center justify-center">
              {on ? (
                <div
                  className="w-full h-full rounded-lg border-[3px] flex flex-col items-center justify-center text-center p-1"
                  style={{ borderColor: m.color, color: m.color, transform: `rotate(${[-8, 5, -4, 9][i % 4]}deg)`, fontFamily: TYPE, mixBlendMode: "multiply" }}
                  data-testid={`passport-stamp-${m.id}`}
                >
                  <span className="text-lg leading-none">{m.emoji}</span>
                  <span className="text-[11px] sm:text-xs font-black uppercase leading-tight">{m.city}</span>
                  <span className="text-[8px] font-bold">{m.country}</span>
                  <span className="text-[7px] tracking-widest">★ ADMITTED ★</span>
                </div>
              ) : (
                <div className="w-full h-full rounded-lg border-2 border-dashed flex items-center justify-center text-[10px] tracking-widest" style={{ borderColor: "#1f3a5f44", color: "#1f3a5f88", fontFamily: TYPE }}>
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
