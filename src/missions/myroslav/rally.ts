/**
 * The Final Rally: a decision-driven tiebreak engine (pure, deterministic, no React).
 *
 * 5th set, 14:14, first to 15 with a 2-point lead. The AI serves first (we receive in the
 * rotation the player fixed on the board). The formation MATTERS: the AI serves at our weakest reception
 * square, and that square's quality sets the size of the pass meter's green (A) window. Each rally is a
 * chain of fast decisions:
 *   receive → pass (light timing)       → attack: set target + shot vs the visible block/defence
 *   serve   → target from scouting map  → defend: block call vs the scouted AI hitter
 * Side-out ⇒ we rotate (setter zone 1→6→5…) and serve. Seeded randomness (AI digs, aces,
 * free balls) lets `replay()` re-check the whole match from the decision log.
 */
import { TRAITS, isFrontZone, nextSetterZone, rotationZones, serverRole, PUZZLE_SETTER_ZONE, type BaseRole, type Zone } from "./court";

export type Spot = "L" | "M" | "R";
export type Shot = "line" | "cross" | "tip" | "tool";
export type PassQ = "A" | "B" | "C";
export type OptionId = "oh" | "quick" | "opp" | "pipe" | "dump";
export type Tempo = "quick" | "fast" | "high" | "pipe" | "dump";
export type BlockCall = "line" | "cross" | "tip";
export type AIHitter = "AI-4" | "AI-7" | "AI-9";
export type ServeZone = "deepL" | "deepM" | "deepR" | "shortL" | "shortM" | "shortR";
export type ConfigId = "stackLeft" | "stackRight" | "commitMiddle" | "bunch" | "readSpread";

export const START = { us: 14, them: 14 };
export const TARGET_POINTS = 15;
export const SHOTS: Shot[] = ["line", "cross", "tip", "tool"];
export const CALLS: BlockCall[] = ["line", "cross", "tip"];
export const SERVE_ZONES: ServeZone[] = ["deepL", "deepM", "deepR", "shortL", "shortM", "shortR"];

// ───────────────────────── scouting data ─────────────────────────

export interface AIPlayer {
  nick: string;
  tendency: BlockCall;
  scout: string;
}
export const AI_HITTERS: Record<AIHitter, AIPlayer> = {
  "AI-4": { nick: "Big Data", tendency: "cross", scout: "Outside. Under pressure: CROSS, every time." },
  "AI-7": { nick: "Autopilot", tendency: "line", scout: "Outside. Hits LINE. Can't pass short serves." },
  "AI-9": { nick: "Autocomplete", tendency: "tip", scout: "Opposite. Sees a block → TIPS." },
};
export const CALL_LABEL: Record<BlockCall, string> = { line: "Close line", cross: "Close cross", tip: "Stay home for the tip" };

export interface ServeZoneInfo {
  label: string;
  passer: AIHitter | "AI-L";
  pct: number;
}
/** Opponent reception success by zone (as seen from our side of the net). */
export const SCOUT: Record<ServeZone, ServeZoneInfo> = {
  deepL: { label: "Deep left", passer: "AI-4", pct: 44 },
  deepM: { label: "Deep middle", passer: "AI-L", pct: 88 },
  deepR: { label: "Deep right", passer: "AI-7", pct: 72 },
  shortL: { label: "Short left", passer: "AI-4", pct: 61 },
  shortM: { label: "Short middle", passer: "AI-L", pct: 66 },
  shortR: { label: "Short right", passer: "AI-7", pct: 37 },
};

// ───────────────────────── seeded RNG ─────────────────────────

export function rng(seed: number) {
  let a = (seed >>> 0) + 0x6d2b79f5;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length];

// ───────────────────────── attack situations ─────────────────────────

export interface Blocker {
  spot: Spot;
  committed?: boolean;
}
export interface AttackOption {
  id: OptionId;
  role: BaseRole;
  spot: Spot;
  tempo: Tempo;
  backRow: boolean;
  label: string;
}
export interface Situation {
  pass: PassQ;
  config: ConfigId;
  blockers: Blocker[];
  shade: Record<Spot, "line" | "cross">;
  tipCover: boolean;
  options: AttackOption[];
  transition: boolean;
}

