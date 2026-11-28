/**
 * Cosmetic intraday animation of a REAL daily bar (pure).
 * The price walks open → (low|high) → (high|low) → close with a small wiggle that is
 * clamped to the real [low, high]. At frac = 1 the bar is exactly the real daily OHLC.
 * Only the display uses this — fills, equity marks and the validator use the daily bar.
 */
import type { Bar } from "./data";

export interface OHLC {
  open: number;
  high: number;
  low: number;
  close: number;
}

export function intradayPrice(bar: OHLC, frac: number): number {
  const f = Math.max(0, Math.min(1, frac));
  if (f >= 1) return bar.close;
  const path = bar.close >= bar.open ? [bar.open, bar.low, bar.high, bar.close] : [bar.open, bar.high, bar.low, bar.close];
  const seg = [0, 1, 2].map((i) => Math.abs(path[i + 1] - path[i]));
  const total = seg[0] + seg[1] + seg[2];
  if (total === 0) return bar.open;
  let dist = f * total;
  let p = path[3];
  for (let i = 0; i < 3; i++) {
    if (dist <= seg[i] || i === 2) {
      const t = seg[i] === 0 ? 1 : Math.min(1, dist / seg[i]);
      p = path[i] + (path[i + 1] - path[i]) * t;
      break;
    }
    dist -= seg[i];
  }
  const wiggle = 0.07 * (bar.high - bar.low) * Math.sin(f * Math.PI * 9) * Math.sin(f * Math.PI);
  return Math.max(bar.low, Math.min(bar.high, p + wiggle));
}

/** The candle as it looks `frac` of the way through the session. */
export function partialBar(bar: OHLC, frac: number): OHLC {
  if (frac >= 1) return { open: bar.open, high: bar.high, low: bar.low, close: bar.close };
  let hi = bar.open;
  let lo = bar.open;
  const n = Math.ceil(Math.max(0, frac) * 60);
  for (let i = 1; i <= n; i++) {
    const p = intradayPrice(bar, Math.min(frac, i / 60));
    hi = Math.max(hi, p);
    lo = Math.min(lo, p);
  }
  return { open: bar.open, high: hi, low: lo, close: intradayPrice(bar, frac) };
}

/** Fake exchange clock for the drama: 09:30 → 16:00 ET. */
export function sessionClock(frac: number): string {
  const m = Math.round(9.5 * 60 + Math.max(0, Math.min(1, frac)) * 6.5 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export type { Bar };
