import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { FRIEND_IDS } from "@/lib/game-engine/types";
import { STORY } from "@/content/story";

export const dynamic = "force-dynamic";

/** Organizer-only: the exact solution (src/missions/<id>/SOLUTION.md) of every mission. Requires the PIN header. */
export async function GET(req: Request) {
  if (req.headers.get("x-organizer-pin") !== STORY.organizerPin) return NextResponse.json({ error: "organizer only" }, { status: 403 });
  const out: Record<string, string> = {};
  await Promise.all(
    FRIEND_IDS.map(async (id) => {
      try {
        out[id] = await fs.readFile(path.join(process.cwd(), "src", "missions", id, "SOLUTION.md"), "utf8");
      } catch {
        out[id] = "";
      }
    }),
  );
  return NextResponse.json({ solutions: out }, { headers: { "Cache-Control": "no-store" } });
}
