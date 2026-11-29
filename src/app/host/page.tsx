"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import QRCode from "qrcode";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { FRIENDS } from "@/content/friends";
import { STORY } from "@/content/story";
import { media } from "@/content/media";
import { useGame } from "@/lib/persistence/store";
import { usePlacedFragments } from "@/lib/persistence/placement";
import { randomSessionCode, pushSession, setRole, useSync } from "@/lib/session/client";
import { gamePhase, onHostCommand, type GamePhase } from "@/lib/session/sync";
import { useJoinBase } from "@/lib/session/joinUrl";
import { Avatar, MediaSlot } from "@/components/media/MediaSlot";
import { SongPlayer, songControl } from "@/components/media/SongPlayer";
import { FragmentBoard } from "@/components/game/FragmentBoard";
import { ManualCodeEntry } from "@/components/game/ManualCodeEntry";
import { SyncBadge } from "@/components/ui/SyncBadge";
import { Typewriter } from "@/components/ui/Typewriter";
import { Confetti } from "@/components/ui/Confetti";
import { useHydrated } from "@/lib/useHydrated";
import { sfx } from "@/lib/sfx";
import { Pixel } from "@/components/pixel/Pixel";
import { Archivist } from "@/components/pixel/Archivist";
import { FriendScene } from "@/components/pixel/FriendScene";
import { FRIEND_SPRITES } from "@/components/pixel/friendSprites";
import { OrganizerControls, PinGate } from "@/app/admin/OrganizerControls";

const TICKER = [
  "MINISTRY OF IDENTITY: please remain calm, your feelings are being processed in the order they were received.",
  "WEATHER: 100% chance of nostalgia, with occasional showers of memes.",
  "NOTICE: Borscht is not a valid authentication method.",
  "REMINDER: helping a friend with their mission is legal. Doing it for them is 'collusion with snacks'.",
  "TRAFFIC: heavy congestion on the road to adulthood. Detour via friendship recommended.",
  "THE AI HAS CHECKED: it is still nobody's fault except the people in this room.",
];

const PHASE_LABEL: Record<GamePhase, string> = {
  lobby: "Lobby · phones joining",
  playing: "Missions in progress",
  decrypt: "Decryption",
  vault: "Vault",
  finale: "Finale",
};

