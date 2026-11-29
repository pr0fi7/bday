import { NextResponse } from "next/server";
import { clampStr, llmEnabled, llmText } from "@/lib/llm/server";
import { SNACK_POOL, acceptAiLine, MAX_SNACK_LEN } from "@/missions/valeria/snacks";

/**
 * Optional Claude writer for Valeriia's snack-bribe gag: one NEW line in the same joke logic
 * (the dragon eats the snack; tempted / offended / philosophical; bribes never work, feelings do).
 * Returns {line:null} when Claude is off, fails, or writes something too long / too similar → the client
 * uses its offline no-repeat pool. Flavour only: nothing here affects validation. Never called in e2e.
 */
export const dynamic = "force-dynamic";

const STAGE_CONTEXT: Record<string, string> = {
  tennis: "Right now Valeriia is playing a tennis game against the dragon (it telegraphs its leaps with its tail).",
  kitchen: "Right now Valeriia is baking an apple pie from an old scroll in the hotel kitchen.",
  bridge: "Right now Valeriia is reading a warm card about saying what you feel, before writing the dragon a letter.",
  raven: "Right now Valeriia must write the dragon a letter (how she feels, why, what she'd like, no blame) and send it by raven.",
  done: "The dragon has just read Valeriia's kind, clear letter and is now friendly: the snack is a thank-you, not a bribe. It is happy now.",
};

const SYSTEM =
  "You write ONE short comic line (max 25 words, third person, present tense) for a party game. " +
  "Setting: a sulky but sweet sand-dragon stole the dessert buffet of the Grand Rotana resort in Sharm el-Sheikh because nobody invited it. " +
  "Valeriia, a monster hunter, offers it a snack as a bribe. The dragon ALWAYS eats the snack, and is tempted, offended or philosophical about it, " +
  "but the bribe NEVER works: it keeps the buffet and keeps sulking. The running joke: snacks don't fix feelings, clear honest words do. " +
  "Dry, playful, kind; no meanness toward Valeriia. Output only the line, no quotes, no emoji, no preamble. " +
  "Do not reference real books, films or series characters.";

export async function GET() {
  return NextResponse.json({ enabled: llmEnabled() });
}

export async function POST(req: Request) {
  if (!llmEnabled()) return NextResponse.json({ line: null });
  let body: { snack?: unknown; stage?: unknown; recent?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ line: null }, { status: 400 });
  }
  const snacks = new Set(SNACK_POOL.map((l) => l.snack));
  const snack = clampStr(body.snack, 40);
  if (!snacks.has(snack)) return NextResponse.json({ line: null }, { status: 400 });
  const stage = clampStr(body.stage, 10);
  const recent = Array.isArray(body.recent) ? body.recent.slice(-5).map((r) => clampStr(r, 300)).filter(Boolean) : [];

  const prompt =
    `${STAGE_CONTEXT[stage] ?? ""}\nSnack offered: ${snack}.\n` +
    (recent.length ? `Recent lines (write something clearly DIFFERENT — new image, new angle):\n${recent.map((r) => `- ${r}`).join("\n")}\n` : "") +
    "Write the new line.";
  const raw = await llmText({ system: SYSTEM, messages: [{ role: "user", content: prompt }], maxTokens: 120 });
  const line = acceptAiLine(raw, recent);
  return NextResponse.json({ line: line ? line.slice(0, MAX_SNACK_LEN) : null });
}
