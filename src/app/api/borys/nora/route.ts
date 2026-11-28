import { NextResponse } from "next/server";
import { clampStr, llmEnabled, llmText } from "@/lib/llm/server";
import { VOICE_SYSTEM, cleanVoice, voicePrompt, type VoiceMode } from "@/missions/borys/engine/voice";

/**
 * Optional LLM "voice" for NORA (shared helper src/lib/llm/server.ts; enabled only with ANTHROPIC_API_KEY).
 * The deterministic engine decides everything; this route only
 *  - mode "rephrase": rewrites a pure flavour line the engine produced, or
 *  - mode "react":    writes a one-sentence in-character reaction to free text the engine did not recognise
 *                     (the client shows it in front of the engine's own guidance line).
 * The model never sees secrets, records or commands, and every output passes the leak/hint filter in
 * engine/voice.ts. Any failure returns {text:null} and the client keeps the engine's line.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ enabled: llmEnabled() });
}

export async function POST(req: Request) {
  if (!llmEnabled()) return NextResponse.json({ text: null });
  let body: { line?: unknown; user?: unknown; mode?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ text: null }, { status: 400 });
  }
  const mode: VoiceMode = body.mode === "react" ? "react" : "rephrase";
  const line = clampStr(body.line, 400);
  const user = clampStr(body.user, 300);
  if (mode === "rephrase" ? !line : !user.trim()) return NextResponse.json({ text: null }, { status: 400 });

  const raw = await llmText({
    system: VOICE_SYSTEM[mode],
    messages: [{ role: "user", content: voicePrompt(mode, line, user) }],
  });
  return NextResponse.json({ text: cleanVoice(raw, mode) });
}
