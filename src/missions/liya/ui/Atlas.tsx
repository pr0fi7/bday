"use client";
import { useMemo, useRef } from "react";
import type { Memory } from "../content";
import { COUNTRY_LABELS, LAND, SEAS, mapBounds, project, unproject, viewSize, type LatLon } from "../geo";
import { INK, SERIF, TYPE } from "./theme";

function pathOf(b: ReturnType<typeof mapBounds>, poly: [number, number][]) {
  return (
    poly
      .map(([lon, lat], i) => {
        const p = project(b, { lat, lon });
        return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(" ") + "Z"
  );
}

/** Label placement per memory so neighbours (Paris / Ardennes) never overlap. */
const LABEL_DY: Record<string, number> = { m2: 22, m4: -14 };
const LABEL_ANCHOR: Record<string, "start" | "middle" | "end"> = { m1: "end", m3: "start", m4: "start" };

export function AtlasMap({
  memories,
  pins,
  isCorrect,
  activeId,
  onPin,
}: {
  memories: Memory[];
  pins: Record<string, LatLon>;
  isCorrect: (id: string) => boolean;
  activeId: string | null;
  onPin: (p: LatLon) => void;
}) {
  const b = useMemo(() => mapBounds(memories), [memories]);
  const { w, h } = viewSize(b);
  const svgRef = useRef<SVGSVGElement>(null);

  const lons: number[] = [];
  for (let x = Math.ceil(b.lonMin / 10) * 10; x <= b.lonMax; x += 10) lons.push(x);
  const lats: number[] = [];
  for (let y = Math.ceil(b.latMin / 5) * 5; y <= b.latMax; y += 5) lats.push(y);

  const click = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    onPin(unproject(b, pt.x, pt.y));
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-auto rounded-lg shadow-inner cursor-crosshair select-none"
      style={{ aspectRatio: `${w}/${h}`, background: "#bcd9dc", touchAction: "manipulation" }}
      onClick={click}
      data-testid="atlas-map"
      role="img"
      aria-label="Map of Europe from Spain to eastern Ukraine. Tap where the selected memory happened."
    >
      <rect width={w} height={h} fill="#bcd9dc" />
      <g fill="#f1e2c0" stroke="#a88a5c" strokeWidth={0.9} strokeLinejoin="round">
        {LAND.map((poly, i) => (
          <path key={i} d={pathOf(b, poly)} />
        ))}
      </g>
      <g fill="#bcd9dc" stroke="#a88a5c" strokeWidth={0.9}>
        {SEAS.map((poly, i) => (
          <path key={i} d={pathOf(b, poly)} />
        ))}
      </g>
      <g stroke={INK} strokeOpacity="0.12" strokeWidth={0.6} strokeDasharray="3 3">
        {lons.map((lon) => {
          const x = project(b, { lat: 0, lon }).x;
          return <line key={`x${lon}`} x1={x} x2={x} y1={0} y2={h} />;
        })}
        {lats.map((lat) => {
          const y = project(b, { lat, lon: 0 }).y;
          return <line key={`y${lat}`} x1={0} x2={w} y1={y} y2={y} />;
        })}
      </g>
      <g fontFamily={TYPE} fill={INK} style={{ pointerEvents: "none" }}>
        {COUNTRY_LABELS.map((c) => {
          const p = project(b, c);
          const sea = c.name !== c.name.toUpperCase();
          return (
            <text key={c.name} x={p.x} y={p.y} fontSize={sea ? 10 : 11.5} textAnchor="middle" fillOpacity={sea ? 0.45 : 0.6} fontStyle={sea ? "italic" : undefined} letterSpacing={sea ? 0 : 1.5}>
              {c.name}
            </text>
          );
        })}
      </g>
      {memories.map((m) => {
        const pin = pins[m.id];
        if (!pin) return null;
        const ok = isCorrect(m.id);
        const p = project(b, ok ? m : pin);
        const active = activeId === m.id;
        const approx = m.markerNote.startsWith("approx");
        const dy = LABEL_DY[m.id] ?? 22;
        return (
          <g key={m.id} transform={`translate(${p.x} ${p.y})`} style={{ pointerEvents: "none" }} data-testid={`pin-${m.id}`} data-ok={ok ? "1" : "0"}>
            {ok && approx && <circle r="13" fill={m.color} fillOpacity=".15" stroke={m.color} strokeDasharray="3 2" />}
            <path d="M0 0 C-6 -9 -7 -12 -7 -16 A7 7 0 1 1 7 -16 C7 -12 6 -9 0 0Z" fill={ok ? m.color : "#9b2c2c"} stroke="#fff" strokeWidth={active ? 2 : 1} />
            <text y="-13" fontSize="9" textAnchor="middle" fill="#fff" fontWeight="bold">
              {ok ? "✓" : "?"}
            </text>
            {ok && (
              <text y={dy} x={LABEL_ANCHOR[m.id] === "start" ? -8 : LABEL_ANCHOR[m.id] === "end" ? 8 : 0} fontSize="13" textAnchor={LABEL_ANCHOR[m.id] ?? "middle"} fill={INK} fontFamily={SERIF} fontWeight="bold" stroke="#f6eedb" strokeWidth="3" paintOrder="stroke">
                {m.mapLabel}
                {approx ? " ≈" : ""}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
