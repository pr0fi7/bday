import { describe, expect, it, beforeEach } from "vitest";
import { FRIEND_IDS } from "@/lib/game-engine/types";
import { FRAGMENTS, caesarShift, decodedMessage, encryptedMessage, gridInReadingOrder, vaultCode, vaultCodeFromDecoded } from "@/lib/game-engine/cipher";
import { buildCompletion, makeProof, missionForCode, verifyProof } from "@/lib/game-engine/proof";
import { parseLrc, activeLine } from "@/lib/lrc";
import { patchSession, getSession } from "@/lib/session/server";
import { missionRegistry } from "@/missions/registry";
import { FRIENDS } from "@/content/friends";

describe("cipher", () => {
  it("fragment assignments match the organizer table", () => {
    expect(FRAGMENTS.yaroslav_taiwan).toEqual({ fragment: "B", grid: { row: 1, col: 1 } });
    expect(FRAGMENTS.dmitrii).toEqual({ fragment: "R", grid: { row: 1, col: 2 } });
    expect(FRAGMENTS.maxim).toEqual({ fragment: "X", grid: { row: 1, col: 3 } });
    expect(FRAGMENTS.borys).toEqual({ fragment: "P", grid: { row: 2, col: 1 } });
    expect(FRAGMENTS.olya).toEqual({ fragment: "D", grid: { row: 2, col: 2 } });
    expect(FRAGMENTS.yaroslav_trader).toEqual({ fragment: "W", grid: { row: 2, col: 3 } });
    expect(FRAGMENTS.valeria).toEqual({ fragment: "W", grid: { row: 3, col: 1 } });
    expect(FRAGMENTS.myroslav).toEqual({ fragment: "H", grid: { row: 3, col: 2 } });
    expect(FRAGMENTS.liya).toEqual({ fragment: "U", grid: { row: 3, col: 3 } });
  });
  it("every grid cell is used exactly once", () => {
    const cells = new Set(FRIEND_IDS.map((id) => `${FRAGMENTS[id].grid.row}${FRAGMENTS[id].grid.col}`));
    expect(cells.size).toBe(9);
    expect(gridInReadingOrder()[0]).toBe("yaroslav_taiwan");
  });
  it("decodes BRXPDWWHU -> YOUMATTER", () => {
    expect(encryptedMessage()).toBe("BRXPDWWHU");
    expect(decodedMessage()).toBe("YOUMATTER");
    expect(caesarShift("YOUMATTER", 3)).toBe("BRXPDWWHU");
    expect(caesarShift("abc", -3)).toBe("xyz");
  });
  it("vault code is 5108", () => {
    expect(vaultCodeFromDecoded("YOUMATTER")).toBe("5108");
    expect(vaultCode()).toBe("5108");
  });
});

describe("proofs / manual codes", () => {
  it("are unique, verifiable and map back to missions", () => {
    const codes = FRIEND_IDS.map(makeProof);
    expect(new Set(codes).size).toBe(9);
    for (const id of FRIEND_IDS) {
      expect(makeProof(id).startsWith(FRIENDS[id].codePrefix + "-")).toBe(true);
      expect(verifyProof(id, makeProof(id))).toBe(true);
      expect(missionForCode(makeProof(id).toLowerCase())).toBe(id);
    }
    expect(missionForCode("OLYA-AAAAAA")).toBeNull();
    expect(verifyProof("olya", makeProof("dmitrii"))).toBe(false);
  });
  it("completion records carry fragment + grid + ids", () => {
    const c = buildCompletion("olya");
    expect(c).toMatchObject({ missionId: "olya", fragment: "D", grid: { row: 2, col: 2 }, memoryId: "memory:olya", mediaRewardId: "meme:olya" });
  });
});

describe("shared session server", () => {
  const code = "TEST" + Math.floor(Math.random() * 1000);
  beforeEach(async () => {
    await patchSession(code, { reset: true });
  });
  it("accepts only valid proofs", async () => {
    await patchSession(code, { completed: { olya: buildCompletion("olya"), dmitrii: { ...buildCompletion("dmitrii"), proof: "DIMA-FAKE00" } } });
    const s = await getSession(code);
    expect(Object.keys(s.completed)).toEqual(["olya"]);
  });
  it("reset clears and bumps resetAt; uncomplete removes", async () => {
    await patchSession(code, { completed: { olya: buildCompletion("olya"), liya: buildCompletion("liya") }, vaultOpen: true });
    await patchSession(code, { uncomplete: "olya" });
    let s = await getSession(code);
    expect(Object.keys(s.completed)).toEqual(["liya"]);
    expect(s.vaultOpen).toBe(false);
    await patchSession(code, { reset: true });
    s = await getSession(code);
    expect(s.completed).toEqual({});
    expect(s.resetAt).toBeGreaterThan(0);
  });
});

describe("lyrics", () => {
  it("parses LRC and finds active line", () => {
    const l = parseLrc("[00:01.00]a\n[00:03.50]b\nno tag\n[01:00.00][01:02.00]c");
    expect(l.map((x) => x.text)).toEqual(["a", "b", "c", "c"]);
    expect(activeLine(l, 0.5)).toBe(-1);
    expect(activeLine(l, 3.6)).toBe(1);
    expect(activeLine(l, 61)).toBe(2);
  });
});

describe("mission registry", () => {
  it("every mission has 3 hints and a validator rejecting garbage", () => {
    for (const id of FRIEND_IDS) {
      const m = missionRegistry[id];
      expect(m.hints).toHaveLength(3);
      for (const bad of [null, undefined, {}, "win", 42, []]) expect(m.validate(bad).ok).toBe(false);
    }
  });
});
