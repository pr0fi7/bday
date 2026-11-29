"use client";
import { motion } from "framer-motion";
import { ROOMS, SPOTS, VIEW, pawTrail, type Spot } from "../apartment";
import { DOG_KIND, DOG_NAME } from "../content";
import { HAND, INK, SERIF } from "./theme";

export interface ApartmentProps {
  searched: string[];
  openedEnvelopes: string[];
  targetRoom: string | null;
  fromPoint: { x: number; y: number };
  dogAt: { x: number; y: number };
  /** the spot Benjamin is sniffing at (pulses) */
  glowSpot: string | null;
  /** black-box hunt: the spot whose object is in hand */
  carrying: string | null;
  onSearch: (s: Spot) => void;
  onDog: () => void;
  isTest: boolean;
}

function Paw({ x, y, angle, i, isTest }: { x: number; y: number; angle: number; i: number; isTest: boolean }) {
  return (
    <motion.g
      initial={isTest ? false : { opacity: 0, scale: 0.4 }}
      animate={{ opacity: 0.6, scale: 1 }}
      transition={{ delay: i * 0.07 }}
      style={{ pointerEvents: "none" }}
    >
      <g transform={`translate(${x} ${y}) rotate(${angle})`} fill="#8a5a3b">
        <ellipse cx="0" cy="1.4" rx="2.1" ry="1.8" />
        <circle cx="-2.2" cy="-1.4" r="0.85" />
        <circle cx="-0.75" cy="-2.5" r="0.85" />
        <circle cx="0.75" cy="-2.5" r="0.85" />
        <circle cx="2.2" cy="-1.4" r="0.85" />
      </g>
    </motion.g>
  );
}

export function Apartment(p: ApartmentProps) {
  const trail = p.targetRoom ? pawTrail(p.fromPoint, p.dogAt) : [];
  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="w-full h-auto select-none" style={{ aspectRatio: `${VIEW.w}/${VIEW.h}` }} data-testid="floor-plan">
      <defs>
        <pattern id="liya-tiles" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="none" stroke="rgba(0,0,0,.05)" strokeWidth="0.6" />
        </pattern>
        <pattern id="liya-boards" width="8" height="40" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="40" stroke="rgba(110,70,30,.08)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={VIEW.w} height={VIEW.h} fill="#d9c7a7" rx="6" />
      {ROOMS.map((r) => (
        <g key={r.id}>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
          <rect
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            fill={r.id === "kitchen" || r.id === "balcony" ? "url(#liya-tiles)" : "url(#liya-boards)"}
          />
          <text x={r.x + 5} y={r.y + r.h - 5} fontSize="8" fill={INK} opacity="0.55" fontFamily={SERIF} fontStyle="italic">
            {r.name}
          </text>
        </g>
      ))}
      {/* walls */}
      <rect x="6" y="6" width="388" height="288" fill="none" stroke={INK} strokeWidth="3.5" rx="2" />
      <g stroke={INK} strokeWidth="2.5" strokeLinecap="round">
        <line x1="140" y1="6" x2="140" y2="60" />
        <line x1="140" y1="88" x2="140" y2="146" />
        <line x1="6" y1="146" x2="40" y2="146" />
        <line x1="70" y1="146" x2="210" y2="146" />
        <line x1="240" y1="146" x2="394" y2="146" />
        <line x1="180" y1="146" x2="180" y2="190" />
        <line x1="180" y1="240" x2="180" y2="294" />
      </g>
      {/* balcony glass door (dashed) */}
      <line x1="300" y1="6" x2="300" y2="146" stroke={INK} strokeWidth="2" strokeDasharray="5 4" />
      {/* entrance */}
      <rect x="72" y="290" width="36" height="8" fill="#d9c7a7" />
      <text x="90" y="299" fontSize="6.5" textAnchor="middle" fill={INK} fontFamily={SERIF}>
        ▲ door
      </text>

      {trail.map((t, i) => (
        <Paw key={`${p.targetRoom}-${i}`} {...t} i={i} isTest={p.isTest} />
      ))}

      {SPOTS.map((s) => {
        const done = p.searched.includes(s.id);
        const envOpen = s.envelope && p.openedEnvelopes.includes(s.envelope);
        const glow = p.glowSpot === s.id;
        const held = p.carrying === s.id;
        return (
          <g
            key={s.id}
            role="button"
            tabIndex={0}
            aria-label={s.label}
            data-testid={`spot-${s.id}`}
            className="cursor-pointer outline-none"
            onClick={() => p.onSearch(s)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && p.onSearch(s)}
          >
            <title>{s.label}</title>
            <rect
              x={s.x}
              y={s.y}
              width={s.w}
              height={s.h}
              rx="4"
              fill={held ? "rgba(224,184,90,.55)" : done ? "rgba(90,60,30,.12)" : "rgba(255,252,240,.85)"}
              stroke={glow ? "#c8553d" : INK}
              strokeOpacity={glow ? 1 : 0.5}
              strokeWidth={glow ? 2.5 : 1}
              strokeDasharray={done ? "0" : "3 2"}
              className={glow ? "animate-pulse" : "hover:fill-white"}
            />
            <text x={s.x + s.w / 2} y={s.y + s.h / 2 + (s.h > 30 ? 0 : 4.5)} fontSize="13" textAnchor="middle" style={{ pointerEvents: "none" }}>
              {s.icon}
            </text>
            {s.h > 30 && (
              <text
                x={s.x + s.w / 2}
                y={s.y + s.h / 2 + 12}
                fontSize="6.5"
                textAnchor="middle"
                fill={INK}
                fontFamily={SERIF}
                className="hidden sm:block"
                style={{ pointerEvents: "none" }}
              >
                {s.label}
              </text>
            )}
            {done && (
              <text x={s.x + s.w - 6} y={s.y + 9} fontSize="8" textAnchor="middle" style={{ pointerEvents: "none" }}>
                {s.envelope ? (envOpen ? "✉️" : "📩") : s.postcard ? "📮" : "✓"}
              </text>
            )}
          </g>
        );
      })}

      {/* the dog */}
      <motion.g
        data-testid="dog"
        role="button"
        aria-label={`${DOG_NAME} the ${DOG_KIND}`}
        className="cursor-pointer"
        onClick={p.onDog}
        initial={false}
        animate={{ x: p.dogAt.x, y: p.dogAt.y }}
        transition={{ duration: p.isTest ? 0 : 1.2, ease: "easeInOut" }}
      >
        <circle r="13" fill="#fff7e6" stroke="#8a5a3b" strokeWidth="1.2" opacity="0.9" />
        <motion.text
          fontSize="17"
          textAnchor="middle"
          y="6"
          animate={p.isTest ? undefined : { rotate: [-6, 6, -6] }}
          transition={{ repeat: Infinity, duration: 0.8 }}
          style={{ pointerEvents: "none" }}
        >
          🐕
        </motion.text>
        <title>{`${DOG_NAME} the ${DOG_KIND} — tap me`}</title>
        <text y="-15" fontSize="8" textAnchor="middle" fill={INK} fontFamily={HAND} fontWeight="bold" style={{ pointerEvents: "none" }}>
          {DOG_NAME}
        </text>
      </motion.g>
    </svg>
  );
}
