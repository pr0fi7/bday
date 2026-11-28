import type { MissionValidator } from "@/lib/game-engine/types";
import { checkEdit, checkRoute, type Evidence } from "./logic";

/** Pure validator: re-checks the scouted route and the whole edit from raw evidence. */
export const validate: MissionValidator = (evidence) => {
  if (!evidence || typeof evidence !== "object") return { ok: false, reason: "No project file submitted." };
  const e = evidence as Partial<Evidence>;
  const routeErr = checkRoute(e.route);
  if (routeErr) return { ok: false, reason: `MAP: ${routeErr}` };
  const editErr = checkEdit({ timeline: e.timeline ?? [], transitions: e.transitions ?? [] });
  if (editErr) return { ok: false, reason: `EDIT: ${editErr}` };
  return { ok: true };
};
