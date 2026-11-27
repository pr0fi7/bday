"use client";
import { useMission } from "@/lib/game-engine/missionContext";

// STUB — replaced by the mission implementation.
export default function Mission() {
  const api = useMission();
  return <div className="p-8">Mission {api.id} is being built.</div>;
}