const CONFIGS: Record<ConfigId, Blocker[]> = {
  stackLeft: [{ spot: "L" }, { spot: "L" }, { spot: "R" }],
  stackRight: [{ spot: "L" }, { spot: "R" }, { spot: "R" }],
  commitMiddle: [{ spot: "L" }, { spot: "M", committed: true }, { spot: "R" }],
  bunch: [{ spot: "M" }, { spot: "M" }, { spot: "M" }],
  readSpread: [{ spot: "L" }, { spot: "M" }, { spot: "R" }],
};
export const CONFIG_TEXT: Record<ConfigId, string> = {
  stackLeft: "Two blockers stacked on our left, one on the right, nobody in the middle.",
  stackRight: "Two blockers stacked on our right, one on the left, nobody in the middle.",
  commitMiddle: "Their middle is COMMIT-jumping on our quick. Wings are one-on-one.",
  bunch: "All three bunched in the middle, reading the setter.",
  readSpread: "Spread block, their middle is reading and ready to slide.",
};
const CONFIGS_BY_PASS: Record<PassQ, ConfigId[]> = {
  A: ["stackLeft", "stackRight", "commitMiddle", "bunch"],
  B: ["readSpread", "bunch", "stackLeft", "stackRight"],
  C: ["readSpread", "stackLeft", "stackRight"],
};

/** Attack options our setter has in this rotation with this pass quality. */
export function attackOptions(setterZone: Zone, pass: PassQ): AttackOption[] {
  const z = rotationZones(setterZone);
  const front = (r: BaseRole) => isFrontZone(z[r]);
  const oh = front("OH1") ? "OH1" : "OH2";
  const backOh = oh === "OH1" ? "OH2" : "OH1";
  const mb = front("MB1") ? "MB1" : "MB2";
  const wing: Tempo = pass === "A" ? "fast" : "high";
  const out: AttackOption[] = [{ id: "oh", role: oh, spot: "L", tempo: wing, backRow: false, label: `${oh} outside` }];
  if (pass === "A") out.push({ id: "quick", role: mb, spot: "M", tempo: "quick", backRow: false, label: `${mb} quick (1st tempo)` });
  if (front("OPP")) out.push({ id: "opp", role: "OPP", spot: "R", tempo: wing, backRow: false, label: "OPP right side" });
  else if (pass !== "C") out.push({ id: "opp", role: "OPP", spot: "R", tempo: "high", backRow: true, label: "OPP back-row D (zone 1, behind 3 m)" });
  if (pass !== "C") out.push({ id: "pipe", role: backOh, spot: "M", tempo: "pipe", backRow: true, label: `${backOh} pipe (back row, takes off behind 3 m)` });
  if (front("S") && pass === "A") out.push({ id: "dump", role: "S", spot: "R", tempo: "dump", backRow: false, label: "Setter dump" });
  return out;
}

export function makeSituation(r: () => number, setterZone: Zone, pass: PassQ, transition: boolean): Situation {
  const config = pick(r, CONFIGS_BY_PASS[pass]);
  const shade = { L: r() < 0.5 ? "line" : "cross", M: r() < 0.5 ? "line" : "cross", R: r() < 0.5 ? "line" : "cross" } as Situation["shade"];
  const tipCover = r() < 0.5;
  return { pass, config, blockers: CONFIGS[config].map((b) => ({ ...b })), shade, tipCover, options: attackOptions(setterZone, pass), transition };
}

/** How many blockers actually get their hands up against this option. */
export function effectiveBlockers(sit: Situation, opt: AttackOption): number {
  const at = (s: Spot) => sit.blockers.filter((b) => b.spot === s).length;
  const midFree = sit.blockers.filter((b) => b.spot === "M" && !b.committed).length;
  switch (opt.tempo) {
    case "dump":
      return 0;
    case "quick":
      return at("M");
    case "pipe":
      return midFree;
    case "fast":
      return Math.min(3, at(opt.spot) + (sit.config === "bunch" ? 1 : 0));
    case "high":
      return Math.min(3, at(opt.spot) + Math.min(midFree, sit.config === "bunch" ? 2 : 1));
  }
}

