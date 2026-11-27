/**
 * FROZEN CONTRACT — see GAME_CONTRACT.md before changing anything here.
 */
export const FRIEND_IDS = [
  "yaroslav_taiwan",
  "dmitrii",
  "maxim",
  "borys",
  "olya",
  "yaroslav_trader",
  "valeria",
  "myroslav",
  "liya",
] as const;

export type FriendId = (typeof FRIEND_IDS)[number];

export interface GridPosition {
  row: 1 | 2 | 3;
  col: 1 | 2 | 3;
}

/** Result of a mission's pure validator. */
export type ValidationResult = { ok: true } | { ok: false; reason: string };

/** A mission validator: pure, deterministic, unit-testable. Never trusts the UI. */
export type MissionValidator = (evidence: unknown) => ValidationResult;

/** What the hub stores when a mission is completed. */
export interface MissionCompletion {
  missionId: FriendId;
  /** Deterministic completion proof, also usable as a manual completion code. */
  proof: string;
  fragment: string;
  grid: GridPosition;
  memoryId: string;
  mediaRewardId: string;
  completedAt: number;
  /** true when an organizer force-completed it */
  forced?: boolean;
}

export type Hints = readonly [string, string, string];
