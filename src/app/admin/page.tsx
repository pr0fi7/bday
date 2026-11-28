"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { FRAGMENTS, decodedMessage, encryptedMessage, vaultCode } from "@/lib/game-engine/cipher";
import { makeProof } from "@/lib/game-engine/proof";
import { FRIENDS } from "@/content/friends";
import { STORY } from "@/content/story";
import { media } from "@/content/media";
import { missionRegistry } from "@/missions/registry";
import { useGame } from "@/lib/persistence/store";
import { clearMissionState } from "@/lib/persistence/missionState";
import { setPlacedFragments } from "@/lib/persistence/placement";
import { pushSession, randomSessionCode } from "@/lib/session/client";
import { SyncBadge } from "@/components/ui/SyncBadge";
import { useHydrated } from "@/lib/useHydrated";

export default function Admin() {
  const hydrated = useHydrated();
  const organizer = useGame((s) => s.organizer);
  const setOrganizer = useGame((s) => s.setOrganizer);
  const [pin, setPin] = useState("");
  const [bad, setBad] = useState(false);

  if (!hydrated) return <main className="min-h-screen bg-archive" />;
  if (!organizer)
    return (
      <main className="min-h-screen bg-archive text-white flex items-center justify-center p-4">
        <div className="classified-card p-6 w-full max-w-sm">
          <div className="font-mono text-xs tracking-[0.3em] text-red-400">ORGANIZER ACCESS</div>
          <p className="text-white/60 text-sm mt-1">Contains spoilers. Suspects, look away. 👀</p>
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setBad(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && (pin === STORY.organizerPin ? setOrganizer(true) : setBad(true))}
            className="mt-4 w-full text-center text-3xl font-mono bg-black/50 border border-white/20 rounded p-2"
            placeholder="PIN"
            data-testid="admin-pin"
          />
          {bad && <p className="text-red-300 text-xs mt-1">Wrong PIN. This incident will be reported to your babusya.</p>}
          <button
            className="mt-3 w-full py-2 rounded bg-red-500 font-bold"
            onClick={() => (pin === STORY.organizerPin ? setOrganizer(true) : setBad(true))}
            data-testid="admin-unlock"
          >
            Unlock
          </button>
        </div>
      </main>
    );
  return <Dashboard />;
}

