"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { FriendId, ValidationResult } from "@/lib/game-engine/types";
import { MissionContext, type MissionApi } from "@/lib/game-engine/missionContext";
import { missionRegistry } from "@/missions/registry";
import { FRIENDS } from "@/content/friends";
import { useGame } from "@/lib/persistence/store";
import { clearMissionState, missionKey, usePersistentState } from "@/lib/persistence/missionState";
import { guidedAvailable, hintToNudge, nextPacingDelay, unlockedHints } from "@/lib/game-engine/hintTiming";
import { media } from "@/content/media";
import { MediaSlot, Avatar } from "@/components/media/MediaSlot";
import { Confetti } from "@/components/ui/Confetti";
import { sfx } from "@/lib/sfx";
import { useHydrated } from "@/lib/useHydrated";
import { FriendScene } from "@/components/pixel/FriendScene";
import { FRIEND_SPRITES } from "@/components/pixel/friendSprites";
import { Pixel } from "@/components/pixel/Pixel";

type Phase = "intro" | "play" | "reward";

/** Bottom sheets clear the home indicator / notch. */
const sheetPad: CSSProperties = {
  paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
  paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
  paddingRight: "max(0.75rem, env(safe-area-inset-right))",
};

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
  /** null until the query string was read; true when hint pacing (pulse/toast/guided button) runs. */
  const [pacing, setPacing] = useState<boolean | null>(null);
  const startedAt = useGame((s) => s.stats[id]?.startedAt);
  const guidedUsed = useGame((s) => !!s.stats[id]?.guided);
  const markStarted = useGame((s) => s.markStarted);
  const recordSubmit = useGame((s) => s.recordSubmit);
  const markGuided = useGame((s) => s.markGuided);
  const noteRestart = useGame((s) => s.noteRestart);
  const [now, setNow] = useState(() => Date.now());
  const [nudged, setNudged] = useState(0);
  /** highest unlocked level the player has "seen" by opening the hint panel (stops the pulse) */
  const [acked, setAcked] = useState(0);
  const [toast, setToast] = useState<number | null>(null);
  const [guidedOpen, setGuidedOpen] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const test = q.get("e2e") === "1";
    setIsTest(test);
    // Under ?e2e=1 pacing nudges are off (never block solvers) unless explicitly requested with &pacing=1.
    setPacing(!test || q.get("pacing") === "1");
  }, []);

  const elapsed = startedAt != null ? Math.max(0, now - startedAt) : 0;
  const pacingOn = pacing === true && phase === "play" && startedAt != null && !completion;
  const unlocked = pacingOn ? unlockedHints(elapsed) : 0;
  const pulse = pacingOn && unlocked > Math.max(hintsUsed, acked);
  const showGuidedButton = phase === "play" && !completion && (guidedUsed || (pacingOn && guidedAvailable(elapsed)));

  // re-render exactly when the next pacing threshold is crossed (uses persisted startedAt → survives reloads)
  useEffect(() => {
    if (!pacingOn || startedAt == null) return;
    const d = nextPacingDelay(Date.now() - startedAt);
    if (d == null) return;
    const t = setTimeout(() => setNow(Date.now()), d + 50);
    return () => clearTimeout(t);
  }, [pacingOn, startedAt, now]);

  useEffect(() => {
    if (!pacingOn) return;
    setNow(Date.now());
  }, [pacingOn]);

  useEffect(() => {
    if (!pacingOn) return;
    const lvl = hintToNudge(elapsed, hintsUsed, nudged);
    if (lvl) {
      setNudged(lvl);
      setToast(lvl);
    }
  }, [pacingOn, elapsed, hintsUsed, nudged]);

  useEffect(() => {
    if (toast == null) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!hydrated || phase !== "intro") return;
    if (completion) setPhase("reward");
    // resume straight into the game after a reload if this mission was already started
    else if (localStorage.getItem(missionKey(id, "__started")) === "1") {
      markStarted(id); // older saves had no stats yet
      setPhase("play");
    }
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
      recordSubmit(id, res.ok);
      if (res.ok) {
        completeMission(id);
        sfx("win");
        setTimeout(() => setPhase("reward"), isTest ? 0 : 900);
      } else {
        sfx("error");
      }
      return res;
    },
    [entry, id, completeMission, isTest, recordSubmit],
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
    noteRestart(id);
    try { localStorage.setItem(missionKey(id, "__started"), "1"); } catch { /* private mode */ }
    setRunKey((k) => k + 1);
    setPhase("play");
  };

  const openHints = () => {
    setHintOpen(true);
    setToast(null);
    setAcked(unlocked);
    sfx("click");
  };

  const openGuided = () => {
    markGuided(id);
    setHintOpen(false);
    setToast(null);
    setGuidedOpen(true);
    sfx("click");
  };

  const begin = () => {
    sfx("start");
    try { localStorage.setItem(missionKey(id, "__started"), "1"); } catch { /* private mode */ }
    markStarted(id);
    setNow(Date.now());
    setPhase("play");
  };

  if (!hydrated) return <div className="min-h-screen bg-archive" />;

  return (
    <div className="min-h-screen bg-archive text-fg flex flex-col">
      <header
        className="sticky top-0 z-30 flex items-center gap-1.5 sm:gap-2 border-b border-[var(--line)] bg-[#120e09]/95 py-1.5 text-sm"
        style={{
          boxShadow: `inset 0 -2px 0 ${friend.accent}55`,
          paddingTop: "max(0.375rem, env(safe-area-inset-top))",
          paddingLeft: "max(0.5rem, env(safe-area-inset-left))",
          paddingRight: "max(0.5rem, env(safe-area-inset-right))",
        }}
      >
        <Link
          href="/play"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center font-mono text-[12px] tracking-wider text-muted hover:text-fg px-2 rounded-[2px] border border-[var(--line)]"
          data-testid="back-to-hub"
          aria-label="Back to hub"
        >
          ←<span className="hidden sm:inline">&nbsp;HUB</span>
        </Link>
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <span className="hidden min-[380px]:inline-flex shrink-0"><Pixel sprite={FRIEND_SPRITES[id].emblem} size={22} /></span>
          <span className="truncate font-display font-semibold text-[14px] sm:text-[15px]">{friend.missionTitle}</span>
          <span className="hidden sm:inline text-faint truncate font-display italic">· {friend.name}</span>
        </div>
        {showGuidedButton && (
          <button
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 px-2 rounded-[2px] border border-brass/60 text-brass font-mono text-[13px] hover:bg-brass/10"
            onClick={openGuided}
            data-testid="guided-button"
            aria-label="Guided finish"
          >
            🧭<span className="hidden sm:inline"> Guided finish</span>
          </button>
        )}
        {phase === "play" && (
          <>
            <motion.button
              className="inline-flex min-h-11 shrink-0 items-center justify-center px-2.5 sm:px-3 rounded-[2px] bg-brass text-ink font-mono font-semibold text-[13px] shadow-[2px_2px_0_#000]"
              onClick={openHints}
              animate={pulse ? { scale: [1, 1.08, 1], boxShadow: ["2px 2px 0 #000", "0 0 0 4px rgba(212,169,58,.55)", "2px 2px 0 #000"] } : { scale: 1 }}
              transition={pulse ? { duration: 1.4, repeat: Infinity } : { duration: 0.2 }}
              data-testid="hint-button"
              data-pulse={pulse ? "1" : "0"}
              aria-label={`Hints, ${hintsUsed} of 3 revealed`}
            >
              💡<span className="hidden min-[380px]:inline">&nbsp;Hint</span>&nbsp;{hintsUsed}/3
            </motion.button>
            <button
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center px-2 rounded-[2px] border border-[var(--line-strong)] font-mono text-[13px] hover:bg-white/5"
              onClick={restart}
              data-testid="restart-button"
              aria-label="Restart mission"
            >
              ↺<span className="hidden sm:inline"> Restart</span>
            </button>
          </>
        )}
        {organizer && !completion && (
          <button
            className="inline-flex min-h-11 shrink-0 items-center px-2 rounded-[2px] border border-stamp text-stamp text-xs font-mono font-semibold"
            onClick={() => {
              if (confirm("ORGANIZER: force-complete this mission?")) {
                completeMission(id, true);
                setPhase("reward");
              }
            }}
            data-testid="force-complete"
          >
            GM<span className="hidden min-[380px]:inline">&nbsp;SKIP</span>
          </button>
        )}
      </header>

      <main className="flex-1 relative">
        {phase === "intro" && (
          <div className="max-w-4xl mx-auto px-3 py-3 sm:p-8">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="classified-card overflow-hidden" data-testid="mission-intro">
              <div className="h-1.5" style={{ background: friend.accent }} />
              <div className="flex flex-col p-4 sm:p-8">
                <div className="flex sm:items-end gap-5 justify-between">
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <span className="sm:hidden shrink-0"><Avatar id={id} name={friend.name} accent={friend.accent} emoji={friend.emoji} size={52} /></span>
                    <span className="hidden sm:inline-flex shrink-0"><Avatar id={id} name={friend.name} accent={friend.accent} emoji={friend.emoji} size={72} /></span>
                    <div className="min-w-0">
                      <div className="label text-stamp">Classified · mission file</div>
                      <h1 className="display-title text-[26px] leading-[1.05] sm:text-5xl mt-1 break-words">{friend.missionTitle}</h1>
                      <div className="text-muted font-display italic mt-0.5 sm:mt-1 text-sm sm:text-base">Assigned to: {friend.name}</div>
                    </div>
                  </div>
                  <div className="hidden sm:block shrink-0">
                    <FriendScene id={id} base={56} accent={friend.accent} />
                  </div>
                </div>
                {/* Objective + BEGIN come first on phones so they fit the first screen; desktop keeps the file layout. */}
                <div className="order-1 sm:order-4 mt-4 sm:mt-5">
                  <p className="font-display text-[17px] sm:text-2xl leading-snug" data-testid="mission-objective">{friend.missionTagline}</p>
                  <button
                    className="btn mt-4 sm:mt-6 w-full sm:w-auto min-h-12 !px-7 !py-3.5 !text-base text-ink border-black shadow-[3px_3px_0_#000]"
                    style={{ background: friend.accent }}
                    onClick={begin}
                    data-testid="mission-start"
                  >
                    BEGIN MISSION ▶
                  </button>
                </div>
                <div className="order-2 rule my-5" />
                <div className="order-2 paper px-4 py-3 -rotate-[0.4deg]">
                  <div className="flex items-start gap-3">
                    <span className="stamp text-[#b5321f] text-[10px] shrink-0 mt-0.5">Damaged</span>
                    <p className="font-mono text-[13px] leading-snug">{friend.corruptedRecord}</p>
                  </div>
                </div>
                <div className="order-3 mt-5">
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
                <div className="order-3 mt-5 flex justify-center sm:hidden">
                  <FriendScene id={id} base={48} accent={friend.accent} />
                </div>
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
          <RewardScreen id={id} onReplay={() => { clearMissionState(id); noteRestart(id); setRunKey((k) => k + 1); setPhase("play"); }} />
        )}
      </main>

      <AnimatePresence>
        {hintOpen && (
          <motion.div
            className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-3"
            style={sheetPad}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHintOpen(false)}
          >
            <motion.div
              className="w-full max-w-lg paper p-4 sm:p-5 max-h-[85dvh] overflow-y-auto overscroll-contain"
              initial={{ y: 30 }}
              animate={{ y: 0 }}
              onClick={(e) => e.stopPropagation()}
              data-testid="hint-panel"
              role="dialog"
              aria-label="Hints"
            >
              <div className="flex items-center gap-2"><Pixel sprite="magnifier" scale={2} /><div className="font-mono text-[11px] tracking-[0.2em] text-paper-ink/70">FIELD MANUAL · PROGRESSIVE HINTS</div></div>
              <ol className="mt-3 space-y-2">
                {entry.hints.map((h, i) => (
                  <li key={i} className={`rounded-[2px] p-3 text-[15px] sm:text-sm leading-snug border ${i < hintsUsed ? "border-paper-ink/25 bg-white/40" : "border-transparent bg-paper-ink/10 text-paper-ink/40"}`}>
                    <b className="font-display">Hint {i + 1}:</b> {i < hintsUsed ? h : "██████ ███ ████████ █████"}
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                {hintsUsed < 3 && (
                  <button className="btn btn-primary min-h-11 !py-2" onClick={() => revealHint(id)} data-testid="reveal-hint">
                    Reveal hint {hintsUsed + 1}
                  </button>
                )}
                <button className="btn min-h-11 !py-2 border-paper-ink/30 text-paper-ink" onClick={() => setHintOpen(false)} data-testid="hint-close">
                  Close
                </button>
              </div>
              <button
                className="mt-3 inline-flex min-h-11 items-center gap-1 font-mono text-[13px] text-paper-ink/75 underline underline-offset-2"
                onClick={openGuided}
                data-testid="guided-open"
              >
                🧭 Still stuck? Guided finish (step-by-step)
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {guidedOpen && (
          <motion.div
            className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-3"
            style={sheetPad}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setGuidedOpen(false)}
          >
            <motion.div
              className="w-full max-w-lg paper p-4 sm:p-5 max-h-[85dvh] overflow-y-auto overscroll-contain"
              initial={{ y: 30 }}
              animate={{ y: 0 }}
              onClick={(e) => e.stopPropagation()}
              data-testid="guided-panel"
              role="dialog"
              aria-label="Guided finish"
            >
              <GuidedSteps id={id} steps={entry.guide} fallback={entry.hints[2]} />
              <div className="mt-4 flex gap-2">
                <button className="btn btn-primary min-h-11 !py-2" onClick={() => setGuidedOpen(false)} data-testid="guided-close">
                  Back to the mission
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast != null && !hintOpen && !guidedOpen && (
          <motion.div
            className="fixed inset-x-0 z-40 flex justify-center px-3 pointer-events-none"
            style={{ top: "calc(env(safe-area-inset-top) + 64px)" }}
            initial={{ y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
          >
            <button
              className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-[3px] border border-black bg-brass px-4 py-2 font-mono text-[13px] font-semibold text-ink shadow-[3px_3px_0_#000]"
              onClick={openHints}
              data-testid="hint-toast"
            >
              💡 Hint {toast} available — tap to view
            </button>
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
    <div className="max-w-3xl mx-auto px-3 py-4 sm:p-8" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }} data-testid="mission-reward">
      <Confetti />
      <motion.div initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="classified-card overflow-hidden text-center">
        <div className="h-1.5" style={{ background: friend.accent }} />
        <div className="p-4 sm:p-8">
          <div className="stamp text-verdigris text-xs">Memory fragment recovered</div>
          <h2 className="display-title text-[22px] leading-tight sm:text-4xl mt-4 max-w-2xl mx-auto break-words">{friend.victoryLine}</h2>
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
            <div className="mt-1 text-xl sm:text-2xl font-mono font-bold tracking-wider sm:tracking-widest break-all" data-testid="completion-code">
              {c.proof}
            </div>
            <button
              className="mt-1 inline-flex min-h-11 items-center px-2 font-mono text-xs underline text-muted"
              onClick={() => {
                navigator.clipboard?.writeText(c.proof).then(() => setCopied(true), () => {});
              }}
            >
              {copied ? "copied ✓" : "copy"}
            </button>
          </div>
          <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3 justify-center">
            <Link href="/play" className="btn min-h-12 text-ink border-black shadow-[3px_3px_0_#000]" style={{ background: friend.accent }}>
              Return to archive hub
            </Link>
            <button className="btn btn-ghost min-h-12" onClick={onReplay} data-testid="replay-mission">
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

/** Guided Finish: the mission's `guide` steps as a tickable checklist (ticks persist per run). Never auto-completes. */
function GuidedSteps({ id, steps, fallback }: { id: FriendId; steps: string[]; fallback: string }) {
  const [ticks, setTicks] = usePersistentState<number[]>(id, "__guided_ticks", []);
  const toggle = (i: number) => setTicks((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i]));
  return (
    <>
      <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-paper-ink/70">🧭 GUIDED FINISH</div>
      <p className="mt-1 text-[14px] leading-snug text-paper-ink/75">Follow these steps in order — you still make every move yourself.</p>
      {steps.length > 0 ? (
        <ol className="mt-3 space-y-2" data-testid="guided-steps">
          {steps.map((step, i) => {
            const done = ticks.includes(i);
            return (
              <li key={i}>
                <label
                  className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-[2px] border p-3 text-[15px] leading-snug ${done ? "border-paper-ink/15 bg-paper-ink/5 text-paper-ink/50 line-through" : "border-paper-ink/25 bg-white/40"}`}
                  data-testid={`guided-step-${i}`}
                >
                  <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#1f6b55]" checked={done} onChange={() => toggle(i)} />
                  <span>
                    <b className="font-display">{i + 1}.</b> {step}
                  </span>
                </label>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="mt-3 rounded-[2px] border border-paper-ink/25 bg-white/40 p-3 text-[15px] leading-snug" data-testid="guided-fallback">
          <b className="font-display">Hint 3:</b> {fallback}
        </div>
      )}
    </>
  );
}
