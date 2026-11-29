"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useGame } from "@/lib/persistence/store";
import { fetchSession, setRole } from "@/lib/session/client";
import { normalizeSessionCode } from "@/lib/session/code";
import { Pixel } from "@/components/pixel/Pixel";

export default function Join() {
  const router = useRouter();
  const setSessionCode = useGame((s) => s.setSessionCode);
  const current = useGame((s) => s.sessionCode);
  const [closed, setClosed] = useState(false);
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
      const { state } = await fetchSession(c);
      // closed joining only stops NEW phones; a phone already in this party may always come back
      if (state.joinOpen === false && current !== c) {
        setClosed(true);
        return;
      }
      setSessionCode(c);
      setRole("player");
      router.replace("/play");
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
            setClosed(false);
          }}
          onKeyDown={(e) => e.key === "Enter" && join()}
          placeholder="ABCD"
          data-testid="join-code"
          autoFocus
        />
        {err && <p className="text-stamp text-sm mt-2">{err}</p>}
        {closed && (
          <p className="text-phosphor text-sm mt-2" data-testid="join-closed">
            The check-in desk is closed for now — the investigation is already under way. Ask the host to reopen joining, or help a friend with their mission!
          </p>
        )}
        <button className="btn btn-primary mt-4 w-full !py-3" onClick={join} disabled={busy} data-testid="join-submit">
          {busy ? "CHECKING DOCUMENTS…" : "JOIN THE INVESTIGATION"}
        </button>
        <button
          className="btn btn-ghost mt-3 w-full !normal-case !tracking-normal !font-sans !font-normal !text-sm"
          onClick={() => {
            setSessionCode(null);
            setRole("player");
            router.replace("/play");
          }}
          data-testid="join-offline"
        >
          Play on this device only (no sync)
        </button>
        <p className="text-xs text-muted mt-4 leading-snug" data-testid="join-fallback">
          Can&apos;t connect? Finish your mission and read your completion code to the host.
        </p>
      </div>
    </main>
  );
}
