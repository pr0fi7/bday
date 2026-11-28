"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { FriendId, ValidationResult } from "@/lib/game-engine/types";
import { MissionContext, type MissionApi } from "@/lib/game-engine/missionContext";
import { missionRegistry } from "@/missions/registry";
import { FRIENDS } from "@/content/friends";
import { useGame } from "@/lib/persistence/store";
import { clearMissionState, missionKey } from "@/lib/persistence/missionState";
import { media } from "@/content/media";
import { MediaSlot, Avatar } from "@/components/media/MediaSlot";
import { Confetti } from "@/components/ui/Confetti";
import { sfx } from "@/lib/sfx";
import { useHydrated } from "@/lib/useHydrated";

type Phase = "intro" | "play" | "reward";

export function MissionShell({ id }: { id: FriendId }) {
  const hydrated = useHydrated();
  const friend = FRIENDS[id];
  const entry = missionRegistry[id];
  const completion = useGame((s) => s.completed[id]);
  const completeMission = useGame((s) => s.completeMission);
  const hintsUsed = useGame((s) => s.hintsUsed[id] ?? 0);
  const revealHint = useGame((s) => s.useHint);
  const organizer = useGame((s) => s.organizer);
  const [phase, setPhase] = useState<Phase>("intro");
  const [runKey, setRunKey] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [interruptText, setInterruptText] = useState<string | null>(null);
  const [isTest, setIsTest] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setIsTest(q.get("e2e") === "1");
  }, []);

  useEffect(() => {
    if (!hydrated || phase !== "intro") return;
    if (completion) setPhase("reward");
    // resume straight into the game after a reload if this mission was already started
    else if (localStorage.getItem(missionKey(id, "__started")) === "1") setPhase("play");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const Component = useMemo(
    () =>
      dynamic(entry.load, {
        ssr: false,
        loading: () => <div className="p-10 font-mono text-sm text-white/60 animate-pulse">DECRYPTING MISSION MODULE…</div>,
      }),
    [entry],
  );

  const submit = useCallback(
    (evidence: unknown): ValidationResult => {
      let res: ValidationResult;
      try {
        res = entry.validate(evidence);
      } catch (e) {
        res = { ok: false, reason: `Validator error: ${(e as Error).message}` };
      }
      if (res.ok) {
        completeMission(id);
        sfx("win");
        setTimeout(() => setPhase("reward"), isTest ? 0 : 900);
      } else {
        sfx("error");
      }
      return res;
    },
    [entry, id, completeMission, isTest],
  );

  const interrupt = useCallback(
    (index?: number) => {
      if (isTest) return;
      const list = friend.interruptions;
      const t = list[(index ?? Math.floor(Math.random() * list.length)) % list.length];
      sfx("alarm");
      setInterruptText(t);
    },
    [friend, isTest],
  );

  useEffect(() => {
    if (!interruptText) return;
    const t = setTimeout(() => setInterruptText(null), 5000);
    return () => clearTimeout(t);
  }, [interruptText]);

  const api: MissionApi = useMemo(
    () => ({ id, submit, interrupt, hintLevel: hintsUsed, isOrganizer: organizer, isTest }),
    [id, submit, interrupt, hintsUsed, organizer, isTest],
  );

  const restart = () => {
    if (!confirm("Restart this mission from scratch? Your in-mission progress will be cleared (completed fragments are kept).")) return;
    clearMissionState(id);
    try { localStorage.setItem(missionKey(id, "__started"), "1"); } catch { /* private mode */ }
    setRunKey((k) => k + 1);
    setPhase("play");
  };

  if (!hydrated) return <div className="min-h-screen bg-archive" />;

  return (
    <div className="min-h-screen bg-archive text-white flex flex-col">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-white/10 bg-black/70 backdrop-blur px-3 py-2 text-sm">
        <Link href="/play" className="font-mono text-white/70 hover:text-white px-2 py-1 rounded border border-white/10" data-testid="back-to-hub">
          ← HUB
        </Link>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span>{friend.emoji}</span>
          <span className="truncate font-semibold">{friend.missionTitle}</span>
          <span className="hidden sm:inline text-white/40 truncate">· {friend.name}</span>
        </div>
        {phase === "play" && (
          <>
            <button
              className="px-3 py-1 rounded bg-amber-400/90 text-black font-bold"
              onClick={() => {
                setHintOpen(true);
                sfx("click");
              }}
              data-testid="hint-button"
            >
              💡 Hint {hintsUsed}/3
            </button>
            <button className="px-3 py-1 rounded border border-white/20 hover:bg-white/10" onClick={restart} data-testid="restart-button">
              ↺<span className="hidden sm:inline"> Restart</span>
            </button>
          </>
        )}
        {organizer && !completion && (
          <button
            className="px-2 py-1 rounded border border-red-400 text-red-300 text-xs font-mono"
            onClick={() => {
              if (confirm("ORGANIZER: force-complete this mission?")) {
                completeMission(id, true);
                setPhase("reward");
              }
            }}
            data-testid="force-complete"
          >
            GM SKIP
          </button>
        )}
      </header>

      <main className="flex-1 relative">
        {phase === "intro" && (
          <div className="max-w-3xl mx-auto p-4 sm:p-8">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="classified-card p-5 sm:p-8">
              <div className="flex items-center gap-4">
                <Avatar id={id} name={friend.name} accent={friend.accent} emoji={friend.emoji} size={72} />
                <div>
                  <div className="font-mono text-xs tracking-[0.3em] text-red-400">CLASSIFIED · MISSION FILE</div>
                  <h1 className="text-2xl sm:text-3xl font-black">{friend.missionTitle}</h1>
                  <div className="text-white/60">Assigned to: {friend.name}</div>
                </div>
              </div>
              <p className="mt-5 font-mono text-sm text-amber-300">{friend.corruptedRecord}</p>
              <div className="mt-5">
                <MediaSlot
                  src={media.opening(id)}
                  kind="video"
                  className="w-full aspect-video rounded-lg bg-black"
                  fallbackTitle="Opening transmission"
                  fallbackText={friend.openingHook}
                  fallbackEmoji={friend.emoji}
                  accent={friend.accent}
                />
              </div>
              <p className="mt-4 text-lg">{friend.missionTagline}</p>
              <button
                className="mt-6 w-full sm:w-auto px-6 py-3 rounded-lg font-black text-black text-lg"
                style={{ background: friend.accent }}
                onClick={() => {
                  sfx("start");
                  try { localStorage.setItem(missionKey(id, "__started"), "1"); } catch { /* private mode */ }
                  setPhase("play");
                }}
                data-testid="mission-start"
              >
                BEGIN MISSION ▶
              </button>
            </motion.div>
          </div>
        )}

        {phase === "play" && (
          <MissionContext.Provider value={api}>
            <div key={runKey} className="w-full">
              <Component />
            </div>
          </MissionContext.Provider>
        )}

        {phase === "reward" && completion && (
          <RewardScreen id={id} onReplay={() => { clearMissionState(id); setRunKey((k) => k + 1); setPhase("play"); }} />
        )}
      </main>

      <AnimatePresence>
        {hintOpen && (
          <motion.div
            className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHintOpen(false)}
          >
            <motion.div
              className="w-full max-w-lg rounded-xl bg-[#14110a] border border-amber-400/40 p-5"
              initial={{ y: 30 }}
              animate={{ y: 0 }}
              onClick={(e) => e.stopPropagation()}
              data-testid="hint-panel"
            >
              <div className="font-mono text-xs tracking-widest text-amber-300">FIELD MANUAL · PROGRESSIVE HINTS</div>
              <ol className="mt-3 space-y-2">
                {entry.hints.map((h, i) => (
                  <li key={i} className={`rounded p-3 text-sm ${i < hintsUsed ? "bg-amber-400/10 text-amber-100" : "bg-white/5 text-white/30"}`}>
                    <b>Hint {i + 1}:</b> {i < hintsUsed ? h : "██████ ███ ████████ █████"}
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex gap-2">
                {hintsUsed < 3 && (
                  <button className="px-4 py-2 rounded bg-amber-400 text-black font-bold" onClick={() => revealHint(id)} data-testid="reveal-hint">
                    Reveal hint {hintsUsed + 1}
                  </button>
                )}
                <button className="px-4 py-2 rounded border border-white/20" onClick={() => setHintOpen(false)}>
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {interruptText && (
          <motion.div
            className="fixed inset-x-0 top-14 z-40 flex justify-center px-3 pointer-events-none"
            initial={{ y: -80, opacity: 0, rotate: -2 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: -80, opacity: 0 }}
          >
            <div className="pointer-events-auto max-w-xl w-full rounded-lg border-4 border-yellow-300 bg-[#0047ab] p-4 shadow-2xl">
              <div className="flex items-center gap-2 font-mono text-xs text-yellow-300 tracking-widest">
                <span className="animate-pulse">●</span> NATIONAL ARCHIVE EMERGENCY BROADCAST
              </div>
              <div className="mt-2 flex gap-3 items-center">
                <MediaSlot
                  src={media.meme(id)}
                  kind="video"
                  poster={media.memePoster(id)}
                  className="w-28 h-20 object-cover rounded"
                  autoPlay
                  muted
                  controls={false}
                  fallbackEmoji="📺"
                  accent="#ffd400"
                />
                <p className="font-bold">{interruptText}</p>
              </div>
              <button className="mt-2 text-xs underline text-yellow-200" onClick={() => setInterruptText(null)} data-testid="meme-dismiss">
                dismiss broadcast
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RewardScreen({ id, onReplay }: { id: FriendId; onReplay: () => void }) {
  const friend = FRIENDS[id];
  const c = useGame((s) => s.completed[id])!;
  const [copied, setCopied] = useState(false);
  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-8" data-testid="mission-reward">
      <Confetti />
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="classified-card p-5 sm:p-8 text-center">
        <div className="font-mono text-xs tracking-[0.3em] text-emerald-400">MEMORY FRAGMENT RECOVERED</div>
        <h2 className="text-2xl font-black mt-1">{friend.victoryLine}</h2>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-6">
          <div className="fragment-tile" style={{ borderColor: friend.accent, color: friend.accent }} data-testid="reward-fragment">
            {c.fragment}
          </div>
          <div className="text-left">
            <div className="font-mono text-xs text-white/50">GRID POSITION</div>
            <MiniGrid row={c.grid.row} col={c.grid.col} accent={friend.accent} />
            <div className="font-mono text-sm mt-1" data-testid="reward-grid">
              Row {c.grid.row}, Column {c.grid.col}
            </div>
          </div>
        </div>
        <div className="mt-6">
          <MediaSlot
            src={media.victory(id)}
            kind="video"
            className="w-full aspect-video rounded-lg bg-black"
            fallbackTitle="Victory transmission"
            fallbackText={friend.victoryLine}
            fallbackEmoji="🏆"
            accent={friend.accent}
          />
        </div>
        <div className="mt-6 text-left rounded-lg bg-emerald-400/10 border border-emerald-400/30 p-4">
          <div className="font-mono text-xs text-emerald-300 tracking-widest">IDENTITY MODULE RESTORED</div>
          <p className="mt-1">{friend.identityTheme}</p>
        </div>
        {friend.rewardClue && (
          <div className="mt-4 text-left rounded-lg bg-amber-400/10 border border-amber-400/40 p-4" data-testid="reward-clue">
            <div className="font-mono text-xs text-amber-300 tracking-widest">⚠ ATTACHED DOCUMENT — SHARE WITH THE TEAM</div>
            <p className="mt-1">{friend.rewardClue}</p>
          </div>
        )}
        <div className="mt-6 rounded-lg border border-white/15 p-4">
          <div className="font-mono text-xs text-white/50">COMPLETION CODE (type this on the host screen if not synced automatically)</div>
          <div className="mt-1 text-2xl font-mono font-black tracking-widest" data-testid="completion-code">
            {c.proof}
          </div>
          <button
            className="mt-2 text-xs underline text-white/60"
            onClick={() => {
              navigator.clipboard?.writeText(c.proof).then(() => setCopied(true), () => {});
            }}
          >
            {copied ? "copied ✓" : "copy"}
          </button>
        </div>
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          <Link href="/play" className="px-5 py-3 rounded-lg font-bold text-black" style={{ background: friend.accent }}>
            Return to archive hub
          </Link>
          <button className="px-5 py-3 rounded-lg border border-white/20" onClick={onReplay} data-testid="replay-mission">
            Replay mission
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export function MiniGrid({ row, col, accent }: { row: number; col: number; accent: string }) {
  return (
    <div className="grid grid-cols-3 gap-1 w-20 mt-1">
      {Array.from({ length: 9 }).map((_, i) => {
        const r = Math.floor(i / 3) + 1,
          cc = (i % 3) + 1;
        const on = r === row && cc === col;
        return <div key={i} className="aspect-square rounded-sm" style={{ background: on ? accent : "rgba(255,255,255,0.08)" }} />;
      })}
    </div>
  );
}
