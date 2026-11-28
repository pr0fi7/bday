"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import QRCode from "qrcode";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { FRIENDS } from "@/content/friends";
import { STORY } from "@/content/story";
import { media } from "@/content/media";
import { useGame } from "@/lib/persistence/store";
import { usePlacedFragments } from "@/lib/persistence/placement";
import { randomSessionCode, pushSession } from "@/lib/session/client";
import { Avatar, MediaSlot } from "@/components/media/MediaSlot";
import { FragmentBoard } from "@/components/game/FragmentBoard";
import { ManualCodeEntry } from "@/components/game/ManualCodeEntry";
import { SyncBadge } from "@/components/ui/SyncBadge";
import { Typewriter } from "@/components/ui/Typewriter";
import { Confetti } from "@/components/ui/Confetti";
import { useHydrated } from "@/lib/useHydrated";
import { sfx } from "@/lib/sfx";

const TICKER = [
  "MINISTRY OF IDENTITY: please remain calm, your feelings are being processed in the order they were received.",
  "WEATHER: 100% chance of nostalgia, with occasional showers of memes.",
  "NOTICE: Borscht is not a valid authentication method.",
  "REMINDER: helping a friend with their mission is legal. Doing it for them is 'collusion with snacks'.",
  "TRAFFIC: heavy congestion on the road to adulthood. Detour via friendship recommended.",
  "THE AI HAS CHECKED: it is still nobody's fault except the people in this room.",
];

