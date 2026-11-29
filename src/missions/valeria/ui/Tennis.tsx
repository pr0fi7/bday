"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { sfx } from "@/lib/sfx";
import { FRIENDS } from "@/content/friends";
import {
  GAME_TO,
  WARMUP_POINTS,
  lungeLane,
  poseFor,
  pointWinner,
  replayGame,
  score,
  shotResult,
  sweetFor,
  type Lane,
  type Shot,
  type ShotResult,
} from "../tennis";
import { GOLD, SAND } from "./theme";

interface TState {
  game: number;
  points: Shot[][];
  cur: Shot[];
}
interface LastShot {
  aim: Lane;
  lunge: Lane;
  result: ShotResult;
  n: number;
}

const LANES: Lane[] = [0, 1, 2];
const LANE_NAME = ["left", "centre", "right"];

const OUT_LINES = [
  "🍹 OUT! The ball lands in a tourist's piña colada. He drinks it anyway.",
  "🐫 OUT! The ball bounces off a camel. The camel files a complaint.",
  "🏊 OUT! Splash — straight into the infinity pool. The lifeguard scores it 10/10.",
  "🌴 OUT! The ball is now living in a palm tree. Coconut-shaped. Confusing.",
];
const SMASH_LINES = [
  "🔥 SMASH! You hit it right where the dragon landed. It spikes it back and does a victory lap round the pool.",
  "🔥 SMASH! Straight into the dragon's claws. It returns it with a puff of smoke and a smug face.",
];
const NAME = FRIENDS.valeria.name;
/** One lane off from where it landed: it stretches, just reaches it, and is now stuck in the lane you hit. */
const lobLine = (aim: Lane) =>
  `🪶 One lane off — it just reaches it: a wobbly lob. Now it's stuck in the ${LANE_NAME[aim].toUpperCase()} lane — finish it!`;
const WIN_LINES = ["🎾 WINNER! Clean, down the open lane. The dragon flops onto a sunbed.", "🎾 WINNER! Ace of hearts. The crowd of sunbathers applauds."];


