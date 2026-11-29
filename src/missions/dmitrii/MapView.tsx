"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FORESTS, GRID_E0, GRID_N0, HUT_STATUS, MAP_H, MAP_W, SEGMENTS, STORM, WAYPOINTS, type WaypointId } from "./data";
import type { Dict } from "./i18n";
import { CELL, NX, NY, TRAILS, buildContours, heightGrid, nearestPointOnPolyline, peakSpots } from "./terrain";

export interface MapTap {
  x: number;
  y: number;
  waypoint?: WaypointId;
  trail?: string;
}

interface Props {
  route: WaypointId[];
  /** highlighted (measured) trail id */
  measuredTrail: string | null;
  ruler: [number, number][];
  /** hatch the area above the storm line (live storm) */
  storm: boolean;
  /** storm start shown in the badge */
  stormTime: string;
  /** lightning strikes on the ridges */
  lightning: boolean;
  /** show the revealed hut status badges */
  hutStatus: boolean;
  /** waypoints to ring (e.g. options at a decision) */
  marks: Partial<Record<WaypointId, string>>;
  /** the hiking group */
  group: [number, number] | null;
  clock: string | null;
  onTap: (t: MapTap) => void;
  /** tapped the compass rose */
  onCompass: () => void;
  cursor: string;
  t: Dict;
}

const COMPASS = { x: MAP_W - 280, y: 300, r: 200 };
/** bounding box of everything the player needs (all waypoints, trails, hazards) */
const WORK = { x0: 450, y0: 950, x1: 3800, y1: 3720 };

type View = { x: number; y: number; w: number };
const FIT: View = { x: -150, y: -150, w: MAP_W + 300 };

