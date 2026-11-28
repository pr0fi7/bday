"use client";
import { AnimatePresence, motion } from "framer-motion";

export type ReactionState = { kind: "objection" | "overruled"; who: string; line: string; n: number } | null;

/** Ace-Attorney-style "OBJECTION!" / "OVERRULED" splash. Never blocks input. */
export function Reaction({ r }: { r: ReactionState }) {
  return (
    <AnimatePresence>
      {r && (
        <motion.div
          key={r.n}
          data-testid="reaction"
          data-kind={r.kind}
          className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ scale: 3, rotate: -14 }}
            animate={{ scale: 1, rotate: -6 }}
            transition={{ type: "spring", stiffness: 420, damping: 16 }}
            className={`font-black italic tracking-tight text-5xl sm:text-7xl px-5 py-2 border-[6px] shadow-[8px_8px_0_rgba(0,0,0,.6)] ${
              r.kind === "objection" ? "bg-[#d4af37] text-[#7f1d1d] border-[#7f1d1d]" : "bg-[#1b2333] text-white/80 border-white/50"
            }`}
            style={{ WebkitTextStroke: r.kind === "objection" ? "1.5px #fff7d6" : undefined }}
          >
            {r.kind === "objection" ? "OBJECTION!" : "OVERRULED."}
          </motion.div>
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="mt-5 max-w-md rounded-2xl bg-white text-[#1b2333] px-4 py-3 shadow-2xl text-sm sm:text-base"
          >
            <div className="font-mono text-[10px] tracking-widest opacity-60">{r.who}</div>
            {r.line}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