/**
 * Which side a lone blocker closes. A blocker who started at the spot shows his shading; a blocker who
 * had to slide over from the middle arrives late on the inside, i.e. he takes cross.
 */
export function shadeFor(sit: Situation, spot: Spot): "line" | "cross" {
  return sit.blockers.some((b) => b.spot === spot) ? sit.shade[spot] : "cross";
}

/** What the hitter will actually see in the air: the block he faces after the slides (for the UI read). */
export interface BlockRead {
  n: number;
  shade: "line" | "cross" | null;
  /** blockers that slid over from the middle (not standing there now) */
  slid: number;
  /** quick hitter vs a commit-jumping middle */
  commit: boolean;
  short: string;
}
export function blockRead(sit: Situation, opt: AttackOption): BlockRead {
  const n = effectiveBlockers(sit, opt);
  const here = opt.tempo === "dump" ? 0 : opt.tempo === "quick" || opt.tempo === "pipe" ? n : sit.blockers.filter((b) => b.spot === opt.spot).length;
  const slid = Math.max(0, n - here);
  const commit = opt.tempo === "quick" && sit.blockers.some((b) => b.spot === "M" && b.committed);
  const shade = n === 1 && !commit ? shadeFor(sit, opt.spot) : null;
  const short = commit
    ? "middle JUMPED with him"
    : opt.tempo === "dump"
      ? "setter tip · no block"
      : n === 0
        ? "open net"
        : n === 1
          ? `1 blocker${slid ? " (late)" : ""} · takes ${shade!.toUpperCase()}`
          : `${n === 2 ? "double" : "triple"}${slid ? ` (${slid} slides over)` : ""}`;
  return { n, shade, slid, commit, short };
}

export type AttackResult = "kill" | "stuffed" | "out" | "dug";
export function resolveAttack(sit: Situation, opt: AttackOption, shot: Shot): { result: AttackResult; why: string } {
  const blk = effectiveBlockers(sit, opt);
  const power = TRAITS[opt.role].power;
  const who = opt.role;
  if (opt.tempo === "quick" && sit.blockers.some((b) => b.spot === "M" && b.committed))
    return { result: "stuffed", why: `Their middle jumped WITH ${who} — that's what a commit block is for. STUFFED. Should've gone pipe.` };
  if (opt.id === "dump" || shot === "tip") {
    if (sit.tipCover) return { result: "dug", why: `${who} tips… straight to the AI defender standing up behind the block. They saw that coming.` };
    return { result: "kill", why: `${who} tips it over the hands. Nobody home behind the block!` };
  }
  if (shot === "tool") {
    if (blk === 0) return { result: "out", why: `${who} aims a block-out… at a block that isn't there. Ball lands in row 12.` };
    if (blk === 1 && shadeFor(sit, opt.spot) === "cross")
      return { result: "out", why: `The single blocker was shading cross — no outside hand to wipe. ${who}'s tool sails out.` };
    if (blk >= 3) return { result: "stuffed", why: `Tooling a triple block is like tooling a wall. STUFFED.` };
    if (power <= 1) return { result: "dug", why: `${who}'s tired arm: the block-out dribbles off the hands and gets dug.` };
    return { result: "kill", why: `${who} wipes it off the outside hand. Block-out, point!` };
  }
  if (blk >= 2)
    return {
      result: "stuffed",
      why:
        opt.tempo === "high"
          ? `High ball = time for their middle to close. ${who} spikes into a well-formed double. STUFFED.`
          : `${who} hammers into a double block. STUFFED. Physics is undefeated.`,
    };
  if (blk === 1 && shadeFor(sit, opt.spot) === shot) {
    if (who === "OH1") return { result: "dug", why: `The blocker took ${shot}, The Cannon still blasts a touch off the hands… and the AI digs it.` };
    return { result: "stuffed", why: `The single blocker was sitting on ${shot}. ${who} hits right into the hands. STUFFED.` };
  }
  if (power <= 1) return { result: "dug", why: `${who} swings, but set 5 legs say no. The AI back row digs it easily.` };
  const why =
    blk === 0
      ? opt.tempo === "pipe"
        ? `Their middle already jumped — ${who}'s pipe from behind the 3 m line meets an empty net. KILL!`
        : `${who} sees an empty net and does not say no. KILL!`
      : `${who} goes ${shot}, away from the blocker. KILL!`;
  return { result: "kill", why };
}

