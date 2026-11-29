"use client";
import { useMemo, useState } from "react";
import { Board, ROLE_COLOR, type Piece } from "./Board";
import { passWindow } from "./rally";
import {
  FRONT_BACK_PAIRS,
  LEFT_RIGHT_PAIRS,
  PUZZLE_ROLES,
  TRAITS,
  DRAFT,
  checkFormation,
  courtZones,
  receptionMap,
  weakestSpot,
  type Pt,
  type Role,
  type Zone,
} from "./court";

const ZONES = courtZones();
const ORDER: Role[] = ["OH1", "OH2", "L", "S", "MB1", "OPP"];

export function FormationStage(props: {
  pos: Partial<Record<Role, Pt>>;
  setPos: (fn: (p: Partial<Record<Role, Pt>>) => Partial<Record<Role, Pt>>) => void;
  onLock: () => void;
  onFeedback: (text: string, tone: "info" | "bad" | "good") => void;
  onFault: () => void;
}) {
  const { pos, setPos, onLock, onFeedback, onFault } = props;
  const check = useMemo(() => checkFormation(pos), [pos]);
  const heat = useMemo(() => receptionMap(pos), [pos]);
  const weak = useMemo(() => weakestSpot(pos), [pos]);
  const pw = passWindow(weak.q);
  const [sel, setSel] = useState<Role | null>(null);

  const bad = new Set<Role>();
  check.faults.forEach((f) => (bad.add(f.a), f.b && bad.add(f.b)));
  const pieces: Piece[] = PUZZLE_ROLES.map((r) => ({ role: r, p: pos[r]!, tag: `z${ZONES[r]}`, bad: bad.has(r) }));
  const byZone = new Map<Zone, Role>();
  PUZZLE_ROLES.forEach((r) => byZone.set(ZONES[r]!, r));
  const badPair = (a: Role, b: Role) => check.faults.some((f) => (f.a === a && f.b === b) || (f.a === b && f.b === a));
  const lines = [...FRONT_BACK_PAIRS, ...LEFT_RIGHT_PAIRS].map(([za, zb]) => {
    const a = byZone.get(za)!,
      b = byZone.get(zb)!;
    return { a: pos[a]!, b: pos[b]!, bad: badPair(a, b) };
  });

  const drop = (role: Role, p: Pt) => {
    const next = { ...pos, [role]: p };
    setPos((s) => ({ ...s, [role]: p }));
    const f = checkFormation(next);
    const owned = receptionMap(next).owners;
    if (f.faults.length) {
      onFeedback(f.faults[0].message, "bad");
      onFault();
    } else if ((owned.OH1 ?? 0) > 0) onFeedback(`Legal… but their server just licked his lips: OH1 "The Cannon" is in the reception again.`, "info");
    else if ((owned.S ?? 0) > 0) onFeedback("The setter is in the reception. Who sets if the setter passes? Exactly.", "info");
    else if (f.ok) onFeedback("Legal AND smart. The AI's scouting laptop just blue-screened.", "good");
    else onFeedback("Legal. Keep shaping it — watch the heatmap and the setter.", "info");
  };

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-3 p-3 lg:grid-cols-[minmax(0,460px)_1fr] lg:items-start">
      <div className="order-2 mx-auto w-full max-w-[460px] lg:order-none lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:mx-0" data-testid="board-formation">
        <div
          className={`mb-1.5 flex min-h-[3.25rem] items-center rounded-md px-3 py-1.5 text-sm font-bold leading-tight ${sel ? "bg-[#ffb703] text-[#0b1d3a]" : "bg-white/10 text-white/85"}`}
          data-testid="select-banner"
          aria-live="polite"
        >
          {sel ? `${sel} “${TRAITS[sel].nick}” picked — now tap where he should stand.` : "Tap a player, then tap a spot (or drag)."}
        </div>
        <Board pieces={pieces} interactive onDrop={drop} lines={lines} heat={heat.cells} onSelect={setSel} target={check.faults.length ? null : { x: weak.x, y: weak.y }} />
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-white/60">
          <span>
            <b className="text-emerald-400">■</b> good pass · <b className="text-yellow-300">■</b> shaky · <b className="text-red-400">■</b> ace waiting ·
          </span>
          <span>
            <b className="text-orange-400">■</b> poor · dashed = overlap neighbours · ◎ = setting target · players below the thin dashed line (3.5 m) receive · 🎯 = where their server aims
          </span>
        </div>
      </div>
      <div className="order-1 space-y-3 lg:order-none lg:col-start-2 lg:row-start-1">
        <div className="rounded-lg border border-white/10 bg-[#0b1d3a] p-3">
          <div className="text-[10px] font-black tracking-[0.3em] text-[#ffb703]">14:14 · SET 5 · WE RECEIVE · SETTER IN ZONE 1</div>
          <div className="mt-1 text-lg font-black uppercase text-white">Fix the assistant&apos;s whiteboard</div>
          <p className="mt-1 text-sm text-white/80">Two overlaps, and the reception is… questionable. Move players until all 3 goals are ✓. The AI will serve at your weakest square — a better reception means an easier pass in the rally.</p>
        </div>
      </div>
      <div className="order-4 lg:order-none lg:col-start-2 lg:row-start-2">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3" data-testid="traits">
          {ORDER.map((r) => (
            <div key={r} className="rounded-md bg-white/5 px-2 py-1.5 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full border border-black/40" style={{ background: ROLE_COLOR[r] }} />
                <b className="text-white">{r}</b>
                <span className="truncate text-[#ffb703]">{TRAITS[r].nick}</span>
              </div>
              <div className="mt-0.5 leading-tight text-white/70">{TRAITS[r].blurb}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="order-3 lg:order-none lg:col-start-2 lg:row-start-3">
        <div className="rounded-lg border border-white/10 bg-[#0b1d3a] p-3">
          <ul className="space-y-1" data-testid="goal-list">
            {check.goals.map((g) => (
              <li key={g.id} className="flex gap-2 text-xs sm:text-sm" data-testid={`goal-${g.id}`} data-ok={g.ok}>
                <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-sm text-[10px] font-black ${g.ok ? "bg-emerald-500 text-white" : "bg-white/15 text-white/60"}`}>
                  {g.ok ? "✓" : "·"}
                </span>
                <span className={g.ok ? "text-white" : "text-white/70"}>{g.label}</span>
              </li>
            ))}
          </ul>
          {check.faults.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-red-300" data-testid="faults">
              {check.faults.map((f, i) => (
                <li key={i}>⚠ {f.message}</li>
              ))}
            </ul>
          )}
          <div className="mt-2 text-xs text-white/70" data-testid="weakest">
            Weakest square: <b>{Math.round(weak.q * 100)}%</b>
            {weak.who ? ` (${weak.who})` : ""} → pass window in the rally:{" "}
            <b className={pw.tier === "great" ? "text-emerald-300" : pw.tier === "ok" ? "text-yellow-300" : "text-red-300"}>{pw.tier === "great" ? "wide" : pw.tier === "ok" ? "normal" : "narrow"}</b>
            {pw.tier !== "great" ? " (≥ 80% = wide)" : ""}
          </div>
          <button
            disabled={!check.ok}
            className="mt-3 min-h-12 w-full rounded-md bg-[#ffb703] px-4 py-2.5 font-black uppercase text-[#0b1d3a] disabled:opacity-40"
            onClick={onLock}
            data-testid="lock-formation"
          >
            Lock it · let them serve ▶
          </button>
          <button
            className="mt-2 min-h-11 w-full rounded-md border border-white/20 px-3 py-1.5 text-xs text-white/70"
            onClick={() => {
              setPos(() => ({ ...DRAFT }));
              onFeedback("Whiteboard reset to the assistant's draft. Deep breath.", "info");
            }}
            data-testid="reset-board"
          >
            ↺ Reset to the assistant&apos;s draft
          </button>
        </div>
      </div>
    </div>
  );
}
