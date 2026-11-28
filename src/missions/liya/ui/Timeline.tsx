"use client";
import { motion } from "framer-motion";
import type { Memory } from "../content";
import { photoClues, stampDate } from "../timeline";
import { Polaroid } from "./Cards";
import { HAND, INK, SERIF, TERRACOTTA, TEAL, TYPE } from "./theme";

/** Photo timeline: four polaroids with smudged EXIF + ticket stubs, re-orderable with arrow buttons. */
export function PhotoTimeline({
  memories,
  order,
  solved,
  onMove,
  onCheck,
  isTest,
}: {
  memories: Memory[];
  order: string[];
  solved: boolean;
  onMove: (from: number, to: number) => void;
  onCheck: () => void;
  isTest: boolean;
}) {
  const idx = (id: string) => memories.findIndex((m) => m.id === id);
  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        {/* the string the photos hang on */}
        <div className="hidden sm:block absolute left-0 right-0 top-3 h-px" style={{ background: INK + "55" }} />
        <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4" data-testid="timeline">
          {order.map((id, i) => {
            const m = memories[idx(id)];
            if (!m) return null;
            const c = photoClues(m, idx(id));
            return (
              <motion.li
                key={id}
                layout={!isTest}
                className="flex flex-col gap-1.5 min-w-0"
                data-testid={`slot-${i}`}
                data-id={id}
              >
                <div className="flex items-center justify-between text-[11px] font-bold" style={{ fontFamily: TYPE, color: INK }}>
                  <span>#{i + 1}</span>
                  <span className="opacity-60">{i === 0 ? "oldest" : i === order.length - 1 ? "newest" : ""}</span>
                </div>
                <Polaroid m={m} showCity />
                <div className="rounded bg-[#1d1d1d] text-[#9fe39f] px-1.5 py-1 text-[10px] leading-tight break-all" style={{ fontFamily: TYPE }}>
                  <span className="opacity-60">EXIF·DateTimeOriginal</span>
                  <br />
                  <span data-testid={`exif-${id}`}>{solved ? stampDate(m) : c.exif}</span>
                </div>
                <div
                  className="relative rounded px-2 py-1 text-[10px] leading-tight border border-dashed"
                  style={{ fontFamily: TYPE, color: INK, background: "#fff4d6", borderColor: INK + "66" }}
                >
                  🎟️ {c.stub}
                </div>
                <div className="text-[10px] opacity-75" style={{ fontFamily: SERIF, color: INK }}>
                  Light & clothes say: {c.season}
                </div>
                {!solved && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => onMove(i, i - 1)}
                      className="flex-1 py-1.5 rounded border font-bold disabled:opacity-25"
                      style={{ borderColor: INK, color: INK }}
                      data-testid={`move-left-${id}`}
                      aria-label="Move earlier"
                    >
                      ◀ earlier
                    </button>
                    <button
                      type="button"
                      disabled={i === order.length - 1}
                      onClick={() => onMove(i, i + 1)}
                      className="flex-1 py-1.5 rounded border font-bold disabled:opacity-25"
                      style={{ borderColor: INK, color: INK }}
                      data-testid={`move-right-${id}`}
                      aria-label="Move later"
                    >
                      later ▶
                    </button>
                  </div>
                )}
              </motion.li>
            );
          })}
        </ol>
      </div>
      {solved ? (
        <p className="text-center text-base font-bold" style={{ fontFamily: HAND, color: TEAL }} data-testid="timeline-solved">
          ✓ The story is back in order. Something in the bedroom just clicked open…
        </p>
      ) : (
        <button
          type="button"
          onClick={onCheck}
          className="self-center px-6 py-2.5 rounded-lg font-bold text-white shadow"
          style={{ background: TERRACOTTA, fontFamily: SERIF }}
          data-testid="timeline-check"
        >
          📎 Pin the timeline to the archive
        </button>
      )}
    </div>
  );
}