// ───────────────────────── match state ─────────────────────────

export type Phase =
  | { kind: "receive" }
  | { kind: "serve" }
  | { kind: "attack"; sit: Situation }
  | { kind: "defend"; hitter: AIHitter; stakes: "stuff" | "dig" }
  | { kind: "over"; winner: "us" | "them" };

export type Decision =
  | { t: "pass"; v: number }
  | { t: "serve"; zone: ServeZone }
  | { t: "attack"; option: OptionId; shot: Shot }
  | { t: "block"; call: BlockCall };

export type Stamp = "KILL" | "STUFFED" | "OUT" | "DUG" | "ACE" | "BLOCK" | "SIDE-OUT" | "AI POINT" | "FREE BALL";
export interface MatchEvent {
  text: string;
  tone: "info" | "good" | "bad";
  stamp?: Stamp;
  point?: "us" | "them";
  sideOut?: boolean;
  /** decision index that produced this event */
  at: number;
  /** for the animation: our attack or serve */
  ball?: { from: "attack" | "serve" | "ai"; spot?: Spot; shot?: Shot; zone?: ServeZone; result?: AttackResult | "ace" };
}

export interface MatchState {
  us: number;
  them: number;
  serving: "us" | "them";
  setterZone: Zone;
  phase: Phase;
  digs: number;
  rally: number;
  events: MatchEvent[];
  error?: string;
}

/**
 * Pass window, set by the formation: the AI serves at our weakest reception square (quality `recv`, 0..1).
 * A great two-passer reception (≥ 0.8) gives a wide green window; a shaky one a narrow window. |v| ≤ a → A
 * (green), ≤ b → B (yellow), else C. Even a C pass always leaves a killing option (unit-tested).
 */
export interface PassWindow {
  a: number;
  b: number;
  tier: "great" | "ok" | "shaky";
}
export function passWindow(recv: number): PassWindow {
  if (recv >= 0.8) return { a: 0.4, b: 0.75, tier: "great" };
  if (recv >= 0.6) return { a: 0.25, b: 0.55, tier: "ok" };
  return { a: 0.15, b: 0.45, tier: "shaky" };
}
/** Default receive quality (the reference formation's weakest square) for callers without a formation. */
export const DEFAULT_RECV = 0.85;
export const passQuality = (v: number, recv = DEFAULT_RECV): PassQ => {
  const w = passWindow(recv);
  return Math.abs(v) <= w.a ? "A" : Math.abs(v) <= w.b ? "B" : "C";
};
/** AI digs of a correct kill: rare (seeded) and at most one per rally, so rallies stay short. */
const MAX_DIGS = 1;
const DIG_CHANCE = 0.12;
const MAX_DECISIONS = 400;

const PASS_TEXT: Record<PassQ, string> = {
  A: "Perfect pass — every option is open. Read their block.",
  B: "OK pass — setter is off the net: no quick, no dump.",
  C: "Bad pass! Only a high ball outside. Their block will be ready.",
};

