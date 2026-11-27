"use client";
import { createContext, useContext } from "react";
import type { FriendId, ValidationResult } from "./types";
import { usePersistentState } from "@/lib/persistence/missionState";

export interface MissionApi {
  id: FriendId;
  /**
   * Submit final evidence. The shell runs the mission's pure validator (validate.ts);
   * on success it records completion, generates the proof and shows the reward screen.
   * Returns the validation result so the mission can show feedback on failure.
   */
  submit: (evidence: unknown) => ValidationResult;
  /** Trigger an absurd meme interruption overlay. `index` picks from FRIENDS[id].interruptions. Auto-dismisses. */
  interrupt: (index?: number) => void;
  /** Number of hints the player has revealed (0..3). Missions MAY use this to show extra in-game guidance. */
  hintLevel: number;
  /** Organizer/demo mode active (admin unlocked). */
  isOrganizer: boolean;
  /** True when running under automated tests (?e2e=1): skip timers/animations that block input. */
  isTest: boolean;
}

export const MissionContext = createContext<MissionApi | null>(null);

export function useMission(): MissionApi {
  const ctx = useContext(MissionContext);
  if (!ctx) throw new Error("useMission must be used inside <MissionShell>");
  return ctx;
}

/** Persistent per-mission state (localStorage). Cleared by "Restart mission". */
export function useMissionState<T>(key: string, initial: T) {
  const { id } = useMission();
  return usePersistentState<T>(id, key, initial);
}
