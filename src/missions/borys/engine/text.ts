/** Text understanding helpers for NORA: normalisation, tokenising, fuzzy keyword matching. Pure. */

export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`ʼ]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export interface TextCtx {
  raw: string;
  /** normalised full text */
  n: string;
  /** normalised words (letters/digits only) */
  w: string[];
}

export function ctxOf(raw: string): TextCtx {
  const n = norm(raw);
  const w = n.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return { raw, n, w };
}

/** Uppercase A-Z0-9 only — used to compare keys/tokens tolerant to spacing, dashes and case. */
export function alnum(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function lev(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

const normCache = new Map<string, string>();
function nk(p: string) {
  let v = normCache.get(p);
  if (v === undefined) {
    v = norm(p);
    normCache.set(p, v);
  }
  return v;
}

/**
 * True if any of the phrases occurs. Multi-word / symbol phrases are substring matches on the
 * normalised text. Single words match exactly, by prefix (len ≥ 4, catches inflections such as
 * "passwords", "экспортируй") or with one typo (len ≥ 5).
 */
export function has(c: TextCtx, phrases: readonly string[]): boolean {
  for (const ph of phrases) {
    const p = nk(ph);
    if (!/^[\p{L}\p{N}]+$/u.test(p)) {
      if (c.n.includes(p)) return true;
      continue;
    }
    for (const w of c.w) {
      if (w === p) return true;
      if (p.length >= 4 && w.startsWith(p)) return true;
      if (p.length >= 5 && lev(w, p, 1) <= 1) return true;
    }
  }
  return false;
}

export function pick<T>(arr: readonly T[], i: number): T {
  return arr[((i % arr.length) + arr.length) % arr.length];
}
