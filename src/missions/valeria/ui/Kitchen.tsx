"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMissionState } from "@/lib/game-engine/missionContext";
import { sfx } from "@/lib/sfx";
import { MIN_MAX, MIN_MIN, OVEN_RIDDLE, SCROLL, SHELF, TEMP_MAX, TEMP_MIN, bake, type IngredientId, type PieAttempt } from "../pie";
import { GOLD, PARCHMENT } from "./theme";

const byId = Object.fromEntries(SHELF.map((i) => [i.id, i]));

export function KitchenStage({ onDone, onFunny }: { onDone: (a: PieAttempt) => void; onFunny: () => void }) {
  const [layers, setLayers] = useMissionState<IngredientId[]>("pieLayers", []);
  const [temp, setTemp] = useMissionState<number>("pieTemp", 250);
  const [minutes, setMinutes] = useMissionState<number>("pieMin", 15);
  const [fails, setFails] = useMissionState<number>("pieFails", 0);
  const [verdict, setVerdict] = useState<{ ok: boolean; text: string } | null>(null);

  const add = (id: IngredientId) => {
    if (layers.length >= 7) return;
    sfx("click");
    setLayers([...layers, id]);
    setVerdict(null);
  };
  const doBake = () => {
    const a = { layers, temp, minutes };
    const v = bake(a);
    setVerdict(v);
    if (v.ok) {
      sfx("unlock");
      onDone(a);
    } else {
      sfx("error");
      setFails(fails + 1);
      if (fails === 0) onFunny();
      setLayers([]);
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl p-3 text-[#3a2a10] shadow-inner" style={{ background: PARCHMENT }} data-testid="recipe-scroll">
        <div className="text-xs font-bold uppercase tracking-widest">📜 Alchemy formula · Legendary Rotana Apple Pie</div>
        <div className="mt-1 text-xs">Tap the shelf to stack the dish bottom → top (riddle I = bottom layer), set the oven, BAKE.</div>
        <ol className="mt-2 space-y-1 text-sm">
          {SCROLL.map((s) => (
            <li key={s.n}>
              <b className="font-serif">{s.n}.</b> {s.text}
            </li>
          ))}
          <li className="pt-1 italic">🔥 {OVEN_RIDDLE}</li>
        </ol>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {SHELF.map((i) => (
          <button
            key={i.id}
            className="rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 p-2 flex flex-col items-center text-xs"
            onClick={() => add(i.id)}
            data-testid={`ing-${i.id}`}
          >
            <span className="text-2xl">{i.emoji}</span>
            <span className="leading-tight text-center">{i.name}</span>
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {/* The pie dish: layers stack bottom → top */}
        <div className="rounded-xl bg-black/40 p-3">
          <div className="flex items-center justify-between text-xs text-white/60">
            <span>PIE DISH (bottom → top)</span>
            <span className="flex gap-1.5">
              <button className="min-h-9 rounded-full border border-white/20 px-3 text-white/80" onClick={() => setLayers(layers.slice(0, -1))} disabled={!layers.length} data-testid="pie-undo">
                ↩ undo
              </button>
              <button className="min-h-9 rounded-full border border-white/20 px-3 text-white/80" onClick={() => setLayers([])} data-testid="pie-clear">
                empty
              </button>
            </span>
          </div>
          <div className="mt-2 flex flex-col-reverse gap-1 min-h-[9rem]" data-testid="pie-dish">
            <AnimatePresence>
              {layers.map((id, k) => (
                <motion.div
                  key={`${k}-${id}`}
                  initial={{ y: -30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-md bg-amber-200/15 border border-amber-200/20 px-2 py-1 text-sm flex items-center gap-2"
                >
                  <span className="text-white/40 font-mono text-xs">{k + 1}</span> {byId[id].emoji} {byId[id].name}
                </motion.div>
              ))}
            </AnimatePresence>
            {layers.length === 0 && <div className="text-white/30 text-sm text-center my-auto">empty — tap the shelf</div>}
          </div>
        </div>

        {/* Oven */}
        <div className="rounded-xl bg-gradient-to-b from-zinc-700 to-zinc-900 p-3 border border-orange-400/30">
          <div className="text-xs text-white/60">🔥 OVEN</div>
          <Stepper label="Temperature" unit="°C" value={temp} step={10} min={TEMP_MIN} max={TEMP_MAX} onChange={setTemp} id="temp" />
          <Stepper label="Time" unit="min" value={minutes} step={5} min={MIN_MIN} max={MIN_MAX} onChange={setMinutes} id="time" />
          <button
            className="mt-3 w-full rounded-lg py-3 font-black text-black text-lg disabled:opacity-40"
            style={{ background: GOLD }}
            onClick={doBake}
            disabled={layers.length === 0}
            data-testid="pie-bake"
          >
            BAKE 🥧
          </button>
        </div>
      </div>

      <AnimatePresence>
        {verdict && (
          <motion.div
            key={verdict.text}
            initial={{ scale: 0.9, opacity: 0, rotate: verdict.ok ? 0 : -2 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            className={`rounded-lg p-3 text-sm ${verdict.ok ? "bg-emerald-500/15 border border-emerald-400/40" : "bg-red-500/15 border border-red-400/40"}`}
            data-testid="pie-verdict"
          >
            {verdict.text}
            {!verdict.ok && <div className="text-xs text-white/50 mt-1">The dish is scraped clean. Try again — the oven keeps its settings.</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stepper(p: { label: string; unit: string; value: number; step: number; min: number; max: number; onChange: (v: number) => void; id: string }) {
  const set = (v: number) => p.onChange(Math.max(p.min, Math.min(p.max, v)));
  return (
    <div className="mt-2 flex items-center gap-2">
      <span className="text-sm w-24">{p.label}</span>
      <button className="h-10 w-10 rounded-full bg-white/10 text-xl active:scale-90" onClick={() => set(p.value - p.step)} data-testid={`${p.id}-down`}>
        −
      </button>
      <span className="flex-1 text-center font-mono text-xl" data-testid={`${p.id}-value`} data-value={p.value}>
        {p.value}
        <span className="text-xs text-white/50"> {p.unit}</span>
      </span>
      <button className="h-10 w-10 rounded-full bg-white/10 text-xl active:scale-90" onClick={() => set(p.value + p.step)} data-testid={`${p.id}-up`}>
        +
      </button>
    </div>
  );
}
