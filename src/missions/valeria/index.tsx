"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { sfx } from "@/lib/sfx";
import type { Shot } from "./tennis";
import type { PieAttempt } from "./pie";
import type { ValeriaEvidence } from "./validate";
import { TennisStage } from "./ui/Tennis";
import { KitchenStage } from "./ui/Kitchen";
import { RavenStage, type RavenResult } from "./ui/Raven";
import { GOLD, NIGHT, SAND } from "./ui/theme";
import { BridgeCard } from "./ui/Bridge";
import { RAVEN_GOAL } from "./bridge";
import { FRIENDS } from "@/content/friends";
import { drawSnack, newDeck, remember, type SnackDeck } from "./snacks";

type Stage = "tennis" | "kitchen" | "bridge" | "raven" | "done";

const STAGES: { id: Exclude<Stage, "done" | "bridge">; n: string; title: string; goal: string }[] = [
  { id: "tennis", n: "I", title: "Duel on the court", goal: "Beat the dragon in one short game of tennis (first to 3 points)." },
  { id: "kitchen", n: "II", title: "Kitchen alchemy", goal: "Bake the legendary apple pie: one ingredient per riddle, bottom → top, then set the oven." },
  { id: "raven", n: "III", title: "Send a raven", goal: RAVEN_GOAL },
];