const trailD = (id: string) =>
  TRAILS[id].map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(0)} ${y.toFixed(0)}`).join("");

/** Hypsometric tint + hillshade rendered once to a data URL. */
function useRelief(storm: boolean): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const g = heightGrid();
    const c = document.createElement("canvas");
    c.width = NX;
    c.height = NY;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(NX, NY);
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const h = g[j * NX + i];
        const hx = g[j * NX + Math.min(NX - 1, i + 1)] - g[j * NX + Math.max(0, i - 1)];
        const hy = g[Math.min(NY - 1, j + 1) * NX + i] - g[Math.max(0, j - 1) * NX + i];
        // light from NW
        const shade = Math.max(-1, Math.min(1, (-hx - hy) / (2 * CELL) / 0.9));
        const t = Math.max(0, Math.min(1, (h - 1400) / 1000));
        // valley meadow green → alpine buff → rock grey
        let r = 214 + 30 * t;
        let gg = 226 - 6 * t;
        let b = 190 + 30 * t;
        if (h > 1950) {
          r = 232;
          gg = 228;
          b = 222;
        }
        r += shade * 26;
        gg += shade * 26;
        b += shade * 22;
        if (storm && h > STORM.altitude) {
          const stripe = (i + j) % 6 < 2;
          r = r * 0.7 + (stripe ? 210 : 235) * 0.3;
          gg = gg * 0.7 + (stripe ? 40 : 120) * 0.3;
          b = b * 0.7 + (stripe ? 60 : 120) * 0.3;
        }
        const k = (j * NX + i) * 4;
        img.data[k] = r;
        img.data[k + 1] = gg;
        img.data[k + 2] = b;
        img.data[k + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
    setUrl(c.toDataURL());
  }, [storm]);
  return url;
}

export function MapView({ route, measuredTrail, ruler, storm, stormTime, lightning, hutStatus, marks, group, clock, onTap, onCompass, cursor, t }: Props) {
  const contours = useMemo(() => buildContours(), []);
  const peaks = useMemo(() => peakSpots(), []);
  const relief = useRelief(storm);
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 700 });
  const [view, setView] = useState<View>(FIT);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: number; pinch?: number } | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 1, h: el.clientHeight || 1 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const vh = (view.w * size.h) / size.w;
  const k = view.w / size.w; // map metres per screen px
  const vb = `${view.x} ${view.y} ${view.w} ${vh}`;

  const toMap = useCallback(
    (cx: number, cy: number) => {
      const r = wrap.current!.getBoundingClientRect();
      return { x: view.x + ((cx - r.left) / r.width) * view.w, y: view.y + ((cy - r.top) / r.height) * vh };
    },
    [view, vh],
  );

  const zoomAt = useCallback((mx: number, my: number, f: number) => {
    setView((v) => {
      const w = Math.max(500, Math.min(MAP_W * 1.6, v.w * f));
      const ff = w / v.w;
      return { w, x: mx - (mx - v.x) * ff, y: my - (my - v.y) * ff };
    });
  }, []);

  /** "work" = the area with all waypoints (bigger on phones); "sheet" = the whole map sheet. */
  const [fitMode, setFitMode] = useState<"work" | "sheet">("work");
  const fitTo = useCallback(
    (mode: "work" | "sheet") => {
      const box = mode === "sheet" ? { x0: -150, y0: -150, x1: MAP_W + 150, y1: MAP_H + 150 } : WORK;
      const aspect = size.h / size.w;
      const bw = box.x1 - box.x0;
      const bh = box.y1 - box.y0;
      const needW = Math.max(bw, bh / aspect);
      const cx = (box.x0 + box.x1) / 2;
      const cy = (box.y0 + box.y1) / 2;
      setView({ w: needW, x: cx - needW / 2, y: cy - (needW * aspect) / 2 });
    },
    [size.w, size.h],
  );
  const fit = useCallback(() => setFitMode((m) => (m === "work" ? "sheet" : "work")), []);
  // re-fit whenever the container is resized or the fit mode toggles
  useEffect(() => fitTo(fitMode), [fitTo, fitMode]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const m = toMap(e.clientX, e.clientY);
      zoomAt(m.x, m.y, e.deltaY > 0 ? 1.15 : 1 / 1.15);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [toMap, zoomAt]);

  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 1) gesture.current = { moved: 0 };
    else if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      gesture.current = { moved: 99, pinch: Math.hypot(a.x - b.x, a.y - b.y) };
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const prev = ptrs.current.get(e.pointerId);
    if (!prev || !gesture.current) return;
    const cur = { x: e.clientX, y: e.clientY };
    ptrs.current.set(e.pointerId, cur);
    if (ptrs.current.size === 1) {
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      gesture.current.moved += Math.abs(dx) + Math.abs(dy);
      if (gesture.current.moved > 6) setView((v) => ({ ...v, x: v.x - dx * k, y: v.y - dy * k }));
    } else if (ptrs.current.size === 2 && gesture.current.pinch) {
      const [a, b] = [...ptrs.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const m = toMap((a.x + b.x) / 2, (a.y + b.y) / 2);
      zoomAt(m.x, m.y, gesture.current.pinch / d);
      gesture.current.pinch = d;
    }
  };
  const onUp = (e: React.PointerEvent) => {
    const g = gesture.current;
    const single = ptrs.current.size === 1;
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size === 0) gesture.current = null;
    if (!g || !single || g.moved > 6) return;
    const m = toMap(e.clientX, e.clientY);
    if (Math.hypot(m.x - COMPASS.x, m.y - COMPASS.y) < Math.max(COMPASS.r, 30 * k)) {
      onCompass();
      return;
    }
    // generous touch target: ~30 px on screen around each waypoint
    const rWp = Math.max(30 * k, 60);
    let best: WaypointId | undefined;
    let bd = Infinity;
    for (const w of Object.values(WAYPOINTS)) {
      const d = Math.hypot(w.x - m.x, w.y - m.y);
      if (d < rWp && d < bd) {
        bd = d;
        best = w.id;
      }
    }
    let trail: string | undefined;
    let td = Infinity;
    for (const s of SEGMENTS) {
      const d = nearestPointOnPolyline(TRAILS[s.id], m.x, m.y);
      if (d < Math.max(16 * k, 40) && d < td) {
        td = d;
        trail = s.id;
      }
    }
    onTap({ x: m.x, y: m.y, waypoint: best, trail });
  };

  const fs = (px: number) => px * k; // screen-constant size in map units
  const routeLegs = route.slice(1).map((b, i) => SEGMENTS.find((s) => (s.a === route[i] && s.b === b) || (s.b === route[i] && s.a === b)));

  let rulerLen = 0;
  for (let i = 1; i < ruler.length; i++) rulerLen += Math.hypot(ruler[i][0] - ruler[i - 1][0], ruler[i][1] - ruler[i - 1][1]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#e9e3d0] select-none" ref={wrap} data-testid="dm-map">
      <style>{`@keyframes dm-flash{0%,100%{opacity:0}10%,30%{opacity:1}20%{opacity:.2}}`}</style>
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox={vb}
        preserveAspectRatio="none"
        style={{ touchAction: "none", cursor }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={(e) => {
          ptrs.current.delete(e.pointerId);
          gesture.current = null;
        }}
      >
        <defs>
          <pattern id="dm-scree" width="60" height="60" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="12" r="5" fill="#6b5b4b" />
            <circle cx="40" cy="30" r="4" fill="#6b5b4b" />
            <circle cx="22" cy="48" r="6" fill="#6b5b4b" />
            <circle cx="52" cy="54" r="3" fill="#6b5b4b" />
          </pattern>
          <pattern id="dm-forest" width="90" height="90" patternUnits="userSpaceOnUse">
            <circle cx="20" cy="20" r="12" fill="#7fae6a" opacity=".55" />
            <circle cx="65" cy="60" r="14" fill="#7fae6a" opacity=".55" />
          </pattern>
        </defs>
        <rect x={-2000} y={-2000} width={MAP_W + 4000} height={MAP_H + 4000} fill="#e9e3d0" />
        <rect x={0} y={0} width={MAP_W} height={MAP_H} fill="#f4f0e2" />
        {relief && <image href={relief} x={-CELL / 2} y={-CELL / 2} width={NX * CELL} height={NY * CELL} preserveAspectRatio="none" style={{ imageRendering: "auto" }} />}

        {/* forest + scree areas */}
        {FORESTS.map(([cx, cy, rx, ry], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#dm-forest)" />
        ))}
        <ellipse cx={2950} cy={3350} rx={260} ry={200} fill="url(#dm-scree)" opacity=".8" />
        <ellipse cx={1420} cy={1600} rx={180} ry={260} fill="url(#dm-scree)" opacity=".8" />
        <ellipse cx={2050} cy={3480} rx={300} ry={150} fill="url(#dm-scree)" opacity=".7" />

        {/* contours */}
        <g fill="none" stroke="#b5743c" strokeLinecap="round">
          {contours.map((c) => (
            <path key={c.level} d={c.d} strokeWidth={c.index ? 1.4 : 0.6} vectorEffect="non-scaling-stroke" opacity={c.index ? 0.95 : 0.75} />
          ))}
          {contours
            .filter((c) => c.level === STORM.altitude)
            .map((c) => (
              <path key="storm" d={c.d} stroke="#c81e3a" strokeWidth={storm ? 2.6 : 1.6} strokeDasharray={storm ? "6 4" : "2 5"} opacity={storm ? 1 : 0.8} vectorEffect="non-scaling-stroke" />
            ))}
        </g>
        <g fill="#9a5a24" fontSize={Math.max(56, fs(9))} fontFamily="ui-monospace, monospace" style={{ paintOrder: "stroke" }} stroke="#f4f0e2" strokeWidth={Math.max(10, fs(2.5))}>
          {contours.filter((c) => c.index || k < 5).flatMap((c) =>
            c.labels.map(([x, y, a], i) => (
              <text key={`${c.level}-${i}`} x={x} y={y} transform={`rotate(${a} ${x} ${y})`} textAnchor="middle" dominantBaseline="middle">
                {c.level}
              </text>
            )),
          )}
        </g>

        {/* 1 km grid */}
        <g stroke="#2b6cb0" strokeWidth={0.7} vectorEffect="non-scaling-stroke" opacity={0.55}>
          {Array.from({ length: 5 }, (_, i) => (i + 0) * 1000).map((x) => (
            <line key={`v${x}`} x1={x} y1={0} x2={x} y2={MAP_H} vectorEffect="non-scaling-stroke" />
          ))}
          {Array.from({ length: 5 }, (_, i) => i * 1000).map((y) => (
            <line key={`h${y}`} x1={0} y1={y} x2={MAP_W} y2={y} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <g fill="#2b6cb0" fontSize={70} fontFamily="ui-monospace, monospace" fontWeight={700}>
          {[0, 1000, 2000, 3000, 4000].map((x) => (
            <text key={`e${x}`} x={x} y={-30} textAnchor="middle">
              {GRID_E0 + x / 1000}
            </text>
          ))}
          {[0, 1000, 2000, 3000, 4000].map((y) => (
            <text key={`n${y}`} x={-30} y={y + 24} textAnchor="end">
              {GRID_N0 - y / 1000}
            </text>
          ))}
        </g>
        <rect x={0} y={0} width={MAP_W} height={MAP_H} fill="none" stroke="#1f2a24" strokeWidth={2} vectorEffect="non-scaling-stroke" />

        {/* cliffs / hachures around summits */}
        <g stroke="#4a3b30" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.7}>
          {peaks.flatMap((p) =>
            Array.from({ length: 14 }, (_, i) => {
              const a = (i / 14) * Math.PI * 2;
              const r1 = 130;
              const r2 = 200 + (i % 3) * 25;
              return <line key={`${p.name}${i}`} x1={p.x + Math.cos(a) * r1} y1={p.y + Math.sin(a) * r1} x2={p.x + Math.cos(a) * r2} y2={p.y + Math.sin(a) * r2} vectorEffect="non-scaling-stroke" />;
            }),
          )}
        </g>

        {/* trails */}
        {SEGMENTS.map((s) => {
          const d = trailD(s.id);
          const mid = TRAILS[s.id][Math.floor(TRAILS[s.id].length / 2)];
          return (
            <g key={s.id} data-testid={`dm-trail-${s.id}`}>
              <path d={d} fill="none" stroke="#fffdf5" strokeWidth={5} vectorEffect="non-scaling-stroke" opacity={0.8} />
              {s.status === "open" && <path d={d} fill="none" stroke="#c0392b" strokeWidth={2.4} vectorEffect="non-scaling-stroke" />}
              {s.status === "technical" && (
                <path d={d} fill="none" stroke="#1d1d1d" strokeWidth={2.4} strokeDasharray="7 5" vectorEffect="non-scaling-stroke" />
              )}
              {s.status === "closed" && (
                <>
                  <path d={d} fill="none" stroke="#7d7d7d" strokeWidth={2.2} strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
                  <g transform={`translate(${mid[0]} ${mid[1]})`}>
                    <path d={`M${-fs(10)} ${-fs(10)}L${fs(10)} ${fs(10)}M${fs(10)} ${-fs(10)}L${-fs(10)} ${fs(10)}`} stroke="#c81e3a" strokeWidth={3} vectorEffect="non-scaling-stroke" />
                  </g>
                </>
              )}
            </g>
          );
        })}

        {/* hazards */}
        <Hazard x={1560} y={1560} k={k} kind="rock" label={t.hzRock} />
        <Hazard x={1850} y={3330} k={k} kind="exposed" label={t.hzExposed} />
        <Hazard x={3150} y={3330} k={k} kind="scree" label={t.hzScree} />
        <Hazard x={2800} y={1800} k={k} kind="ridge" label={t.hzJoch} />

        {/* active route */}
        {routeLegs.map((s, i) =>
          s ? <path key={i} d={trailD(s.id)} fill="none" stroke="#e8641b" strokeOpacity={0.55} strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" /> : null,
        )}
        {measuredTrail && TRAILS[measuredTrail] && (
          <path d={trailD(measuredTrail)} fill="none" stroke="#1565c0" strokeWidth={6} strokeOpacity={0.8} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        )}

        {/* peaks */}
        {peaks.map((p) => (
          <g key={p.name} fontFamily="ui-serif, Georgia, serif" fontStyle="italic" fill="#3a2a1d" style={{ paintOrder: "stroke" }} stroke="#f4f0e2" strokeWidth={fs(3)}>
            <path d={`M${p.x} ${p.y - fs(7)}L${p.x + fs(6)} ${p.y + fs(5)}L${p.x - fs(6)} ${p.y + fs(5)}Z`} fill="#3a2a1d" stroke="none" />
            <text x={p.x + fs(9)} y={p.y + fs(4)} fontSize={fs(11)}>
              {p.name} {p.h}
            </text>
          </g>
        ))}

        {/* waypoints */}
        {Object.values(WAYPOINTS).map((w) => {
          const inRoute = route.includes(w.id);
          const mark = marks[w.id];
          const r = fs(13);
          return (
            <g key={w.id} data-testid={`dm-wp-${w.id}`} data-wpx={w.x} data-wpy={w.y}>
              {mark && <circle cx={w.x} cy={w.y} r={r * 1.9} fill="none" stroke="#7b2cbf" strokeWidth={2.5} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />}
              {w.hut && (
                <path
                  d={`M${w.x + r * 0.9} ${w.y - r * 0.3}l${r * 0.9} ${-r * 0.8}l${r * 0.9} ${r * 0.8}v${r}h${-r * 1.8}z`}
                  fill="#c0392b"
                  stroke="#fff"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <circle cx={w.x} cy={w.y} r={r} fill={inRoute ? "#e8641b" : "#fffdf5"} stroke="#1f2a24" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              <text x={w.x} y={w.y + fs(5.5)} textAnchor="middle" fontSize={fs(15)} fontWeight={800} fontFamily="ui-monospace, monospace" fill={inRoute ? "#fff" : "#1f2a24"}>
                {w.id}
              </text>
              <text
                x={w.x}
                y={w.y + r + fs(12)}
                textAnchor="middle"
                fontSize={fs(11)}
                fontWeight={700}
                fill="#1f2a24"
                style={{ paintOrder: "stroke" }}
                stroke="#fffdf5"
                strokeWidth={fs(3)}
                fontFamily="ui-monospace, monospace"
              >
                {w.h} m{mark ? ` · ${mark}` : ""}
              </text>
            </g>
          );
        })}

        {/* revealed hut status */}
        {hutStatus &&
          (Object.entries(HUT_STATUS) as [WaypointId, "open" | "closed"][]).map(([id, st]) => {
            const w = WAYPOINTS[id];
            return (
              // D/H: centred below the height label (keeps the trails into B clear); C: left of the point (rockfall sign below)
              <g
                key={`hs${id}`}
                transform={id === "C" ? `translate(${w.x - fs(62)} ${w.y - fs(7)})` : `translate(${w.x - fs(24)} ${w.y + fs(27)})`}
                data-testid={`dm-hut-status-${id}`}
              >
                <rect width={fs(48)} height={fs(14)} rx={fs(3)} fill={st === "open" ? "#2e6e5a" : "#c81e3a"} stroke="#fff" strokeWidth={1} vectorEffect="non-scaling-stroke" />
                <text x={fs(24)} y={fs(10.5)} textAnchor="middle" fontSize={fs(9.5)} fontWeight={800} fill="#fff" fontFamily="ui-monospace, monospace">
                  {st === "open" ? `✓ ${t.hutOpen}` : `✕ ${t.hutClosed}`}
                </text>
              </g>
            );
          })}

        {/* lightning on the ridges */}
        {lightning && (
          <g className="dm-bolts" pointerEvents="none">
            {[
              [2350, 1900, 1],
              [1750, 600, 1.4],
              [2580, 2450, 1.1],
              [1300, 1180, 1.2],
            ].map(([x, y, s], i) => (
              <path
                key={i}
                d={`M${x + 10 * s * fs(1)} ${y - 60 * s * fs(1)}l${-14 * s * fs(1)} ${30 * s * fs(1)}h${10 * s * fs(1)}l${-10 * s * fs(1)} ${30 * s * fs(1)}l${22 * s * fs(1)} ${-36 * s * fs(1)}h${-10 * s * fs(1)}l${8 * s * fs(1)} ${-24 * s * fs(1)}z`}
                fill="#ffd400"
                stroke="#1f2a24"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
                style={{ animation: `dm-flash 0.9s ${i * 0.23}s infinite` }}
              />
            ))}
          </g>
        )}

        {/* the group */}
        {group && (
          <g transform={`translate(${group[0]} ${group[1]})`} data-testid="dm-group" pointerEvents="none">
            <circle r={fs(17)} fill="#7b2cbf" opacity={0.25} />
            {[0, 1, 2, 3, 4].map((i) => {
              const a = (i / 5) * Math.PI * 2;
              return <circle key={i} cx={Math.cos(a) * fs(7)} cy={Math.sin(a) * fs(7)} r={fs(3.6)} fill={i < 2 ? "#ffd400" : "#7b2cbf"} stroke="#fff" strokeWidth={1} vectorEffect="non-scaling-stroke" />;
            })}
          </g>
        )}

        {/* ruler */}
        {ruler.length > 0 && (
          <g>
            <polyline points={ruler.map((p) => p.join(",")).join(" ")} fill="none" stroke="#1565c0" strokeWidth={2} strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />
            {ruler.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={fs(4)} fill="#1565c0" />
            ))}
          </g>
        )}

        {/* scale bar */}
        <g transform={`translate(120 ${MAP_H - 140})`} fontFamily="ui-monospace, monospace" fontSize={55} fill="#1f2a24">
          <rect x={-40} y={-90} width={1600} height={150} fill="#fffdf5" opacity={0.85} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={i * 250} y={0} width={250} height={26} fill={i % 2 ? "#fffdf5" : "#1f2a24"} stroke="#1f2a24" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          ))}
          {[0, 500, 1000].map((m) => (
            <text key={m} x={m} y={-14} textAnchor="middle">
              {m === 1000 ? "1 km" : m}
            </text>
          ))}
          <text x={1300} y={22} fontSize={44}>
            1:25 000
          </text>
        </g>

        {/* north arrow / compass rose */}
        <g transform={`translate(${MAP_W - 280} 300)`}>
          <circle r={190} fill="#fffdf5" opacity={0.85} stroke="#1f2a24" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <circle r={150} fill="none" stroke="#1f2a24" strokeWidth={0.8} strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
          <path d="M0 -170L32 0L0 -24L-32 0Z" fill="#c81e3a" />
          <path d="M0 170L32 0L0 24L-32 0Z" fill="#1f2a24" />
          <path d="M-170 0L0 22L170 0L0 -22Z" fill="#1f2a24" opacity={0.35} />
          <text y={-200} textAnchor="middle" fontSize={70} fontWeight={800} fill="#c81e3a" fontFamily="ui-monospace, monospace">
            N
          </text>
          <text y={260} textAnchor="middle" fontSize={38} fill="#1f2a24" fontFamily="ui-monospace, monospace">
            {t.declination}
          </text>
        </g>

        {/* title cartouche */}
        <g transform="translate(60 80)" fontFamily="ui-serif, Georgia, serif">
          <rect x={0} y={0} width={1040} height={190} fill="#fffdf5" opacity={0.9} stroke="#1f2a24" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <text x={30} y={80} fontSize={64} fontWeight={700} fill="#1f2a24">
            {t.mapTitle}
          </text>
          <text x={30} y={150} fontSize={40} fill="#5b4a3a" fontFamily="ui-monospace, monospace">
            {t.mapSub}
          </text>
        </g>

      </svg>

      {/* zoom controls */}
      <div className="absolute right-2 top-2 flex flex-row gap-1">
        {[
          ["+", 1 / 1.4, "dm-zoom-in"],
          ["−", 1.4, "dm-zoom-out"],
        ].map(([l, f, id]) => (
          <button
            key={id as string}
            data-testid={id as string}
            className="w-11 h-11 rounded bg-[#1f2a24]/85 text-white text-xl font-bold shadow"
            onClick={() => zoomAt(view.x + view.w / 2, view.y + vh / 2, f as number)}
          >
            {l}
          </button>
        ))}
        <button
          className="w-11 h-11 rounded bg-[#1f2a24]/85 text-white text-xs font-bold shadow"
          onClick={fit}
          data-testid="dm-zoom-fit"
          title={t.fitTitle}
        >
          ⤢
        </button>
      </div>
      {clock && (
        <div className="absolute right-2 top-14 md:top-2 md:right-auto md:left-1/2 md:-translate-x-1/2 rounded-lg bg-[#1f2a24]/90 text-[#ffd400] font-mono font-black text-lg px-2.5 py-1 shadow" data-testid="dm-clock">
          🕑 {clock}
        </div>
      )}
      {lightning && <div className="absolute inset-0 pointer-events-none bg-[#1f2a44]/15" />}
      {storm && (
        <div className="absolute left-2 top-14 md:left-1/2 md:-translate-x-1/2 md:top-14 pointer-events-none flex items-center gap-2 rounded-lg bg-[#c81e3a]/95 text-white px-2.5 py-1 shadow font-mono" data-testid="dm-storm-badge">
          <span className="text-lg">⚡</span>
          <span className="leading-tight">
            <b className="block text-sm">{t.stormBadge(stormTime)}</b>
            <span className="block text-[10px]">{t.stormBadgeSub}</span>
          </span>
        </div>
      )}
      {ruler.length > 1 && (
        <div className="absolute left-2 top-14 rounded bg-[#1565c0] text-white text-xs font-mono px-2 py-1 shadow" data-testid="dm-ruler-readout">
          {t.airline((rulerLen / 1000).toFixed(2).replace(".", t.decimal))}
        </div>
      )}
    </div>
  );
}

function Hazard({ x, y, k, kind, label }: { x: number; y: number; k: number; kind: "rock" | "exposed" | "scree" | "ridge"; label: string }) {
  const s = 12 * k;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 ${-s * 1.2}L${s * 1.2} ${s}L${-s * 1.2} ${s}Z`} fill="#ffd400" stroke="#1f2a24" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <text y={s * 0.75} textAnchor="middle" fontSize={s * 1.4} fontWeight={900} fill="#1f2a24">
        {kind === "rock" ? "↓" : kind === "exposed" ? "!" : kind === "ridge" ? "⚡" : "∴"}
      </text>
      <text
        x={s * 1.6}
        y={s * 0.4}
        fontSize={s * 0.85}
        fontWeight={700}
        fill="#8b1a1a"
        fontFamily="ui-monospace, monospace"
        style={{ paintOrder: "stroke" }}
        stroke="#fffdf5"
        strokeWidth={s * 0.25}
      >
        {label}
      </text>
    </g>
  );
}
