import type { MissionValidator } from "@/lib/game-engine/types";
import { MEMORIES, type Memory } from "./content";
import { BLITZ_ID, validBlitzDraw } from "./puzzles";
import { SECTORS, envelopeQuestion, gameOver, isClosed, type Records } from "./chgk";
import { POSTCARD_SPOTS } from "./apartment";
import { isPinCorrect } from "./geo";
import { isOrderCorrect } from "./timeline";

/** Evidence submitted when the archive is sealed. Everything is re-checked from scratch. */
export interface LiyaEvidence {
  /**
   * round-table sector id -> record. The envelope carries the drawn question id (`q`) + answer, the blitz its
   * three drawn ids (`qs`) + answers, the black box the spot id of the object; re-checked against puzzles.ts.
   */
  chgk: Records;
  /** spots searched in the flat (the hunt's postcard must have been found) */
  searched: string[];
  /** memory id -> pinned position */
  pins: Record<string, { lat: number; lon: number }>;
  /** memory ids, oldest → newest */
  order: string[];
}

const fail = (reason: string) => ({ ok: false as const, reason });

export function validateWith(memories: Memory[], evidence: unknown) {
  if (!evidence || typeof evidence !== "object") return fail("No evidence submitted.");
  const e = evidence as Partial<LiyaEvidence>;
  if (memories.length !== 4) return fail("Content error: exactly four memories are required.");
  const searched = Array.isArray(e.searched) ? e.searched : [];
  for (const s of POSTCARD_SPOTS) {
    if (!searched.includes(s.id)) return fail(`The postcard hidden in the ${s.label.toLowerCase()} was never found.`);
  }
  const rec = (e.chgk && typeof e.chgk === "object" ? e.chgk : {}) as Records;
  for (const s of SECTORS) {
    if (s.kind === "envelope" && !envelopeQuestion(s.id, rec[s.id])) return fail("The envelope holds no valid question — its postcard is still sealed.");
    if (s.kind === "blitz" && rec[BLITZ_ID] && !validBlitzDraw(rec[BLITZ_ID]?.qs)) return fail("Блиц: the drawn questions are not three distinct blitz questions.");
    if (!isClosed(s.id, rec[s.id])) return fail(`The round table is not finished: ${s.label} is still in play — its postcard is sealed.`);
  }
  if (!gameOver(rec)) return fail("The round table is not finished.");
  const pins = (e.pins && typeof e.pins === "object" ? e.pins : {}) as Record<string, unknown>;
  for (const m of memories) {
    if (!pins[m.id]) return fail(`Postcard “${m.title}” has not been pinned on the map.`);
    if (!isPinCorrect(m, pins[m.id], memories)) return fail(`Postcard “${m.title}” is pinned in the wrong place.`);
  }
  if (!isOrderCorrect(memories, e.order)) return fail("The photo timeline is not in chronological order.");
  return { ok: true as const };
}

export const validate: MissionValidator = (evidence) => validateWith(MEMORIES, evidence);
