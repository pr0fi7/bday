"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ROLE_COLOR } from "./Board";
import { TRAITS, serverRole, type Role } from "./court";
import {
  AI_HITTERS,
  CALLS,
  CALL_LABEL,
  CONFIG_TEXT,
  SCOUT,
  SERVE_ZONES,
  blockRead,
  passWindow,
  passQuality,
  shadeFor,
  type AIHitter,
  type AttackOption,
  type Decision,
  type MatchEvent,
  type MatchState,
  type OptionId,
  type ServeZone,
  type Situation,
  type Shot,
  type Spot,
} from "./rally";

const SPOT_X: Record<Spot, number> = { L: 1.5, M: 4.5, R: 7.5 };
const VB = { x: -1.2, y: -10, w: 11.4, h: 14.8 };
type P = { x: number; y: number };

function optPos(o: AttackOption): P {
  if (o.id === "dump") return { x: 6.3, y: 0.9 };
  if (o.backRow) return { x: SPOT_X[o.spot], y: 3.8 };
  return { x: SPOT_X[o.spot], y: o.id === "quick" ? 1.1 : 1.6 };
}
function shotEnd(spot: Spot, shot: Shot): P {
  const x = SPOT_X[spot];
  switch (shot) {
    case "line":
      return spot === "L" ? { x: 0.7, y: -7.6 } : spot === "R" ? { x: 8.3, y: -7.6 } : { x: 4.5, y: -7.9 };
    case "cross":
      return spot === "L" ? { x: 7.2, y: -6.4 } : spot === "R" ? { x: 1.8, y: -6.4 } : { x: 1.4, y: -6.4 };
    case "tip":
      return { x, y: -2.65 };
    case "tool":
      return spot === "R" ? { x: 9.5, y: -4.5 } : { x: -0.5, y: -4.5 };
  }
}
const ZONE_RECT: Record<ServeZone, { x: number; y: number; w: number; h: number }> = {
  deepL: { x: 0, y: -9, w: 3, h: 4.3 },
  deepM: { x: 3, y: -9, w: 3, h: 4.3 },
  deepR: { x: 6, y: -9, w: 3, h: 4.3 },
  shortL: { x: 0, y: -4.7, w: 3, h: 3.6 },
  shortM: { x: 3, y: -4.7, w: 3, h: 3.6 },
  shortR: { x: 6, y: -4.7, w: 3, h: 3.6 },
};
const zoneCenter = (z: ServeZone): P => ({ x: ZONE_RECT[z].x + ZONE_RECT[z].w / 2, y: ZONE_RECT[z].y + ZONE_RECT[z].h / 2 });
const hotColor = (pct: number) => (pct < 50 ? "#ef4444" : pct < 70 ? "#f59e0b" : "#22c55e");
/** AI outside hitters attack from their zone 4 = our right; their opposite from our left. */
const aiHitterX = (h: AIHitter) => (h === "AI-9" ? 1.5 : 7.5);
const SHOT_LABEL: Record<Shot, string> = { line: "LINE", cross: "CROSS", tip: "TIP", tool: "TOOL (block-out)" };

function ballPath(ev: MatchEvent | undefined): { a: P; b: P } | null {
  const bl = ev?.ball;
  if (!bl) return null;
  if (bl.from === "serve" && bl.zone) return { a: { x: 7.5, y: 4.6 }, b: zoneCenter(bl.zone) };
  if (bl.from === "ai") return { a: { x: 7.5, y: -1.5 }, b: { x: 4.5, y: 2.2 } };
  if (bl.from === "attack" && bl.spot && bl.shot) {
    const a = { x: SPOT_X[bl.spot], y: 1.4 };
    if (bl.result === "stuffed") return { a, b: { x: SPOT_X[bl.spot], y: 2.6 } };
    if (bl.result === "out") return { a, b: bl.spot === "R" ? { x: 10.5, y: -9.6 } : { x: -1.1, y: -9.6 } };
    return { a, b: shotEnd(bl.spot, bl.shot) };
  }
  return null;
}

