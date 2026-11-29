"use client";
import { useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { ATTACK_LINE, COURT, RECEIVE_LINE, TARGET, type HeatCell, type Pt, type Role } from "./court";

export const ROLE_COLOR: Record<Role, string> = {
  S: "#ffb703",
  OH1: "#3b82f6",
  OH2: "#3b82f6",
  MB1: "#22c55e",
  MB2: "#22c55e",
  OPP: "#ef4444",
  L: "#f8fafc",
};

export interface Piece {
  role: Role;
  p: Pt;
  tag?: string;
  bad?: boolean;
}

export interface BoardProps {
  pieces: Piece[];
  interactive: boolean;
  onDrop: (role: Role, p: Pt) => void;
  lines?: { a: Pt; b: Pt; bad?: boolean }[];
  heat?: HeatCell[];
  /** tap→tap placement: notified when a player is selected / unselected */
  onSelect?: (role: Role | null) => void;
  /** a marker for the AI's serve target (our weakest square) */
  target?: Pt | null;
}

export const VB = { x: -1.2, y: -1.6, w: 11.4, h: 11.5 };

/** Token radius (m). Big enough for a finger: ~36 px on a 390 px phone, hit area ~52 px. */
const R = 0.58;
const HIT = R + 0.25;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const round = (v: number) => Math.round(v * 10) / 10;
const heatColor = (q: number) => (q >= 0.8 ? "#22c55e" : q >= 0.55 ? "#facc15" : q >= 0.3 ? "#f97316" : "#ef4444");

export function Board(props: BoardProps) {
  const { pieces, interactive, onDrop, lines = [], heat = [], onSelect, target } = props;
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ role: Role; sx: number; sy: number; moved: boolean } | null>(null);
  const [dragPos, setDragPos] = useState<{ role: Role; p: Pt } | null>(null);
  const [selected, setSelectedRaw] = useState<Role | null>(null);
  const setSelected = (r: Role | null) => {
    setSelectedRaw(r);
    onSelect?.(r);
  };

  const toWorld = (e: RPointerEvent): Pt => {
    const r = svgRef.current!.getBoundingClientRect();
    const x = VB.x + ((e.clientX - r.left) / r.width) * VB.w;
    const y = VB.y + ((e.clientY - r.top) / r.height) * VB.h;
    return { x: round(clamp(x, -0.9, 9.9)), y: round(clamp(y, -0.4, 9.6)) };
  };

  const down = (role: Role) => (e: RPointerEvent) => {
    if (!interactive) return;
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    // finger rings overlap when players stand close: pick the token whose centre is nearest to the finger
    const w = toWorld(e);
    let best = role;
    let bd = Infinity;
    for (const pc of pieces) {
      const dd = Math.hypot(pc.p.x - w.x, pc.p.y - w.y);
      if (dd < bd) {
        bd = dd;
        best = pc.role;
      }
    }
    drag.current = { role: bd <= HIT ? best : role, sx: e.clientX, sy: e.clientY, moved: false };
  };
  const move = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 7) return;
    d.moved = true;
    setDragPos({ role: d.role, p: toWorld(e) });
  };
  const up = (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!interactive) return;
    if (d) {
      if (d.moved) {
        onDrop(d.role, toWorld(e));
        setSelected(null);
      } else {
        // While a player is selected, a tap on the transparent finger-ring of a piece (outside its visible disc)
        // is a placement — so you can put a player right next to another one (or nudge him a little).
        const w = toWorld(e);
        const hitP = pieces.find((pc) => pc.role === d.role)?.p;
        if (selected && hitP && Math.hypot(w.x - hitP.x, w.y - hitP.y) > R * 0.9) {
          onDrop(selected, w);
          setSelected(null);
        } else setSelected(selected === d.role ? null : d.role);
      }
      setDragPos(null);
      return;
    }
    if (selected) {
      onDrop(selected, toWorld(e));
      setSelected(null);
    }
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
      className="block w-full h-auto select-none rounded-lg"
      style={{ touchAction: "none", background: "#1d4f91" }}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        drag.current = null;
        setDragPos(null);
      }}
      data-testid="court"
    >
      <rect x={0} y={VB.y + 0.2} width={COURT} height={-VB.y - 0.2} fill="#c2410c" opacity={0.55} />
      <text x={4.5} y={-0.75} fontSize={0.45} textAnchor="middle" fill="#fff" opacity={0.75} fontWeight={800}>
        THE AI SERVES ↓
      </text>
      <rect x={0} y={0} width={COURT} height={COURT} fill="#e8833a" stroke="#fff" strokeWidth={0.06} />
      {heat.map((c, i) => (
        <rect key={i} x={c.x + 0.04} y={c.y + 0.04} width={c.w - 0.08} height={c.h - 0.08} rx={0.15} fill={heatColor(c.q)} opacity={0.6} data-testid="heat-cell" />
      ))}
      <line x1={0} y1={RECEIVE_LINE} x2={COURT} y2={RECEIVE_LINE} stroke="#fff" strokeWidth={0.03} strokeDasharray="0.12 0.12" opacity={0.4} />
      <line x1={0} y1={ATTACK_LINE} x2={COURT} y2={ATTACK_LINE} stroke="#fff" strokeWidth={0.06} />
      <rect x={-0.6} y={-0.09} width={COURT + 1.2} height={0.18} fill="#f8fafc" />
      {Array.from({ length: 10 }).map((_, i) => (
        <g key={i} opacity={0.5}>
          <line x1={i} y1={COURT} x2={i} y2={COURT + 0.2} stroke="#fff" strokeWidth={0.03} />
          <text x={i} y={COURT + 0.55} fontSize={0.3} fill="#fff" textAnchor="middle">
            {i}
          </text>
          <line x1={-0.2} y1={i} x2={0} y2={i} stroke="#fff" strokeWidth={0.03} />
          <text x={-0.35} y={i + 0.1} fontSize={0.3} fill="#fff" textAnchor="end">
            {i}
          </text>
        </g>
      ))}
      <g>
        <circle cx={TARGET.x} cy={TARGET.y} r={0.55} fill="none" stroke="#ffb703" strokeWidth={0.08} />
        <circle cx={TARGET.x} cy={TARGET.y} r={0.15} fill="#ffb703" />
      </g>
      {target && (
        <g pointerEvents="none" data-testid="ai-target">
          <circle cx={target.x} cy={target.y} r={0.62} fill="none" stroke="#7dd3fc" strokeWidth={0.09} strokeDasharray="0.18 0.12" />
          <text x={target.x} y={target.y + 0.12} fontSize={0.36} textAnchor="middle" fill="#7dd3fc" fontWeight={900}>
            🎯
          </text>
        </g>
      )}
      {selected && <rect x={0} y={0} width={COURT} height={COURT} fill="#fff" opacity={0.06} pointerEvents="none" />}
      {lines.map((l, i) => (
        <line
          key={i}
          x1={l.a.x}
          y1={l.a.y}
          x2={l.b.x}
          y2={l.b.y}
          stroke={l.bad ? "#ff1744" : "#ffffff"}
          strokeWidth={l.bad ? 0.1 : 0.04}
          strokeDasharray={l.bad ? "0.25 0.12" : "0.08 0.12"}
          opacity={l.bad ? 1 : 0.5}
        />
      ))}
      {pieces.map((pc) => {
        const p = dragPos?.role === pc.role ? dragPos.p : pc.p;
        const sel = selected === pc.role;
        const dark = pc.role === "L" || pc.role === "S";
        return (
          <g
            key={pc.role}
            transform={`translate(${p.x} ${p.y})`}
            onPointerDown={down(pc.role)}
            style={{ cursor: interactive ? "grab" : "default" }}
            data-testid={`piece-${pc.role}`}
            data-x={p.x}
            data-y={p.y}
          >
            <circle r={HIT} fill="transparent" />
            {sel && <circle r={R + 0.2} fill="none" stroke="#fff" strokeWidth={0.08} strokeDasharray="0.15 0.1" />}
            <circle r={R} fill={ROLE_COLOR[pc.role]} stroke={pc.bad ? "#ff1744" : "#0b1d3a"} strokeWidth={pc.bad ? 0.14 : 0.06} />
            <text y={0.15} fontSize={pc.role.length > 2 ? 0.42 : 0.5} textAnchor="middle" fontWeight={900} fill={dark ? "#0b1d3a" : "#fff"}>
              {pc.role}
            </text>
            {pc.tag && (
              <text y={R + 0.38} fontSize={0.32} textAnchor="middle" fill="#fff" fontWeight={700} style={{ paintOrder: "stroke" }} stroke="#0b1d3a" strokeWidth={0.08}>
                {pc.tag}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
