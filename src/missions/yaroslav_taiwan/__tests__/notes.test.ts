import { describe, expect, it } from "vitest";
import { NOTES_EDIT, NOTES_ROUTE, PATIENCE, TARGET_TRANSITIONS, TRANSITIONS, noteText } from "../data";

describe("director's notes", () => {
  const all = [...NOTES_ROUTE, ...NOTES_EDIT];
  it("every word has pinyin; some (not all) have English", () => {
    const words = all.flat().filter((t) => typeof t !== "string");
    expect(words.every((w) => typeof w !== "string" && w.py.length > 0)).toBe(true);
    const hard = new Set(words.filter((w) => typeof w !== "string" && w.en).map((w) => (w as { t: string }).t));
    expect(hard.size).toBeGreaterThan(PATIENCE); // the patience jar forces choices
    expect(hard.size).toBeLessThan(words.length / 2);
  });
  it("notes agree with the validator's numbers and transitions", () => {
    const edit = NOTES_EDIT.map(noteText);
    expect(edit[0]).toContain("二號出口");
    expect(edit[0]).toContain("兩秒");
    expect(edit[1]).toContain("第三秒");
    expect(edit[1]).toContain("四秒");
    expect(edit[2]).toContain("兩秒半");
    expect(edit[3]).toContain("三秒");
    const zh = (id: string) => TRANSITIONS.find((t) => t.id === id)!.zh;
    expect(edit[1]).toContain(zh(TARGET_TRANSITIONS[0]));
    expect(edit[2]).toContain(zh(TARGET_TRANSITIONS[1]));
    expect(edit[3]).toContain(zh(TARGET_TRANSITIONS[2]));
    expect(edit[4]).toContain("星星");
    expect(NOTES_ROUTE.map(noteText).join("")).toContain("珍珠奶茶");
  });
});