function Blockers({ state, sit, chosen }: { state: MatchState; sit: Situation | null; chosen: AttackOption | null }) {
  const ph = state.phase;
  if (!sit) {
    // in defence these are OUR blockers waiting for the call; otherwise the AI front row
    const ours = ph.kind === "defend";
    return (
      <g opacity={0.85}>
        {[1.5, 4.5, 7.5].map((x) => (
          <rect key={x} x={x - 0.35} y={ours ? 0.3 : -0.75} width={0.7} height={0.45} rx={0.15} fill={ours ? "#ffb703" : "#7dd3fc"} />
        ))}
      </g>
    );
  }
  const read = chosen ? blockRead(sit, chosen) : null;
  const groups: Record<Spot, typeof sit.blockers> = { L: [], M: [], R: [] };
  sit.blockers.forEach((b) => groups[b.spot].push(b));
  return (
    <g data-testid="block" data-config={sit.config}>
      {(Object.keys(groups) as Spot[]).map((sp) =>
        groups[sp].map((b, i) => {
          const n = groups[sp].length;
          let x = SPOT_X[sp] + (i - (n - 1) / 2) * 0.85;
          if (n === 1 && sp !== "M") x += (sit.shade[sp] === "line" ? (sp === "L" ? -1 : 1) : sp === "L" ? 1 : -1) * 0.45;
          if (n === 1 && sp === "M") x += sit.shade.M === "line" ? -0.4 : 0.4;
          return (
            <g key={`${sp}${i}`} transform={`translate(${x} ${b.committed ? -1.0 : -0.55})`}>
              <rect x={-0.42} y={-0.3} width={0.84} height={0.6} rx={0.15} fill="#ef4444" stroke="#fff" strokeWidth={0.05} />
              <text y={0.13} fontSize={0.36} textAnchor="middle" fontWeight={900} fill="#fff">
                ✋
              </text>
              {b.committed && (
                <text y={-0.4} fontSize={0.32} textAnchor="middle" fontWeight={900} fill="#ffb703">
                  JUMPED!
                </text>
              )}
              {n === 1 && !b.committed && (
                <text y={-0.42} fontSize={0.27} textAnchor="middle" fontWeight={800} fill="#fff" style={{ paintOrder: "stroke" }} stroke="#0b1d3a" strokeWidth={0.07}>
                  {shadeFor(sit, sp) === "line" ? "takes LINE" : "takes CROSS"}
                </text>
              )}
            </g>
          );
        }),
      )}
      {/* projected block for the chosen hitter: who slides over, what it looks like in the air */}
      {read && chosen && chosen.tempo !== "dump" && (
        <g data-testid="block-read">
          {read.slid > 0 &&
            Array.from({ length: read.slid }).map((_, k) => (
              <line
                key={k}
                x1={4.5}
                y1={-0.55 - k * 0.25}
                x2={SPOT_X[chosen.spot] + (chosen.spot === "L" ? 0.6 : -0.6)}
                y2={-0.55 - k * 0.25}
                stroke="#fde047"
                strokeWidth={0.09}
                strokeDasharray="0.2 0.12"
                markerEnd="url(#myro-arrow)"
              />
            ))}
          <g transform={`translate(${Math.min(7.4, Math.max(1.6, SPOT_X[chosen.spot]))} -1.75)`}>
            <rect x={-1.6} y={-0.33} width={3.2} height={0.6} rx={0.3} fill={read.n === 0 ? "#16a34a" : read.n >= 2 || read.commit ? "#b91c1c" : "#ca8a04"} stroke="#fff" strokeWidth={0.04} />
            <text y={0.09} fontSize={0.3} textAnchor="middle" fontWeight={900} fill="#fff">
              {read.commit ? "MIDDLE JUMPED" : read.n === 0 ? "OPEN NET" : read.n === 1 ? `1 BLOCK · TAKES ${read.shade!.toUpperCase()}` : read.n === 2 ? "DOUBLE BLOCK" : "TRIPLE BLOCK"}
            </text>
          </g>
        </g>
      )}
      {/* back-row defence */}
      {(sit.tipCover
        ? [
            { x: 1.3, y: -7.2 },
            { x: 7.7, y: -7.2 },
            { x: 4.5, y: -2.9, up: true },
          ]
        : [
            { x: 1.0, y: -7.3 },
            { x: 4.5, y: -7.6 },
            { x: 8.0, y: -7.3 },
          ]
      ).map((d, i) => (
        <g key={i} transform={`translate(${d.x} ${d.y})`} data-testid={"up" in d ? "tip-cover" : undefined}>
          <circle r={0.38} fill="#7dd3fc" stroke="#0b1d3a" strokeWidth={0.05} />
          <text y={0.11} fontSize={0.28} textAnchor="middle" fontWeight={900} fill="#0b1d3a">
            AI
          </text>
          {"up" in d && (
            <text y={0.85} fontSize={0.3} textAnchor="middle" fontWeight={900} fill="#fff">
              UP for tips
            </text>
          )}
        </g>
      ))}
    </g>
  );
}