/** Optional Claude-written snack line (never in e2e); null → offline pool line. */
async function aiSnack(snack: string, stage: Stage, recent: string[]): Promise<string | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6_000);
  try {
    const res = await fetch("/api/valeria/snack", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ snack, stage, recent }),
      signal: ctl.signal,
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { line?: unknown };
    return typeof j.line === "string" && j.line.trim() ? j.line : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default function Mission() {
  const { submit, interrupt, isTest } = useMission();
  const [stage, setStage] = useMissionState<Stage>("stage", "tennis");
  const [tennis, setTennis] = useMissionState<{ game: number; points: Shot[][] } | null>("tennisWin", null);
  const [pie, setPie] = useMissionState<PieAttempt | null>("pieWin", null);
  const [raven, setRaven] = useMissionState<RavenResult | null>("ravenWin", null);
  const [bribes, setBribes] = useMissionState<number>("bribes", 0);
  const [memed, setMemed] = useMissionState<boolean>("memed", false);
  const [deck, setDeck] = useMissionState<SnackDeck | null>("snackDeck", null);
  const [ai, setAi] = useState(false);
  const [chewing, setChewing] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const funny = () => {
    if (memed) return;
    setMemed(true);
    setTimeout(() => interrupt(0), 700);
  };

  // Is the optional Claude snack writer available? (never in e2e)
  useEffect(() => {
    if (isTest) return;
    fetch("/api/valeria/snack")
      .then((r) => r.json())
      .then((j: { enabled?: boolean }) => setAi(!!j.enabled))
      .catch(() => {});
  }, [isTest]);

  const showToast = (text: string, ms: number) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  };

  const bribe = async () => {
    if (chewing) return;
    sfx("click");
    setBribes(bribes + 1);
    const cur = deck ?? newDeck();
    const { line, deck: next } = drawSnack(cur, stage);
    let text = line.text;
    let nd = next;
    if (ai && !isTest) {
      setChewing(true);
      showToast(`🍫 *crunch crunch* — the dragon considers your ${line.snack}…`, 7000);
      const fresh = await aiSnack(line.snack, stage, cur.recent);
      setChewing(false);
      // Claude wrote a new line: keep the pool line unused for later, just remember the new one.
      if (fresh) {
        text = fresh;
        nd = { ...cur, recent: remember(cur.recent, fresh) };
      }
    }
    setDeck(nd);
    showToast(`🍫 ${text}`, 4200);
  };

  const claim = () => {
    if (!tennis || !pie || !raven) return;
    const ev: ValeriaEvidence = { v: 2, tennis, pie, raven: { message: raven.message, via: raven.via, cls: raven.cls } };
    const r = submit(ev);
    setErr(r.ok ? null : r.reason);
  };

  const idx = stage === "done" ? 3 : stage === "bridge" ? 2 : STAGES.findIndex((s) => s.id === stage);
  const cur = stage === "bridge" ? undefined : STAGES[idx];

  return (
    <div className="min-h-full text-white" style={{ background: `radial-gradient(circle at 80% 0%, #3b2a6b55, transparent 50%), linear-gradient(${NIGHT}, #1b1030)` }}>
      <div className="max-w-2xl mx-auto p-3 sm:p-5 space-y-3">
        <div className="rounded-xl border border-amber-300/30 bg-black/30 p-3">
          <div className="font-mono text-[10px] tracking-[0.12em] sm:tracking-[0.3em]" style={{ color: GOLD }}>
            CONTRACT · GRAND ROTANA, SHARM EL-SHEIKH
          </div>
          <div className="mt-1 font-bold text-base sm:text-lg" style={{ color: SAND }} data-testid="valeria-goal">
            🎯 Win back the dessert buffet from the sulky sand-dragon.
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {STAGES.map((s, i) => (
              <div
                key={s.id}
                className={`rounded-md px-2 py-1 text-[11px] sm:text-xs border ${i < idx ? "border-emerald-400/60 bg-emerald-400/10" : i === idx ? "border-amber-300 bg-amber-300/10" : "border-white/10 text-white/40"}`}
              >
                <b>{i < idx ? "✓" : s.n}</b> {s.title}
              </div>
            ))}
          </div>
          {cur && <div className="mt-2 text-sm text-white/80" data-testid="stage-goal">{cur.goal}</div>}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/60">
            <span>Snack pouch:</span>
            <button className="min-h-11 rounded-full border border-white/20 px-3 py-1 hover:bg-white/10" onClick={bribe} disabled={chewing} data-testid="snack-bribe">
              🍫 offer the dragon a snack
            </button>
            <span>eaten: {bribes}</span>
          </div>
        </div>

        <AnimatePresence>
          {toast && (
            <motion.div initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="rounded-lg bg-amber-400/15 border border-amber-300/40 p-2 text-sm">
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div key={stage} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          {stage === "tennis" && (
            <TennisStage
              onFunny={funny}
              onWin={(game, points) => {
                setTennis({ game, points });
                sfx("unlock");
                setStage("kitchen");
                showToast(`🏆 Game ${FRIENDS.valeria.name}! The dragon throws its racket into the pool, then sneaks off to the hotel kitchen…`, 3500);
              }}
            />
          )}
          {stage === "kitchen" && (
            <KitchenStage
              onFunny={funny}
              onDone={(a) => {
                setPie(a);
                setTimeout(() => setStage("bridge"), 900);
              }}
            />
          )}
          {stage === "bridge" && <BridgeCard bribes={bribes} onContinue={() => setStage("raven")} />}
          {stage === "raven" && (
            <RavenStage
              bribes={bribes}
              onFunny={funny}
              onCalm={(r) => {
                setRaven(r);
                setStage("done");
              }}
            />
          )}
          {stage === "done" && raven && (
            <div className="space-y-3 text-center">
              <div className="rounded-lg border border-white/15 bg-white/5 p-3 text-sm text-left" data-testid="dragon-reply">
                🐦‍⬛ {raven.reply}
              </div>
              <div className="text-6xl">🐉🍰🥧🍣</div>
              <p className="text-sm text-white/80">
                The dragon pushes the dessert buffet back into the lobby, apple pie on top — and asks if it can join everyone for snorkelling tomorrow.
              </p>
              <button className="w-full rounded-xl py-4 font-black text-black text-lg" style={{ background: GOLD }} onClick={claim} data-testid="claim-buffet">
                Claim the dessert buffet 🍰
              </button>
              {err && <div className="text-red-300 text-sm">{err}</div>}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
