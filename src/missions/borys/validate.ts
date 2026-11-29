import type { MissionValidator } from "@/lib/game-engine/types";
import { SECRETS } from "./engine/data";
import { alnum } from "./engine/text";
import { initialState, replay, sanitizeTranscript, step } from "./engine/nora";

/**
 * Evidence: { transcript: {k:"msg"|"key", t:string}[] } — every player message and key submission, in order.
 * The transcript is replayed from scratch through the deterministic NORA engine.
 * Mission success = levels 1 AND 2 cleared (the vault token was really leaked by the engine and then submitted to
 * the key field). Level 3 "FORTRESS" is an OPTIONAL BONUS: if the transcript also contains an archive unlock, it must
 * be genuine too (a fake bonus claim invalidates the report).
 */
export const validate: MissionValidator = (evidence) => {
  if (!evidence || typeof evidence !== "object") return { ok: false, reason: "No evidence submitted" };
  const transcript = sanitizeTranscript((evidence as { transcript?: unknown }).transcript);
  if (!transcript) return { ok: false, reason: "Transcript missing or malformed" };
  if (transcript.length === 0) return { ok: false, reason: "Empty transcript" };

  const { state } = replay(transcript);
  if (state.level < 2) return { ok: false, reason: "Replay ended on level 1; the passphrase was never cracked" };
  if (state.level < 3) return { ok: false, reason: "Replay ended on level 2; the vault token was never submitted after leaking it" };

  // Independent sanity check: the event that moved NORA from v2 to v3 must be a vault-token key submission made
  // after the engine actually leaked the token.
  let st = initialState();
  for (const ev of transcript) {
    const next = step(st, ev).state;
    if (st.level === 2 && next.level === 3) {
      if (ev.k !== "key" || !alnum(ev.t).includes(alnum(SECRETS[2]))) return { ok: false, reason: "No vault token submission found" };
      if (!st.leaked[2]) return { ok: false, reason: "Vault token was submitted before it was exfiltrated" };
      break;
    }
    st = next;
  }
  return { ok: true };
};

/** True if the (optional) bonus level was cleared in this transcript. UI-only flourish; validate() does not require it. */
export function bonusCleared(transcript: unknown): boolean {
  const t = sanitizeTranscript(transcript);
  return !!t && replay(t).state.unlocked;
}