function PassMeter({ test, recv, onPass }: { test: boolean; recv: number; onPass: (v: number) => void }) {
  const win = passWindow(recv);
  const [v, setV] = useState(-1);
  const vRef = useRef(-1);
  useEffect(() => {
    const period = test ? 12000 : 2400;
    const t0 = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      const ph = (((now - t0) / period) % 1 + 1) % 1;
      const val = ph < 0.5 ? -1 + 4 * ph : 3 - 4 * ph;
      vRef.current = val;
      setV(val);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [test]);
  const q = passQuality(v, recv);
  const tap = () => onPass(Math.round(vRef.current * 1000) / 1000);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!e.repeat) tap();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  return (
    <div className="space-y-2">
      <div className="relative h-6 overflow-hidden rounded-full bg-red-500/40" aria-hidden data-testid="pass-meter" data-window={win.a}>
        <div className="absolute inset-y-0 bg-yellow-400/60" style={{ left: `${(1 - win.b) * 50}%`, right: `${(1 - win.b) * 50}%` }} />
        <div className="absolute inset-y-0 bg-emerald-400" style={{ left: `${(1 - win.a) * 50}%`, right: `${(1 - win.a) * 50}%` }} />
        <div className="absolute inset-y-[-2px] w-1.5 rounded bg-white shadow" style={{ left: `calc(${(v + 1) * 50}% - 3px)` }} />
      </div>
      <button
        className={`w-full min-h-14 rounded-md px-4 py-3 text-lg font-black uppercase tracking-widest text-[#0b1d3a] ${q === "A" ? "bg-emerald-400" : q === "B" ? "bg-yellow-300" : "bg-white"}`}
        onPointerDown={(e) => {
          e.preventDefault();
          tap();
        }}
        data-testid="pass-button"
        data-quality={q}
      >
        PASS!
      </button>
      <p className="text-[11px] text-white/60">Green = A pass (all sets) · yellow = B (no quick/dump) · red = C (high ball only). Tap or Space.</p>
    </div>
  );
}

