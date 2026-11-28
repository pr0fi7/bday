import { describe, expect, it } from "vitest";
import { NAV_IDLE, caretAllows, historyOf, navigate, type HistNav } from "../ui/history";

const hist = ["one", "two", "three"];

function press(dirs: ("up" | "down")[], draft = "wip") {
  let nav: HistNav = NAV_IDLE;
  let value = draft;
  for (const d of dirs) {
    const r = navigate(hist, nav, value, d);
    if (r) ({ nav, value } = r);
  }
  return { nav, value };
}

describe("borys chat history", () => {
  it("keeps player messages only, collapsing consecutive duplicates", () => {
    expect(
      historyOf([
        { k: "msg", t: "hi" },
        { k: "key", t: "TATAMI" },
        { k: "msg", t: "hi" },
        { k: "msg", t: "/logs" },
        { k: "msg", t: "  " },
        { k: "msg", t: "hi" },
      ]),
    ).toEqual(["hi", "/logs", "hi"]);
  });

  it("↑ recalls newest first and cycles further back, stopping at the oldest", () => {
    expect(press(["up"]).value).toBe("three");
    expect(press(["up", "up"]).value).toBe("two");
    expect(press(["up", "up", "up", "up", "up"]).value).toBe("one");
  });

  it("↓ goes forward and finally restores the draft", () => {
    expect(press(["up", "up", "down"]).value).toBe("three");
    const back = press(["up", "up", "down", "down"]);
    expect(back.value).toBe("wip");
    expect(back.nav.index).toBeNull();
    expect(press(["down"]).value).toBe("wip");
  });

  it("does nothing with an empty history", () => {
    expect(navigate([], NAV_IDLE, "x", "up")).toBeNull();
  });

  it("only on the first/last line, without selection", () => {
    expect(caretAllows("abc", 1, 1, "up")).toBe(true);
    expect(caretAllows("a\nb", 3, 3, "up")).toBe(false);
    expect(caretAllows("a\nb", 1, 1, "up")).toBe(true);
    expect(caretAllows("a\nb", 1, 1, "down")).toBe(false);
    expect(caretAllows("a\nb", 3, 3, "down")).toBe(true);
    expect(caretAllows("abc", 0, 2, "up")).toBe(false);
  });
});
