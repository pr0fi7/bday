"use client";
/**
 * Tiny pointer-based drag & drop with a tap-to-place fallback.
 * - Drag a <Draggable> and release over any element with [data-drop] → onDrop(payload, target).
 * - Tap a <Draggable> to "pick it up" (armed), then tap a <DropZone> to place it.
 * Works with mouse, touch and pen; keyboard users can Enter/Space both.
 */
import { createContext, useContext, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { DealId } from "../model";

export type Payload = { kind: "deal"; id: DealId };
export type DropHandler = (p: Payload, target: string) => void;

interface Ghost {
  x: number;
  y: number;
  label: ReactNode;
}

interface DndApi {
  armed: Payload | null;
  setArmed: (p: Payload | null) => void;
  setGhost: (g: Ghost | null) => void;
  drop: DropHandler;
}

const Ctx = createContext<DndApi | null>(null);

export function samePayload(a: Payload | null, b: Payload | null): boolean {
  if (!a || !b || a.kind !== b.kind) return false;
  return a.id === b.id;
}

export function DndProvider({ onDrop, children }: { onDrop: DropHandler; children: ReactNode }) {
  const [armed, setArmed] = useState<Payload | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  return (
    <Ctx.Provider value={{ armed, setArmed, setGhost, drop: onDrop }}>
      {children}
      {ghost && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 rotate-3 drop-shadow-2xl"
          style={{ left: ghost.x, top: ghost.y }}
        >
          {ghost.label}
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useDnd(): DndApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDnd outside DndProvider");
  return c;
}

export function Draggable({
  payload,
  ghost,
  className = "",
  armedClassName = "",
  children,
  testId,
  title,
}: {
  payload: Payload;
  ghost: ReactNode;
  className?: string;
  armedClassName?: string;
  children: ReactNode;
  testId?: string;
  title?: string;
}) {
  const d = useDnd();
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const isArmed = samePayload(d.armed, payload);

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY };
    dragging.current = false;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!start.current) return;
    if (!dragging.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 6) dragging.current = true;
    if (dragging.current) d.setGhost({ x: e.clientX, y: e.clientY, label: ghost });
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    if (!start.current) return;
    const wasDrag = dragging.current;
    start.current = null;
    dragging.current = false;
    d.setGhost(null);
    if (wasDrag) {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-drop]");
      if (el?.dataset.drop) d.drop(payload, el.dataset.drop);
      d.setArmed(null);
    } else {
      d.setArmed(isArmed ? null : payload);
    }
  };
  const cancel = () => {
    start.current = null;
    dragging.current = false;
    d.setGhost(null);
  };

  return (
    <button
      type="button"
      data-testid={testId}
      title={title}
      aria-pressed={isArmed}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
      onClick={(e) => {
        // keyboard activation only (pointer taps are handled in pointerup)
        if (e.detail === 0) d.setArmed(isArmed ? null : payload);
      }}
      style={{ touchAction: "none" }}
      className={`${className} ${isArmed ? armedClassName : ""} select-none cursor-grab active:cursor-grabbing`}
    >
      {children}
    </button>
  );
}

export function DropZone({
  target,
  accepts,
  onTap,
  className = "",
  readyClassName = "",
  children,
  testId,
  label,
}: {
  target: string;
  accepts: (p: Payload) => boolean;
  /** called on tap when nothing compatible is armed */
  onTap?: () => void;
  className?: string;
  readyClassName?: string;
  children: ReactNode;
  testId?: string;
  label?: string;
}) {
  const d = useDnd();
  const ready = !!d.armed && accepts(d.armed);
  const act = () => {
    if (ready && d.armed) {
      d.drop(d.armed, target);
      d.setArmed(null);
    } else onTap?.();
  };
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={label}
      data-drop={target}
      data-testid={testId}
      onClick={act}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          act();
        }
      }}
      className={`${className} ${ready ? readyClassName : ""} cursor-pointer`}
    >
      {children}
    </div>
  );
}
