import type { MissionValidator } from "@/lib/game-engine/types";
import { replayGame, score, type Shot } from "./tennis";
import { bake, type IngredientId } from "./pie";
import { MAX_LEN, MIN_LEN, MIN_WORDS, wordCount, classifyOffline, isClear, isValidClass, type RavenClass } from "./raven";

export interface ValeriaEvidence {
  v: 2;
  /** the game Valeria won: game index (seeds the dragon) + full shot log per point */
  tennis: { game: number; points: Shot[][] };
  pie: { layers: IngredientId[]; temp: number; minutes: number };
  raven: { message: string; via: "offline" | "ai"; cls: RavenClass };
}

const same = (a: RavenClass, b: RavenClass) =>
  a.feeling === b.feeling &&
  a.names_feeling === b.names_feeling &&
  a.gives_reason === b.gives_reason &&
  a.makes_request === b.makes_request &&
  a.blames === b.blames;

export const validate: MissionValidator = (evidence) => {
  const e = evidence as Partial<ValeriaEvidence> | null;
  if (!e || typeof e !== "object" || e.v !== 2) return { ok: false, reason: "No contract report found." };

  // 1 — tennis: replay every shot against the deterministic dragon and re-score.
  const tn = e.tennis;
  if (!tn || !Number.isInteger(tn.game) || tn.game < 0 || !Array.isArray(tn.points))
    return { ok: false, reason: "The tennis duel was never played." };
  const rep = replayGame(tn.game, tn.points);
  if (!rep.ok) return { ok: false, reason: `Umpire review: ${rep.reason}` };
  const sc = score(rep.winners);
  if (sc.winner !== "V") return { ok: false, reason: `The dragon has not lost the game yet (score: ${sc.call}).` };

  // 2 — pie: re-bake.
  const pie = e.pie;
  if (!pie || !Array.isArray(pie.layers)) return { ok: false, reason: "No pie was baked." };
  const b = bake(pie);
  if (!b.ok) return { ok: false, reason: `The pie failed: ${b.text}` };

  // 3 — raven: structured classification must describe a clear message.
  const r = e.raven;
  if (!r || typeof r.message !== "string") return { ok: false, reason: "No raven was sent." };
  const msg = r.message.trim();
  if (msg.length < MIN_LEN || msg.length > MAX_LEN || wordCount(msg) < MIN_WORDS) return { ok: false, reason: "The raven's letter is too short (or a novel)." };
  if (!isValidClass(r.cls)) return { ok: false, reason: "The raven's letter could not be read." };
  if (r.via === "offline") {
    if (!same(classifyOffline(msg), r.cls)) return { ok: false, reason: "The raven's reading does not match the letter." };
  } else if (r.via !== "ai") return { ok: false, reason: "Unknown raven route." };
  if (r.cls.names_feeling && !r.cls.feeling.trim()) return { ok: false, reason: "Which feeling, exactly?" };
  if (!isClear(r.cls)) {
    const miss = [
      !r.cls.names_feeling && "a named feeling",
      !r.cls.gives_reason && "the reason why",
      !r.cls.makes_request && "what you'd like",
      r.cls.blames && "no blame",
    ].filter(Boolean);
    return { ok: false, reason: `The dragon is still sulking. The message needs: ${miss.join(", ")}.` };
  }
  return { ok: true };
};