function Dashboard() {
  const s = useGame();
  const [mediaStatus, setMediaStatus] = useState<Record<string, boolean | null>>({});
  const [openHints, setOpenHints] = useState<FriendId | null>(null);
  const [newCode, setNewCode] = useState("");

  const mediaList: [string, string][] = [
    ["Song (mp3)", media.song],
    ["Lyrics (lrc)", media.lyrics],
    ["Group video", media.groupVideo],
    ...FRIEND_IDS.flatMap((id) => [
      [`${FRIENDS[id].name} avatar`, media.avatar(id)] as [string, string],
      [`${FRIENDS[id].name} meme`, media.meme(id)] as [string, string],
      [`${FRIENDS[id].name} meme poster`, media.memePoster(id)] as [string, string],
      [`${FRIENDS[id].name} opening`, media.opening(id)] as [string, string],
      [`${FRIENDS[id].name} victory`, media.victory(id)] as [string, string],
    ]),
  ];

  const checkMedia = async () => {
    const out: Record<string, boolean> = {};
    await Promise.all(
      mediaList.map(async ([, p]) => {
        try {
          const r = await fetch(p, { method: "HEAD", cache: "no-store" });
          out[p] = r.ok;
        } catch {
          out[p] = false;
        }
      }),
    );
    setMediaStatus(out);
  };
  useEffect(() => {
    checkMedia();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetAll = async () => {
    if (!confirm("RESET THE WHOLE GAME? All fragments and mission progress on this device (and the shared session) will be cleared.")) return;
    s.resetAll();
    setPlacedFragments([]);
    if (s.sessionCode) await pushSession(s.sessionCode, { reset: true }).catch(() => {});
  };
  const uncomplete = async (id: FriendId) => {
    s.uncomplete(id);
    if (s.sessionCode) await pushSession(s.sessionCode, { uncomplete: id }).catch(() => {});
  };

  return (
    <main className="min-h-screen bg-archive text-white p-4 sm:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div>
            <div className="font-mono text-xs tracking-[0.3em] text-red-400">ORGANIZER / DEMO CONSOLE</div>
            <h1 className="text-3xl font-black">Game Master</h1>
          </div>
          <div className="flex gap-2 items-center">
            <SyncBadge />
            <Link href="/host" className="px-3 py-1 rounded border border-white/20 text-sm">Host</Link>
            <Link href="/play" className="px-3 py-1 rounded border border-white/20 text-sm">Player hub</Link>
            <button className="px-3 py-1 rounded border border-white/20 text-sm" onClick={() => s.setOrganizer(false)} data-testid="admin-lock">Lock</button>
          </div>
        </div>

        <section className="grid md:grid-cols-3 gap-4 mt-6">
          <div className="classified-card p-4 space-y-2">
            <h2 className="font-bold">Session</h2>
            <p className="text-sm text-white/60">Current: <b className="font-mono">{s.sessionCode ?? "none (single device)"}</b></p>
            <div className="flex gap-2">
              <input value={newCode} onChange={(e) => setNewCode(e.target.value.toUpperCase())} placeholder="CODE" className="flex-1 min-w-0 bg-black/40 border border-white/20 rounded px-2 font-mono" />
              <button className="px-3 py-1 rounded bg-white/10" onClick={() => newCode && s.setSessionCode(newCode)}>Join</button>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button className="px-3 py-1 rounded bg-white/10 text-sm" onClick={() => s.setSessionCode(randomSessionCode())}>New code</button>
              <button className="px-3 py-1 rounded bg-white/10 text-sm" onClick={() => s.setSessionCode(null)}>Go single-device</button>
            </div>
          </div>
          <div className="classified-card p-4 space-y-2">
            <h2 className="font-bold">Whole game</h2>
            <button className="w-full py-2 rounded bg-emerald-600 font-bold" onClick={() => FRIEND_IDS.forEach((id) => s.completeMission(id, true))} data-testid="admin-complete-all">
              Simulate all 9 completed
            </button>
            <button className="w-full py-2 rounded bg-emerald-800" onClick={() => setPlacedFragments(FRIEND_IDS.filter((id) => useGame.getState().completed[id]))} data-testid="admin-place-all">
              Place recovered fragments on host grid
            </button>
            <button className="w-full py-2 rounded bg-white/10" onClick={() => { s.setDecodedSolved(false); s.setVaultOpen(false); }}>
              Reset finale progress only
            </button>
            <button className="w-full py-2 rounded bg-red-600 font-bold" onClick={resetAll} data-testid="admin-reset">
              RESET EVERYTHING
            </button>
          </div>
          <div className="classified-card p-4 space-y-1 text-sm">
            <h2 className="font-bold">Spoiler sheet</h2>
            <p>Encrypted (reading order): <b className="font-mono">{encryptedMessage()}</b></p>
            <p>Caesar −3 → <b className="font-mono">{decodedMessage()}</b></p>
            <p>Vault code: <b className="font-mono text-xl">{vaultCode()}</b></p>
            <p className="text-white/50 text-xs">Full walkthrough: docs/ORGANIZER_GUIDE.md</p>
            <Link href="/finale" className="inline-block mt-2 px-3 py-1 rounded bg-[#ffd500] text-black font-bold">Test finale →</Link>
          </div>
        </section>

        <section className="classified-card p-4 mt-6 overflow-x-auto">
          <h2 className="font-bold mb-2">Missions</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-white/50 font-mono text-xs">
              <tr><th className="p-2">Friend</th><th>Grid</th><th>Status</th><th>Completion code</th><th className="text-right">Actions</th></tr>
            </thead>
            <tbody>
              {FRIEND_IDS.map((id) => {
                const done = s.completed[id];
                return (
                  <tr key={id} className="border-t border-white/10 align-top">
                    <td className="p-2">{FRIENDS[id].emoji} <b>{FRIENDS[id].name}</b><div className="text-xs text-white/50">{FRIENDS[id].missionTitle}</div></td>
                    <td className="font-mono">{FRAGMENTS[id].fragment} @ R{FRAGMENTS[id].grid.row}C{FRAGMENTS[id].grid.col}</td>
                    <td>{done ? <span className="text-emerald-300">done{done.forced ? " (GM)" : ""}</span> : <span className="text-white/40">open</span>} · hints {s.hintsUsed[id] ?? 0}/3</td>
                    <td className="font-mono text-xs">{makeProof(id)}</td>
                    <td className="text-right space-x-1 space-y-1 py-2">
                      <Link className="inline-block px-2 py-1 rounded bg-white/10" href={`/mission/${id}`} data-testid={`admin-open-${id}`}>Open</Link>
                      {done ? (
                        <button className="px-2 py-1 rounded bg-white/10" onClick={() => uncomplete(id)}>Un-complete</button>
                      ) : (
                        <button className="px-2 py-1 rounded bg-emerald-700" onClick={() => s.completeMission(id, true)} data-testid={`admin-force-${id}`}>Force complete</button>
                      )}
                      <button className="px-2 py-1 rounded bg-white/10" onClick={() => { clearMissionState(id); alert("Mission progress cleared."); }}>Restart state</button>
                      <button className="px-2 py-1 rounded bg-white/10" onClick={() => setOpenHints(openHints === id ? null : id)}>Hints</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {openHints && (
            <ol className="mt-3 list-decimal list-inside text-sm bg-black/30 rounded p-3 space-y-1">
              {missionRegistry[openHints].hints.map((h, i) => <li key={i}>{h}</li>)}
            </ol>
          )}
        </section>

        <section className="classified-card p-4 mt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Media readiness</h2>
            <button className="px-3 py-1 rounded bg-white/10 text-sm" onClick={checkMedia}>Re-check</button>
          </div>
          <p className="text-xs text-white/50">Missing files are fine — designed fallbacks are shown. Drop files into /public with these exact paths.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1 mt-2 text-xs font-mono">
            {mediaList.map(([label, p]) => (
              <div key={p} className="flex items-center gap-2">
                <span>{mediaStatus[p] == null ? "…" : mediaStatus[p] ? "✅" : "▫️"}</span>
                {mediaStatus[p] ? <a href={p} target="_blank" className="underline">{label}</a> : <span className="text-white/50">{label}</span>}
                <span className="text-white/30 truncate">{p}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
