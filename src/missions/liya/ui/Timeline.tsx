"use client";
import { motion } from "framer-motion";
import type { Memory } from "../content";
import { Polaroid } from "./Cards";
import { HAND, INK, SERIF, TERRACOTTA, TEAL, TYPE } from "./theme";

/** Photo timeline: tap the photos oldest → newest; each ticket shows its (approximate) date. */
export function PhotoTimeline({
  memories,
  order,
  solved,
  onTap,
  onCheck,
  onClear,
}: {
  memories: Memory[];
  order: string[];
  solved: boolean;
  onTap: (id: string) => void;
  onCheck: () => void;
  onClear: () => void;
}) {
  const byId = (id: string) => memories.find((m) => m.id === id);
  const shown = solved ? order.map(byId).filter((m): m is Memory => !!m) : memories;
  return (
    <div className="flex flex-col gap-3">
      {/* the string the photos hang on */}
      <ol className="grid grid-cols-4 gap-1.5" data-testid="timeline" aria-label="Timeline, oldest to newest">
        {Array.from({ length: memories.length }, (_, i) => {
          const m = order[i] ? byId(order[i]) : undefined;
          return (
            <li
              key={i}
              className="rounded-md border-2 border-dashed px-1 py-1.5 text-center min-h-[56px] flex flex-col items-center justify-center"
              style={{ borderColor: m ? m.color : INK + "44", background: m ? "#fffaf0" : "transparent", fontFamily: TYPE }}
              data-testid={`slot-${i}`}
              data-id={m?.id ?? ""}
            >
              <span className="text-[11px] opacity-60">{i === 0 ? "oldest" : i === memories.length - 1 ? "newest" : `#${i + 1}`}</span>
              <span className="text-lg leading-none">{m ? m.emoji : "·"}</span>
              {m && <span className="text-[11px] leading-tight">{m.when.replace("approx. ", "≈")}</span>}
            </li>
          );
        })}
      </ol>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {shown.map((m) => {
          const pos = order.indexOf(m.id);
          return (
            <li key={m.id} className="min-w-0">
              <button
                type="button"
                disabled={solved}
                onClick={() => onTap(m.id)}
                className="relative w-full text-left flex flex-col gap-1.5 rounded-md p-1 border-2 transition-colors"
                style={{ borderColor: pos >= 0 ? TERRACOTTA : "transparent", background: pos >= 0 ? "rgba(200,85,61,.08)" : "transparent" }}
                data-testid={`photo-${m.id}`}
                aria-pressed={pos >= 0}
                aria-label={`${m.title}, ${m.when}${pos >= 0 ? `, placed number ${pos + 1}` : ""}`}
              >
                <Polaroid m={m} />
                <div className="rounded px-2 py-1 text-[13px] leading-snug border border-dashed" style={{ fontFamily: TYPE, color: INK, background: "#fff4d6", borderColor: INK + "66" }}>
                  🎟️ {m.ticket}
                </div>
                {pos >= 0 && (
                  <motion.span
                    initial={{ scale: 0.4 }}
                    animate={{ scale: 1 }}
                    className="absolute top-2 left-2 w-9 h-9 rounded-full flex items-center justify-center text-white font-black text-lg shadow"
                    style={{ background: TERRACOTTA, fontFamily: SERIF }}
                  >
                    {pos + 1}
                  </motion.span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {solved ? (
        <p className="text-center text-base font-bold italic" style={{ fontFamily: HAND, color: TEAL }} data-testid="timeline-solved">
          ✓ The story is back in order. Something in the bedroom just clicked open…
        </p>
      ) : (
        <div className="flex flex-wrap gap-2 justify-center">
          <button
            type="button"
            onClick={onCheck}
            disabled={order.length < memories.length}
            className="px-6 py-3 min-h-[44px] rounded-lg font-bold text-white shadow disabled:opacity-40"
            style={{ background: TERRACOTTA, fontFamily: SERIF }}
            data-testid="timeline-check"
          >
            📎 Pin the timeline
          </button>
          {order.length > 0 && (
            <button type="button" onClick={onClear} className="px-4 py-3 min-h-[44px] rounded-lg border-2 font-bold" style={{ borderColor: INK, color: INK }} data-testid="timeline-clear">
              ↺ Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}
