"use client";
import { motion } from "framer-motion";
import { BRIDGE } from "../bridge";
import { GOLD, PARCHMENT } from "./theme";

/** The sincere interstitial between the pie and the raven letter. Text lives in ../bridge.ts (editable). */
export function BridgeCard({ onContinue, bribes = 0 }: { onContinue: () => void; bribes?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-2xl p-4 sm:p-6 text-[#3a2a10] shadow-xl space-y-3"
      style={{ background: PARCHMENT }}
      data-testid="valeria-bridge"
    >
      <div className="text-xs font-bold uppercase tracking-widest text-[#7a5418]">💌 {BRIDGE.title}</div>
      <div className="space-y-2 text-base sm:text-lg leading-snug font-serif">
        {BRIDGE.sincere.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <p className="text-right text-sm italic text-[#5a3d10]">{BRIDGE.signature}</p>
      </div>
      <div className="h-px bg-[#3a2a10]/20" />
      <div className="space-y-1.5 text-sm">
        {BRIDGE.bridge.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {bribes > 0 && <p className="italic text-[#5a3d10]">{BRIDGE.triedSnacks}</p>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {BRIDGE.recipe.map((r) => (
          <span key={r} className="rounded-full border border-[#3a2a10]/30 bg-white/40 px-2.5 py-1 text-xs font-semibold">
            {r}
          </span>
        ))}
      </div>
      <button
        className="w-full rounded-xl py-3 font-black text-black text-base"
        style={{ background: GOLD }}
        onClick={onContinue}
        data-testid="bridge-continue"
      >
        {BRIDGE.button}
      </button>
    </motion.div>
  );
}
