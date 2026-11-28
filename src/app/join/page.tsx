"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useGame } from "@/lib/persistence/store";
import { fetchSession } from "@/lib/session/client";
import { normalizeSessionCode } from "@/lib/session/code";
import { Pixel } from "@/components/pixel/Pixel";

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
    <main className="min-h-screen bg-archive text-fg flex items-center justify-center p-4">
      <div className="classified-card w-full max-w-md p-6">
        <div className="flex items-center gap-3">
          <Pixel sprite="folder" scale={3} />
          <div>
            <div className="label text-stamp">Suspect check-in desk</div>
            <h1 className="display-title text-3xl mt-1">Enter party code</h1>
          </div>
        </div>
        <p className="text-muted text-sm mt-3">Shown on the big screen. Please have your passport, your feelings and a charged phone ready.</p>
        <input
          className="input mt-4 w-full text-center text-4xl font-display font-bold tracking-[0.4em] uppercase p-3"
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
        {err && <p className="text-stamp text-sm mt-2">{err}</p>}
        <button className="btn btn-primary mt-4 w-full !py-3" onClick={join} disabled={busy} data-testid="join-submit">
          {busy ? "CHECKING DOCUMENTS…" : "JOIN THE INVESTIGATION"}
        </button>
        <button
          className="btn btn-ghost mt-3 w-full !normal-case !tracking-normal !font-sans !font-normal !text-sm"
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
