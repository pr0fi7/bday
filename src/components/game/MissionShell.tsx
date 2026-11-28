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
import { FriendScene } from "@/components/pixel/FriendScene";
import { FRIEND_SPRITES } from "@/components/pixel/friendSprites";
import { Pixel } from "@/components/pixel/Pixel";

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
        loading: () => <div className="p-10 font-crt text-xl text-phosphor/80 animate-pulse">DECRYPTING MISSION MODULE…</div>,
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
    <div className="min-h-screen bg-archive text-fg flex flex-col">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-[var(--line)] bg-[#120e09]/95 px-3 py-2 text-sm" style={{ boxShadow: `inset 0 -2px 0 ${friend.accent}55` }}>
        <Link href="/play" className="font-mono text-[12px] tracking-wider text-muted hover:text-fg px-2 py-1 rounded-[2px] border border-[var(--line)]" data-testid="back-to-hub">
          ← HUB
        </Link>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Pixel sprite={FRIEND_SPRITES[id].emblem} size={22} />
          <span className="truncate font-display font-semibold text-[15px]">{friend.missionTitle}</span>
          <span className="hidden sm:inline text-faint truncate font-display italic">· {friend.name}</span>
        </div>
        {phase === "play" && (
          <>
            <button
              className="px-3 py-1 rounded-[2px] bg-brass text-ink font-mono font-semibold text-[13px] shadow-[2px_2px_0_#000]"
              onClick={() => {
                setHintOpen(true);
                sfx("click");
              }}
              data-testid="hint-button"
            >
              💡 Hint {hintsUsed}/3
            </button>
            <button className="px-3 py-1 rounded-[2px] border border-[var(--line-strong)] font-mono text-[13px] hover:bg-white/5" onClick={restart} data-testid="restart-button">
              ↺<span className="hidden sm:inline"> Restart</span>
            </button>
          </>
        )}
        {organizer && !completion && (
          <button
            className="px-2 py-1 rounded-[2px] border border-stamp text-stamp text-xs font-mono font-semibold"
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
          <div className="max-w-4xl mx-auto p-4 sm:p-8">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="classified-card overflow-hidden">
              <div className="h-1.5" style={{ background: friend.accent }} />
              <div className="p-5 sm:p-8">
                <div className="flex flex-col-reverse sm:flex-row sm:items-end gap-5 justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <Avatar id={id} name={friend.name} accent={friend.accent} emoji={friend.emoji} size={72} />
                    <div className="min-w-0">
                      <div className="label text-stamp">Classified · mission file</div>
                      <h1 className="display-title text-3xl sm:text-5xl mt-1">{friend.missionTitle}</h1>
                      <div className="text-muted font-display italic mt-1">Assigned to: {friend.name}</div>
                    </div>
                  </div>
                  <FriendScene id={id} base={56} className="self-center sm:self-end shrink-0" accent={friend.accent} />
                </div>
                <div className="rule my-5" />
                <div className="paper px-4 py-3 -rotate-[0.4deg]">
                  <div className="flex items-start gap-3">
                    <span className="stamp text-[#b5321f] text-[10px] shrink-0 mt-0.5">Damaged</span>
                    <p className="font-mono text-[13px] leading-snug">{friend.corruptedRecord}</p>
                  </div>
                </div>
                <div className="mt-5">
                  <MediaSlot
                    src={media.opening(id)}
                    kind="video"
                    className="w-full aspect-video bg-black"
                    fallbackTitle="Opening transmission"
                    fallbackText={friend.openingHook}
                    fallbackEmoji={friend.emoji}
                    fallbackSprite={FRIEND_SPRITES[id].exhibits[0]}
                    accent={friend.accent}
                  />
                </div>
                <p className="mt-5 font-display text-xl sm:text-2xl leading-snug">{friend.missionTagline}</p>
                <button
                  className="btn mt-6 w-full sm:w-auto !px-7 !py-3.5 !text-base text-ink border-black shadow-[3px_3px_0_#000]"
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
              </div>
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
              className="w-full max-w-lg paper p-5"
              initial={{ y: 30 }}
              animate={{ y: 0 }}
              onClick={(e) => e.stopPropagation()}
              data-testid="hint-panel"
            >
              <div className="flex items-center gap-2"><Pixel sprite="magnifier" scale={2} /><div className="font-mono text-[11px] tracking-[0.2em] text-paper-ink/70">FIELD MANUAL · PROGRESSIVE HINTS</div></div>
              <ol className="mt-3 space-y-2">
                {entry.hints.map((h, i) => (
                  <li key={i} className={`rounded-[2px] p-3 text-sm border ${i < hintsUsed ? "border-paper-ink/25 bg-white/40" : "border-transparent bg-paper-ink/10 text-paper-ink/40"}`}>
                    <b className="font-display">Hint {i + 1}:</b> {i < hintsUsed ? h : "██████ ███ ████████ █████"}
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex gap-2">
                {hintsUsed < 3 && (
                  <button className="btn btn-primary !py-2" onClick={() => revealHint(id)} data-testid="reveal-hint">
                    Reveal hint {hintsUsed + 1}
                  </button>
                )}
                <button className="btn !py-2 border-paper-ink/30 text-paper-ink" onClick={() => setHintOpen(false)}>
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
            <div className="pointer-events-auto max-w-xl w-full rounded-[3px] border-[3px] border-black bg-[#1d2f63] p-4 shadow-[6px_6px_0_rgba(0,0,0,.6)]" style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,.04) 0 1px, transparent 1px 3px)" }}>
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#ffd500] tracking-[0.2em]">
                <span className="animate-pulse">●</span> NATIONAL ARCHIVE EMERGENCY BROADCAST
              </div>
              <div className="mt-2 flex gap-3 items-center">
                <MediaSlot
                  src={media.meme(id)}
                  kind="video"
                  poster={media.memePoster(id)}
                  className="w-28 h-20 object-cover shrink-0"
                  autoPlay
                  muted
                  controls={false}
                  fallbackEmoji="📺"
                  fallbackSprite={FRIEND_SPRITES[id].emblem}
                  accent="#ffd400"
                />
                <p className="font-display text-lg leading-snug text-[#fff4e6]">{interruptText}</p>
              </div>
              <button className="mt-2 font-mono text-[11px] underline text-[#ffd500]/80" onClick={() => setInterruptText(null)} data-testid="meme-dismiss">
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
      <motion.div initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="classified-card overflow-hidden text-center">
        <div className="h-1.5" style={{ background: friend.accent }} />
        <div className="p-5 sm:p-8">
          <div className="stamp text-verdigris text-xs">Memory fragment recovered</div>
          <h2 className="display-title text-2xl sm:text-4xl mt-4 max-w-2xl mx-auto">{friend.victoryLine}</h2>
          <div className="mt-6 flex justify-center">
            <FriendScene id={id} base={60} max={4} accent={friend.accent} />
          </div>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-6">
            <div className="fragment-tile" style={{ borderColor: friend.accent, color: friend.accent }} data-testid="reward-fragment">
              {c.fragment}
            </div>
            <div className="text-left">
              <div className="label">Grid position</div>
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
              className="w-full aspect-video bg-black"
              fallbackTitle="Victory transmission"
              fallbackText={FRIEND_SPRITES[id].quip}
              fallbackEmoji="🏆"
              fallbackSprite={FRIEND_SPRITES[id].exhibits[1] ?? FRIEND_SPRITES[id].emblem}
              accent={friend.accent}
            />
          </div>
          <div className="mt-6 text-left paper p-4">
            <div className="font-mono text-[11px] tracking-[0.2em] text-[#1f6b55]">IDENTITY MODULE RESTORED</div>
            <p className="mt-1 font-display text-lg leading-snug">{friend.identityTheme}</p>
          </div>
          {friend.rewardClue && (
            <div className="mt-4 text-left rounded-[3px] border-2 border-dashed border-brass/60 bg-brass/5 p-4" data-testid="reward-clue">
              <div className="flex items-center gap-2 font-mono text-[11px] text-brass tracking-[0.2em]">
                <Pixel sprite="folder" scale={1.5} /> ATTACHED DOCUMENT — SHARE WITH THE TEAM
              </div>
              <p className="mt-2">{friend.rewardClue}</p>
            </div>
          )}
          <div className="mt-6 border border-[var(--line)] p-4">
            <div className="label !text-[10px]">Completion code (type this on the host screen if not synced automatically)</div>
            <div className="mt-1 text-2xl font-mono font-bold tracking-widest" data-testid="completion-code">
              {c.proof}
            </div>
            <button
              className="mt-2 font-mono text-xs underline text-muted"
              onClick={() => {
                navigator.clipboard?.writeText(c.proof).then(() => setCopied(true), () => {});
              }}
            >
              {copied ? "copied ✓" : "copy"}
            </button>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 justify-center">
            <Link href="/play" className="btn text-ink border-black shadow-[3px_3px_0_#000]" style={{ background: friend.accent }}>
              Return to archive hub
            </Link>
            <button className="btn btn-ghost" onClick={onReplay} data-testid="replay-mission">
              Replay mission
            </button>
          </div>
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
        return <div key={i} className="aspect-square" style={{ background: on ? accent : "rgba(236,225,200,0.08)" }} />;
      })}
    </div>
  );
}
