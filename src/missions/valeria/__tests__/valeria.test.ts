import { describe, expect, it } from "vitest";
import { validate, type ValeriaEvidence } from "../validate";
import { MAX_RALLY, GAME_TO, lungeLane, poseFor, replayGame, score, shotResult, type Lane, type Shot, type Side } from "../tennis";
import { bake } from "../pie";
import { MIN_WORDS, aiConsistent, classifyOffline, isClear, letterFeedback, wordCount } from "../raven";
import { hints, guide } from "../hints";

/** Plays one game: `strategy` picks the aim from the pose. Returns the shot log until the game ends. */
function play(game: number, strategy: (lunge: Lane, at: Lane) => Shot): Shot[][] {
  const points: Shot[][] = [];
  const winners: Side[] = [];
  while (!score(winners).winner && points.length < 40) {
    const cur: Shot[] = [];
    for (;;) {
      const pose = poseFor(game, points.length, cur.length, cur.length ? cur[cur.length - 1].aim : null);
      const shot = strategy(lungeLane(pose), pose.at);
      cur.push(shot);
      const r = shotResult(pose, shot, points.length);
      if (r === "winner") { winners.push("V"); break; }
      if (r === "out" || r === "smash") { winners.push("D"); break; }
      if (cur.length >= MAX_RALLY) { winners.push("V"); break; }
    }
    points.push(cur);
  }
  return points;
}
const smart = (lunge: Lane): Shot => ({ aim: (lunge === 0 ? 2 : 0) as Lane, t: 50 });

const MSG = "I feel sad because the dessert buffet vanished right before our party. I'd like you to bring it back and join us.";

function good(): ValeriaEvidence {
  return {
    v: 2,
    tennis: { game: 0, points: play(0, smart) },
    pie: { layers: ["pastry", "apples", "cinnamon", "sugar", "lattice"], temp: 180, minutes: 45 },
    raven: { message: MSG, via: "offline", cls: classifyOffline(MSG) },
  };
}

