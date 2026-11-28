"use client";
import { LANDMARK_LABEL, MAP_EDGES, MAP_NODES, NODE_BY_ID, ROUTE_END, type Landmark } from "./data";
import { canExtend, checkRoute } from "./logic";

const X = [50, 150, 250, 350];
const Y = [40, 130, 220, 310];

const LM_STYLE: Record<Landmark, { bg: string; fg: string }> = {
  market: { bg: "#ff8a3d", fg: "#1a0b00" },
  temple: { bg: "#c8102e", fg: "#ffd23f" },
  studio: { bg: "#b06cff", fg: "#fff" },
  tea: { bg: "#7a4a22", fg: "#ffe2a8" },
  seven: { bg: "#0a7c3e", fg: "#fff" },
};

const CELL_DECOR: Record<string, { fill: string; label?: string }> = {
  "00": { fill: "#1d3a26", label: "公園" },
  "11": { fill: "#123a6b", label: "星光站" },
  "02": { fill: "#2a2a35", label: "銀行" },
  "20": { fill: "#2a2a35", label: "學校" },
  "22": { fill: "#3a2530" },
};

export function MapPanel({ route, setRoute }: { route: string[]; setRoute: (r: string[]) => void }) {
  const last = route[route.length - 1];
  const done = last === ROUTE_END;
  const verdict = done ? checkRoute(route) : null;

  const tap = (id: string) => {
    if (route.length && id === last) {
      setRoute(route.slice(0, -1));
      return;
    }
    if (NODE_BY_ID[id].exit && (route.length === 0 || !canExtend(route, id))) {
      setRoute([id]);
      return;
    }
    if (canExtend(route, id)) setRoute([...route, id]);
  };

  const pts = route.map((id) => `${NODE_BY_ID[id].x},${NODE_BY_ID[id].y}`).join(" ");

  return (
    <div className="flex flex-col gap-2 h-full">
      <div className="flex items-center gap-2 text-[11px] font-mono text-white/60">
        <span className="text-[#ff4d6d]">●</span>
        <span className="flex-1 truncate" data-testid="map-status">
          {route.length === 0
            ? "SCOUT: tap a metro exit to start the walk"
            : done
              ? verdict
                ? "✖ The director disagrees — see below"
                : `ROUTE LOCKED ✓ · ${route.length} waypoints`
              : `Walking… ${route.length} waypoints — tap the next street point`}
        </span>
        <button
          className="px-3 h-9 rounded border border-white/15 hover:bg-white/10 disabled:opacity-30"
          disabled={!route.length}
          onClick={() => setRoute(route.slice(0, -1))}
          data-testid="map-undo"
        >
          ↶ Undo
        </button>
        <button
          className="px-3 h-9 rounded border border-white/15 hover:bg-white/10 disabled:opacity-30"
          disabled={!route.length}
          onClick={() => setRoute([])}
          data-testid="map-clear"
        >
          Clear
        </button>
      </div>
      <div className="relative rounded-md border border-white/10 bg-[#101318] overflow-hidden">
        <svg viewBox="0 0 410 355" className="w-full h-auto select-none touch-manipulation" data-testid="map-svg">
          {/* blocks */}
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const d = CELL_DECOR[`${r}${c}`] ?? { fill: "#22252d" };
              return (
                <g key={`${r}${c}`}>
                  <rect x={X[c] + 9} y={Y[r] + 9} width={82} height={72} rx="4" fill={d.fill} />
                  {d.label && (
                    <text x={X[c] + 50} y={Y[r] + 50} textAnchor="middle" fontSize="13" fill="#ffffff99" fontWeight="700">
                      {d.label}
                    </text>
                  )}
                  {r === 1 && c === 1 && (
                    <g>
                      <circle cx={X[c] + 50} cy={Y[r] + 24} r="9" fill="#fff" />
                      <text x={X[c] + 50} y={Y[r] + 28} textAnchor="middle" fontSize="11" fontWeight="900" fill="#123a6b">
                        M
                      </text>
                    </g>
                  )}
                </g>
              );
            }),
          )}
          {/* market stalls decoration */}
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={240 + (i % 2) * 20} cy={232 + i * 15} r="2.5" fill="#ff3d3d" opacity="0.8" />
          ))}
          {/* streets */}
          {MAP_EDGES.map(([a, b]) => {
            const A = NODE_BY_ID[a],
              B = NODE_BY_ID[b];
            return <line key={`${a}-${b}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="#3b404c" strokeWidth="10" strokeLinecap="round" />;
          })}
          {/* street names */}
          <text x="100" y="27" fontSize="8" fill="#ffffff55" textAnchor="middle">民生路</text>
          <text x="300" y="300" fontSize="8" fill="#ffffff55" textAnchor="middle">廟口街</text>
          <text x="20" y="180" fontSize="8" fill="#ffffff55" transform="rotate(-90 20 180)" textAnchor="middle">中山路</text>
          {/* route */}
          {route.length > 1 && (
            <polyline points={pts} fill="none" stroke="#ff4d6d" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="10 6">
              <animate attributeName="stroke-dashoffset" from="32" to="0" dur="0.8s" repeatCount="indefinite" />
            </polyline>
          )}
          {/* nodes */}
          {MAP_NODES.map((n) => {
            const inRoute = route.includes(n.id);
            const next = !done && route.length > 0 && canExtend(route, n.id);
            const isLast = n.id === last;
            const common = {
              onClick: () => tap(n.id),
              "data-testid": `map-node-${n.id}`,
              style: { cursor: "pointer" },
            };
            if (n.exit) {
              const fx = n.facing!.x,
                fy = n.facing!.y;
              return (
                <g key={n.id} {...common}>
                  <circle cx={n.x} cy={n.y} r="21" fill="transparent" />
                  <line x1={n.x} y1={n.y} x2={n.x + fx * 20} y2={n.y + fy * 20} stroke="#3fbf7f" strokeWidth="2" markerEnd="" />
                  <polygon
                    points={`${n.x + fx * 24},${n.y + fy * 24} ${n.x + fx * 17 - fy * 4},${n.y + fy * 17 + fx * 4} ${n.x + fx * 17 + fy * 4},${n.y + fy * 17 - fx * 4}`}
                    fill="#3fbf7f"
                  />
                  <rect x={n.x - 9} y={n.y - 9} width="18" height="18" rx="3" fill={inRoute ? "#ff4d6d" : "#3fbf7f"} stroke={isLast ? "#fff" : "#0b2"} strokeWidth={isLast ? 2 : 1} />
                  <text x={n.x} y={n.y + 4.5} textAnchor="middle" fontSize="12" fontWeight="900" fill="#08130c">
                    {n.exit}
                  </text>
                </g>
              );
            }
            if (n.landmark) {
              const st = LM_STYLE[n.landmark];
              const label = LANDMARK_LABEL[n.landmark];
              const w = Math.max(30, /^[\x00-\x7f]+$/.test(label) ? label.length * 7 + 10 : label.length * 12 + 8);
              return (
                <g key={n.id} {...common}>
                  <rect x={n.x - w / 2 - 4} y={n.y - 18} width={w + 8} height="36" fill="transparent" />
                  {next && <circle cx={n.x} cy={n.y} r="16" fill="#ff4d6d33" className="animate-pulse" />}
                  <rect x={n.x - w / 2} y={n.y - 10} width={w} height="20" rx="5" fill={st.bg} stroke={inRoute ? "#ff4d6d" : isLast ? "#fff" : "#00000066"} strokeWidth={inRoute ? 3 : 1} />
                  <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize={label.length > 6 ? 9 : 11} fontWeight="900" fill={st.fg}>
                    {label}
                  </text>
                </g>
              );
            }
            return (
              <g key={n.id} {...common}>
                <circle cx={n.x} cy={n.y} r="21" fill="transparent" />
                {next && <circle cx={n.x} cy={n.y} r="11" fill="#ff4d6d33" className="animate-pulse" />}
                <circle cx={n.x} cy={n.y} r={inRoute ? 6 : 4} fill={inRoute ? "#ff4d6d" : "#6a7080"} stroke={isLast ? "#fff" : "none"} strokeWidth="2" />
              </g>
            );
          })}
          {/* compass */}
          <g transform="translate(392 20)">
            <polygon points="0,-10 4,2 -4,2" fill="#ff4d6d" />
            <text x="0" y="13" textAnchor="middle" fontSize="8" fill="#fff">北</text>
          </g>
        </svg>
      </div>
      {done && (
        <div
          className={`rounded px-3 py-2 text-sm ${verdict ? "bg-red-500/15 border border-red-500/40 text-red-200" : "bg-emerald-500/15 border border-emerald-500/40 text-emerald-200"}`}
          data-testid="map-verdict"
        >
          {verdict ? (
            <>
              <b>🎬 Test walk failed:</b> {verdict} <span className="text-white/50">Tap ↶ Undo or Clear and re-read 路線.</span>
            </>
          ) : (
            <>
              <b>🎬 Test walk OK.</b> The crew reached the 攝影棚 without a single bubble tea. On to the edit ✂
            </>
          )}
        </div>
      )}
      <p className="text-[11px] text-white/40 font-mono">
        Arrows show which way you face when walking out of each exit. Tap the last point again to step back.
      </p>
    </div>
  );
}
