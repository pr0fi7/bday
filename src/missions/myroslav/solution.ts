/** Organizer/test reference solution (mirrors SOLUTION.md). Not imported by the UI. */
import type { Pt, Role } from "./court";

/** Two-passer reception: OH1 (weak passer, best attacker) stays at the net, the setter hides behind him. */
export const SOLUTION_FORMATION: Partial<Record<Role, Pt>> = {
  OPP: { x: 1.5, y: 1.2 },
  MB1: { x: 4.5, y: 1.2 },
  OH1: { x: 7.5, y: 1 },
  OH2: { x: 2.3, y: 6.2 },
  L: { x: 6.4, y: 6.2 },
  S: { x: 8.3, y: 1.8 },
};
