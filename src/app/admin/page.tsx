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
import { setPlacedFragments } from "@/lib/persistence/placement";
import { randomSessionCode } from "@/lib/session/client";
import { organizer } from "@/lib/session/sync";
import { formatElapsed, statsRows, type StatsMap } from "@/lib/persistence/store";
import { OrganizerControls } from "./OrganizerControls";
import { Markdown } from "./Markdown";
import { SyncBadge } from "@/components/ui/SyncBadge";
import { useHydrated } from "@/lib/useHydrated";
import { Pixel } from "@/components/pixel/Pixel";
import { SPRITES } from "@/components/pixel/sprites";
import { SpriteToy } from "@/components/pixel/SpriteToy";
import { FRIEND_SPRITES } from "@/components/pixel/friendSprites";

export default function Admin() {
  const hydrated = useHydrated();
  const organizer = useGame((s) => s.organizer);
  const setOrganizer = useGame((s) => s.setOrganizer);
  const [pin, setPin] = useState("");
  const [bad, setBad] = useState(false);

  if (!hydrated) return <main className="min-h-screen bg-archive" />;
  if (!organizer)
    return (
      <main className="min-h-screen bg-archive text-fg flex items-center justify-center p-4">
        <div className="classified-card p-6 w-full max-w-sm">
          <div className="flex items-center gap-3">
            <Pixel sprite="key" scale={3} />
            <div>
              <div className="label text-stamp">Organizer access</div>
              <h1 className="font-display text-2xl font-semibold">Restricted stacks</h1>
            </div>
          </div>
          <p className="text-muted text-sm mt-2">Contains spoilers. Suspects, look away.</p>
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setBad(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && (pin === STORY.organizerPin ? setOrganizer(true) : setBad(true))}
            className="input mt-4 w-full text-center text-3xl font-mono p-2"
            placeholder="PIN"
            data-testid="admin-pin"
          />
          {bad && <p className="text-stamp text-xs mt-1">Wrong PIN. This incident will be reported to your babusya.</p>}
          <button
            className="btn btn-stamp mt-3 w-full"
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
    if (!confirm("RESET THE WHOLE GAME? All fragments and mission progress on this device (and on every device in the shared session) will be cleared.")) return;
    await organizer.restartAll();
  };
  const uncomplete = async (id: FriendId) => {
    if (!confirm(`Undo ${FRIENDS[id].name}'s completion? (Their mission progress is kept.)`)) return;
    await organizer.undoCompletion(id);
  };
  const restartMission = async (id: FriendId) => {
    if (!confirm(`Restart ${FRIENDS[id].name}'s mission? Clears the completion and the progress on every device.`)) return;
    await organizer.restartMission(id);
  };

  return (
    <main className="min-h-screen bg-archive text-fg p-4 sm:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div>
            <div className="label text-stamp">Organizer / demo console</div>
            <h1 className="display-title text-4xl mt-1">Game <span className="italic text-brass">Master</span></h1>
          </div>
          <div className="flex gap-2 items-center">
            <SyncBadge />
            <Link href="/host" className="btn btn-ghost !py-1.5 !px-3 !text-xs">Host</Link>
            <Link href="/play" className="btn btn-ghost !py-1.5 !px-3 !text-xs">Player hub</Link>
            <button className="btn btn-ghost !py-1.5 !px-3 !text-xs" onClick={() => s.setOrganizer(false)} data-testid="admin-lock">Lock</button>
          </div>
        </div>

        <section className="grid md:grid-cols-3 gap-4 mt-6">
          <div className="classified-card p-4 space-y-2">
            <h2 className="font-display text-xl font-semibold">Session</h2>
            <p className="text-sm text-white/60">Current: <b className="font-mono">{s.sessionCode ?? "none (single device)"}</b></p>
            <div className="flex gap-2">
              <input value={newCode} onChange={(e) => setNewCode(e.target.value.toUpperCase())} placeholder="CODE" className="input flex-1 min-w-0 px-2 font-mono" />
              <button className="btn btn-ghost !py-1 !px-3 !text-xs" onClick={() => newCode && s.setSessionCode(newCode)}>Join</button>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button className="btn btn-ghost !py-1 !px-3 !text-xs" onClick={() => s.setSessionCode(randomSessionCode())}>New code</button>
              <button className="btn btn-ghost !py-1 !px-3 !text-xs" onClick={() => s.setSessionCode(null)}>Go single-device</button>
            </div>
          </div>
          <div className="classified-card p-4 space-y-2">
            <h2 className="font-display text-xl font-semibold">Whole game</h2>
            <button className="btn w-full bg-verdigris text-ink border-black shadow-[3px_3px_0_#000]" onClick={() => FRIEND_IDS.forEach((id) => s.completeMission(id, true))} data-testid="admin-complete-all">
              Simulate all 9 completed
            </button>
            <button className="btn btn-ghost w-full" onClick={() => setPlacedFragments(FRIEND_IDS.filter((id) => useGame.getState().completed[id]))} data-testid="admin-place-all">
              Place recovered fragments on host grid
            </button>
            <button className="btn btn-ghost w-full" onClick={() => { if (confirm("Reset decrypt/vault progress (fragments stay)?")) void organizer.resetFinale(); }}>
              Reset finale progress only
            </button>
            <button className="btn btn-stamp w-full" onClick={resetAll} data-testid="admin-reset">
              RESET EVERYTHING
            </button>
          </div>
          <div className="classified-card p-4 space-y-1 text-sm">
            <h2 className="font-display text-xl font-semibold">Spoiler sheet</h2>
            <p>Encrypted (reading order): <b className="font-mono">{encryptedMessage()}</b></p>
            <p>Caesar −3 → <b className="font-mono">{decodedMessage()}</b></p>
            <p>Vault code: <b className="font-mono text-xl">{vaultCode()}</b></p>
            <p className="text-muted text-xs">Full walkthrough: docs/ORGANIZER_GUIDE.md</p>
            <Link href="/finale" className="btn btn-primary mt-2 !py-1.5">Test finale →</Link>
          </div>
        </section>

        <section className="classified-card p-4 mt-6 overflow-x-auto">
          <h2 className="font-display text-xl font-semibold mb-2">Missions</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-muted font-mono text-[11px] tracking-wider">
              <tr><th className="p-2">Friend</th><th>Grid</th><th>Status</th><th>Completion code</th><th className="text-right">Actions</th></tr>
            </thead>
            <tbody>
              {FRIEND_IDS.map((id) => {
                const done = s.completed[id];
                return (
                  <tr key={id} className="border-t border-[var(--line)] align-top">
                    <td className="p-2"><div className="flex items-center gap-2"><Pixel sprite={FRIEND_SPRITES[id].emblem} size={24} /><b className="font-display">{FRIENDS[id].name}</b></div><div className="text-xs text-muted">{FRIENDS[id].missionTitle}</div></td>
                    <td className="font-mono">{FRAGMENTS[id].fragment} @ R{FRAGMENTS[id].grid.row}C{FRAGMENTS[id].grid.col}</td>
                    <td>{done ? <span className="text-verdigris">done{done.forced ? " (GM)" : ""} · {new Date(done.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span> : <span className="text-faint">open</span>} · hints {s.hintsUsed[id] ?? 0}/3</td>
                    <td className="font-mono text-xs">{makeProof(id)}</td>
                    <td className="text-right space-x-1 space-y-1 py-2">
                      <Link className="inline-block px-2 py-1 rounded-[2px] border border-[var(--line-strong)] text-xs font-mono" href={`/mission/${id}`} data-testid={`admin-open-${id}`}>Open</Link>
                      {done ? (
                        <button className="px-2 py-1 rounded-[2px] border border-[var(--line-strong)] text-xs font-mono" onClick={() => uncomplete(id)} data-testid={`admin-undo-${id}`}>Un-complete</button>
                      ) : (
                        <button className="px-2 py-1 rounded-[2px] bg-verdigris text-ink text-xs font-mono font-semibold" onClick={() => s.completeMission(id, true)} data-testid={`admin-force-${id}`}>Force complete</button>
                      )}
                      <button className="px-2 py-1 rounded-[2px] border border-stamp/60 text-stamp text-xs font-mono" onClick={() => restartMission(id)} data-testid={`admin-restart-${id}`}>Restart mission</button>
                      <button className="px-2 py-1 rounded-[2px] border border-[var(--line-strong)] text-xs font-mono" onClick={() => setOpenHints(openHints === id ? null : id)}>Hints</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {openHints && (
            <ol className="mt-3 list-decimal list-inside text-sm paper p-3 space-y-1">
              {missionRegistry[openHints].hints.map((h, i) => <li key={i}>{h}</li>)}
            </ol>
          )}
        </section>

        <section className="classified-card p-4 mt-6">
          <h2 className="font-display text-xl font-semibold mb-3">Organizer controls</h2>
          <OrganizerControls showMissions={false} />
        </section>

        <StatsTable stats={(s as { stats?: StatsMap }).stats} />

        <Solutions />

        <section className="classified-card p-4 mt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Media readiness</h2>
            <button className="btn btn-ghost !py-1 !px-3 !text-xs" onClick={checkMedia}>Re-check</button>
          </div>
          <p className="text-xs text-muted">Missing files are fine — designed fallbacks are shown. Drop files into /public with these exact paths.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1 mt-2 text-xs font-mono">
            {mediaList.map(([label, p]) => (
              <div key={p} className="flex items-center gap-2">
                <span>{mediaStatus[p] == null ? "…" : mediaStatus[p] ? <span className="text-verdigris">●</span> : <span className="text-faint">○</span>}</span>
                {mediaStatus[p] ? <a href={p} target="_blank" className="underline">{label}</a> : <span className="text-muted">{label}</span>}
                <span className="text-faint truncate">{p}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="classified-card p-4 mt-6">
          <h2 className="font-display text-xl font-semibold">Exhibit hall</h2>
          <p className="text-xs text-muted">Every pixel sprite in the archive (src/components/pixel). Click one — they do things.</p>
          <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-3">
            {Object.keys(SPRITES).map((name) => (
              <div key={name} className="flex flex-col items-center gap-1 rounded-[2px] bg-[#120e09] border border-[var(--line)] p-2">
                <div className="h-[72px] grid place-items-center">
                  <SpriteToy sprite={name} size={SPRITES[name].rows[0].length * 2.5} quip={SPRITES[name].label} />
                </div>
                <div className="font-mono text-[10px] text-faint text-center break-all">{name}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

/** Read-only play statistics recorded by the mission shell on THIS device (local only, not synced). */
function StatsTable({ stats }: { stats?: StatsMap }) {
  const rows = statsRows(stats && typeof stats === "object" ? stats : {});
  const t = (ms?: number) => (ms ? new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—");
  return (
    <section className="classified-card p-4 mt-6 overflow-x-auto" data-testid="admin-stats">
      <h2 className="font-display text-xl font-semibold">Play statistics <span className="text-xs text-muted font-sans font-normal">(this device only · read-only)</span></h2>
      <table className="w-full text-sm mt-2">
        <thead className="text-left text-muted text-[11px] tracking-wider uppercase">
          <tr>
            <th className="p-2">Mission</th><th>Started</th><th>Completed</th><th>Time</th><th>Hints</th><th>Attempts</th><th>Failures</th><th>Guided</th><th>Restarts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-[var(--line)]">
              <td className="p-2 font-display">{FRIENDS[r.id].name}</td>
              <td>{t(r.startedAt)}</td>
              <td>{t(r.completedAt)}</td>
              <td className="tabular-nums">{formatElapsed(r.elapsedMs)}</td>
              <td>{r.hintsUsed ?? 0}</td>
              <td>{r.attempts ?? 0}</td>
              <td>{r.failures ?? 0}</td>
              <td>{r.guided ? "yes" : "—"}</td>
              <td>{r.restarts ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Exact walkthrough per mission (src/missions/<id>/SOLUTION.md, served PIN-protected by /admin/solutions). */
function Solutions() {
  const [docs, setDocs] = useState<Record<string, string> | null>(null);
  const [open, setOpen] = useState<FriendId | null>(null);
  const [err, setErr] = useState("");
  const load = async (id: FriendId) => {
    if (open === id) return setOpen(null);
    setOpen(id);
    if (docs) return;
    try {
      const r = await fetch("/admin/solutions", { headers: { "x-organizer-pin": STORY.organizerPin }, cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      setDocs(((await r.json()) as { solutions: Record<string, string> }).solutions);
    } catch {
      setErr("Could not load the solutions (server unreachable?). They are in src/missions/<id>/SOLUTION.md.");
    }
  };
  return (
    <section className="classified-card p-4 mt-6" data-testid="admin-solutions">
      <h2 className="font-display text-xl font-semibold">Exact solutions</h2>
      <p className="text-xs text-muted">Organizer eyes only. Tap a mission.</p>
      <div className="flex flex-wrap gap-2 mt-2">
        {FRIEND_IDS.map((id) => (
          <button key={id} className={`px-3 py-2 rounded-[2px] border text-xs font-mono ${open === id ? "border-brass text-brass" : "border-[var(--line-strong)]"}`} onClick={() => load(id)} data-testid={`admin-solution-${id}`}>
            {FRIENDS[id].name}
          </button>
        ))}
      </div>
      {err && <p className="text-stamp text-xs mt-2">{err}</p>}
      {open && docs && (
        <div className="mt-3 border-t border-[var(--line)] pt-3" data-testid="admin-solution-body">
          {docs[open] ? <Markdown source={docs[open]} /> : <p className="text-muted text-sm">No SOLUTION.md for this mission.</p>}
        </div>
      )}
    </section>
  );
}
