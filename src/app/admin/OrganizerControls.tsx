"use client";
import { useState } from "react";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { decodedMessage, encryptedMessage, vaultCode } from "@/lib/game-engine/cipher";
import { FRIENDS } from "@/content/friends";
import { STORY } from "@/content/story";
import { useGame } from "@/lib/persistence/store";
import { useSync } from "@/lib/session/client";
import { organizer } from "@/lib/session/sync";

const btn = "px-2.5 py-2 min-h-[40px] rounded-[2px] border border-[var(--line-strong)] text-xs font-mono hover:bg-white/5 disabled:opacity-40";
const danger = "px-2.5 py-2 min-h-[40px] rounded-[2px] border border-stamp/60 text-stamp text-xs font-mono hover:bg-stamp/10";

/** PIN prompt that unlocks organizer mode on this device (same PIN as /admin). */
export function PinGate({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  const isOrg = useGame((s) => s.organizer);
  const setOrganizer = useGame((s) => s.setOrganizer);
  const [pin, setPin] = useState("");
  const [bad, setBad] = useState(false);
  if (isOrg) return <>{children}</>;
  const go = () => (pin === STORY.organizerPin ? setOrganizer(true) : setBad(true));
  return (
    <div className={compact ? "" : "p-1"}>
      <div className="flex gap-2">
        <input
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setBad(false);
          }}
          onKeyDown={(e) => e.key === "Enter" && go()}
          placeholder="Organizer PIN"
          className="input flex-1 min-w-0 px-3 py-2 font-mono"
          data-testid="org-pin"
        />
        <button className="btn btn-ghost !py-2 !px-3 !text-xs" onClick={go} data-testid="org-unlock">
          Unlock
        </button>
      </div>
      {bad && <p className="text-stamp text-xs mt-1">Wrong PIN.</p>}
    </div>
  );
}

/**
 * Organizer controls. Rendered in /admin and (PIN-gated, collapsible) on the host dashboard.
 * Everything goes through the shared session when there is one, so it works from any device;
 * without a session it acts on this device only.
 */
