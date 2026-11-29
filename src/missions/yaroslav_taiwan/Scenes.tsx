"use client";
/**
 * Animated placeholder "footage". Every scene is a pure function of source time `t`
 * (seconds), so scrubbing, trimming and playback all render deterministic frames.
 */
import type { ClipId } from "./data";

const W = 320;
const H = 180;

function tc(t: number) {
  const s = Math.floor(t);
  const f = Math.floor((t - s) * 24);
  return `00:00:${String(s).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
}

function Hud({ t, label }: { t: number; label: string }) {
  return (
    <g fontFamily="monospace" fontSize="8" fill="#fff">
      <rect x="4" y="4" width="64" height="11" fill="#000" opacity="0.55" />
      <text x="7" y="12">{tc(t)}</text>
      <circle cx={W - 30} cy="9" r="3" fill="#f33" opacity={Math.floor(t * 2) % 2 ? 1 : 0.25} />
      <text x={W - 24} y="12">REC</text>
      <text x="6" y={H - 6} opacity="0.6">{label}</text>
      {/* no real footage ships: the drawn frames are the recovered storyboard, on purpose */}
      <rect x={W - 112} y={H - 15} width="108" height="11" fill="#000" opacity="0.55" />
      <text x={W - 7} y={H - 7} textAnchor="end" fontSize="7" opacity="0.85">
        ▦ RECOVERED STORYBOARD
      </text>
    </g>
  );
}

function MetroExit({ t, num, signColor }: { t: number; num: number; signColor: string }) {
  const push = 1 + t * 0.03;
  return (
    <g transform={`translate(${W / 2} ${H / 2}) scale(${push}) translate(${-W / 2} ${-H / 2})`}>
      <rect width={W} height={H} fill="#1d2430" />
      {/* tiled wall */}
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={i * 28} y1="0" x2={i * 28} y2={H} stroke="#2b3445" strokeWidth="1" />
      ))}
      {/* escalator */}
      <polygon points="110,180 210,180 185,70 135,70" fill="#3a4152" />
      {Array.from({ length: 9 }).map((_, i) => {
        const y = 180 - (((i * 14 + t * 22) % 112) + 0);
        const k = (180 - y) / 110;
        return <line key={i} x1={110 + 25 * k} y1={y} x2={210 - 25 * k} y2={y} stroke="#5d6679" strokeWidth="2" />;
      })}
      {/* daylight at the top */}
      <rect x="135" y="40" width="50" height="30" fill="#fff6d0" opacity={0.7 + 0.2 * Math.sin(t * 2)} />
      {/* traveller silhouette going up */}
      <g transform={`translate(${160} ${150 - t * 14}) scale(${1 - t * 0.08})`}>
        <circle cx="0" cy="-26" r="6" fill="#111" />
        <rect x="-7" y="-20" width="14" height="22" rx="4" fill="#111" />
        <rect x="-11" y="-18" width="6" height="14" rx="2" fill="#ff4d6d" />
      </g>
      {/* big exit sign */}
      <g transform={`translate(10 ${20 + Math.sin(t * 1.3) * 1.5})`}>
        <rect width="118" height="66" rx="5" fill={signColor} stroke="#111" strokeWidth="2.5" />
        <text x="30" y="52" textAnchor="middle" fontSize="50" fontWeight="900" fill="#111">
          {num}
        </text>
        <text x="86" y="40" textAnchor="middle" fontSize="20" fontWeight="900" fill="#111">
          號出口
        </text>
      </g>
      <g transform="translate(232 28)">
        <rect width="70" height="26" rx="3" fill="#0b5" />
        <text x="35" y="18" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">
          出口 →
        </text>
      </g>
    </g>
  );
}

function Market({ t }: { t: number }) {
  const thumb = t < 3; // the camera operator's thumb is over the lens for the first 3s
  return (
    <g>
      <rect width={W} height={H} fill="#120a24" />
      <rect y="120" width={W} height="60" fill="#241830" />
      {[
        { x: 10, label: "臭豆腐", c: "#ff3d7f" },
        { x: 112, label: "夜市", c: "#ffd23f" },
        { x: 214, label: "雞排", c: "#3dd6ff" },
      ].map((s, i) => {
        const flick = Math.sin(t * 9 + i * 2) > -0.7 ? 1 : 0.35;
        return (
          <g key={i}>
            <rect x={s.x} y="50" width="96" height="76" fill="#2c1f3d" />
            <rect x={s.x + 6} y="30" width="84" height="26" rx="4" fill="none" stroke={s.c} strokeWidth="3" opacity={flick} />
            <text x={s.x + 48} y="51" textAnchor="middle" fontSize={i === 1 ? 24 : 17} fontWeight="900" fill={s.c} opacity={flick}>
              {s.label}
            </text>
            {/* steam */}
            {[0, 1, 2].map((k) => {
              const p = (t * 0.6 + k / 3 + i * 0.2) % 1;
              return <circle key={k} cx={s.x + 30 + k * 18 + Math.sin(p * 6) * 4} cy={115 - p * 50} r={4 + p * 6} fill="#fff" opacity={0.25 * (1 - p)} />;
            })}
          </g>
        );
      })}
      {/* lanterns */}
      {Array.from({ length: 7 }).map((_, i) => {
        const sw = Math.sin(t * 2 + i) * 4;
        return (
          <g key={i} transform={`translate(${20 + i * 46 + sw} 14)`}>
            <line x1="0" y1="-14" x2={-sw} y2="0" stroke="#666" />
            <ellipse cx="0" cy="6" rx="7" ry="9" fill="#e8322f" />
            <rect x="-3" y="14" width="6" height="3" fill="#ffd23f" />
          </g>
        );
      })}
      {/* crowd */}
      {Array.from({ length: 9 }).map((_, i) => {
        const x = ((i * 41 + t * (14 + (i % 3) * 6)) % (W + 40)) - 20;
        return (
          <g key={i} transform={`translate(${x} ${150 + (i % 2) * 8})`}>
            <circle cx="0" cy="-14" r="5" fill="#0a0612" />
            <rect x="-6" y="-9" width="12" height="20" rx="4" fill="#0a0612" />
          </g>
        );
      })}
      {thumb && (
        <g>
          <ellipse cx={70 + Math.sin(t * 3) * 10} cy={140} rx={150} ry={110} fill="#e9a58c" opacity="0.97" />
          <ellipse cx={90} cy={120} rx={60} ry={30} fill="#f3c0ab" opacity="0.6" />
          <text x="200" y="40" fontSize="10" fill="#fff" fontFamily="monospace">
            [LENS OBSTRUCTED]
          </text>
        </g>
      )}
    </g>
  );
}

function Temple({ t }: { t: number }) {
  const pan = Math.min(1, t / 4) * -40;
  return (
    <g>
      <rect width={W} height={H} fill="#1a2b4a" />
      <circle cx="270" cy="34" r="16" fill="#ffe9a8" opacity="0.8" />
      <g transform={`translate(${pan} 0)`}>
        {/* roof */}
        <path d="M60,78 Q80,60 70,50 L250,50 Q240,60 260,78 Z" fill="#c8102e" />
        <path d="M50,52 Q60,40 75,44 L245,44 Q260,40 270,52" fill="none" stroke="#1f8a5b" strokeWidth="6" />
        <path d="M120,44 Q160,20 200,44" fill="#c8102e" stroke="#ffd23f" strokeWidth="2" />
        <circle cx="160" cy="30" r="4" fill="#ffd23f" />
        {/* hall */}
        <rect x="80" y="78" width="160" height="80" fill="#8c1222" />
        <rect x="140" y="100" width="40" height="58" fill="#3a0a10" />
        {[90, 120, 190, 220].map((x) => (
          <rect key={x} x={x} y="78" width="8" height="80" fill="#d4342a" />
        ))}
        {/* name plaque */}
        <rect x="112" y="78" width="96" height="28" fill="#111" stroke="#ffd23f" strokeWidth="2" />
        <text x="160" y="99" textAnchor="middle" fontSize="21" fontWeight="900" fill="#ffd23f">
          星光廟
        </text>
        {/* incense burner + smoke */}
        <rect x="150" y="150" width="20" height="14" fill="#6b5a2a" />
        {Array.from({ length: 6 }).map((_, i) => {
          const p = (t * 0.5 + i / 6) % 1;
          return <circle key={i} cx={160 + Math.sin(p * 9 + i) * 8} cy={148 - p * 90} r={3 + p * 8} fill="#ddd" opacity={0.35 * (1 - p)} />;
        })}
        {/* lanterns */}
        {[100, 220].map((x, i) => (
          <ellipse key={x} cx={x} cy={88 + Math.sin(t * 2 + i) * 2} rx="8" ry="10" fill="#ff5a36" />
        ))}
      </g>
      <rect y="158" width={W} height="22" fill="#2a2a2a" />
    </g>
  );
}

function Tea({ t }: { t: number }) {
  return (
    <g>
      <rect width={W} height={H} fill="#f6e3c4" />
      <rect y="0" width={W} height="40" fill="#5b3a1e" />
      <text x={W / 2} y="29" textAnchor="middle" fontSize="22" fontWeight="900" fill="#ffe2a8">
        珍珠奶茶
      </text>
      <rect x="0" y="120" width={W} height="60" fill="#8b5e34" />
      {[60, 140, 220].map((x, i) => {
        const bob = Math.sin(t * 3 + i) * 3;
        return (
          <g key={x} transform={`translate(${x} ${60 + bob})`}>
            <path d="M0,0 L40,0 L34,62 L6,62 Z" fill="#e8c9a0" stroke="#5b3a1e" strokeWidth="2" />
            <rect x="-2" y="-6" width="44" height="6" rx="2" fill="#fff" stroke="#5b3a1e" />
            <rect x="26" y="-30" width="5" height="30" fill="#ff4d6d" transform={`rotate(10 28 -15)`} />
            {Array.from({ length: 8 }).map((_, k) => {
              const bx = 10 + (k % 4) * 7;
              const by = 50 + Math.floor(k / 4) * 6 - Math.abs(Math.sin(t * 4 + k)) * 4;
              return <circle key={k} cx={bx} cy={by} r="3" fill="#2a1608" />;
            })}
          </g>
        );
      })}
      {/* the director's hand reaching in, unstoppable */}
      <g transform={`translate(${W + 20 - Math.min(1, t / 4) * 140} 70)`}>
        <rect x="0" y="10" width="160" height="26" rx="12" fill="#f0b896" />
        <rect x="-14" y="4" width="26" height="12" rx="6" fill="#f0b896" />
        <rect x="-14" y="18" width="26" height="12" rx="6" fill="#f0b896" />
        <rect x="-10" y="32" width="22" height="10" rx="5" fill="#f0b896" />
        <rect x="60" y="8" width="100" height="30" fill="#222" />
      </g>
    </g>
  );
}

function Studio({ t }: { t: number }) {
  const on = (k: number) => (t > 0.4 + k * 0.5 ? 1 : 0.1);
  return (
    <g>
      <rect width={W} height={H} fill="#0c0c10" />
      {/* cyclorama */}
      <path d="M40,40 L280,40 L280,140 Q280,160 300,170 L20,170 Q40,160 40,140 Z" fill="#e9e6f2" opacity={0.15 + 0.6 * on(1)} />
      {/* softboxes */}
      {[
        { x: 20, k: 0 },
        { x: 250, k: 1 },
      ].map((s) => (
        <g key={s.x}>
          <line x1={s.x + 25} y1="70" x2={s.x + 25} y2="170" stroke="#555" strokeWidth="3" />
          <rect x={s.x} y="30" width="50" height="40" fill="#fff" opacity={on(s.k)} />
          <polygon points={`${s.x + 25},70 ${s.x - 30},180 ${s.x + 80},180`} fill="#fff" opacity={0.08 * on(s.k)} />
        </g>
      ))}
      {/* sign */}
      <rect x="95" y="6" width="130" height="34" rx="3" fill="#ff1e3c" opacity={0.5 + 0.5 * on(2)} />
      <text x="160" y="31" textAnchor="middle" fontSize="24" fontWeight="900" fill="#fff">
        攝影棚
      </text>
      {/* clapperboard */}
      <g transform="translate(130 100)">
        <rect width="60" height="40" fill="#111" stroke="#fff" />
        <g transform={`rotate(${t < 1.2 ? -25 + t * 20 : 0} 0 0)`}>
          <rect y="-10" width="60" height="10" fill="#fff" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={6 + i * 18} y="-10" width="9" height="10" fill="#111" />
          ))}
        </g>
        <text x="30" y="18" textAnchor="middle" fontSize="8" fill="#fff" fontFamily="monospace">
          第1場 第1鏡
        </text>
        <text x="30" y="31" textAnchor="middle" fontSize="8" fill="#fff" fontFamily="monospace">
          導演: ???
        </text>
      </g>
      {/* boom mic dropping into frame after ~4s — the reason to trim */}
      {t > 3.8 && (
        <g transform={`translate(180 ${-60 + Math.min(1, (t - 3.8) / 0.6) * 90})`}>
          <rect x="0" y="0" width="8" height="40" fill="#444" />
          <ellipse cx="4" cy="46" rx="14" ry="9" fill="#777" />
        </g>
      )}
    </g>
  );
}

export function SceneSvg({ clip, t, className = "" }: { clip: ClipId; t: number; className?: string }) {
  let body;
  switch (clip) {
    case "exit2":
      body = <MetroExit t={t} num={2} signColor="#ffd23f" />;
      break;
    case "exit1":
      body = <MetroExit t={t} num={1} signColor="#ffd23f" />;
      break;
    case "market":
      body = <Market t={t} />;
      break;
    case "temple":
      body = <Temple t={t} />;
      break;
    case "tea":
      body = <Tea t={t} />;
      break;
    case "studio":
      body = <Studio t={t} />;
      break;
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} preserveAspectRatio="xMidYMid slice" style={{ display: "block" }}>
      {body}
      <Hud t={t} label={clip === "market" || clip === "temple" ? "CAM B" : "CAM A"} />
    </svg>
  );
}

/** The secret final reel: slow-motion runway walk + fake awards. `p` = 0..1 progress. */
export function RunwaySvg({ p, className = "" }: { p: number; className?: string }) {
  const walk = Math.min(1, p / 0.7);
  const scale = 0.35 + walk * 0.75;
  const showTitle = p > 0.45;
  const showLaurels = p > 0.65;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} preserveAspectRatio="xMidYMid slice" style={{ display: "block" }}>
      <defs>
        <radialGradient id="ytw-spot" cx="50%" cy="20%" r="70%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="#050308" />
      <polygon points="140,60 180,60 320,180 0,180" fill="#1a1420" />
      <polygon points="150,60 170,60 230,180 90,180" fill="#2c2233" />
      <ellipse cx="160" cy="70" rx="160" ry="120" fill="url(#ytw-spot)" />
      {/* camera flashes */}
      {Array.from({ length: 10 }).map((_, i) => {
        const on = Math.sin(p * 60 + i * 7) > 0.85;
        return on ? <circle key={i} cx={i % 2 ? 20 + i * 8 : 300 - i * 8} cy={120 + (i % 3) * 18} r="6" fill="#fff" /> : null;
      })}
      {/* model silhouette with a dramatic coat */}
      <g transform={`translate(160 ${70 + walk * 70}) scale(${scale})`}>
        <circle cx="0" cy="-58" r="10" fill="#0a0a0a" />
        <rect x="-8" y="-64" width="16" height="4" fill="#222" />
        <path d={`M-14,-46 L14,-46 L${24 + Math.sin(p * 20) * 4},20 L${-24 - Math.sin(p * 20) * 4},20 Z`} fill="#111" stroke="#ff4d6d" strokeWidth="1.5" />
        <rect x="-8" y="20" width="6" height="26" fill="#0a0a0a" transform={`rotate(${Math.sin(p * 14) * 8} -5 20)`} />
        <rect x="2" y="20" width="6" height="26" fill="#0a0a0a" transform={`rotate(${-Math.sin(p * 14) * 8} 5 20)`} />
        <rect x="-10" y="-54" width="20" height="4" fill="#000" />
      </g>
      {showTitle && (
        <g opacity={Math.min(1, (p - 0.45) / 0.1)}>
          <text x="160" y="34" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fff" letterSpacing="2">
            主演: YAROSLAV
          </text>
          <text x="160" y="48" textAnchor="middle" fontSize="8" fill="#ff4d6d" fontFamily="monospace" letterSpacing="3">
            A FILM BY NOBODY ELSE · SLOW MOTION 1000%
          </text>
        </g>
      )}
      {showLaurels &&
        [
          { x: 52, a: "OFFICIAL SELECTION", b: "夜市國際電影節" },
          { x: 268, a: "BEST WALK", b: "7-ELEVEN FILM AWARDS" },
        ].map((l, i) => (
          <g key={i} transform={`translate(${l.x} 110)`} opacity={Math.min(1, (p - 0.65) / 0.1)}>
            {Array.from({ length: 6 }).map((_, k) => (
              <g key={k}>
                <ellipse cx={-30 + k * 2} cy={-18 + k * 7} rx="6" ry="3" fill="#d4af37" transform={`rotate(-50 ${-30 + k * 2} ${-18 + k * 7})`} />
                <ellipse cx={30 - k * 2} cy={-18 + k * 7} rx="6" ry="3" fill="#d4af37" transform={`rotate(50 ${30 - k * 2} ${-18 + k * 7})`} />
              </g>
            ))}
            <text x="0" y="0" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#d4af37">
              {l.a}
            </text>
            <text x="0" y="10" textAnchor="middle" fontSize="6" fill="#d4af37">
              {l.b}
            </text>
          </g>
        ))}
    </svg>
  );
}
