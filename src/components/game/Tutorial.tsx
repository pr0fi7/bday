"use client";
/**
 * Shared mini-tutorial ("briefing cards") for missions.
 *
 *   <Tutorial steps={[{ icon: "🎯", title: "Objective", body: "..." }, ...]} />
 *
 * - Opens automatically the first time a mission is played (after BEGIN), once per run
 *   (stored in mission state, so the shell's Restart shows it again).
 * - A floating "❔ How to play" button reopens it any time.
 * - Never auto-opens under ?e2e=1 (isTest) so solvers are unaffected; the button still works.
 * Keep each card to 1–2 short sentences. 3–5 cards: objective → tools → how to win → tip.
 */
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";

export interface TutorialStep {
  /** Emoji or small ReactNode (e.g. a pixel sprite). */
  icon?: ReactNode;
  title: string;
  body: ReactNode;
}

export function Tutorial({
  steps,
  title = "How to play",
  buttonClassName = "",
}: {
  steps: TutorialStep[];
  title?: string;
  /** Extra classes for the floating reopen button (e.g. to move it). */
  buttonClassName?: string;
}) {
  const { isTest } = useMission();
  const [seen, setSeen] = useMissionState<boolean>("__tutorial_seen", false);
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  /** true while a text field has focus (on phones: the on-screen keyboard is up) — hide the floating button. */
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (!seen && !isTest) setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement &&
      (el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable ||
        (el.tagName === "INPUT" && !["checkbox", "radio", "button", "submit", "range", "reset", "file", "color"].includes((el as HTMLInputElement).type)));
    const onIn = (e: FocusEvent) => setTyping(isField(e.target));
    const onOut = () => setTyping(false);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);

  const close = () => {
    setOpen(false);
    setSeen(true);
    setI(0);
  };
  const step = steps[i];
  const last = i === steps.length - 1;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setI(0);
          setOpen(true);
        }}
        style={{ marginBottom: "env(safe-area-inset-bottom)", marginRight: "env(safe-area-inset-right)" }}
        className={`fixed bottom-3 right-3 z-40 inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full border border-black bg-brass px-3 py-2 font-mono text-[13px] font-semibold text-ink shadow-[3px_3px_0_#000] hover:bg-[#e1b84a] ${typing ? "max-sm:hidden" : ""} ${buttonClassName}`}
        data-testid="tutorial-open"
        aria-label="How to play"
      >
        <span className="font-display italic font-bold">?</span> <span className="hidden sm:inline">How to play</span>
      </button>

      <AnimatePresence>
        {open && step && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-3 sm:items-center"
            style={{
              paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
              paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
              paddingRight: "max(0.75rem, env(safe-area-inset-right))",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            data-testid="tutorial"
          >
            <motion.div
              key={i}
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-md paper p-4 sm:p-5 max-h-[85dvh] overflow-y-auto overscroll-contain"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label={title}
            >
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.25em] text-paper-ink/60">
                <span>{title}</span>
                <span>
                  {i + 1}/{steps.length}
                </span>
              </div>
              <div className="mt-4 flex items-start gap-3">
                {step.icon != null && <div className="shrink-0 text-4xl leading-none">{step.icon}</div>}
                <div className="min-w-0">
                  <div className="font-display text-xl font-semibold leading-tight">{step.title}</div>
                  <div className="mt-1 text-[15px] leading-snug text-paper-ink/85 break-words">{step.body}</div>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2">
                <div className="flex flex-1 gap-1">
                  {steps.map((_, k) => (
                    <span key={k} className={`h-1.5 flex-1 ${k <= i ? "bg-paper-ink" : "bg-paper-ink/15"}`} />
                  ))}
                </div>
                {i > 0 && (
                  <button type="button" className="min-h-11 rounded-[2px] px-3 py-1.5 font-mono text-[13px] text-paper-ink/70 hover:bg-paper-ink/10" onClick={() => setI(i - 1)}>
                    Back
                  </button>
                )}
                {!last && (
                  <button type="button" className="min-h-11 rounded-[2px] px-3 py-1.5 font-mono text-[13px] text-paper-ink/60 hover:bg-paper-ink/10" onClick={close} data-testid="tutorial-skip">
                    Skip
                  </button>
                )}
                <button
                  type="button"
                  className="min-h-11 rounded-[2px] bg-paper-ink px-4 py-1.5 font-mono text-[13px] font-semibold text-paper shadow-[2px_2px_0_rgba(0,0,0,.35)]"
                  onClick={() => (last ? close() : setI(i + 1))}
                  data-testid="tutorial-next"
                >
                  {last ? "Let's go" : "Next"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