describe("tennis scoring", () => {
  it("short game: first to 3, sudden death at 2–2 (no deuce loop)", () => {
    expect(GAME_TO).toBe(3);
    expect(score([]).call).toBe("0–0");
    expect(score(["V"]).call).toBe("1–0");
    expect(score(["V", "V"]).call).toBe("Game point Valeriia");
    expect(score(["V", "V", "D", "D"]).call).toBe("Deciding point");
    expect(score(["V", "V", "D", "D", "V"]).call).toBe("Game Valeriia");
    expect(score(["V", "V", "D", "D", "D"]).winner).toBe("D");
    expect(score(["V", "V", "V"]).winner).toBe("V");
  });
  it("no rally lasts longer than MAX_RALLY shots, so a game is at most 5 points × 4 shots", () => {
    expect(MAX_RALLY).toBeLessThanOrEqual(4);
  });
  it("a wagging tail means a leap all the way to that side", () => {
    expect(lungeLane({ at: 0, tail: 1 })).toBe(2);
    expect(lungeLane({ at: 2, tail: -1 })).toBe(0);
    expect(lungeLane({ at: 1, tail: -1 })).toBe(0);
    expect(lungeLane({ at: 1, tail: 0 })).toBe(1);
  });
  it("green zone tightens a little after the warm-up point", () => {
    const pose = { at: 0 as Lane, tail: 0 as const };
    expect(shotResult(pose, { aim: 2, t: 27 }, 0)).toBe("winner");
    expect(shotResult(pose, { aim: 2, t: 27 }, 1)).toBe("out");
    expect(shotResult(pose, { aim: 2, t: 31 }, 1)).toBe("winner");
  });
  it("tail tells lunge direction; the warm-up point is calm", () => {
    expect(poseFor(0, 0, 0, null).tail).toBe(0);
    const tails = new Set(Array.from({ length: 30 }, (_, p) => poseFor(3, p + 1, 0, null).tail));
    expect(tails.size).toBeGreaterThan(1);
  });
  it("smart play wins every seed; hitting at the dragon loses", () => {
    for (let g = 0; g < 20; g++) {
      const r = replayGame(g, play(g, smart));
      expect(r.ok && score(r.winners).winner).toBe("V");
    }
    const at = play(0, (l) => ({ aim: l, t: 50 }));
    const r = replayGame(0, at);
    expect(r.ok && score(r.winners).winner).toBe("D");
  });
  it("ignoring the tail costs points", () => {
    // aims away from where the dragon STANDS, ignoring the lunge
    let lost = 0;
    for (let g = 0; g < 10; g++) {
      const r = replayGame(g, play(g, (_l, at) => ({ aim: (at === 0 ? 2 : 0) as Lane, t: 50 })));
      if (r.ok) lost += r.winners.filter((w) => w === "D").length;
    }
    expect(lost).toBeGreaterThan(3);
  });
  it("random swatting rarely wins (not luck)", () => {
    let wins = 0;
    let k = 7;
    const rnd = () => ((k = (k * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let g = 0; g < 40; g++) {
      const r = replayGame(g, play(g, () => ({ aim: Math.floor(rnd() * 3) as Lane, t: 50 })));
      if (r.ok && score(r.winners).winner === "V") wins++;
    }
    expect(wins).toBeLessThan(28);
  });
});

describe("pie", () => {
  it("bakes the legendary pie; middle order is free", () => {
    expect(bake({ layers: ["pastry", "sugar", "apples", "cinnamon", "lattice"], temp: 190, minutes: 40 }).ok).toBe(true);
  });
  it.each([
    [["pastry", "apples", "cinnamon", "salt", "lattice"], 180, 45, "salt"],
    [["apples", "pastry", "cinnamon", "sugar", "lattice"], 180, 45, "base"],
    [["pastry", "apples", "lattice", "cinnamon", "sugar"], 180, 45, "crown"],
    [["pastry", "apples", "cinnamon", "lattice"], 180, 45, "missing-sugar"],
    [["pastry", "apples", "apples", "cinnamon", "sugar", "lattice"], 180, 45, "extra"],
    [["pastry", "apples", "cinnamon", "sugar", "lattice"], 250, 45, "hot"],
    [["pastry", "apples", "cinnamon", "sugar", "lattice"], 180, 15, "short"],
  ] as const)("rejects %j %d %d", (layers, temp, minutes, code) => {
    const v = bake({ layers: [...layers], temp, minutes });
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.code).toBe(code);
  });
});

const SINCERE = [
  "Dear dragon, I'm really sad that the desserts are gone. Could you give them back?",
  "hey dragon. honestly i feel kinda upset, the party isnt the same without dessert. can u bring it back pls",
  "Dragon, I'm disappointed. We planned this party for weeks and now there's no cake. I'd really like the buffet back - and you're welcome to join.",
  "I was so excited for dessert and now I feel let down. Would you give it back? You can have a slice too.",
  "We feel sad about the missing buffet. Please bring it back, you can join us.",
  "I feel stupid for not inviting you. I'm sorry you felt left out. Come join us and bring the cake back?",
  "It makes me sad to see the empty tables. Give the buffet back and let's share it.",
  "I'm worried the party will be ruined without dessert. I hope you can return it.",
  "I feel bad that nobody invited you, so I get why you did it. Bring the desserts back and join us at the pool?",
  "Honestly I'm a bit heartbroken, the apple pie was the highlight. Return it please and we'll save you a piece",
  "I'm not blaming you, it isn't your fault. I just feel sad the party has no dessert. Could you bring it back?",
  "Hi dragon! I'm sorry you never got an invite, that must have been lonely. I'd love it if you joined us and brought the buffet back.",
  "dragon i miss the apple pie so much, it was my favourite thing here. pls give it back and we can eat it together",
  "When the buffet disappeared I felt really sad. Can we share it together?",
];
const JUNK = [
  "asdf asdf asdf asdf asdf asdf",
  "Give back the buffet you stupid lizard!!!",
  "The buffet was stolen at 14:00 by a dragon. Return it.",
  "I love Nutella. Can you bring the pie?",
  "happy sad angry because because please please",
  "I feel sad. Please return the buffet.",
  "I feel sad because the buffet is gone and the party is ruined.",
  "I'm upset because you're a greedy lizard. Give it back.",
  "I feel angry because it's all your fault. Please give it back.",
];

describe("raven classifier", () => {
  it.each(SINCERE)("accepts a sincere natural letter: %s", (m) => {
    expect(isClear(classifyOffline(m))).toBe(true);
    expect(wordCount(m)).toBeGreaterThanOrEqual(MIN_WORDS);
  });
  it.each(JUNK)("rejects junk / incomplete: %s", (m) => expect(isClear(classifyOffline(m))).toBe(false));
  it.each([
    "Мені сумно, бо буфет зник. Поверни його, будь ласка.",
    "Мне грустно, потому что торт пропал. Верни его, пожалуйста.",
    "I feel left out when nobody tells me things. Please join us.",
    "Dragon, I'm worried about you and a bit sad. Nobody invited you, I get it. Would you like to come to the party with us?",
    "I miss the desserts, we were so looking forward to the party tonight. Would you share them with us?",
  ])("accepts other natural phrasings / Ukrainian / Russian: %s", (m) => expect(isClear(classifyOffline(m))).toBe(true));
  it("rejects Ukrainian blame", () => expect(classifyOffline("Ти завжди все крадеш, дурний дракон. Поверни буфет.").blames).toBe(true));
  it("feedback says what is already there and suggests the rest gently", () => {
    const f = letterFeedback("I feel sad. Please return the buffet.", classifyOffline("I feel sad. Please return the buffet."));
    expect(f.find((p) => p.key === "names_feeling")!.ok).toBe(true);
    expect(f.find((p) => p.key === "names_feeling")!.note).toContain("sad");
    expect(f.find((p) => p.key === "gives_reason")!.ok).toBe(false);
    const b = letterFeedback("You always steal. I feel sad. Give it back.", classifyOffline("You always steal. I feel sad. Give it back."));
    expect(b.find((p) => p.key === "no_blame")!.note).toContain("you always");
  });
  it("keyword spam is too short to fly", () => expect(wordCount("sad because please i")).toBeLessThan(MIN_WORDS));
  it("accepts a clear message", () => {
    expect(isClear(classifyOffline(MSG))).toBe(true);
    expect(isClear(classifyOffline("I'm really lonely when nobody invites me. Could you please return the pie and come to the beach with us?"))).toBe(true);
  });
  it("flags missing parts and blame", () => {
    expect(classifyOffline("Give back the buffet now please, it is ours.").names_feeling).toBe(false);
    expect(classifyOffline("I feel angry. Please return it.").gives_reason).toBe(false);
    expect(classifyOffline("I feel sad because the buffet is gone.").makes_request).toBe(false);
    expect(classifyOffline("I feel angry because you always steal things. Give it back please.").blames).toBe(true);
    expect(classifyOffline("Here is a Nutella stick, now give me the buffet").names_feeling).toBe(false);
  });
});

describe("validate", () => {
  it("accepts the winning evidence", () => expect(validate(good())).toEqual({ ok: true }));
  it("rejects garbage", () => expect(validate(null).ok).toBe(false));
  it("rejects a lost or unfinished tennis game", () => {
    const e = good();
    e.tennis.points = e.tennis.points.slice(0, 2);
    expect(validate(e).ok).toBe(false);
    const e2 = good();
    e2.tennis.points = play(0, (l) => ({ aim: l, t: 50 }));
    expect(validate(e2).ok).toBe(false);
  });
  it("rejects bad timing forged as winners", () => {
    const e = good();
    e.tennis.points = e.tennis.points.map((p) => p.map((s) => ({ ...s, t: 95 })));
    expect(validate(e).ok).toBe(false);
  });
  it("rejects a log replayed against a different game seed", () => {
    const e = good();
    let anyFail = false;
    for (let g = 1; g < 8; g++) if (!validate({ ...e, tennis: { ...e.tennis, game: g } }).ok) anyFail = true;
    expect(anyFail).toBe(true);
  });
  it("rejects a bad pie", () => {
    const e = good();
    e.pie.layers = ["pastry", "apples", "cinnamon", "salt", "lattice"];
    expect(validate(e).ok).toBe(false);
  });
  it("rejects a forged offline classification", () => {
    const e = good();
    const m = "Give me back the buffet right now.";
    e.raven = { message: m + " ".repeat(5), via: "offline", cls: { feeling: "sad", names_feeling: true, gives_reason: true, makes_request: true, blames: false } };
    expect(validate(e).ok).toBe(false);
  });
  it("accepts an AI reading only when it is consistent with the text", () => {
    const e = good();
    const clear = { feeling: "", names_feeling: true, gives_reason: true, makes_request: true, blames: false };
    // offline can't read this (made-up dialect words) — the AI's feeling word must appear in the letter
    const m = "Dragonе, minu tunne on kurb, sest buffet kadus ära enne pidu. Palun too see tagasi.";
    e.raven = { message: m, via: "ai", cls: { ...clear, feeling: "kurb" } };
    expect(validate(e).ok).toBe(true);
    // a crafted "AI said clear" on a letter that isn't one is refused
    e.raven = { message: "The buffet was stolen at noon by a dragon, return it right now.", via: "ai", cls: { ...clear, feeling: "sad" } };
    expect(validate(e).ok).toBe(false);
    expect(aiConsistent("You always steal everything. I feel kurb. Give it back now please.", { ...clear, feeling: "kurb" })).toBe(false);
    e.raven = { message: m, via: "ai", cls: { ...clear, feeling: "kurb", blames: true } };
    expect(validate(e).ok).toBe(false);
  });
  it("re-reads offline letters instead of trusting the submitted reading", () => {
    const e = good();
    e.raven = { ...e.raven, cls: { feeling: "x", names_feeling: false, gives_reason: false, makes_request: false, blames: true } };
    expect(validate(e).ok).toBe(true);
  });
});

describe("hints and guide", () => {
  it("3 hints, 3–7 guide steps", () => {
    expect(hints).toHaveLength(3);
    expect(guide.length).toBeGreaterThanOrEqual(3);
    expect(guide.length).toBeLessThanOrEqual(7);
  });
});

describe("snack pool", () => {
  it("has at least 60 distinct lines", async () => {
    const { SNACK_POOL } = await import("../snacks");
    expect(new Set(SNACK_POOL.map((l) => l.text)).size).toBeGreaterThanOrEqual(60);
    expect(SNACK_POOL.length).toBe(new Set(SNACK_POOL.map((l) => l.text)).size);
  });

  it("never repeats until every line for the stage was served, and survives a JSON round-trip (reload)", async () => {
    const { SNACK_POOL, drawSnack, newDeck } = await import("../snacks");
    const fitting = SNACK_POOL.filter((l) => !l.stage || l.stage === "kitchen").length;
    let deck = newDeck(42);
    const seen = new Set<string>();
    for (let i = 0; i < fitting; i++) {
      const r = drawSnack(JSON.parse(JSON.stringify(deck)), "kitchen");
      expect(seen.has(r.line.text)).toBe(false);
      expect(!r.line.stage || r.line.stage === "kitchen").toBe(true);
      seen.add(r.line.text);
      deck = r.deck;
    }
    // pool exhausted for this stage → recycles instead of failing
    const again = drawSnack(deck, "kitchen");
    expect(seen.has(again.line.text)).toBe(true);
    expect(again.deck.recent.length).toBe(5);
  });

  it("only serves friendly lines after the letter", async () => {
    const { drawSnack, newDeck } = await import("../snacks");
    let deck = newDeck(7);
    for (let i = 0; i < 10; i++) {
      const r = drawSnack(deck, "done");
      expect(r.line.stage).toBe("done");
      deck = r.deck;
    }
  });

  it("guards AI lines: length, near-repeats, and 'the bribe worked'", async () => {
    const { acceptAiLine } = await import("../snacks");
    const recent = ["The dragon snatches the Nutella & Go, dips every stick at once, and keeps sulking."];
    expect(acceptAiLine("The dragon snatches the Nutella & Go, dips every stick at once, and keeps on sulking.", recent)).toBeNull();
    expect(acceptAiLine("x".repeat(300), recent)).toBeNull();
    expect(acceptAiLine(42, recent)).toBeNull();
    expect(acceptAiLine("The dragon eats the Twix and returns the buffet with a happy little flame.", recent)).toBeNull();
    expect(acceptAiLine("\"The dragon balances the Twix on its nose, eats it, and files your bribe under 'cute but no'.\"", recent)).toBe(
      "The dragon balances the Twix on its nose, eats it, and files your bribe under 'cute but no'.",
    );
  });

  it("bridge card and stage III goal describe the same letter", async () => {
    const { BRIDGE, RAVEN_GOAL } = await import("../bridge");
    expect(BRIDGE.recipe.length).toBe(4);
    for (const w of ["feeling", "why", "like", "blame"]) expect(RAVEN_GOAL.toLowerCase()).toContain(w);
  });
});
