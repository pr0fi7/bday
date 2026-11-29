"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { CLIP_BY_ID, TRANSITIONS, type TransitionId } from "./data";
import { itemLen, startOf, totalDuration, type TimelineItem } from "./logic";

export type Selection = { kind: "clip"; uid: string } | { kind: "transition"; index: number } | null;

export interface TimelineHandle {
  /** If clientX/Y is over the track, returns the insertion index; else null. */
  dropIndexAt: (clientX: number, clientY: number) => number | null;
}

interface Props {
  items: TimelineItem[];
  transitions: TransitionId[];
  selection: Selection;
  playhead: number;
  dropHint: number | null;
  onSelect: (s: Selection) => void;
  onSeek: (t: number) => void;
  onReorder: (from: number, to: number) => void;
  onTrim: (uid: string, edge: "in" | "out", value: number) => void;
  /** a bin clip is armed for tap-to-place: show insertion slots */
  armed?: string | null;
  onSlot?: (index: number) => void;
}

type Drag =
  | { kind: "move"; uid: string; index: number; startX: number; dx: number; active: boolean }
  | { kind: "trim"; uid: string; edge: "in" | "out"; startX: number; startVal: number }
  | { kind: "scrub" }
  | null;

const PAD = 28;

export const Timeline = forwardRef<TimelineHandle, Props>(function Timeline(
  { items, transitions, selection, playhead, dropHint, onSelect, onSeek, onReorder, onTrim, armed, onSlot },
  ref,
) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [drag, setDrag] = useState<Drag>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const total = totalDuration(items);
  const span = Math.max(12, total + 2);
  const pps = Math.max(16, Math.min(90, (width - PAD * 2) / span));
  const contentW = Math.max(width, span * pps + PAD * 2);

  const indexAtLocalX = (x: number) => {
    let acc = PAD;
    for (let i = 0; i < items.length; i++) {
      const w = itemLen(items[i]) * pps;
      if (x < acc + w / 2) return i;
      acc += w;
    }
    return items.length;
  };

  useImperativeHandle(ref, () => ({
    dropIndexAt: (cx, cy) => {
      const r = trackRef.current?.getBoundingClientRect();
      if (!r || cx < r.left || cx > r.right || cy < r.top - 30 || cy > r.bottom + 30) return null;
      return indexAtLocalX(cx - r.left);
    },
  }));

  const localX = (clientX: number) => clientX - (trackRef.current?.getBoundingClientRect().left ?? 0);

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    if (drag.kind === "scrub") onSeek(Math.max(0, Math.min(total, (localX(e.clientX) - PAD) / pps)));
    else if (drag.kind === "trim") {
      const dt = (e.clientX - drag.startX) / pps;
      onTrim(drag.uid, drag.edge, drag.startVal + dt);
    } else if (drag.kind === "move") {
      const dx = e.clientX - drag.startX;
      setDrag({ ...drag, dx, active: drag.active || Math.abs(dx) > 6 });
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (drag?.kind === "move") {
      if (drag.active) {
        let to = indexAtLocalX(localX(e.clientX));
        if (to > drag.index) to -= 1;
        if (to !== drag.index) onReorder(drag.index, to);
      } else onSelect({ kind: "clip", uid: drag.uid });
    }
    setDrag(null);
  };

  const ticks = Math.ceil(contentW / pps);

  return (
    <div
      ref={wrapRef}
      className="relative overflow-x-auto overflow-y-hidden bg-[#15171c] border-t border-white/10 select-none"
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => setDrag(null)}
      data-testid="timeline"
    >
      <div style={{ width: contentW }} className="relative">
        {/* ruler */}
        <div
          className="h-6 relative border-b border-white/10 bg-[#1b1e24] cursor-ew-resize touch-none"
          onPointerDown={(e) => {
            wrapRef.current?.setPointerCapture(e.pointerId);
            setDrag({ kind: "scrub" });
            onSeek(Math.max(0, Math.min(total, (localX(e.clientX) - PAD) / pps)));
          }}
          data-testid="timeline-ruler"
        >
          {Array.from({ length: ticks }).map((_, s) => (
            <div key={s} className="absolute top-0 h-full border-l border-white/15" style={{ left: PAD + s * pps }}>
              {s % (pps < 26 ? 2 : 1) === 0 && <span className="absolute left-1 top-0.5 font-mono text-[9px] text-white/40">{s}s</span>}
            </div>
          ))}
        </div>
        {/* V1 track */}
        <div className="flex">
          <div ref={trackRef} className="relative h-[84px] w-full" style={{ background: "repeating-linear-gradient(90deg,#1a1c22 0 2px,transparent 2px 40px)" }}>
            <span className="absolute left-1 top-1 font-mono text-[9px] text-white/25">V1</span>
            {items.length === 0 && (
              <div className="absolute inset-2 rounded border border-dashed border-white/15 flex items-center justify-center text-[11px] font-mono text-white/35 text-center px-2">
                Drag clips here from the Media Bin (or tap ＋ on a clip)
              </div>
            )}
            {items.map((it, i) => {
              const def = CLIP_BY_ID[it.clipId];
              const left = PAD + startOf(items, i) * pps;
              const w = Math.max(6, itemLen(it) * pps);
              const sel = selection?.kind === "clip" && selection.uid === it.uid;
              const moving = drag?.kind === "move" && drag.uid === it.uid && drag.active;
              return (
                <div
                  key={it.uid}
                  className={`absolute top-3 h-[60px] rounded-[3px] touch-none ${sel ? "ring-2 ring-white z-10" : "overflow-hidden"} ${moving ? "opacity-70 z-20 shadow-2xl" : ""}`}
                  style={{
                    left,
                    width: w,
                    background: `linear-gradient(180deg, ${def.color}ee, ${def.color}99)`,
                    transform: moving ? `translate(${drag.dx}px,-4px)` : undefined,
                    cursor: "grab",
                  }}
                  onPointerDown={(e) => {
                    wrapRef.current?.setPointerCapture(e.pointerId);
                    setDrag({ kind: "move", uid: it.uid, index: i, startX: e.clientX, dx: 0, active: false });
                  }}
                  data-testid={`tl-clip-${i}`}
                  data-clip={it.clipId}
                >
                  <div className="px-2 pt-1 font-mono text-[10px] text-black/80 font-bold truncate">{def.file}</div>
                  <div className="px-2 font-mono text-[9px] text-black/60 truncate">
                    {it.in.toFixed(1)}→{it.out.toFixed(1)} · {itemLen(it).toFixed(1)}s
                  </div>
                  {!sel && <div className="absolute inset-y-0 left-0 right-0 border-x-2 border-yellow-300/40 pointer-events-none" />}
                  {/* big touch handles on the selected clip, sitting just outside its edges */}
                  {sel && (["in", "out"] as const).map((edge) => (
                    <div
                      key={edge}
                      className={`absolute -top-1 -bottom-1 w-6 ${edge === "in" ? "-left-6 rounded-l-md" : "-right-6 rounded-r-md"} bg-yellow-300 text-black text-[10px] font-black flex items-center justify-center cursor-ew-resize touch-none shadow-lg`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        wrapRef.current?.setPointerCapture(e.pointerId);
                        onSelect({ kind: "clip", uid: it.uid });
                        setDrag({ kind: "trim", uid: it.uid, edge, startX: e.clientX, startVal: edge === "in" ? it.in : it.out });
                      }}
                      data-testid={`tl-trim-${edge}-${i}`}
                    >
                      {edge === "in" ? "[" : "]"}
                    </div>
                  ))}
                </div>
              );
            })}
            {/* transition markers */}
            {items.slice(1).map((_, i) => {
              const x = PAD + startOf(items, i + 1) * pps;
              const tr = TRANSITIONS.find((t) => t.id === transitions[i]) ?? TRANSITIONS[0];
              const sel = selection?.kind === "transition" && selection.index === i;
              return (
                <button
                  key={`tr${i}`}
                  className={`absolute z-30 top-[26px] -translate-x-1/2 w-7 h-7 rounded-full border-2 text-xs font-bold flex items-center justify-center ${sel ? "bg-white text-black border-white" : tr.id === "cut" ? "bg-[#2a2d35] text-white/70 border-white/30" : "bg-[#ff4d6d] text-white border-white/60"}`}
                  style={{ left: x }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onSelect({ kind: "transition", index: i })}
                  title={`${tr.zh} · ${tr.label}`}
                  data-testid={`tl-transition-${i}`}
                >
                  {tr.icon}
                </button>
              );
            })}
            {armed &&
              Array.from({ length: items.length + 1 }).map((_, i) => (
                <button
                  key={`slot${i}`}
                  className="absolute z-50 top-1 -translate-x-1/2 w-9 h-[76px] rounded-md border-2 border-dashed border-yellow-300 bg-yellow-300/25 text-yellow-200 text-lg font-black animate-pulse"
                  style={{ left: Math.max(PAD + 18, PAD + startOf(items, i) * pps) }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onSlot?.(i)}
                  title="Place the clip here"
                  data-testid={`tl-slot-${i}`}
                >
                  ⤓
                </button>
              ))}
            {dropHint !== null && (
              <div className="absolute top-1 bottom-1 w-1 bg-yellow-300 z-40" style={{ left: PAD + startOf(items, dropHint) * pps - 2 }} />
            )}
          </div>
        </div>
        {/* playhead */}
        <div className="absolute top-0 bottom-0 w-px bg-[#ff4d6d] z-40 pointer-events-none" style={{ left: PAD + playhead * pps }}>
          <div className="absolute -top-0 -left-[6px] w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-[#ff4d6d]" />
        </div>
      </div>
    </div>
  );
});
