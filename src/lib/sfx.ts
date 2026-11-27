"use client";
/** Original synthesized UI sound effects (WebAudio, no files). Silently no-ops if audio is unavailable. */
let ctx: AudioContext | null = null;
let muted = false;
export function setMuted(m: boolean) { muted = m; }
type Kind = "click" | "start" | "win" | "error" | "alarm" | "unlock" | "fragment" | "type";
const recipes: Record<Kind, [number, number, OscillatorType, number][]> = {
  click: [[880, 0.04, "square", 0]],
  type: [[1200, 0.02, "square", 0]],
  start: [[330, 0.1, "sawtooth", 0], [495, 0.1, "sawtooth", 0.1], [660, 0.18, "sawtooth", 0.2]],
  win: [[523, 0.12, "triangle", 0], [659, 0.12, "triangle", 0.12], [784, 0.12, "triangle", 0.24], [1047, 0.35, "triangle", 0.36]],
  error: [[180, 0.18, "sawtooth", 0], [140, 0.25, "sawtooth", 0.15]],
  alarm: [[740, 0.12, "square", 0], [554, 0.12, "square", 0.14], [740, 0.12, "square", 0.28], [554, 0.12, "square", 0.42]],
  unlock: [[392, 0.15, "sine", 0], [587, 0.15, "sine", 0.15], [784, 0.15, "sine", 0.3], [1175, 0.5, "sine", 0.45]],
  fragment: [[660, 0.08, "sine", 0], [990, 0.2, "sine", 0.08]],
};
export function sfx(kind: Kind) {
  if (muted || typeof window === "undefined") return;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const now = ctx.currentTime;
    for (const [f, d, type, at] of recipes[kind]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + at);
      g.gain.exponentialRampToValueAtTime(0.08, now + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + at + d);
      o.connect(g).connect(ctx.destination);
      o.start(now + at);
      o.stop(now + at + d + 0.02);
    }
  } catch {
    /* ignore */
  }
}
