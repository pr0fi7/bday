import type { MissionValidator } from "@/lib/game-engine/types";
import { MEMORIES, type Memory } from "./content";
import { BLITZ_ID, ENVELOPES, validBlitzDraw } from "./puzzles";
import { SECTORS, envelopeQuestion, gameOver, isAnswered, isClosed, type Records } from "./chgk";
import { isPinCorrect } from "./geo";
import { isOrderCorrect } from "./timeline";

/** Evidence submitted when the archive is sealed. Everything is re-checked from scratch. */
export interface LiyaEvidence {
  /**
   * round-table sector id -> record. Envelopes carry the drawn question id (`q`) + answer, the blitz its
   * three drawn ids (`qs`) + answers; the validator re-checks each answer against puzzles.ts.
   */
  chgk: Records;
  /** memory id -> pinned position */
  pins: Record<string, { lat: number; lon: number }>;
  /** memory ids, oldest → newest */
  order: string[];
}

export function validateWith(memories: Memory[], evidence: unknown) {
  if (!evidence || typeof evidence !== "object") return { ok: false as const, reason: "No evidence submitted." };
  const e = evidence as Partial<LiyaEvidence>;
  if (memories.length !== 4) return { ok: false as const, reason: "Content error: exactly four memories are required." };
  const rec = (e.chgk && typeof e.chgk === "object" ? e.chgk : {}) as Records;
  for (const env of ENVELOPES) {
    if (!envelopeQuestion(env.id, rec[env.id]))
      return { ok: false as const, reason: `${env.title} holds no valid question of its theme — its postcard is still sealed.` };
    if (!isAnswered(env.id, rec[env.id])) return { ok: false as const, reason: `${env.title} was never answered correctly — its postcard is still sealed.` };
  }
  const drawn = ENVELOPES.map((env) => rec[env.id]?.q);
  if (new Set(drawn).size !== drawn.length) return { ok: false as const, reason: "The same question was drawn for two envelopes." };
  const blitz = rec[BLITZ_ID];
  if (blitz && !validBlitzDraw(blitz.qs)) return { ok: false as const, reason: "Блиц: the drawn questions are not three distinct blitz questions." };
  if (!gameOver(rec)) {
    const left = SECTORS.filter((s) => !isClosed(s.id, rec[s.id])).map((s) => s.label);
    return { ok: false as const, reason: `The round table is not finished: ${left.join(", ")} still in play.` };
  }
  const pins = (e.pins && typeof e.pins === "object" ? e.pins : {}) as Record<string, unknown>;
  for (const m of memories) {
    if (!pins[m.id]) return { ok: false as const, reason: `Postcard “${m.title}” has not been pinned on the map.` };
    if (!isPinCorrect(m, pins[m.id])) return { ok: false as const, reason: `Postcard “${m.title}” is pinned in the wrong place.` };
  }
  if (!isOrderCorrect(memories, e.order)) return { ok: false as const, reason: "The photo timeline is not in chronological order." };
  return { ok: true as const };
}

export const validate: MissionValidator = (evidence) => validateWith(MEMORIES, evidence);