export function TennisStage({ onWin, onFunny }: { onWin: (game: number, points: Shot[][]) => void; onFunny: () => void }) {
  const { isTest, hintLevel } = useMission();
  const [st, setSt] = useMissionState<TState>("tennis", { game: 0, points: [], cur: [] });
  const [last, setLast] = useState<LastShot | null>(null);
  const [line, setLine] = useState<string>("Warm-up: tap the lane FARTHEST from the dragon while the needle is in the green.");

  const rep = replayGame(st.game, st.points);
  const winners = rep.ok ? rep.winners : [];
  const sc = score(winners);
  const lost = sc.winner === "D";
  const [sweetLo, sweetHi] = sweetFor(st.points.length);
  const prevAim = st.cur.length ? st.cur[st.cur.length - 1].aim : null;
  const pose = poseFor(st.game, st.points.length, st.cur.length, prevAim);

  // Swing meter: a needle sweeping 0..100..0. Frozen in the sweet spot under e2e.
  const meter = useRef(50);
  const [needle, setNeedle] = useState(50);
  useEffect(() => {
    if (isTest) return;
    let raf = 0;
    const start = performance.now();
    const period = 2200;
    const tick = (now: number) => {
      const ph = ((now - start) % period) / period;
      const v = ph < 0.5 ? ph * 200 : (1 - ph) * 200;
      meter.current = v;
      setNeedle(v);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isTest]);

  const swing = (aim: Lane) => {
    if (sc.winner || lost) return;
    const shot: Shot = { aim, t: Math.round(isTest ? 50 : meter.current) };
    const res = shotResult(pose, shot, st.points.length);
    const cur = [...st.cur, shot];
    const w = pointWinner(res, cur.length);
    const n = (last?.n ?? 0) + 1;
    setLast({ aim, lunge: lungeLane(pose), result: res, n });
    const pick = (a: string[]) => a[n % a.length];
    const landed = lungeLane(pose);
    const moved = res === "out" ? "" : pose.tail === 0 ? `🐉 It stayed ${LANE_NAME[landed]}. ` : `🐉 It leapt ${LANE_NAME[landed].toUpperCase()}! `;
    setLine(
      res === "out"
        ? pick(OUT_LINES) + " (tap while the needle is in the green)"
        : moved + (res === "smash" ? pick(SMASH_LINES) : res === "lob" ? (w ? `😵 Exhausted from running, it flops into the pool. Point ${NAME}!` : lobLine(aim)) : pick(WIN_LINES)),
    );
    sfx(res === "winner" ? "fragment" : res === "lob" ? "click" : "error");
    if (!w) {
      setSt({ ...st, cur });
      return;
    }
    const points = [...st.points, cur];
    const s2 = score([...winners, w]);
    setSt({ ...st, points, cur: [] });
    if (s2.call === "Deciding point") onFunny();
    if (s2.winner === "V") onWin(st.game, points);
  };

  const rematch = () => {
    setSt({ game: st.game + 1, points: [], cur: [] });
    setLast(null);
    setLine("Rematch! The dragon smugly polishes its claws. New game, same rules: green needle, lane farthest from where it LANDS.");
  };

  const lunge = lungeLane(pose);
  const tailLabel = pose.tail === -1 ? "⬅ leaps LEFT" : pose.tail === 1 ? "leaps RIGHT ➡" : "tail calm: stays";
  const showGhost = hintLevel >= 2 && pose.tail !== 0;
  const pointNo = st.points.length;
  const tailsOn = pointNo >= WARMUP_POINTS;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg bg-black/40 px-3 py-2 font-mono text-sm" data-testid="tennis-score">
        <span>
          🗡️ {NAME} <b className="text-lg" style={{ color: GOLD }}>{sc.v}</b>
        </span>
        <span className="text-xs sm:text-sm px-2 py-0.5 rounded" style={{ background: GOLD, color: "#1a1206" }} data-testid="umpire-call">
          {sc.call}
        </span>
        <span>
          <b className="text-lg" style={{ color: GOLD }}>{sc.d}</b> Dragon 🐉
        </span>
      </div>

      <div
        className={`rounded-lg px-3 py-2 text-xs sm:text-sm border ${tailsOn ? "border-amber-300/60 bg-amber-300/10" : "border-white/15 bg-white/5"}`}
        data-testid="tennis-rule"
      >
        {tailsOn ? (
          <>
            <b>⚠ Watch the TAIL.</b> When you swing, the dragon leaps all the way to the side its tail points (calm tail = it stays). Hit the lane
            <i> farthest</i> from where it will LAND.
          </>
        ) : (
          <>
            <b>Warm-up point:</b> hit the lane farthest from the dragon. Short game: first to {GAME_TO} points. After this point its tail starts to move.
          </>
        )}
      </div>

      <motion.div key={line} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg bg-black/40 px-3 py-2 text-sm min-h-[4.5rem] sm:min-h-[3rem]" data-testid="tennis-line">
        {line}
      </motion.div>

      {/* Swing meter: right above the lanes so eyes see both */}
      <div>
        <div className="relative h-6 rounded-full bg-black/50 overflow-hidden" data-testid="swing-meter">
          <div className="absolute inset-y-0 bg-emerald-400/70" style={{ left: `${sweetLo}%`, width: `${sweetHi - sweetLo}%` }} />
          <div className="absolute inset-y-0 w-1.5 -ml-0.5 bg-white shadow" style={{ left: `${needle}%` }} />
        </div>
        <div className="mt-1 text-xs text-white/60 text-center">tap a lane while the needle is in the green</div>
      </div>

      {/* Court: dragon side on top, the player at the bottom */}
      <div
        className="relative rounded-xl overflow-hidden border-4 border-white/80 select-none"
        style={{ background: "linear-gradient(#2f7d4f,#256b42)", touchAction: "manipulation" }}
        data-testid="court"
        data-at={pose.at}
        data-tail={pose.tail}
      >
        <div className="grid grid-cols-3 h-36 sm:h-48">
          {LANES.map((l) => (
            <button
              key={l}
              className="relative border-x border-white/30 hover:bg-white/10 active:bg-white/20 flex flex-col items-center justify-end pb-2 disabled:opacity-60"
              onClick={() => swing(l)}
              disabled={!!sc.winner || lost}
              data-testid={`lane-${l}`}
              aria-label={`Hit ${LANE_NAME[l]}`}
            >
              {showGhost && l === lunge && (
                <span className="absolute bottom-7 text-3xl opacity-50" data-testid="ghost">
                  👻🐉
                </span>
              )}
              {pose.at === l && (
                <motion.div key={`${st.points.length}-${st.cur.length}`} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="absolute top-3 flex flex-col items-center">
                  <span className="text-5xl drop-shadow">🐉</span>
                  <span className="mt-1 rounded-full bg-black/60 px-2 text-xs font-mono whitespace-nowrap" style={{ color: SAND }} data-testid="dragon-tail">
                    {tailLabel}
                  </span>
                </motion.div>
              )}
              {last && last.aim === l && (
                <motion.span key={last.n} initial={{ y: 120, scale: 1.4 }} animate={{ y: 0, scale: 1 }} transition={{ duration: isTest ? 0 : 0.35 }} className="text-xl">
                  🎾
                </motion.span>
              )}
              <span className="text-xs font-bold uppercase tracking-widest text-white/70">hit {LANE_NAME[l]}</span>
            </button>
          ))}
        </div>
        <div className="h-1 bg-white/80" />
        <div className="h-11 sm:h-14 flex items-center justify-center text-3xl">🧝‍♀️🎾</div>
      </div>


      {lost && (
        <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-3 text-sm">
          🐉 <b>Game Dragon.</b> It roars, takes a selfie with the trophy (a spoon), and demands a rematch out of pure smugness.
          <button className="mt-2 block w-full rounded-lg py-2 font-bold text-black" style={{ background: GOLD }} onClick={rematch} data-testid="tennis-rematch">
            Rematch ↻
          </button>
        </div>
      )}
    </div>
  );
}
