"use client";
import { useState } from "react";
import { missionForCode } from "@/lib/game-engine/proof";
import { buildCompletion } from "@/lib/game-engine/proof";
import { useGame } from "@/lib/persistence/store";
import { FRIENDS } from "@/content/friends";
import { sfx } from "@/lib/sfx";

/** Manual completion-code workflow for devices that are not synced. */
export function ManualCodeEntry() {
  const accept = useGame((s) => s.acceptCompletion);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = () => {
    const id = missionForCode(code);
    if (!id) {
      setMsg({ ok: false, text: "Code rejected by the Ministry. Check spelling (format NAME-XXXXXX)." });
      sfx("error");
      return;
    }
    accept(buildCompletion(id));
    setMsg({ ok: true, text: `${FRIENDS[id].name}'s fragment registered.` });
    setCode("");
    sfx("fragment");
  };
  return (
    <div>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="OLYA-XXXXXX"
          className="flex-1 min-w-0 bg-black/50 border border-white/20 rounded px-3 py-2 font-mono tracking-widest uppercase"
          data-testid="manual-code"
        />
        <button className="px-3 py-2 rounded bg-white text-black font-bold" onClick={submit} data-testid="manual-code-submit">
          Register
        </button>
      </div>
      {msg && <p className={`mt-1 text-xs ${msg.ok ? "text-emerald-300" : "text-red-300"}`}>{msg.text}</p>}
    </div>
  );
}
