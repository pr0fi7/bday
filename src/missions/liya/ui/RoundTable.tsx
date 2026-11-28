"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  SECTORS,
  SECTOR_DEG,
  WIN_SCORE,
  angleToSector,
  isClosed,
  resolveSector,
  sectorAt,
  spinAngle,
  spinDuration,
  steerOmega,
  type Records,
} from "../chgk";
import { SERIF, TERRACOTTA, TEAL, TYPE } from "./theme";

const C = 150;
const RIM = 112;
const FELT = "#1f2a44";
const GOLD = "#e0b85a";

export interface SpinResult {
  angle: number;
  index: number;
  /** the arrow pointed at a played/empty sector and moved on clockwise */
  skipped: boolean;
}

/** Brief gong sound, synthesised (no media files needed). Silently does nothing if audio is unavailable. */
export function playGong(soft = false) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(soft ? 0.08 : 0.22, now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + (soft ? 0.9 : 3.2));
    master.connect(ctx.destination);
    for (const [f, g] of soft ? [[880, 1]] : [[98, 1], [196.5, 0.6], [263, 0.45], [397, 0.25], [529, 0.15]]) {
      const o = ctx.createOscillator();
      const gain = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(f, now);
      gain.gain.value = g;
      o.connect(gain).connect(master);
      o.start(now);
      o.stop(now + (soft ? 1 : 3.3));
    }
    setTimeout(() => ctx.close().catch(() => {}), 3600);
  } catch {
    /* no audio — the visual gong is enough */
  }
}

