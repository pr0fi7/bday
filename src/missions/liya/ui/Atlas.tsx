"use client";
import { useMemo, useRef } from "react";
import type { Memory } from "../content";
import { LAND, SEAS, mapBounds, project, unproject, viewSize, type LatLon } from "../geo";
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
  const k = w / 300; // keep marks a consistent size if the map grows

  const lons: number[] = [];
  for (let x = Math.ceil(b.lonMin / 5) * 5; x <= b.lonMax; x += 5) lons.push(x);
  const lats: number[] = [];
  for (let y = Math.ceil(b.latMin / 5) * 5; y <= b.latMax; y += 5) lats.push(y);

  const click = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    onPin(unproject(b, pt.x, pt.y));
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-auto rounded-lg shadow-inner cursor-crosshair select-none"
      style={{ aspectRatio: `${w}/${h}`, background: "#bcd9dc" }}
      onClick={click}
      data-testid="atlas-map"
    >
      <rect width={w} height={h} fill="#bcd9dc" />
      <g fill="#f1e2c0" stroke="#a88a5c" strokeWidth={0.8 * k} strokeLinejoin="round">
        {LAND.map((poly, i) => (
          <path key={i} d={pathOf(b, poly)} />
        ))}
      </g>
      <g fill="#bcd9dc" stroke="#a88a5c" strokeWidth={0.8 * k}>
        {SEAS.map((poly, i) => (
          <path key={i} d={pathOf(b, poly)} />
        ))}
      </g>
      {/* graticule */}
      <g stroke={INK} strokeOpacity="0.22" strokeWidth={0.6 * k} strokeDasharray={`${3 * k} ${3 * k}`}>
        {lons.map((lon) => {
          const x = project(b, { lat: 0, lon }).x;
          return <line key={`x${lon}`} x1={x} x2={x} y1={0} y2={h} />;
        })}
        {lats.map((lat) => {
          const y = project(b, { lat, lon: 0 }).y;
          return <line key={`y${lat}`} x1={0} x2={w} y1={y} y2={y} />;
        })}
      </g>
      <g fontSize={9 * k} fill={INK} fillOpacity="0.75" fontFamily={TYPE} style={{ pointerEvents: "none" }}>
        {lons.map((lon) => {
          const x = project(b, { lat: 0, lon }).x;
          return (
            <text key={`tx${lon}`} x={x + 2 * k} y={10 * k}>
              {Math.abs(lon)}°{lon < 0 ? "W" : lon > 0 ? "E" : ""}
            </text>
          );
        })}
        {lats.map((lat) => {
          const y = project(b, { lat, lon: 0 }).y;
          return (
            <text key={`ty${lat}`} x={2 * k} y={y - 2 * k}>
              {Math.abs(lat)}°{lat >= 0 ? "N" : "S"}
            </text>
          );
        })}
      </g>
      {/* compass */}
      <g transform={`translate(${w - 22 * k} ${h - 26 * k}) scale(${k})`} style={{ pointerEvents: "none" }}>
        <circle r="13" fill="#f6eedb" stroke={INK} strokeOpacity="0.5" />
        <path d="M0 -11 L3 0 L0 11 L-3 0Z" fill="#c8553d" />
        <text y="-14" fontSize="7" textAnchor="middle" fontFamily={SERIF} fill={INK}>
          N
        </text>
      </g>
      {memories.map((m) => {
        const pin = pins[m.id];
        if (!pin) return null;
        const ok = isCorrect(m.id);
        const p = project(b, ok ? m : pin);
        const active = activeId === m.id;
        return (
          <g key={m.id} transform={`translate(${p.x} ${p.y}) scale(${k})`} style={{ pointerEvents: "none" }} data-testid={`pin-${m.id}`} data-ok={ok ? "1" : "0"}>
            <path d="M0 0 C-7 -10 -8 -14 -8 -18 A8 8 0 1 1 8 -18 C8 -14 7 -10 0 0Z" fill={ok ? m.color : "#9b2c2c"} stroke="#fff" strokeWidth={active ? 2 : 1} />
            <text y="-15" fontSize="9" textAnchor="middle" fill="#fff" fontWeight="bold">
              {ok ? "✓" : "?"}
            </text>
            {ok && (
              <text y="10" fontSize="9" textAnchor="middle" fill={INK} fontFamily={SERIF} fontWeight="bold" stroke="#f6eedb" strokeWidth="2.5" paintOrder="stroke">
                {m.city}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
