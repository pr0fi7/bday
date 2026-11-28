"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useGame } from "@/lib/persistence/store";
import { fetchSession } from "@/lib/session/client";
import { normalizeSessionCode } from "@/lib/session/code";

export default function Join() {
  const router = useRouter();
  const setSessionCode = useGame((s) => s.setSessionCode);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("code");
    if (q) setCode(normalizeSessionCode(q));
  }, []);

  const join = async () => {
    const c = normalizeSessionCode(code);
    if (c.length < 3) return setErr("The code is on the TV. It has 4 letters. The AI believes in you.");
    setBusy(true);
    try {
      await fetchSession(c);
      setSessionCode(c);
      router.push("/play");
    } catch {
      setErr("Server unreachable. You can still play in single-device mode and type your completion code on the TV later.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-archive text-white flex items-center justify-center p-4">
      <div className="classified-card w-full max-w-md p-6">
        <div className="font-mono text-xs tracking-[0.3em] text-amber-300">SUSPECT CHECK-IN DESK</div>
        <h1 className="text-2xl font-black mt-1">Enter party code</h1>
        <p className="text-white/60 text-sm mt-1">Shown on the big screen. Please have your passport, your feelings and a charged phone ready.</p>
        <input
          className="mt-4 w-full text-center text-4xl font-mono tracking-[0.5em] uppercase bg-black/50 border border-white/20 rounded-lg p-3 outline-none focus:border-amber-300"
          value={code}
          maxLength={8}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setErr("");
          }}
          onKeyDown={(e) => e.key === "Enter" && join()}
          placeholder="ABCD"
          data-testid="join-code"
          autoFocus
        />
        {err && <p className="text-red-300 text-sm mt-2">{err}</p>}
        <button className="mt-4 w-full py-3 rounded-lg bg-amber-300 text-black font-black disabled:opacity-50" onClick={join} disabled={busy} data-testid="join-submit">
          {busy ? "CHECKING DOCUMENTS…" : "JOIN THE INVESTIGATION"}
        </button>
        <button
          className="mt-3 w-full py-2 rounded-lg border border-white/20 text-sm text-white/70"
          onClick={() => {
            setSessionCode(null);
            router.push("/play");
          }}
          data-testid="join-offline"
        >
          Play on this device only (no sync)
        </button>
      </div>
    </main>
  );
}
