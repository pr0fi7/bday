"use client";
import { AnimatePresence, motion } from "framer-motion";

export const TICKER = [
  "BREAKING: the AI attempted to block with a spreadsheet",
  "Statistics desk: 100% of spikes eventually go down. Gravity remains undefeated",
  "Replay shows the ball was IN. The AI responds with a 40-slide PowerPoint saying OUT",
  "Myroslav's vertical jump has been reclassified as low orbit by the space agency",
  "Reminder from the federation: the net is not a hammock",
  "Local grandma in row 3: 'In my day we served underhand and we were grateful'",
  "Sponsor message: borshch, the official isotonic drink of rotation 4",
  "The AI requests a video challenge. The video is of a cat",
  "Commentator update: still has voice. Estimated remaining: two rallies",
  "Weather on court: 100% chance of spikes, scattered pancakes near the end line",
];

export function Scoreboard({ us, them, label, serving }: { us: number; them: number; label: string; serving: "us" | "them" }) {
  return (
    <div className="flex items-stretch text-[11px] sm:text-sm font-black uppercase tracking-wide select-none" data-testid="scoreboard">
      <div className="flex items-center gap-1 bg-red-600 px-2 text-white">
        <span className="h-2 w-2 rounded-full bg-white animate-pulse" /> LIVE
      </div>
      <div className="flex flex-col bg-[#0b1d3a] text-white">
        <Row name="MYRO UTD" sets={2} pts={us} srv={serving === "us"} color="#ffb703" />
        <Row name="THE AI" sets={2} pts={them} srv={serving === "them"} color="#7dd3fc" />
      </div>
      <div className="hidden sm:flex items-center bg-[#ffb703] px-3 text-[#0b1d3a]">{label}</div>
    </div>
  );
}

function Row({ name, sets, pts, srv, color }: { name: string; sets: number; pts: number; srv: boolean; color: string }) {
  return (
    <div className="flex items-center gap-2 px-2 py-0.5 border-b border-white/10 last:border-0">
      <span className="w-1.5 h-3 rounded-sm" style={{ background: color }} />
      <span className="w-[74px] sm:w-[92px] truncate">{name}</span>
      <span className="w-3 text-center text-white/50">{srv ? "🏐" : ""}</span>
      <span className="w-5 text-center text-white/60 tabular-nums">{sets}</span>
      <span className="w-7 text-center tabular-nums bg-white text-[#0b1d3a] rounded-sm">{pts}</span>
    </div>
  );
}

export function Ticker() {
  const text = TICKER.join("   ●   ");
  return (
    <div className="sticky bottom-0 z-20 flex items-stretch overflow-hidden border-t-2 border-[#ffb703] bg-[#0b1d3a] text-xs sm:text-sm">
      <div className="shrink-0 bg-[#ffb703] px-2 py-1.5 font-black text-[#0b1d3a]">COMMENTARY</div>
      <div className="relative flex-1 overflow-hidden">
        <div className="myro-marquee whitespace-nowrap py-1.5 font-semibold text-white/90">
          <span className="pr-16">{text}</span>
          <span className="pr-16">{text}</span>
        </div>
      </div>
      <style>{`
        .myro-marquee { display:inline-flex; animation: myro-scroll 90s linear infinite; }
        @keyframes myro-scroll { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        @media (prefers-reduced-motion: reduce) { .myro-marquee { animation: none } }
      `}</style>
    </div>
  );
}

/** Lower-third commentator caption. */
export function Caption({ text, tone = "info" }: { text: string; tone?: "info" | "bad" | "good" }) {
  const bg = tone === "bad" ? "bg-red-600" : tone === "good" ? "bg-emerald-600" : "bg-[#0b1d3a]";
  return (
    <div className="flex items-stretch rounded-md overflow-hidden shadow-lg border border-white/10" data-testid="caption" aria-live="polite">
      <div className={`${bg} px-2 py-2 text-[10px] font-black tracking-widest text-white flex items-center`}>🎙️</div>
      <div className="flex-1 bg-white/95 px-3 py-2 text-sm font-semibold text-[#0b1d3a]">{text}</div>
    </div>
  );
}

/** Diagonal replay wipe shown between phases. */
export function Wipe({ show, title }: { show: boolean; title: string }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <motion.div
            className="absolute -inset-x-1/2 inset-y-0"
            style={{
              background: "repeating-linear-gradient(115deg,#ffb703 0 60px,#0b1d3a 60px 120px)",
            }}
            initial={{ x: "-110%" }}
            animate={{ x: "0%" }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <div className="rotate-[-4deg] bg-white px-6 py-3 text-center shadow-2xl">
              <div className="text-xs font-black tracking-[0.4em] text-red-600">▶ REPLAY</div>
              <div className="text-2xl sm:text-4xl font-black text-[#0b1d3a] uppercase">{title}</div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