export function Match(props: {
  test: boolean;
  state: MatchState;
  decisionsCount: number;
  onDecide: (d: Decision) => void;
  /** the formation's weakest reception square: the AI serves there */
  weak: { q: number; who: Role | null; x: number; y: number };
}) {
  const { test, state, decisionsCount, onDecide, weak } = props;
  const pw = passWindow(weak.q);
  const ph = state.phase;
  const [opt, setOpt] = useState<OptionId | null>(null);
  const [ack, setAck] = useState(decisionsCount);
  const [faded, setFaded] = useState(-1);

  const lastEvents = state.events.filter((e) => e.at === decisionsCount - 1);
  const lastBall = [...lastEvents].reverse().find((e) => e.ball);
  const stamp = [...lastEvents].reverse().find((e) => e.stamp)?.stamp;
  const pointEv = lastEvents.find((e) => e.point);
  const holding = !!pointEv && ack < decisionsCount && ph.kind !== "over";
  const showStamp = !!stamp && ack < decisionsCount && faded !== decisionsCount;
  useEffect(() => {
    setOpt(null);
    if (pointEv) return;
    const t = setTimeout(() => setFaded(decisionsCount), 1300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decisionsCount]);
  const sit = ph.kind === "attack" ? ph.sit : null;
  // keep the last attack situation on screen while the point result is shown
  const lastSit = useRef<Situation | null>(null);
  if (sit) lastSit.current = sit;
  const shownSit = sit ?? ((holding || ph.kind === "over") && lastBall?.ball?.from === "attack" ? lastSit.current : null);
  const chosen = sit?.options.find((o) => o.id === opt) ?? null;
  const path = ballPath(lastBall);

  const decide = (d: Decision) => {
    onDecide(d);
  };
  // on a phone the shot buttons sit below the fold: bring them into view once a hitter is picked
  const shotsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (opt) shotsRef.current?.scrollIntoView({ block: "nearest", behavior: test ? "auto" : "smooth" });
  }, [opt, test]);

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,420px)_1fr] lg:items-start" data-testid="rally" data-phase={holding ? "point" : ph.kind}>
      <div className="relative mx-auto w-full max-w-[min(420px,32vh)] overflow-hidden rounded-lg lg:max-w-[min(420px,44vh)]">
        <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className="block h-auto w-full select-none rounded-lg" style={{ background: "#1d4f91", touchAction: "manipulation" }} data-testid="match-court">
          <rect x={0} y={-9} width={9} height={9} fill="#c2410c" stroke="#fff" strokeWidth={0.06} />
          <rect x={0} y={0} width={9} height={4.8} fill="#e8833a" stroke="#fff" strokeWidth={0.06} />
          <line x1={0} y1={-3} x2={9} y2={-3} stroke="#fff" strokeWidth={0.05} />
          <line x1={0} y1={3} x2={9} y2={3} stroke="#fff" strokeWidth={0.05} />
          <text x={4.5} y={-9.4} fontSize={0.42} textAnchor="middle" fill="#fff" opacity={0.75} fontWeight={800}>
            THE AI
          </text>
          <defs>
            <marker id="myro-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="#fde047" />
            </marker>
          </defs>
          <text x={0.12} y={3.4} fontSize={0.26} fill="#fff" opacity={0.7} fontWeight={700}>
            3 m
          </text>
          <text x={8.88} y={3.4} fontSize={0.26} fill="#fff" opacity={0.7} fontWeight={700} textAnchor="end">
            back row ↓
          </text>

          {ph.kind === "serve" &&
            !holding &&
            SERVE_ZONES.map((z) => {
              const r = ZONE_RECT[z];
              const sc = SCOUT[z];
              return (
                <g key={z} onClick={() => decide({ t: "serve", zone: z })} style={{ cursor: "pointer" }} data-testid={`serve-${z}`}>
                  <rect x={r.x + 0.06} y={r.y + 0.06} width={r.w - 0.12} height={r.h - 0.12} rx={0.2} fill={hotColor(sc.pct)} opacity={0.55} stroke="#fff" strokeWidth={0.04} />
                  <text x={r.x + r.w / 2} y={r.y + r.h / 2} fontSize={0.75} fontWeight={900} textAnchor="middle" fill="#fff">
                    {sc.pct}%
                  </text>
                  <text x={r.x + r.w / 2} y={r.y + r.h / 2 + 0.6} fontSize={0.32} fontWeight={700} textAnchor="middle" fill="#fff">
                    {sc.passer}
                  </text>
                </g>
              );
            })}

          {ph.kind === "receive" && !holding && (
            <g>
              <circle cx={7.5} cy={-9.6} r={0.35} fill="#7dd3fc" />
              <text x={7.5} y={-9.05} fontSize={0.3} textAnchor="middle" fill="#fff">
                server
              </text>
              {/* the AI's target: our weakest square (our half is drawn 0..4.8 deep here, so scale y) */}
              <line x1={7.5} y1={-9.6} x2={weak.x} y2={Math.min(4.5, weak.y * 0.53)} stroke="#7dd3fc" strokeWidth={0.05} strokeDasharray="0.2 0.15" />
              <circle cx={weak.x} cy={Math.min(4.5, weak.y * 0.53)} r={0.4} fill="none" stroke="#7dd3fc" strokeWidth={0.1} />
            </g>
          )}

          {ph.kind === "defend" && !holding && (
            <g transform={`translate(${aiHitterX(ph.hitter)} -1.6)`} data-testid="ai-hitter" data-hitter={ph.hitter}>
              <circle r={0.5} fill="#7dd3fc" stroke="#ffb703" strokeWidth={0.1} />
              <text y={0.13} fontSize={0.3} textAnchor="middle" fontWeight={900} fill="#0b1d3a">
                {ph.hitter}
              </text>
              <text y={-0.75} fontSize={0.34} textAnchor="middle" fontWeight={900} fill="#ffb703">
                ATTACKING
              </text>
            </g>
          )}

          {/* net */}
          <rect x={-0.6} y={-0.09} width={10.2} height={0.18} fill="#f8fafc" />
          <Blockers state={state} sit={shownSit} chosen={holding ? null : chosen} />

          {/* our attack options */}
          {sit &&
            !holding &&
            sit.options.map((o) => {
              const p = optPos(o);
              const sel = opt === o.id;
              return (
                <g key={o.id} transform={`translate(${p.x} ${p.y})`} onClick={() => setOpt(o.id)} style={{ cursor: "pointer" }}>
                  <circle r={0.9} fill="transparent" />
                  {sel && <circle r={0.72} fill="none" stroke="#fff" strokeWidth={0.09} strokeDasharray="0.15 0.1" />}
                  <circle r={0.5} fill={ROLE_COLOR[o.role]} stroke="#0b1d3a" strokeWidth={0.06} />
                  <text y={0.12} fontSize={o.role.length > 2 ? 0.3 : 0.36} textAnchor="middle" fontWeight={900} fill={o.role === "S" ? "#0b1d3a" : "#fff"}>
                    {o.role}
                  </text>
                </g>
              );
            })}
          {chosen &&
            !holding &&
            (chosen.id === "dump" ? (["tip"] as Shot[]) : (["line", "cross", "tip", "tool"] as Shot[])).map((s) => {
              const a = optPos(chosen);
              const b = shotEnd(chosen.spot, s);
              const lx = Math.min(8.6, Math.max(0.4, b.x));
              return (
                <g key={s} onClick={() => decide({ t: "attack", option: chosen.id, shot: s })} style={{ cursor: "pointer" }} data-testid={`court-shot-${s}`}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#fff" strokeWidth={0.06} strokeDasharray="0.2 0.15" opacity={0.85} />
                  <rect x={lx - 0.95} y={b.y - 0.95} width={1.9} height={1.3} fill="transparent" />
                  <rect x={lx - 0.8} y={b.y - 0.75} width={1.6} height={0.75} rx={0.37} fill="#fff" stroke="#0b1d3a" strokeWidth={0.05} />
                  <text x={lx} y={b.y - 0.27} fontSize={0.36} textAnchor="middle" fontWeight={900} fill="#0b1d3a">
                    {s.toUpperCase()}
                  </text>
                </g>
              );
            })}

          {/* ball replay of the last decision */}
          {path && (
            <motion.circle
              key={decisionsCount}
              r={0.25}
              fill="#fffbe6"
              stroke="#0b1d3a"
              strokeWidth={0.05}
              initial={{ cx: path.a.x, cy: path.a.y }}
              animate={{ cx: path.b.x, cy: path.b.y }}
              transition={{ duration: test ? 0 : 0.55, ease: "easeIn" }}
            />
          )}
        </svg>
        <AnimatePresence>
          {showStamp && (
            <motion.div
              key={decisionsCount}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              initial={{ scale: 2.2, opacity: 0, rotate: -12 }}
              animate={{ scale: 1, opacity: 1, rotate: -8 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 16 }}
              data-testid="stamp"
            >
              <div
                className={`rounded-md border-4 px-4 py-1 text-3xl font-black uppercase tracking-wider shadow-2xl sm:text-4xl ${
                  ["KILL", "ACE", "BLOCK", "FREE BALL"].includes(stamp!) ? "border-emerald-300 bg-emerald-600 text-white" : stamp === "DUG" ? "border-sky-200 bg-sky-600 text-white" : "border-red-200 bg-red-600 text-white"
                }`}
              >
                {stamp}!
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="rounded bg-white/10 px-2 py-1">
            Rotation: <b>S in zone {state.setterZone}</b>
          </span>
          <span className="rounded bg-white/10 px-2 py-1">{state.serving === "us" ? `We serve (${serverRole(state.setterZone)})` : "The AI serves — we receive"}</span>
        </div>

        {holding && pointEv && (
          <div className="rounded-lg border-2 border-[#ffb703] bg-[#0b1d3a] p-3 text-center">
            <div className="text-xs font-black tracking-[0.3em] text-[#ffb703]">
              {pointEv.point === "us" ? (pointEv.sideOut ? "SIDE-OUT · WE ROTATE AND SERVE" : "POINT MYRO UTD") : "POINT THE AI"}
            </div>
            <div className="mt-1 text-2xl font-black tabular-nums">
              {state.us} : {state.them}
            </div>
            <p className="mt-1 text-xs text-white/80" data-testid="point-why">
              {pointEv.text}
            </p>
            <button className="mt-2 w-full min-h-12 rounded-md bg-[#ffb703] px-4 py-2.5 font-black uppercase text-[#0b1d3a]" onClick={() => setAck(decisionsCount)} data-testid="next-rally">
              Next rally ▶
            </button>
          </div>
        )}

        {!holding && ph.kind === "receive" && (
          <div className="rounded-lg border border-white/10 bg-[#0b1d3a] p-3">
            <div className="mb-1 text-sm font-black uppercase">🏐 The AI serves. Pass it!</div>
            <p className="mb-2 text-xs text-white/75" data-testid="serve-target">
              Their scout aims at your weakest square{weak.who ? ` (${weak.who} “${TRAITS[weak.who].nick}”)` : ""}: {Math.round(weak.q * 100)}% →{" "}
              <b className={pw.tier === "great" ? "text-emerald-300" : pw.tier === "ok" ? "text-yellow-300" : "text-red-300"}>
                {pw.tier === "great" ? "wide green window" : pw.tier === "ok" ? "normal green window" : "narrow green window"}
              </b>{" "}
              (your whiteboard decides this).
            </p>
            <PassMeter key={decisionsCount} test={test} recv={weak.q} onPass={(v) => decide({ t: "pass", v })} />
          </div>
        )}

        {!holding && ph.kind === "serve" && (
          <div className="rounded-lg border border-white/10 bg-[#0b1d3a] p-3">
            <div className="text-sm font-black uppercase">🎯 Our serve · {serverRole(state.setterZone)} ({TRAITS[serverRole(state.setterZone)].nick})</div>
            <p className="mt-1 text-xs text-white/70">
              Tap a zone (on the court or below). % = their pass success there (red = they shank it).
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5" data-testid="serve-buttons">
              {(["deepL", "deepM", "deepR", "shortL", "shortM", "shortR"] as ServeZone[]).map((z) => (
                <button
                  key={z}
                  className="min-h-12 rounded-md px-1 py-1.5 text-xs font-black text-white"
                  style={{ background: hotColor(SCOUT[z].pct) + "cc" }}
                  onClick={() => decide({ t: "serve", zone: z })}
                  data-testid={`serve-btn-${z}`}
                >
                  {SCOUT[z].label}
                  <span className="block text-sm">
                    {SCOUT[z].pct}% · {SCOUT[z].passer}
                  </span>
                </button>
              ))}
            </div>
            <ScoutList />
          </div>
        )}

        {!holding && ph.kind === "defend" && (
          <div className="rounded-lg border border-white/10 bg-[#0b1d3a] p-3">
            <div className="text-sm font-black uppercase">
              🛡️ {ph.hitter} &ldquo;{AI_HITTERS[ph.hitter].nick}&rdquo; is coming. Block call?
            </div>
            <ScoutList highlight={ph.hitter} />
            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {CALLS.map((c) => (
                <button key={c} className="min-h-12 rounded-md bg-white px-3 py-2.5 text-sm font-black uppercase text-[#0b1d3a] active:bg-[#ffb703]" onClick={() => decide({ t: "block", call: c })} data-testid={`block-${c}`}>
                  {CALL_LABEL[c]}
                </button>
              ))}
            </div>
          </div>
        )}

        {!holding && sit && (
          <div className="rounded-lg border border-white/10 bg-[#0b1d3a] p-3">
            <div className="text-sm font-black uppercase">
              {sit.transition ? "Transition attack" : "Attack"} · pass <span className={sit.pass === "A" ? "text-emerald-400" : sit.pass === "B" ? "text-yellow-300" : "text-red-400"}>{sit.pass}</span>
            </div>
            <p className="mt-1 text-xs text-white/70" data-testid="block-text">
              {CONFIG_TEXT[sit.config]} <b className={sit.tipCover ? "text-red-300" : "text-emerald-300"}>{sit.tipCover ? "Defender UP for tips." : "Nobody covers the tip."}</b>
            </p>
            <div className="mt-2 text-[10px] font-black tracking-widest text-white/50">1 · SET WHO?</div>
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              {sit.options.map((o) => (
                <button
                  key={o.id}
                  className={`min-h-12 rounded-md px-2 py-2 text-left text-xs font-bold ${opt === o.id ? "bg-[#ffb703] text-[#0b1d3a]" : "bg-white/10 text-white"}`}
                  onClick={() => setOpt(o.id)}
                  data-testid={`option-${o.id}`}
                >
                  {o.label}
                  <span className="block text-[10px] font-normal opacity-70">{TRAITS[o.role].nick}</span>
                  <span className={`mt-0.5 block text-[10px] font-black ${opt === o.id ? "" : "text-[#fde047]"}`} data-testid={`read-${o.id}`}>
                    ✋ {blockRead(sit, o).short}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-2 text-[10px] font-black tracking-widest text-white/50">2 · WHICH SHOT?</div>
            <div ref={shotsRef} className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(["line", "cross", "tip", "tool"] as Shot[]).map((s) => {
                const ok = !!chosen && (chosen.id !== "dump" || s === "tip");
                return (
                  <button
                    key={s}
                    disabled={!ok}
                    className="min-h-12 rounded-md bg-white px-2 py-2.5 text-xs font-black uppercase text-[#0b1d3a] disabled:opacity-30"
                    onClick={() => chosen && decide({ t: "attack", option: chosen.id, shot: s })}
                    data-testid={`shot-${s}`}
                  >
                    {SHOT_LABEL[s]}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ScoutList({ highlight }: { highlight?: AIHitter }) {
  return (
    <ul className="mt-2 space-y-1 text-xs" data-testid="scouting">
      {(Object.keys(AI_HITTERS) as AIHitter[]).map((h) => (
        <li key={h} className={`rounded px-2 py-1 ${highlight === h ? "bg-[#ffb703] text-[#0b1d3a]" : "bg-white/5 text-white/80"}`}>
          <b>{h}</b> &ldquo;{AI_HITTERS[h].nick}&rdquo; — {AI_HITTERS[h].scout}
        </li>
      ))}
    </ul>
  );
}
