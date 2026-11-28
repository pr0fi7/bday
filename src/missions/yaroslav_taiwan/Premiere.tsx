"use client";
import { useEffect, useRef, useState } from "react";
import type { TransitionId } from "./data";
import { ProgramFrame } from "./Frames";
import { totalDuration, type TimelineItem } from "./logic";
import { RunwaySvg } from "./Scenes";

const RUNWAY_SECONDS = 8;

/** Fullscreen "world premiere" of the exported film. The ending is… not what the AI expected. */
export function Premiere({
  items,
  transitions,
  isTest,
  onSubmit,
  onClose,
}: {
  items: TimelineItem[];
  transitions: TransitionId[];
  isTest: boolean;
  onSubmit: () => string | null;
  onClose: () => void;
}) {
  const total = totalDuration(items);
  const end = total + RUNWAY_SECONDS;
  const [t, setT] = useState(isTest ? end : 0);
  const [error, setError] = useState<string | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    if (t >= end) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT((v) => Math.min(end, v + dt));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [end, t >= end]); // eslint-disable-line react-hooks/exhaustive-deps

  const inFilm = t < total;
  const p = Math.max(0, (t - total) / RUNWAY_SECONDS);
  const finished = t >= end;

  return (
    <div className="fixed inset-0 z-30 bg-black flex flex-col items-center justify-center p-3" data-testid="premiere">
      <div className="font-mono text-[10px] tracking-[0.4em] text-[#ff4d6d] mb-2">WORLD PREMIERE · 世界首映</div>
      <div className="relative w-full max-w-3xl aspect-video bg-black overflow-hidden rounded border border-white/10">
        {inFilm ? (
          <ProgramFrame items={items} transitions={transitions} T={t} playing />
        ) : (
          <div className="absolute inset-0">
            <RunwaySvg p={p} className="w-full h-full" />
          </div>
        )}
        {!inFilm && p < 0.12 && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 font-mono text-xs text-yellow-300 text-center px-4">
            ⚠ UNEXPECTED BONUS FOOTAGE DETECTED AFTER LAST CLIP
          </div>
        )}
        <div className="absolute bottom-0 inset-x-0 h-1 bg-white/10">
          <div className="h-full bg-[#ff4d6d]" style={{ width: `${(t / end) * 100}%` }} />
        </div>
      </div>
      <div className="mt-3 max-w-xl text-center text-sm text-white/70 min-h-[3em]">
        {inFilm && "The AI is watching. The AI is taking notes. The AI has never seen a night market."}
        {!inFilm && !finished && "Wait. This was supposed to be a travel vlog. Why is there a runway? Why is it in slow motion?"}
        {finished && (
          <>
            <b className="text-white">The AI&apos;s verdict:</b> &ldquo;This is not a template. This is a modelling audition, a travel film and a startup pitch at the
            same time. Nobody told him he could do that. He did it anyway.&rdquo;
          </>
        )}
      </div>
      {error && <div className="mt-2 text-sm text-red-400 font-mono">{error}</div>}
      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        <button className="px-4 py-2 rounded border border-white/20 hover:bg-white/10" onClick={() => setT(0)} data-testid="premiere-replay">
          ↺ Watch again
        </button>
        {!finished && (
          <button className="px-4 py-2 rounded border border-white/20 hover:bg-white/10" onClick={() => setT(end)} data-testid="premiere-skip">
            Skip to the ending ⏭
          </button>
        )}
        <button className="px-4 py-2 rounded border border-white/20 hover:bg-white/10" onClick={onClose}>
          Back to editor
        </button>
        {finished && (
          <button
            className="px-5 py-2 rounded font-black text-black bg-[#ff4d6d] hover:brightness-110"
            onClick={() => setError(onSubmit())}
            data-testid="submit-film"
          >
            🏆 SUBMIT TO FESTIVAL
          </button>
        )}
      </div>
    </div>
  );
}