export default function Host() {
  const hydrated = useHydrated();
  const code = useGame((s) => s.sessionCode);
  const setCode = useGame((s) => s.setSessionCode);
  const completed = useGame((s) => s.completed);
  const [placed] = usePlacedFragments();
  const [joinUrl, setJoinUrl] = useState("");
  const [qr, setQr] = useState("");
  const [popup, setPopup] = useState<FriendId | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const n = Object.keys(completed).length;

  // detect newly recovered memories
  useEffect(() => {
    if (!hydrated) return;
    const ids = Object.keys(completed);
    if (seen.current == null) {
      seen.current = new Set(ids);
      return;
    }
    const fresh = ids.find((id) => !seen.current!.has(id));
    ids.forEach((id) => seen.current!.add(id));
    if (fresh) {
      setPopup(fresh as FriendId);
      sfx("unlock");
    }
  }, [completed, hydrated]);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    (async () => {
      let origin = window.location.origin;
      if (/localhost|127\.0\.0\.1/.test(window.location.hostname)) {
        try {
          const info = await (await fetch("/api/info")).json();
          if (info.ips?.[0]) origin = `${window.location.protocol}//${info.ips[0]}:${window.location.port || 80}`;
        } catch {}
      }
      const url = `${origin}/join?code=${code}`;
      if (cancelled) return;
      setJoinUrl(url);
      setQr(await QRCode.toDataURL(url, { margin: 1, width: 240, color: { dark: "#000", light: "#fff" } }));
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (!hydrated) return <main className="min-h-screen bg-archive" />;

  if (!code)
    return (
      <main className="min-h-screen bg-archive text-white flex items-center justify-center p-6">
        <div className="classified-card p-8 max-w-xl w-full text-center">
          <div className="font-mono text-xs tracking-[0.3em] text-red-400">HOST TERMINAL</div>
          <h1 className="text-3xl font-black mt-2">Open a new investigation</h1>
          <p className="text-white/60 mt-2">Creates a party code. Phones join it and their recovered fragments appear here automatically.</p>
          <button
            className="mt-6 w-full py-4 rounded-xl bg-[#ffd500] text-black font-black text-xl"
            onClick={() => {
              const c = randomSessionCode();
              setCode(c);
              pushSession(c, {}).catch(() => {});
              sfx("start");
            }}
            data-testid="host-create"
          >
            START PARTY SESSION
          </button>
          <button className="mt-3 w-full py-2 rounded-lg border border-white/20 text-white/70" onClick={() => setCode("LOCAL")} data-testid="host-local">
            Use host-only mode (enter completion codes manually)
          </button>
        </div>
      </main>
    );

  return (
    <main className="min-h-screen bg-archive text-white p-4 lg:p-6 overflow-x-hidden">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div>
          <div className="font-mono text-xs tracking-[0.35em] text-red-400">{STORY.aiName} · LIVE ARCHIVE FEED</div>
          <h1 className="glitch text-3xl lg:text-5xl font-black" data-text={STORY.title}>{STORY.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <SyncBadge />
          <Link href="/admin" className="text-xs text-white/30 font-mono">GM</Link>
        </div>
      </div>

      <Ticker />

      <div className="grid lg:grid-cols-[1fr_auto_320px] gap-5 mt-5">
        <section>
          <div className="flex items-end justify-between">
            <h2 className="font-mono text-sm tracking-widest text-white/60">SUSPECTS · {n}/9 RECORDS RESTORED</h2>
          </div>
          <div className="mt-2 h-2 rounded bg-white/10 overflow-hidden">
            <motion.div className="h-full bg-gradient-to-r from-[#005bbb] to-[#ffd500]" animate={{ width: `${(n / 9) * 100}%` }} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3">
            {FRIEND_IDS.map((id) => {
              const f = FRIENDS[id];
              const done = !!completed[id];
              return (
                <motion.button
                  key={id}
                  layout
                  onClick={() => done && setPopup(id)}
                  className={`classified-card p-3 text-left ${done ? "" : "opacity-80"}`}
                  style={{ borderColor: done ? f.accent : undefined, boxShadow: done ? `0 0 30px ${f.accent}33` : undefined }}
                  data-testid={`host-card-${id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={done ? "" : "grayscale"}>
                      <Avatar id={id} name={f.name} accent={f.accent} emoji={f.emoji} size={52} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-black truncate">{f.name}</div>
                      <div className="text-xs text-white/50 truncate">{f.missionTitle}</div>
                    </div>
                  </div>
                  <div className="mt-2 font-mono text-[11px]">
                    {done ? <span className="text-emerald-300">✔ MEMORY RECOVERED</span> : <span className="text-red-300 animate-pulse">◌ CORRUPTED</span>}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        <section className="classified-card p-4 lg:p-6 self-start">
          <h2 className="font-mono text-sm tracking-widest text-white/60 text-center">ARCHIVE GRID</h2>
          <div className="mt-3">
            <FragmentBoard big />
          </div>
          {placed.length === 9 ? (
            <Link href="/finale" className="block mt-5 text-center py-3 rounded-xl bg-[#ffd500] text-black font-black animate-pulse" data-testid="host-finale">
              BEGIN DECRYPTION →
            </Link>
          ) : null}
        </section>

        <aside className="space-y-4">
          <div className="classified-card p-4 text-center">
            <div className="font-mono text-xs text-white/50">PARTY CODE</div>
            <div className="text-5xl font-black font-mono tracking-[0.3em]" data-testid="host-code">{code}</div>
            {code !== "LOCAL" && qr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="join QR" className="mx-auto mt-3 rounded-lg w-40 h-40" />
            )}
            {code !== "LOCAL" && <div className="mt-2 text-[11px] font-mono text-white/50 break-all">{joinUrl}</div>}
          </div>
          <div className="classified-card p-4">
            <div className="font-mono text-xs text-white/50 mb-2">MANUAL FRAGMENT REGISTRATION</div>
            <ManualCodeEntry />
          </div>
          {!introDone && n === 0 && (
            <div className="classified-card p-4 text-sm">
              <Typewriter lines={STORY.introLines.slice(0, 5)} onDone={() => setIntroDone(true)} className="text-cyan-100 text-xs" />
            </div>
          )}
        </aside>
      </div>

      <AnimatePresence>{popup && <MemoryPopup id={popup} onClose={() => setPopup(null)} />}</AnimatePresence>
    </main>
  );
}

function Ticker() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % TICKER.length), 7000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mt-3 flex items-stretch rounded overflow-hidden border border-yellow-300/30">
      <div className="bg-yellow-300 text-black font-black text-xs px-3 flex items-center">BREAKING</div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} className="px-3 py-2 text-sm bg-[#0047ab]/40 flex-1">
          {TICKER[i]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function MemoryPopup({ id, onClose }: { id: FriendId; onClose: () => void }) {
  const f = FRIENDS[id];
  return (
    <motion.div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <Confetti />
      <motion.div className="classified-card max-w-3xl w-full p-6" initial={{ scale: 0.8, rotate: -3 }} animate={{ scale: 1, rotate: 0 }} onClick={(e) => e.stopPropagation()} data-testid="memory-popup">
        <div className="flex items-center gap-4">
          <Avatar id={id} name={f.name} accent={f.accent} emoji={f.emoji} size={80} />
          <div>
            <div className="font-mono text-xs tracking-[0.3em] text-emerald-300">MEMORY RECOVERED</div>
            <div className="text-3xl font-black">{f.name}</div>
            <div className="text-white/60">{f.missionTitle}</div>
          </div>
        </div>
        <div className="mt-4">
          <MediaSlot
            src={media.meme(id)}
            kind="video"
            poster={media.memePoster(id)}
            autoPlay
            className="w-full aspect-video rounded-lg bg-black"
            fallbackTitle="Recovered memory"
            fallbackText={f.victoryLine}
            fallbackEmoji={f.emoji}
            accent={f.accent}
          />
        </div>
        <p className="mt-4 text-lg">{f.identityTheme}</p>
        <button className="mt-4 px-5 py-2 rounded-lg font-bold text-black" style={{ background: f.accent }} onClick={onClose}>
          Continue investigation
        </button>
      </motion.div>
    </motion.div>
  );
}
