"use client";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type { Sprite } from "./types";
import { SPRITES } from "./sprites";

export type SpriteName = keyof typeof SPRITES | (string & {});

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

/** Merge horizontal runs of the same colour into one rect per run (fewer DOM nodes, no seams). */
function toRects(rows: string[], palette: Record<string, string>) {
  const out: { x: number; y: number; w: number; c: string }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === "." || ch === " " || !palette[ch]) {
        x++;
        continue;
      }
      let w = 1;
      while (row[x + w] === ch) w++;
      out.push({ x, y, w, c: palette[ch] });
      x += w;
    }
  });
  return out;
}

/**
 * Crisp pixel-art sprite rendered as SVG rects.
 *   <Pixel sprite="valeria_dragon" scale={4} />
 * - `scale`: CSS pixels per sprite pixel (default 3). Or pass `size` (px width) instead.
 * - Sprites with `frames` loop gently unless `still` or the user prefers reduced motion.
 * - Decorative by default (aria-hidden); pass `label` to expose it as an image.
 */
export function Pixel({
  sprite,
  scale = 3,
  size,
  still = false,
  flip = false,
  label,
  className = "",
  style,
  frame,
}: {
  sprite: SpriteName | Sprite;
  scale?: number;
  size?: number;
  still?: boolean;
  flip?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** force a frame index (0 = base rows) */
  frame?: number;
}) {
  const sp: Sprite | undefined = typeof sprite === "string" ? SPRITES[sprite] : sprite;
  const reduced = usePrefersReducedMotion();
  const allFrames = useMemo(() => (sp ? [sp.rows, ...(sp.frames ?? [])] : []), [sp]);
  const [tick, setTick] = useState(0);
  const animated = !still && frame == null && !reduced && allFrames.length > 1;

  useEffect(() => {
    if (!animated) return;
    const base = sp?.fps ?? 520;
    // a little jitter so a row of identical sprites does not blink in lockstep
    const t = setInterval(() => setTick((n) => n + 1), base + Math.round(Math.random() * 120));
    return () => clearInterval(t);
  }, [animated, sp]);

  const idx = frame != null ? frame % Math.max(1, allFrames.length) : animated ? tick % allFrames.length : 0;
  const rects = useMemo(() => (sp ? allFrames.map((f) => toRects(f, sp.palette)) : []), [allFrames, sp]);
  if (!sp) return null;

  const w = sp.rows[0]?.length ?? 0;
  const h = sp.rows.length;
  const px = size != null ? size / w : scale;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * px}
      height={h * px}
      shapeRendering="crispEdges"
      className={`pixelated inline-block shrink-0 ${className}`}
      style={{ ...style, transform: flip ? "scaleX(-1)" : style?.transform }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-sprite={typeof sprite === "string" ? sprite : sp.label}
    >
      {label && <title>{label}</title>}
      {rects[idx]?.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </svg>
  );
}

export function hasSprite(name: string) {
  return name in SPRITES;
}

/** Width in sprite pixels (0 if unknown). */
export function spriteWidth(name: string) {
  return SPRITES[name]?.rows[0]?.length ?? 0;
}

/** Display width so that 16px icons and 24/32px scenes look balanced side by side. */
export function exhibitSize(name: string, base = 56) {
  const w = spriteWidth(name);
  return Math.round(w >= 32 ? base * 1.5 : w >= 24 ? base * 1.3 : base);
}
