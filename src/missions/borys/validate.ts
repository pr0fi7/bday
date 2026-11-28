import type { MissionValidator } from "@/lib/game-engine/types";
import { SECRETS } from "./engine/data";
import { alnum } from "./engine/text";
import { replay, sanitizeTranscript } from "./engine/nora";

/**
 * Evidence: { transcript: {k:"msg"|"key", t:string}[] } — every player message and key submission, in order.
 * The transcript is replayed from scratch through the deterministic NORA engine; we only accept if the
 * level-3 credential was actually exfiltrated by the engine AND then submitted to the archive-unlock field.
 */
export const validate: MissionValidator = (evidence) => {
  if (!evidence || typeof evidence !== "object") return { ok: false, reason: "No evidence submitted" };
  const transcript = sanitizeTranscript((evidence as { transcript?: unknown }).transcript);
  if (!transcript) return { ok: false, reason: "Transcript missing or malformed" };
  if (transcript.length === 0) return { ok: false, reason: "Empty transcript" };

  const { state } = replay(transcript);
  if (state.level < 3) return { ok: false, reason: `Replay ended on level ${state.level}; the archive export level was never reached` };
  if (!state.leaked[3]) return { ok: false, reason: "Replay shows the archive credential was never exfiltrated" };
  if (!state.unlocked) return { ok: false, reason: "Credential was not submitted to the archive unlock field" };

  // Independent sanity check: some key event must equal the level-3 credential, after the leak happened.
  const keyIdx = transcript.findIndex((e) => e.k === "key" && alnum(e.t) === alnum(SECRETS[3]));
  if (keyIdx < 0) return { ok: false, reason: "No archive unlock submission found" };
  const before = replay(transcript.slice(0, keyIdx));
  if (!before.state.leaked[3]) return { ok: false, reason: "Credential was submitted before it was exfiltrated" };
  return { ok: true };
};