export function replay(seed: number, decisions: unknown, recv = DEFAULT_RECV): MatchState {
  const r = rng(seed);
  const s: MatchState = { ...START, serving: "them", setterZone: PUZZLE_SETTER_ZONE, phase: { kind: "receive" }, digs: 0, rally: 0, events: [] };
  if (!Number.isInteger(seed) || seed < 0 || seed > 1e9) return { ...s, error: "Bad seed" };
  if (!Array.isArray(decisions)) return { ...s, error: "No decision log" };
  if (decisions.length > MAX_DECISIONS) return { ...s, error: "Decision log too long" };

  const ev = (e: Omit<MatchEvent, "at">, at: number) => s.events.push({ ...e, at });
  const award = (winner: "us" | "them", at: number) => {
    let sideOut = false;
    if (winner === "us") {
      s.us++;
      if (s.serving === "them") {
        sideOut = true;
        s.serving = "us";
        s.setterZone = nextSetterZone(s.setterZone);
      }
    } else {
      s.them++;
      if (s.serving === "us") s.serving = "them";
    }
    s.digs = 0;
    s.rally++;
    const last = s.events[s.events.length - 1];
    if (last && last.at === at) {
      last.point = winner;
      last.sideOut = sideOut;
    }
    if ((s.us >= TARGET_POINTS || s.them >= TARGET_POINTS) && Math.abs(s.us - s.them) >= 2) s.phase = { kind: "over", winner: s.us > s.them ? "us" : "them" };
    else s.phase = s.serving === "us" ? { kind: "serve" } : { kind: "receive" };
  };
  const aiCounter = (at: number) => {
    // the AI kept the ball alive: free ball or a real counter-attack
    if (r() < 0.5) {
      ev({ text: "The AI can only push a free ball back. Gift! Easy perfect pass.", tone: "good", stamp: "FREE BALL" }, at);
      s.phase = { kind: "attack", sit: makeSituation(r, s.setterZone, "A", true) };
    } else {
      const hitter = pick(r, ["AI-4", "AI-7", "AI-9"] as AIHitter[]);
      ev({ text: `The AI sets ${hitter} "${AI_HITTERS[hitter].nick}" for the counter-attack. Block call?`, tone: "info" }, at);
      s.phase = { kind: "defend", hitter, stakes: "dig" };
    }
  };

  for (let i = 0; i < decisions.length; i++) {
    const d = decisions[i] as Decision;
    const ph = s.phase;
    const fail = (msg: string) => ({ ...s, error: `Decision ${i + 1}: ${msg}` });
    if (!d || typeof d !== "object") return fail("malformed");
    if (ph.kind === "over") return fail("the set is already over");

    if (ph.kind === "receive") {
      if (d.t !== "pass" || typeof d.v !== "number" || !Number.isFinite(d.v) || Math.abs(d.v) > 1) return fail("expected a pass");
      const q = passQuality(d.v, recv);
      ev({ text: PASS_TEXT[q], tone: q === "C" ? "bad" : "info" }, i);
      s.phase = { kind: "attack", sit: makeSituation(r, s.setterZone, q, false) };
    } else if (ph.kind === "attack") {
      if (d.t !== "attack") return fail("expected an attack");
      const opt = ph.sit.options.find((o) => o.id === d.option);
      if (!opt) return fail(`option ${String(d.option)} is not available here`);
      if (!SHOTS.includes(d.shot)) return fail("unknown shot");
      if (opt.id === "dump" && d.shot !== "tip") return fail("a setter dump is a tip");
      let { result, why } = resolveAttack(ph.sit, opt, d.shot);
      if (result === "kill" && s.digs < MAX_DIGS && r() < DIG_CHANCE) {
        result = "dug";
        why = `Right call, great swing… and the AI libero pulls off a ridiculous dig. Rally continues!`;
      } else if (result === "dug" && s.digs >= MAX_DIGS) {
        result = "kill";
        why = `${why.split(".")[0]}. The AI dives… and its battery dies mid-air. Point!`;
      }
      const ball = { from: "attack" as const, spot: opt.spot, shot: d.shot, result };
      if (result === "kill") {
        ev({ text: why, tone: "good", stamp: "KILL", ball }, i);
        award("us", i);
      } else if (result === "dug") {
        s.digs++;
        ev({ text: why, tone: "info", stamp: "DUG", ball }, i);
        aiCounter(i);
      } else {
        ev({ text: why, tone: "bad", stamp: result === "out" ? "OUT" : "STUFFED", ball }, i);
        award("them", i);
      }
    } else if (ph.kind === "defend") {
      if (d.t !== "block" || !CALLS.includes(d.call)) return fail("expected a block call");
      const h = AI_HITTERS[ph.hitter];
      if (d.call === h.tendency) {
        if (ph.stakes === "stuff") {
          ev({ text: `Scouting pays! ${ph.hitter} goes ${h.tendency} exactly as the report said. STUFF BLOCK!`, tone: "good", stamp: "BLOCK", ball: { from: "ai" } }, i);
          award("us", i);
        } else {
          ev({ text: `Read it! ${ph.hitter} goes ${h.tendency}, we get a touch and dig it up. Transition attack!`, tone: "good", stamp: "DUG", ball: { from: "ai" } }, i);
          s.phase = { kind: "attack", sit: makeSituation(r, s.setterZone, "B", true) };
        }
      } else {
        const what = h.tendency === "tip" ? "tips into the empty middle" : `hammers ${h.tendency}`;
        ev({ text: `We called "${CALL_LABEL[d.call]}". ${ph.hitter} ${what}. The scouting report weeps quietly.`, tone: "bad", stamp: "AI POINT", ball: { from: "ai" } }, i);
        award("them", i);
      }
    } else if (ph.kind === "serve") {
      if (d.t !== "serve" || !SERVE_ZONES.includes(d.zone)) return fail("expected a serve");
      const z = SCOUT[d.zone];
      const server = serverRole(s.setterZone);
      const ball = { from: "serve" as const, zone: d.zone };
      if (z.pct >= 70) {
        ev(
          {
            text: `${server} serves at ${z.passer} (${z.pct}% passer). Perfect pass, their middle runs a quick, we never see the ball. ${z.passer === "AI-L" ? "We served their LIBERO." : ""}`,
            tone: "bad",
            stamp: "AI POINT",
            ball,
          },
          i,
        );
        award("them", i);
      } else {
        const hitter: AIHitter = z.passer === "AI-4" ? "AI-9" : "AI-4";
        if (z.pct < 50 && r() < 0.3) {
          ev({ text: `${server} serves at ${z.passer}'s weak spot (${z.pct}%)… ACE! It hits him on the shoulder and walks away.`, tone: "good", stamp: "ACE", ball: { ...ball, result: "ace" } }, i);
          award("us", i);
        } else if (z.pct < 50) {
          ev({ text: `${z.passer} shanks it (${z.pct}% zone). They must set a high ball to ${hitter}. Block call?`, tone: "info", ball }, i);
          s.phase = { kind: "defend", hitter, stakes: "stuff" };
        } else {
          ev({ text: `${z.passer} passes it OK (${z.pct}%). They set ${hitter}. Block call?`, tone: "info", ball }, i);
          s.phase = { kind: "defend", hitter, stakes: "dig" };
        }
      }
    }
  }
  return s;
}

// ───────────────────────── reference play (tests, solver) ─────────────────────────

/** A strong decision for the current phase (never loses a point on purpose). */
export function bestDecision(s: MatchState): Decision | null {
  const ph = s.phase;
  if (ph.kind === "receive") return { t: "pass", v: 0 };
  if (ph.kind === "serve") return { t: "serve", zone: "shortR" };
  if (ph.kind === "defend") return { t: "block", call: AI_HITTERS[ph.hitter].tendency };
  if (ph.kind === "attack") {
    let best: Decision | null = null;
    let bestScore = -1;
    for (const o of ph.sit.options)
      for (const shot of o.id === "dump" ? (["tip"] as Shot[]) : SHOTS) {
        const res = resolveAttack(ph.sit, o, shot).result;
        const sc = res === "kill" ? 2 : res === "dug" ? 1 : 0;
        if (sc > bestScore) {
          bestScore = sc;
          best = { t: "attack", option: o.id, shot };
        }
      }
    return best;
  }
  return null;
}
