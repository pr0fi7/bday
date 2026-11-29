"use client";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";

/**
 * Tiny drag-or-tap system. Every interactive number has an id and is both draggable and a drop target
 * (`data-drop`). Tap = pick up / put down (works on phones), drag = drop onto another target.
 */
type Ghost = { id: string; label: string; x: number; y: number };

interface Dnd {
  held: string | null;
  ghost: Ghost | null;
  start: (e: React.PointerEvent, id: string, label: string) => void;
  tap: (id: string) => void;
  /** returns true if the click right after a drag should be swallowed */
  consumeClick: () => boolean;
  /** ids that would accept the currently held/dragged item */
  accepts: (target: string) => boolean;
}

const Ctx = createContext<Dnd | null>(null);
export const useDnd = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("no dnd");
  return c;
};

function targetAt(x: number, y: number): string | null {
  const el = document.elementFromPoint(x, y)?.closest("[data-drop]");
  return el ? el.getAttribute("data-drop") : null;
}

export function DndProvider({
  held,
  setHeld,
  onCombine,
  accepts,
  onTapIdle,
  children,
}: {
  held: string | null;
  setHeld: (id: string | null) => void;
  onCombine: (a: string, b: string) => void;
  accepts: (src: string, target: string) => boolean;
  /** a tap while nothing is held; return true if it was handled (e.g. a raw number jumps into its calculator slot) */
  onTapIdle?: (id: string) => boolean;
  children: ReactNode;
}) {
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const suppress = useRef(false);

  const start = (e: React.PointerEvent, id: string, label: string) => {
    if (e.button !== 0) return;
    suppress.current = false;
    const sx = e.clientX;
    const sy = e.clientY;
    let dragging = false;
    const move = (ev: PointerEvent) => {
      if (!dragging && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) dragging = true;
      if (dragging) {
        ev.preventDefault();
        setGhost({ id, label, x: ev.clientX, y: ev.clientY });
      }
    };
    const cleanup = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
    const up = (ev: PointerEvent) => {
      cleanup();
      if (!dragging) return;
      suppress.current = true;
      setGhost(null);
      const t = targetAt(ev.clientX, ev.clientY);
      if (t && t !== id) {
        setHeld(null);
        onCombine(id, t);
      }
    };
    const cancel = () => {
      cleanup();
      setGhost(null);
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  };

  const tap = (id: string) => {
    if (held == null) {
      if (!onTapIdle?.(id)) setHeld(id);
    }
    else if (held === id) setHeld(null);
    else {
      const h = held;
      setHeld(null);
      onCombine(h, id);
    }
  };

  const consumeClick = () => {
    if (suppress.current) {
      suppress.current = false;
      return true;
    }
    return false;
  };

  const src = ghost?.id ?? held;
  const value: Dnd = {
    held,
    ghost,
    start,
    tap,
    consumeClick,
    accepts: (target) => src != null && src !== target && accepts(src, target),
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      {ghost && (
        <div
          className="fixed z-[60] pointer-events-none rounded-full bg-[#d4af37] text-[#0a1628] px-3 py-1 text-xs font-black shadow-2xl -translate-x-1/2 -translate-y-[130%] rotate-3"
          style={{ left: ghost.x, top: ghost.y }}
        >
          {ghost.label}
        </div>
      )}
    </Ctx.Provider>
  );
}

/** A draggable / tappable number. */
export function Chip({
  id,
  label,
  className = "",
  children,
  testId,
}: {
  id: string;
  label: string;
  className?: string;
  children?: ReactNode;
  testId?: string;
}) {
  const d = useDnd();
  const isHeld = d.held === id || d.ghost?.id === id;
  const glow = d.accepts(id);
  return (
    <button
      type="button"
      data-drop={id}
      data-testid={testId ?? `tok-${id}`}
      aria-pressed={isHeld}
      onPointerDown={(e) => d.start(e, id, label)}
      onClick={() => {
        if (d.consumeClick()) return;
        d.tap(id);
      }}
      style={{ touchAction: "none" }}
      className={`select-none cursor-grab active:cursor-grabbing transition ${
        isHeld ? "ring-4 ring-[#d4af37] scale-105" : glow ? "ring-2 ring-[#d4af37]/80 animate-pulse" : ""
      } ${className}`}
    >
      {children ?? label}
    </button>
  );
}