function pointerAngle(svg: SVGSVGElement, x: number, y: number) {
  const r = svg.getBoundingClientRect();
  const px = ((x - r.left) / r.width) * 300 - C;
  const py = ((y - r.top) / r.height) * 300 - C;
  return (Math.atan2(px, -py) * 180) / Math.PI; // 0 = up, clockwise positive
}
const unwrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export function RoundTable({
  records,
  available,
  found,
  angle,
  disabled,
  isTest,
  forceIndex,
  onSpinEnd,
}: {
  records: Records;
  available: string[];
  found: string[];
  angle: number;
  disabled: boolean;
  isTest: boolean;
  /** steer this spin onto a sector (the guaranteed Чёрный ящик); the spin still looks natural */
  forceIndex: number | null;
  onSpinEnd: (r: SpinResult) => void;
}) {
  const [display, setDisplay] = useState(angle);
  const [spinning, setSpinning] = useState(false);
  const raf = useRef<number | null>(null);
  const drag = useRef<{ start: number; base: number; samples: { a: number; t: number }[] } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const canSpin = !disabled && !spinning && available.length > 0;

  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
  }, []);
  useEffect(() => {
    if (!spinning) setDisplay(angle);
  }, [angle]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (rest: number) => {
    const raw = sectorAt(rest);
    const idx = resolveSector(raw, available);
    if (idx === null) {
      setSpinning(false);
      return;
    }
    const skipped = idx !== raw;
    const target = skipped ? angleToSector(rest, idx) : rest;
    if (isTest || !skipped) {
      setDisplay(target);
      setSpinning(false);
      onSpinEnd({ angle: target, index: idx, skipped });
      return;
    }
    // the arrow creeps on to the next playable sector, like on the real table
    const t0 = performance.now();
    const dur = 350 + (target - rest) * 4;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - (1 - k) * (1 - k);
      setDisplay(rest + (target - rest) * e);
      if (k < 1) raf.current = requestAnimationFrame(step);
      else {
        setSpinning(false);
        onSpinEnd({ angle: target, index: idx, skipped });
      }
    };
    raf.current = requestAnimationFrame(step);
  };

  const launch = (flick: number, from = display) => {
    if (!canSpin) return;
    if (isTest) {
      finish(forceIndex !== null ? angleToSector(from, forceIndex) : from);
      return;
    }
    // a guaranteed sector: adjust the launch speed a little so the top coasts to rest on it
    const omega = forceIndex !== null ? steerOmega(from, flick, forceIndex, (Math.random() - 0.5) * 36) : flick;
    setSpinning(true);
    const t0 = performance.now();
    const dur = spinDuration(omega);
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      if (t >= dur) {
        const rest = spinAngle(from, omega, dur);
        setDisplay(rest);
        finish(rest);
        return;
      }
      setDisplay(spinAngle(from, omega, t));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!canSpin || !svgRef.current) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const a = pointerAngle(svgRef.current, e.clientX, e.clientY);
    drag.current = { start: a, base: display, samples: [{ a, t: performance.now() }] };
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || !svgRef.current) return;
    const a = pointerAngle(svgRef.current, e.clientX, e.clientY);
    const last = d.samples[d.samples.length - 1];
    const cont = last.a + unwrap(a - last.a);
    d.samples.push({ a: cont, t: performance.now() });
    if (d.samples.length > 8) d.samples.shift();
    setDisplay(d.base + (cont - d.start));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const s = d.samples;
    const first = s[0], last = s[s.length - 1];
    const dt = (last.t - first.t) / 1000;
    let omega = dt > 0.005 ? (last.a - first.a) / dt : 0;
    const from = d.base + (last.a - d.start);
    if (Math.abs(omega) < 150) {
      // a lazy nudge: the top wobbles back — give it a real flick or press the button
      setDisplay(d.base);
      return;
    }
    omega = Math.sign(omega) * Math.min(2000, Math.max(600, Math.abs(omega)));
    launch(omega, from);
  };

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <svg
        ref={svgRef}
        viewBox="0 0 300 300"
        className="w-full max-w-[340px] h-auto select-none"
        style={{ touchAction: "none", cursor: canSpin ? "grab" : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        data-testid="round-table"
        data-angle={Math.round(display)}
        aria-label="The round table. Flick the spinning top or press the spin button."
      >
        <defs>
          <radialGradient id="liya-felt" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#33416a" />
            <stop offset="100%" stopColor={FELT} />
          </radialGradient>
          <radialGradient id="liya-top" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#fff3c9" />
            <stop offset="60%" stopColor={GOLD} />
            <stop offset="100%" stopColor="#8a6a22" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={146} fill="#2b1d12" />
        <circle cx={C} cy={C} r={140} fill="url(#liya-felt)" stroke={GOLD} strokeWidth="2" />
        {SECTORS.map((_, i) => {
          const a = ((i * SECTOR_DEG + SECTOR_DEG / 2) * Math.PI) / 180;
          return (
            <line key={i} x1={C + 44 * Math.sin(a)} y1={C - 44 * Math.cos(a)} x2={C + 140 * Math.sin(a)} y2={C - 140 * Math.cos(a)} stroke={GOLD} strokeOpacity=".35" strokeWidth="1" />
          );
        })}
        {SECTORS.map((s, i) => {
          const a = (i * SECTOR_DEG * Math.PI) / 180;
          const x = C + RIM * Math.sin(a);
          const y = C - RIM * Math.cos(a);
          const rec = records[s.id];
          const done = isClosed(s.id, rec);
          const onTable = s.kind !== "envelope" || found.includes(s.id);
          const pointed = sectorAt(display) === i;
          return (
            <g key={s.id} data-testid={`sector-${s.id}`} data-state={done ? (rec?.viewers ? "viewers" : "experts") : onTable ? "open" : "empty"}>
              <rect
                x={x - 22}
                y={y - 16}
                width="44"
                height="32"
                rx="4"
                transform={`rotate(${i * SECTOR_DEG} ${x} ${y})`}
                fill={done ? (rec?.viewers ? TERRACOTTA : TEAL) : onTable ? (s.kind === "box" ? "#0b0b0b" : "#f6eedb") : "transparent"}
                stroke={pointed && !spinning ? "#fff" : onTable ? GOLD : "#ffffff55"}
                strokeDasharray={onTable ? undefined : "3 3"}
                strokeWidth={pointed && !spinning ? 2 : 1}
              />
              <text x={x} y={y + 1} textAnchor="middle" fontSize="14" style={{ pointerEvents: "none" }}>
                {done ? (rec?.viewers ? "📺" : "🦉") : onTable ? s.icon : "🐾"}
              </text>
              <text x={x} y={y + 12} textAnchor="middle" fontSize="8" fontFamily={TYPE} fill={done || !onTable || s.kind === "box" ? "#fff" : "#3b2a1a"} style={{ pointerEvents: "none" }}>
                {s.label}
              </text>
            </g>
          );
        })}
        {/* the spinning top with its arrow */}
        <g transform={`rotate(${display} ${C} ${C})`} data-testid="spinning-top">
          <path d={`M ${C} ${C - 86} L ${C + 7} ${C - 30} L ${C - 7} ${C - 30} Z`} fill="#f2f2f2" stroke="#999" strokeWidth=".8" />
          <circle cx={C} cy={C} r="30" fill="url(#liya-top)" stroke="#6b5016" strokeWidth="1.5" />
          {[0, 60, 120, 180, 240, 300].map((d) => (
            <line key={d} x1={C} y1={C} x2={C + 30 * Math.sin((d * Math.PI) / 180)} y2={C - 30 * Math.cos((d * Math.PI) / 180)} stroke="#6b501666" strokeWidth="1" />
          ))}
          <circle cx={C} cy={C} r="7" fill="#6b5016" />
        </g>
      </svg>
      <button
        type="button"
        disabled={!canSpin}
        onClick={() => launch(900 + Math.random() * 700)}
        className="px-5 py-2.5 rounded-full font-bold text-white shadow-lg disabled:opacity-40"
        style={{ background: FELT, border: `2px solid ${GOLD}`, fontFamily: SERIF }}
        data-testid="spin-top"
      >
        🌀 {spinning ? "Волчок крутится…" : "Spin the top (or flick it)"}
      </button>
    </div>
  );
}

export function ScoreBoard({ experts, viewers }: { experts: number; viewers: number }) {
  return (
    <div
      className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-white"
      style={{ background: FELT, border: `1px solid ${GOLD}`, fontFamily: TYPE }}
      data-testid="scoreboard"
      data-experts={experts}
      data-viewers={viewers}
    >
      <div className="flex flex-col items-start leading-tight">
        <span className="text-[10px] tracking-widest opacity-75">ЗНАТОКИ 🦉</span>
        <motion.span key={`e${experts}`} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="text-2xl font-black" style={{ color: GOLD }}>
          {experts}
        </motion.span>
      </div>
      <div className="text-[10px] text-center opacity-70 leading-tight">
        game to {WIN_SCORE}
        <br />
        Що? Де? Коли?
      </div>
      <div className="flex flex-col items-end leading-tight">
        <span className="text-[10px] tracking-widest opacity-75">📺 ТЕЛЕЗРИТЕЛИ</span>
        <motion.span key={`v${viewers}`} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="text-2xl font-black" style={{ color: "#ff9b85" }}>
          {viewers}
        </motion.span>
      </div>
    </div>
  );
}
