"use client";
import { useEffect, useMemo, useState } from "react";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import { DRAFT, weakestSpot, type Pt, type Role } from "./court";
import { replay, type Decision } from "./rally";
import { Caption, Scoreboard, Ticker, Wipe } from "./Broadcast";
import { FormationStage } from "./Formation";
import { Match } from "./Match";
import type { Evidence } from "./validate";

type Stage = "formation" | "match";
type Tone = "info" | "bad" | "good";

const newSeed = () => Math.floor(Math.random() * 1_000_000);

const FIRST_SERVE = "The AI serves. Get the pass up — the better the pass, the more options your setter has.";

export default function Mission() {
  const api = useMission();
  const [stage, setStage] = useMissionState<Stage>("stage", "formation");
  const [pos, setPos] = useMissionState<Partial<Record<Role, Pt>>>("formation", DRAFT);
  const [seed, setSeed] = useMissionState<number>("seed", api.isTest ? 7 : newSeed());
  const [decisions, setDecisions] = useMissionState<Decision[]>("decisions", []);
  const [attempt, setAttempt] = useMissionState<number>("attempt", 0);
  const [flags, setFlags] = useMissionState<{ fault?: boolean; chant?: boolean }>("flags", {});
  const [caption, setCaption] = useState<{ text: string; tone: Tone }>(() => {
    if (stage === "formation")
      return { text: "5th set, 14:14, first to 15 and win by two. The assistant coach drew our reception on the whiteboard. It is… a choice. Fix it.", tone: "info" };
    // remount (reload / broadcast interrupt): restore the last commentary instead of a generic line
    const s = replay(seed, decisions, weakestSpot(pos).q);
    const evs = s.events.filter((e) => e.at === decisions.length - 1);
    if (evs.length) {
      const point = evs.find((e) => e.point);
      return { text: evs.map((e) => e.text).join(" "), tone: point ? (point.point === "us" ? "good" : "bad") : evs[evs.length - 1].tone };
    }
    return { text: "Welcome back to the tiebreak. Same score, same nerves. Play on.", tone: "info" };
  });
  const [wipe, setWipe] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (!wipe) return;
    const t = setTimeout(() => setWipe(null), 1100);
    return () => clearTimeout(t);
  }, [wipe]);

  const weak = useMemo(() => weakestSpot(pos), [pos]);
  const state = useMemo(() => replay(seed, decisions, weak.q), [seed, decisions, weak.q]);
  const say = (text: string, tone: Tone = "info") => setCaption({ text, tone });

  const onFault = () => {
    if (flags.fault) return;
    setFlags({ ...flags, fault: true });
    api.interrupt(0);
  };

  const lock = () => {
    setStage("match");
    if (!api.isTest) setWipe("14 : 14");
    say("Formation locked. The AI tosses the ball… here comes the serve. Set 5, 14:14.", "good");
  };

  const decide = (d: Decision) => {
    if (state.phase.kind === "over") return;
    const next = [...decisions, d];
    const s = replay(seed, next, weak.q);
    if (s.error) {
      say(`The referee refuses: ${s.error}`, "bad");
      return;
    }
    setDecisions(next);
    const evs = s.events.filter((e) => e.at === next.length - 1);
    const last = evs[evs.length - 1];
    if (last) {
      const point = evs.find((e) => e.point);
      say(evs.map((e) => e.text).join(" "), point ? (point.point === "us" ? "good" : "bad") : last.tone);
      if (point?.point === "us" && !flags.chant && s.us >= 15) {
        setFlags({ ...flags, chant: true });
        api.interrupt(1);
      }
      if (point?.sideOut && !api.isTest) setWipe("Side-out!");
    }
  };

  const submitMatch = () => {
    const ev: Evidence = { formation: pos, seed, decisions };
    const r = api.submit(ev);
    setResult(r.ok ? null : r.reason);
    if (!r.ok) say(`VAR review overturned it: ${r.reason}`, "bad");
  };

  const replaySet = () => {
    setDecisions([]);
    setSeed(api.isTest ? 7 + attempt + 1 : newSeed());
    setAttempt(attempt + 1);
    say("The federation orders a replay out of pity. 14:14 again, the AI serves. Breathe.", "info");
  };

  const over = state.phase.kind === "over" ? state.phase.winner : null;
  const label = stage === "formation" ? "SET 5 · TIMEOUT" : over ? "FULL TIME" : "SET 5 · TO 15";

  return (
    <div
      className="myroslav flex min-h-[calc(100dvh-48px)] flex-col bg-[#081329] text-white"
      data-testid="myroslav-root"
      data-seed={seed}
      data-decisions={api.isTest ? JSON.stringify(decisions) : undefined}
    >
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-[#ffb703] bg-gradient-to-r from-[#0b1d3a] via-[#13306a] to-[#0b1d3a] px-3 py-2">
        <Scoreboard us={state.us} them={state.them} label={label} serving={state.serving} />
        <div className="ml-auto hidden text-right sm:block">
          <div className="text-[10px] font-black tracking-[0.3em] text-[#ffb703]">THE FINAL RALLY</div>
          <div className="text-xs text-white/70">{stage === "formation" ? "Timeout · whiteboard" : "Tiebreak · win by 2"}</div>
        </div>
      </div>

      <div className="px-3 pt-3">
        <div className="mx-auto max-w-5xl">
          <Caption text={stage === "match" && !over && decisions.length === 0 ? FIRST_SERVE : caption.text} tone={caption.tone} />
        </div>
      </div>

      <div className="flex-1">
        {stage === "formation" ? (
          <FormationStage pos={pos} setPos={setPos} onLock={lock} onFeedback={say} onFault={onFault} />
        ) : (
          <div className="mx-auto w-full max-w-5xl space-y-3 p-3">
            <Match key={attempt} test={api.isTest} state={state} decisionsCount={decisions.length} onDecide={decide} weak={weak} />
            {over === "us" && (
              <div className="rounded-lg border-2 border-[#ffb703] bg-[#0b1d3a] p-4 text-center" data-testid="full-time">
                <div className="text-xs font-black tracking-[0.4em] text-[#ffb703]">FULL TIME · 3 : 2</div>
                <div className="mt-1 text-2xl font-black uppercase">
                  Myro Utd {state.us} : {state.them} The AI
                </div>
                <p className="mt-1 text-sm text-white/70">Send the match report (formation + every decision) to the federation for video review.</p>
                <button className="mt-3 w-full rounded-md bg-[#ffb703] px-4 py-3 font-black uppercase text-[#0b1d3a] sm:w-auto" onClick={submitMatch} data-testid="submit-match">
                  Submit match report ▶
                </button>
                {result && (
                  <div className="mt-3 rounded bg-red-600/20 p-2 text-sm text-red-200" data-testid="submit-error">
                    {result}
                    <div className="mt-2">
                      <button className="min-h-11 rounded border border-white/30 px-3 py-1 text-xs" onClick={() => {
                          replaySet();
                          setStage("formation");
                        }}>
                        Back to the whiteboard
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {over === "them" && (
              <div className="rounded-lg border-2 border-red-500 bg-[#0b1d3a] p-4 text-center" data-testid="set-lost">
                <div className="text-xl font-black uppercase">
                  The AI takes the set {state.them}:{state.us}
                </div>
                <p className="mt-1 text-sm text-white/70">The commentator has fainted. The federation agrees to replay from 14:14.</p>
                <div className="mt-3 grid gap-2 sm:flex sm:justify-center">
                  <button className="min-h-11 rounded-md bg-white px-4 py-2 font-black uppercase text-[#0b1d3a]" onClick={replaySet} data-testid="reset-set">
                    Replay from 14:14
                  </button>
                  <button
                    className="min-h-11 rounded-md border border-white/40 px-4 py-2 font-black uppercase text-white"
                    onClick={() => {
                      replaySet();
                      setStage("formation");
                      say("Back to the whiteboard. A better reception = a bigger green window on the pass.", "info");
                    }}
                    data-testid="back-to-board"
                  >
                    Fix the whiteboard first
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <Ticker />
      <Wipe show={!!wipe} title={wipe ?? ""} />
    </div>
  );
}