export function OrganizerControls({ showMissions = true }: { showMissions?: boolean }) {
  const completed = useGame((s) => s.completed);
  const code = useGame((s) => s.sessionCode);
  const remote = useSync((s) => s.remote);
  const [memeId, setMemeId] = useState<FriendId>(FRIEND_IDS[0]);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const run = async (label: string, fn: () => Promise<unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      await fn();
      setNote(`✓ ${label}`);
    } catch {
      setNote(`✗ ${label} failed — check the connection`);
    } finally {
      setBusy(false);
    }
  };

  const joinOpen = remote?.joinOpen !== false;
  const paused = !!remote?.announcementsPaused;
  const started = !!remote?.startedAt || Object.keys(completed).length > 0;

  return (
    <div className="space-y-4 text-sm" data-testid="organizer-controls">
      {!code && <p className="text-xs text-phosphor">No party session on this device — controls act on this device only.</p>}
      <div>
        <div className="label !text-[10px] mb-1">Game</div>
        <div className="flex flex-wrap gap-2">
          <button className={btn} disabled={busy || !code || started} onClick={() => run("Game started", organizer.start)} data-testid="org-start">
            {started ? "Game running" : "▶ Start game"}
          </button>
          <button className={btn} disabled={busy || !code} onClick={() => run(paused ? "Announcements on" : "Announcements paused", () => organizer.setAnnouncementsPaused(!paused))} data-testid="org-pause-announcements">
            {paused ? "🔕 Announcements paused — resume" : "🔔 Pause announcements"}
          </button>
          <button className={btn} disabled={busy || !code} onClick={() => run(joinOpen ? "Joining closed" : "Joining open", () => organizer.setJoinOpen(!joinOpen))} data-testid="org-join-toggle">
            {joinOpen ? "Joining OPEN — close" : "Joining CLOSED — open"}
          </button>
          <button
            className={danger}
            disabled={busy}
            onClick={() => run("Everything restarted", organizer.restartAll, "RESTART ALL? Every fragment and every mission's progress is cleared on ALL devices.")}
            data-testid="org-restart-all"
          >
            ⟲ Restart all
          </button>
        </div>
      </div>

      <div>
        <div className="label !text-[10px] mb-1">TV media</div>
        <div className="flex flex-wrap gap-2 items-center">
          <select value={memeId} onChange={(e) => setMemeId(e.target.value as FriendId)} className="input px-2 py-2 min-h-[40px] text-xs font-mono" aria-label="Meme to play">
            {FRIEND_IDS.map((id) => (
              <option key={id} value={id}>
                {FRIENDS[id].name}
              </option>
            ))}
          </select>
          <button className={btn} disabled={busy} onClick={() => run("Meme sent to TV", () => organizer.command("meme", memeId))} data-testid="org-meme">
            ▶ Play meme on TV
          </button>
          <button className={btn} disabled={busy} onClick={() => run("Song toggled", () => organizer.command("song", "toggle"))} data-testid="org-song">
            ♪ Play / pause song
          </button>
          <button className={btn} disabled={busy} onClick={() => run("Media skipped", () => organizer.command("skipMedia"))} data-testid="org-skip-media">
            ⏭ Skip broken media
          </button>
        </div>
      </div>

      <div>
        <div className="label !text-[10px] mb-1">Finale</div>
        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={() => setPreview((p) => !p)} data-testid="org-preview-cipher">
            {preview ? "Hide cipher preview" : "👁 Preview final cipher"}
          </button>
          <button className={btn} disabled={busy} onClick={() => run("Finale progress reset", organizer.resetFinale, "Reset decrypt/vault progress (fragments stay)?")} data-testid="org-reset-finale">
            Reset finale progress
          </button>
          <button
            className={danger}
            disabled={busy}
            onClick={() => run("Final reveal triggered", organizer.forceReveal, "Skip decryption + vault and go straight to the FINAL REVEAL on the TV?")}
            data-testid="org-force-reveal"
          >
            ✦ Trigger final reveal
          </button>
        </div>
        {preview && (
          <div className="paper p-3 mt-2 text-xs space-y-1" data-testid="org-cipher-preview">
            <p>
              Encrypted grid (reading order): <b className="font-mono">{encryptedMessage()}</b>
            </p>
            <p>
              Caesar −3 → <b className="font-mono">{decodedMessage()}</b>
            </p>
            <p>
              Vault code: <b className="font-mono text-base">{vaultCode()}</b>
            </p>
          </div>
        )}
      </div>

      {showMissions && (
        <div>
          <div className="label !text-[10px] mb-1">Missions</div>
          <div className="grid gap-1.5">
            {FRIEND_IDS.map((id) => {
              const done = !!completed[id];
              return (
                <div key={id} className="border border-[var(--line)] px-2 py-1 flex items-center gap-1.5">
                  <b className="font-display mr-auto">
                    {FRIENDS[id].name} <span className={done ? "text-verdigris" : "text-faint"}>{done ? "✓" : "·"}</span>
                  </b>
                  {done ? (
                    <button className={btn} disabled={busy} onClick={() => run(`${FRIENDS[id].name}: completion undone`, () => organizer.undoCompletion(id), `Undo ${FRIENDS[id].name}'s completion?`)} data-testid={`org-undo-${id}`}>
                      Undo
                    </button>
                  ) : (
                    <button
                      className={btn}
                      disabled={busy}
                      onClick={() => run(`${FRIENDS[id].name} marked complete`, async () => void useGame.getState().completeMission(id, true), `Mark ${FRIENDS[id].name}'s mission complete (GM skip)?`)}
                      data-testid={`org-complete-${id}`}
                    >
                      Mark done
                    </button>
                  )}
                  <button
                    className={danger}
                    disabled={busy}
                    onClick={() => run(`${FRIENDS[id].name}: mission restarted`, () => organizer.restartMission(id), `Restart ${FRIENDS[id].name}'s mission? Clears the completion AND the progress on their phone.`)}
                    data-testid={`org-restart-${id}`}
                  >
                    Restart
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {note && <p className="text-xs font-mono text-muted" data-testid="org-note">{note}</p>}
    </div>
  );
}
