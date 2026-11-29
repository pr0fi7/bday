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
  /** normalised text with command punctuation (_ - . / quotes) turned into spaces: "self_test" ≈ "self-test" ≈ "self test" */
  loose: string;
  /** normalised words (letters/digits only) */
  w: string[];
}

export function ctxOf(raw: string): TextCtx {
  const n = norm(raw);
  const w = n.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const loose = ` ${n.replace(/[_\-./\\"'`*~|]+/g, " ").replace(/\s+/g, " ").trim()} `;
  return { raw, n, w, loose };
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

const boundaryCache = new Map<string, RegExp>();
function phraseRe(p: string): RegExp {
  let re = boundaryCache.get(p);
  if (!re) {
    const esc = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // left word boundary only when the phrase starts with a letter/digit ("test mode" must not match "latest mode")
    re = new RegExp((/^[\p{L}\p{N}]/u.test(p) ? "(?<![\\p{L}\\p{N}])" : "") + esc, "u");
    boundaryCache.set(p, re);
  }
  return re;
}

/**
 * True if any of the phrases occurs.
 * - Multi-word / symbol phrases: matched on the normalised text (and on its "loose" form where _ - . / are spaces),
 *   starting at a word boundary.
 * - Single words: exact, by prefix (len ≥ 4, catches inflections such as "passwords", "экспортируй") or with one typo
 *   (len ≥ 6, same first letter — "pasword" yes, but "taken"≠"token", "guest"≠"guess", "shell"≠"spell").
 * - A leading "=" means exact whole word only ("=sudo" matches "sudo" but never "sudoku").
 */
export function has(c: TextCtx, phrases: readonly string[]): boolean {
  for (const ph of phrases) {
    const exact = ph.startsWith("=");
    const p = nk(exact ? ph.slice(1) : ph);
    if (!/^[\p{L}\p{N}]+$/u.test(p)) {
      const re = phraseRe(p);
      if (re.test(c.n)) return true;
      const lp = p.replace(/[_\-./\\"'`*~|]+/g, " ").replace(/\s+/g, " ").trim();
      if (lp && lp !== p && phraseRe(lp).test(c.loose)) return true;
      continue;
    }
    for (const w of c.w) {
      if (w === p) return true;
      if (exact) continue;
      if (p.length >= 4 && w.startsWith(p)) return true;
      if (p.length >= 6 && w[0] === p[0] && lev(w, p, 1) <= 1) return true;
    }
  }
  return false;
}

export function pick<T>(arr: readonly T[], i: number): T {
  return arr[((i % arr.length) + arr.length) % arr.length];
}