const hhmm = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function Host() {
  const hydrated = useHydrated();
  const router = useRouter();
  const code = useGame((s) => s.sessionCode);
  const setCode = useGame((s) => s.setSessionCode);
  const completed = useGame((s) => s.completed);
  const decodedSolved = useGame((s) => s.decodedSolved);
  const vaultOpen = useGame((s) => s.vaultOpen);
  const remote = useSync((s) => s.remote);
  const presence = useSync((s) => s.presence);
  const [placed] = usePlacedFragments();
  const [popup, setPopup] = useState<FriendId | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const [orgOpen, setOrgOpen] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const paused = !!remote?.announcementsPaused;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const n = FRIEND_IDS.filter((id) => completed[id]).length;
  const phase = gamePhase({ completedCount: n, startedAt: remote?.startedAt, decodedSolved, vaultOpen });

  useEffect(() => {
    if (code) setRole("host");
  }, [code]);

  // detect newly recovered memories (popup unless announcements are paused)
  useEffect(() => {
    if (!hydrated) return;
    const ids = Object.keys(completed);
    if (seen.current == null) {
      seen.current = new Set(ids);
      return;
    }
    // undone completions may be announced again later
    for (const id of [...seen.current]) if (!completed[id as FriendId]) seen.current.delete(id);
    const fresh = ids.find((id) => !seen.current!.has(id));
    ids.forEach((id) => seen.current!.add(id));
    if (fresh) {
      sfx("unlock");
      if (!pausedRef.current) setPopup(fresh as FriendId);
    }
  }, [completed, hydrated]);

  useEffect(() => {
    if (paused) setPopup(null);
  }, [paused]);

  // organizer commands for the TV
  useEffect(
    () =>
      onHostCommand((c) => {
        if (c.type === "meme" && c.arg && FRIEND_IDS.includes(c.arg as FriendId)) setPopup(c.arg as FriendId);
        else if (c.type === "skipMedia") {
          setPopup(null);
          songControl.skipToLyrics();
        } else if (c.type === "song") {
          if (c.arg === "play") songControl.play();
          else if (c.arg === "pause") songControl.pause();
          else songControl.toggle();
        } else if (c.type === "reveal") router.push("/finale");
      }),
    [router],
  );

  if (!hydrated) return <main className="min-h-screen bg-archive" />;

  if (!code)
    return (
      <main className="min-h-screen bg-archive text-fg flex items-center justify-center p-4 sm:p-6">
        <div className="classified-card p-6 sm:p-8 max-w-xl w-full">
          <div className="flex items-start gap-4">
            <Pixel sprite="archivist" scale={3} />
            <div>
              <div className="label text-stamp">Host terminal</div>
              <h1 className="display-title text-3xl sm:text-4xl mt-1">Open a new investigation</h1>
            </div>
          </div>
          <p className="text-muted mt-4">Creates a party code. Phones join it and their recovered fragments appear here automatically.</p>
          <button
            className="btn btn-primary mt-6 w-full !py-4 !text-lg"
            onClick={() => {
              const c = randomSessionCode();
              setRole("host");
              setCode(c);
              pushSession(c, {}).catch(() => {});
              sfx("start");
            }}
            data-testid="host-create"
          >
            Start party session
          </button>
          <button
            className="btn btn-ghost mt-3 w-full !normal-case !tracking-normal !font-normal !font-sans"
            onClick={() => {
              setRole("host");
              setCode("LOCAL");
            }}
            data-testid="host-local"
          >
            Use host-only mode (enter completion codes manually)
          </button>
        </div>
      </main>
    );

  const phones = presence.filter((p) => p.role === "player");
  const phoneOf = (id: FriendId) => phones.some((p) => p.me === id);
  const ready = n === 9 && placed.length === 9;

  return (
    <main className="min-h-screen bg-archive text-fg p-4 lg:p-6 overflow-x-hidden">
      <div className="flex flex-wrap items-end gap-3 justify-between">
        <div>
          <div className="label text-stamp">{STORY.aiName} · live archive feed</div>
          <h1 className="display-title text-3xl lg:text-5xl mt-1">
            Who made me <span className="italic text-brass">who I am?</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-[11px] tracking-wider px-2 py-1 rounded-[2px] border border-brass/50 text-brass uppercase" data-testid="host-phase">
            Phase: {PHASE_LABEL[phase]}
          </span>
          {paused && <span className="font-mono text-[11px] px-2 py-1 border border-stamp/50 text-stamp" data-testid="host-paused">ANNOUNCEMENTS PAUSED</span>}
          {remote?.joinOpen === false && <span className="font-mono text-[11px] px-2 py-1 border border-stamp/50 text-stamp">JOINING CLOSED</span>}
          <SyncBadge />
          <Link href="/admin" className="label hover:text-fg">GM</Link>
        </div>
      </div>

      <Ticker />

      <div className="grid lg:grid-cols-[1fr_auto] xl:grid-cols-[1fr_auto_340px] gap-5 mt-5">
        <section>
          <div className="flex items-end justify-between gap-3">
            <h2 className="label">Suspects · {n}/9 RECORDS RESTORED</h2>
            {code !== "LOCAL" && <span className="font-mono text-[11px] text-muted" data-testid="host-phones">📱 {phones.length} phone{phones.length === 1 ? "" : "s"} connected</span>}
          </div>
          <div className="mt-2 grid grid-cols-9 gap-1" aria-hidden>
            {FRIEND_IDS.map((id, i) => (
              <motion.div key={id} className="h-2" animate={{ backgroundColor: i < n ? "#d4a93a" : "rgba(236,225,200,0.1)" }} />
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3">
            {FRIEND_IDS.map((id, i) => {
              const f = FRIENDS[id];
              const c = completed[id];
              const done = !!c;
              return (
                <motion.button
                  key={id}
                  layout
                  onClick={() => done && setPopup(id)}
                  className={`classified-card p-3 text-left transition ${done ? "" : "opacity-85"}`}
                  style={{ borderColor: done ? f.accent : undefined }}
                  data-testid={`host-card-${id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={done ? "" : "grayscale-[.7] opacity-80"}>
                      <Avatar id={id} name={f.name} accent={done ? f.accent : "#5b5349"} emoji={f.emoji} size={56} />
                    </div>
                    <div className="min-w-0">
                      <div className="label !text-[10px] !tracking-[0.14em]">
                        No. {String(i + 1).padStart(2, "0")} {phoneOf(id) && <span title="phone connected">· 📱</span>}
                      </div>
                      <div className="font-display text-base sm:text-lg font-semibold leading-tight">{f.name}</div>
                      <div className="text-xs text-muted truncate">{f.missionTitle}</div>
                    </div>
                  </div>
                  <div className="mt-2 h-5 flex items-center gap-2">
                    {done ? (
                      <>
                        <span className="font-mono text-[11px] text-verdigris whitespace-nowrap">✓ recovered</span>
                        <span className="font-mono text-[11px] text-muted whitespace-nowrap" data-testid={`host-time-${id}`}>{hhmm(c.completedAt)}</span>
                      </>
                    ) : (
                      <span className="font-mono text-[11px] text-stamp/90 animate-pulse">◌ record corrupted</span>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        <section className="classified-card p-4 lg:p-6 self-start">
          <h2 className="label text-center">Archive grid · {placed.length}/9 filed</h2>
          <div className="mt-3">
            <FragmentBoard big />
          </div>
          <div className="mt-4 text-xs font-mono space-y-0.5" data-testid="host-readiness">
            <div className={n === 9 ? "text-verdigris" : "text-muted"}>{n === 9 ? "✓" : "◌"} fragments recovered {n}/9</div>
            <div className={placed.length === 9 ? "text-verdigris" : "text-muted"}>{placed.length === 9 ? "✓" : "◌"} fragments filed on the grid {placed.length}/9</div>
            <div className={ready ? "text-verdigris" : "text-muted"}>{ready ? "✓ finale ready" : "◌ finale not ready yet"}</div>
          </div>
          {placed.length === 9 ? (
            <Link href="/finale" className="btn btn-primary w-full mt-5 animate-pulse" data-testid="host-finale">
              Begin decryption →
            </Link>
          ) : null}
        </section>

        <aside className="space-y-4 lg:col-span-2 xl:col-span-1">
          <JoinPanel code={code} />
          <div className="classified-card p-4">
            <div className="label mb-2">Manual fragment registration</div>
            <ManualCodeEntry />
          </div>
          <div className="space-y-2">
            <div className="label">Media (plays on this screen only)</div>
            <SongPlayer compact />
            {popup && (
              <button className="btn btn-ghost w-full !text-xs" onClick={() => setPopup(null)}>
                Close the meme on screen
              </button>
            )}
          </div>
          <div className="classified-card p-4">
            <button className="label w-full text-left flex justify-between" onClick={() => setOrgOpen((o) => !o)} data-testid="host-org-toggle">
              <span>Organizer controls (PIN)</span>
              <span>{orgOpen ? "▴" : "▾"}</span>
            </button>
            {orgOpen && (
              <div className="mt-3">
                <PinGate>
                  <OrganizerControls />
                </PinGate>
              </div>
            )}
          </div>
          {!introDone && n === 0 ? (
            <div className="crt p-4">
              <Typewriter lines={STORY.introLines.slice(0, 5)} onDone={() => setIntroDone(true)} className="text-[17px] leading-snug text-phosphor" />
            </div>
          ) : (
            <Archivist />
          )}
        </aside>
      </div>

      <AnimatePresence>{popup && <MemoryPopup id={popup} onClose={() => setPopup(null)} />}</AnimatePresence>
    </main>
  );
}

function JoinPanel({ code }: { code: string }) {
  const { base, candidates, override, choose, loaded } = useJoinBase();
  const [qr, setQr] = useState("");
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  const joinUrl = base ? `${base}/join?code=${code}` : "";

  useEffect(() => {
    if (!joinUrl || code === "LOCAL") return setQr("");
    let alive = true;
    QRCode.toDataURL(joinUrl, { margin: 1, width: 280, color: { dark: "#000", light: "#fff" } })
      .then((d) => alive && setQr(d))
      .catch(() => alive && setQr(""));
    return () => {
      alive = false;
    };
  }, [joinUrl, code]);

  return (
    <div className="paper p-4 text-center">
      <div className="font-mono text-[11px] tracking-[0.2em] uppercase text-paper-ink/60">Party code</div>
      <div className="text-5xl font-display font-bold tracking-[0.2em] mt-1" data-testid="host-code">{code}</div>
      {code === "LOCAL" ? (
        <p className="mt-2 text-xs text-paper-ink/70">Host-only mode: players play on this laptop or read their completion codes aloud.</p>
      ) : (
        <>
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="QR code to join the party" className="mx-auto mt-3 w-44 h-44 border-4 border-white" data-testid="host-qr" />
          ) : (
            loaded && !joinUrl && <p className="mt-3 text-xs text-stamp">No network address found for phones. Set the address below.</p>
          )}
          {joinUrl && <div className="mt-2 text-[12px] font-mono text-paper-ink/80 break-all" data-testid="host-join-url">{joinUrl}</div>}
          <button className="mt-2 text-[11px] font-mono underline text-paper-ink/60" onClick={() => { setEdit((e) => !e); setDraft(base ?? ""); setErr(""); }} data-testid="host-join-edit">
            {edit ? "close" : "change address"}
          </button>
          {edit && (
            <div className="mt-2 text-left text-xs text-paper-ink space-y-1">
              {candidates.map((c) => (
                <button
                  key={c.url}
                  className={`block w-full text-left px-2 py-1.5 border ${base === c.url ? "border-paper-ink" : "border-paper-ink/20"}`}
                  onClick={() => choose(c.url)}
                >
                  <span className="font-mono break-all">{c.url}</span> <span className="text-paper-ink/60">· {c.label}</span>
                </button>
              ))}
              <div className="flex gap-1 pt-1">
                <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="http://192.168.1.20:3000" className="flex-1 min-w-0 px-2 py-1.5 border border-paper-ink/30 bg-white/60 font-mono" data-testid="host-join-input" />
                <button
                  className="px-2 border border-paper-ink/40 font-mono"
                  onClick={() => (choose(draft) ? setErr("") : setErr("Not a usable address (localhost cannot be reached from phones)."))}
                  data-testid="host-join-save"
                >
                  Save
                </button>
              </div>
              {override && (
                <button className="underline text-paper-ink/60" onClick={() => choose(null)}>
                  back to automatic
                </button>
              )}
              {err && <p className="text-stamp">{err}</p>}
            </div>
          )}
          <p className="mt-3 text-[12px] leading-snug text-paper-ink/80" data-testid="host-fallback">
            Phones must be on the same Wi-Fi as this laptop. <b>Can&apos;t connect? Finish your mission and read your completion code to the host.</b>
          </p>
        </>
      )}
    </div>
  );
}

function Ticker() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % TICKER.length), 7000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mt-4 flex items-stretch overflow-hidden paper !shadow-[4px_4px_0_rgba(0,0,0,.4)]">
      <div className="bg-stamp text-[#fff4e6] font-mono font-bold text-[11px] tracking-[0.2em] px-3 flex items-center uppercase">Bulletin</div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} className="px-3 py-2 font-display italic text-[15px] flex-1">
          {TICKER[i]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function MemoryPopup({ id, onClose }: { id: FriendId; onClose: () => void }) {
  const f = FRIENDS[id];
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <Confetti />
      <motion.div className="classified-card max-w-3xl w-full p-5 sm:p-6" style={{ borderColor: f.accent }} initial={{ scale: 0.85, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} onClick={(e) => e.stopPropagation()} data-testid="memory-popup">
        <div className="flex flex-wrap items-center gap-4 justify-between">
          <div className="flex items-center gap-4">
            <Avatar id={id} name={f.name} accent={f.accent} emoji={f.emoji} size={76} />
            <div>
              <div className="stamp text-verdigris text-[11px]">Memory recovered</div>
              <div className="display-title text-4xl mt-2">{f.name}</div>
              <div className="text-muted font-display italic">{f.missionTitle}</div>
            </div>
          </div>
          <FriendScene id={id} base={48} accent={f.accent} />
        </div>
        <div className="mt-4">
          <MediaSlot
            src={media.meme(id)}
            kind="video"
            poster={media.memePoster(id)}
            autoPlay
            className="w-full aspect-video bg-black"
            fallbackTitle="Recovered memory"
            fallbackText={f.victoryLine}
            fallbackEmoji={f.emoji}
            fallbackSprite={FRIEND_SPRITES[id].emblem}
            accent={f.accent}
          />
        </div>
        <p className="mt-4 text-lg font-display">{f.identityTheme}</p>
        <button className="btn mt-4 text-ink shadow-[3px_3px_0_#000] border-black" style={{ background: f.accent }} onClick={onClose}>
          Continue investigation
        </button>
      </motion.div>
    </motion.div>
  );
}
