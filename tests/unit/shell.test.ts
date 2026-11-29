import { describe, expect, it, beforeEach } from "vitest";
import { GUIDED_AT_MS, HINT_UNLOCK_MS, guidedAvailable, hintToNudge, nextPacingDelay, unlockedHints } from "@/lib/game-engine/hintTiming";
import { formatElapsed, statsGuided, statsHints, statsRestart, statsRows, statsStart, statsSubmit, type StatsMap } from "@/lib/persistence/stats";
import { useGame } from "@/lib/persistence/store";
import { FRIEND_IDS } from "@/lib/game-engine/types";

describe("hint timing", () => {
  it("unlocks hints at 75 s / 150 s / 210 s and guided at 240 s", () => {
    expect(HINT_UNLOCK_MS).toEqual([75_000, 150_000, 210_000]);
    expect(GUIDED_AT_MS).toBe(240_000);
    expect(unlockedHints(0)).toBe(0);
    expect(unlockedHints(74_999)).toBe(0);
    expect(unlockedHints(75_000)).toBe(1);
    expect(unlockedHints(150_000)).toBe(2);
    expect(unlockedHints(209_999)).toBe(2);
    expect(unlockedHints(10 * 60_000)).toBe(3);
    expect(guidedAvailable(239_999)).toBe(false);
    expect(guidedAvailable(240_000)).toBe(true);
  });
  it("schedules the next pacing event", () => {
    expect(nextPacingDelay(0)).toBe(75_000);
    expect(nextPacingDelay(-5)).toBe(75_000);
    expect(nextPacingDelay(100_000)).toBe(50_000);
    expect(nextPacingDelay(220_000)).toBe(20_000);
    expect(nextPacingDelay(240_000)).toBeNull();
  });
  it("nudges once per newly unlocked level, never for hints already revealed", () => {
    expect(hintToNudge(10_000, 0, 0)).toBe(0);
    expect(hintToNudge(80_000, 0, 0)).toBe(1);
    expect(hintToNudge(80_000, 0, 1)).toBe(0); // already nudged
    expect(hintToNudge(80_000, 1, 0)).toBe(0); // player revealed it themselves
    expect(hintToNudge(160_000, 1, 1)).toBe(2);
    expect(hintToNudge(230_000, 3, 1)).toBe(0);
    expect(hintToNudge(230_000, 0, 0)).toBe(3); // reload late: one toast for the latest level
  });
});

describe("stats helpers", () => {
  it("startedAt is set only on the first BEGIN", () => {
    let s: StatsMap = {};
    s = statsStart(s, "olya", 1000);
    expect(s.olya).toEqual({ hintsUsed: 0, attempts: 0, failures: 0, startedAt: 1000 });
    const same = statsStart(s, "olya", 5000);
    expect(same).toBe(s);
    expect(same.olya!.startedAt).toBe(1000);
  });
  it("counts attempts/failures and records completion once", () => {
    let s: StatsMap = statsStart({}, "dmitrii", 1_000);
    s = statsSubmit(s, "dmitrii", false, 2_000);
    s = statsSubmit(s, "dmitrii", false, 3_000);
    expect(s.dmitrii).toMatchObject({ attempts: 2, failures: 2 });
    expect(s.dmitrii!.completedAt).toBeUndefined();
    s = statsSubmit(s, "dmitrii", true, 61_000);
    expect(s.dmitrii).toMatchObject({ attempts: 3, failures: 2, completedAt: 61_000, elapsedMs: 60_000 });
    s = statsSubmit(s, "dmitrii", true, 99_000); // replay success keeps the first time
    expect(s.dmitrii).toMatchObject({ attempts: 4, failures: 2, completedAt: 61_000, elapsedMs: 60_000 });
  });
  it("a success without a recorded start still yields a sane record", () => {
    const s = statsSubmit({}, "liya", true, 5_000);
    expect(s.liya).toMatchObject({ startedAt: 5_000, completedAt: 5_000, elapsedMs: 0, attempts: 1 });
  });
  it("hints, guided and restarts", () => {
    let s: StatsMap = {};
    s = statsHints(s, "maxim", 2);
    s = statsGuided(s, "maxim");
    expect(statsGuided(s, "maxim")).toBe(s);
    s = statsRestart(statsRestart(s, "maxim"), "maxim");
    expect(s.maxim).toMatchObject({ hintsUsed: 2, guided: true, restarts: 2 });
  });
  it("rows cover every mission in order; formatElapsed", () => {
    const rows = statsRows({ borys: { hintsUsed: 1, attempts: 2, failures: 1 } });
    expect(rows.map((r) => r.id)).toEqual([...FRIEND_IDS]);
    expect(rows.find((r) => r.id === "borys")).toMatchObject({ hintsUsed: 1, attempts: 2, failures: 1 });
    expect(rows.find((r) => r.id === "olya")).toMatchObject({ hintsUsed: 0, attempts: 0, failures: 0 });
    expect(formatElapsed(undefined)).toBe("—");
    expect(formatElapsed(65_400)).toBe("1:05");
    expect(formatElapsed(300_000)).toBe("5:00");
  });
});

describe("store stats actions", () => {
  beforeEach(() => useGame.getState().resetAll());
  it("wires BEGIN / submit / hints / guided / restart, and resetAll clears them", () => {
    const g = useGame.getState();
    g.markStarted("olya");
    const t0 = useGame.getState().stats.olya!.startedAt!;
    expect(t0).toBeGreaterThan(0);
    g.markStarted("olya");
    expect(useGame.getState().stats.olya!.startedAt).toBe(t0);
    g.useHint("olya");
    g.useHint("olya");
    expect(useGame.getState().stats.olya!.hintsUsed).toBe(2);
    expect(useGame.getState().hintsUsed.olya).toBe(2);
    g.recordSubmit("olya", false);
    g.recordSubmit("olya", true);
    g.markGuided("olya");
    g.noteRestart("olya");
    const st = useGame.getState().stats.olya!;
    expect(st).toMatchObject({ attempts: 2, failures: 1, guided: true, restarts: 1, hintsUsed: 2 });
    expect(st.completedAt).toBeGreaterThanOrEqual(t0);
    expect(st.elapsedMs).toBe(st.completedAt! - t0);
    useGame.getState().resetAll();
    expect(useGame.getState().stats).toEqual({});
  });
});
