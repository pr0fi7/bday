/** Pure timing plan for the "streaming" look of NORA's replies. No React. */

export interface StreamItem {
  textLen: number;
  codeLines: number;
}

export interface StreamSlot {
  /** ms when the typing indicator appears */
  think: number;
  /** ms when text starts streaming */
  start: number;
  msPerChar: number;
  /** ms when the code block starts revealing */
  codeStart: number;
  msPerLine: number;
  end: number;
}

export interface StreamPlan {
  slots: StreamSlot[];
  total: number;
}

const THINK = 420;
const MAX_TEXT_MS = 1300;
const MAX_CODE_MS = 800;

export function planStream(items: StreamItem[]): StreamPlan {
  let t = 0;
  const slots: StreamSlot[] = items.map((it) => {
    const think = t;
    const start = think + THINK;
    const msPerChar = it.textLen ? Math.min(16, MAX_TEXT_MS / it.textLen) : 0;
    const codeStart = start + msPerChar * it.textLen;
    const msPerLine = it.codeLines ? Math.min(70, MAX_CODE_MS / it.codeLines) : 0;
    const end = codeStart + msPerLine * it.codeLines;
    t = end + 120;
    return { think, start, msPerChar, codeStart, msPerLine, end };
  });
  return { slots, total: t };
}

export type StreamView =
  | { phase: "hidden" }
  | { phase: "typing" }
  | { phase: "streaming"; chars: number; lines: number }
  | { phase: "done" };

export function viewAt(slot: StreamSlot | undefined, elapsed: number, textLen: number): StreamView {
  if (!slot || elapsed >= slot.end) return { phase: "done" };
  if (elapsed < slot.think) return { phase: "hidden" };
  if (elapsed < slot.start) return { phase: "typing" };
  const chars = slot.msPerChar ? Math.min(textLen, Math.floor((elapsed - slot.start) / slot.msPerChar)) : textLen;
  const lines = elapsed < slot.codeStart || !slot.msPerLine ? 0 : Math.floor((elapsed - slot.codeStart) / slot.msPerLine) + 1;
  return { phase: "streaming", chars, lines };
}
