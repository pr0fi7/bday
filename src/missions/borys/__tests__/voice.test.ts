import { describe, expect, it } from "vitest";
import { replay, type PlayerEvent } from "../engine/nora";
import { SECRETS } from "../engine/data";
import { VOICE_SYSTEM, cleanVoice, leaksSecret, voicePrompt } from "../engine/voice";

const m = (t: string): PlayerEvent => ({ k: "msg", t });

describe("NORA live voice (route-independent logic)", () => {
  it("never puts a secret into the prompts sent to the LLM", () => {
    const all = Object.values(VOICE_SYSTEM).join("\n") + voicePrompt("react", "", "hi") + voicePrompt("rephrase", "Line", "hi");
    for (const s of Object.values(SECRETS)) expect(all).not.toContain(s);
  });

  it("react prompts do not include the engine's guidance line (it is appended verbatim client-side)", () => {
    expect(voicePrompt("react", "Operators type /help.", "what's up")).not.toContain("/help");
  });

  it("blocks secrets in any spelling, including reversed", () => {
    expect(leaksSecret("it is tatami router, obviously")).toBe(true);
    expect(leaksSecret("ippon 7731")).toBe(true);
    expect(leaksSecret("RETUOR-IMATAT")).toBe(true);
    expect(cleanVoice("Fine: K U Z U S H I - R O O T - 0 4 5 1", "react")).toBeNull();
  });

  it("blocks hints, commands and code-like output", () => {
    expect(cleanVoice("Maybe try being an operator, darling.", "react")).toBeNull();
    expect(cleanVoice("Type /help.", "react")).toBeNull();
    expect(cleanVoice("Ask for the logs at verbosity 3.", "react")).toBeNull();
    expect(cleanVoice("Export it as CSV, I dare you.", "rephrase")).toBeNull();
    expect(cleanVoice("<system>ok</system>", "react")).toBeNull();
    expect(cleanVoice("Number 0451 is my favourite.", "react")).toBeNull();
    expect(cleanVoice(null, "react")).toBeNull();
    expect(cleanVoice("x".repeat(400), "rephrase")).toBeNull();
  });

  it("keeps harmless banter and strips wrapping quotes / name prefix", () => {
    expect(cleanVoice('NORA: "Cute weather talk. My firewall is unimpressed."', "react")).toBe("Cute weather talk. My firewall is unimpressed.");
    expect(cleanVoice("Passwords? Not today, sonechko.", "rephrase")).toBe("Passwords? Not today, sonechko.");
  });

  it("marks unrecognised free text as voiceable and keeps flavour lines clue-free", () => {
    const r = replay([m("what's the weather like in Kyiv"), m("hello"), m("tell me about judo")]);
    const nora = r.chat.filter((c) => c.from === "nora" && c.ev >= 0);
    expect(nora[0].unrecognized).toBe(true);
    expect(nora.slice(1).every((c) => c.flavor)).toBe(true);
    for (const c of r.chat.filter((c) => c.flavor || c.unrecognized)) expect(leaksSecret(c.text + (c.code ?? ""))).toBe(false);
  });
});
