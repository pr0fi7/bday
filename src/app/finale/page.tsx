"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FRIEND_IDS } from "@/lib/game-engine/types";
import { caesarShift, gridInReadingOrder, normalizeMessage, vaultCode } from "@/lib/game-engine/cipher";
import { useGame } from "@/lib/persistence/store";
import { FRIENDS } from "@/content/friends";
import { FINALE } from "@/content/finale";
import { STORY } from "@/content/story";
import { media } from "@/content/media";
import { Avatar, MediaSlot } from "@/components/media/MediaSlot";
import { Confetti } from "@/components/ui/Confetti";
import { Typewriter } from "@/components/ui/Typewriter";
import { SongPlayer } from "@/components/media/SongPlayer";
import { useHydrated } from "@/lib/useHydrated";
import { sfx } from "@/lib/sfx";

type Stage = "decrypt" | "vault" | "reveal" | "thanks";

export default function Finale() {
  const hydrated = useHydrated();
  const completed = useGame((s) => s.completed);
  const decodedSolved = useGame((s) => s.decodedSolved);
  const vaultOpen = useGame((s) => s.vaultOpen);
  const organizer = useGame((s) => s.organizer);
  const [stage, setStage] = useState<Stage>("decrypt");

  useEffect(() => {
    if (!hydrated) return;
    if (vaultOpen) setStage((s) => (s === "decrypt" || s === "vault" ? "reveal" : s));
    else if (decodedSolved) setStage((s) => (s === "decrypt" ? "vault" : s));
  }, [hydrated, decodedSolved, vaultOpen]);

  if (!hydrated) return <main className="min-h-screen bg-black" />;
  const n = FRIEND_IDS.filter((id) => completed[id]).length;
  if (n < 9 && !organizer)
    return (
      <main className="min-h-screen bg-archive text-white flex items-center justify-center p-6">
        <div className="classified-card p-8 max-w-lg text-center">
          <div className="stamp text-red-400">ACCESS DENIED</div>
          <p className="mt-4">The archive is sealed until all nine fragments are recovered ({n}/9).</p>
          <Link href="/host" className="inline-block mt-4 underline">Back to the host screen</Link>
        </div>
      </main>
    );

  return (
    <main className="min-h-screen bg-archive text-white">
      {stage === "decrypt" && <DecryptStage onDone={() => setStage("vault")} />}
      {stage === "vault" && <VaultStage onDone={() => setStage("reveal")} />}
      {stage === "reveal" && <RevealStage onDone={() => setStage("thanks")} />}
      {stage === "thanks" && <ThanksStage />}
    </main>
  );
}

/* ---------- 1. DECRYPTION ---------- */
function DecryptStage({ onDone }: { onDone: () => void }) {
  const completed = useGame((s) => s.completed);
  const setDecoded = useGame((s) => s.setDecodedSolved);
  const order = gridInReadingOrder();
  const letters = order.map((id) => completed[id]?.fragment ?? "?");
  const [shift, setShift] = useState(0);
  const [answer, setAnswer] = useState("");
  const [err, setErr] = useState("");
  const preview = letters.map((l) => (l === "?" ? "?" : caesarShift(l, shift)));

  const check = () => {
    const expected = caesarShift(letters.join(""), -3);
    if (normalizeMessage(answer) === expected && !letters.includes("?")) {
      sfx("unlock");
      setDecoded(true);
      onDone();
    } else {
      sfx("error");
      setErr("DECRYPTION REJECTED. The archive says: 'that is not a message, that is a keyboard sneeze'.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-8">
      <div className="font-mono text-xs tracking-[0.35em] text-red-400 text-center">STAGE 1 / 2 · DECRYPTION CONSOLE</div>
      <h1 className="text-3xl sm:text-5xl font-black text-center mt-2">The message is encrypted.</h1>
      <div className="classified-card p-4 mt-4 text-sm">
        <Typewriter lines={STORY.allDoneLines} className="text-cyan-100" />
      </div>
      <div className="grid md:grid-cols-2 gap-6 mt-6 items-center">
        <div>
          <div className="font-mono text-xs text-white/50 text-center mb-2">ENCRYPTED GRID</div>
          <div className="grid grid-cols-3 gap-2 w-fit mx-auto">
            {letters.map((l, i) => (
              <div key={i} className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 border-white/20 flex items-center justify-center font-mono font-black text-4xl" style={{ color: FRIENDS[order[i]].accent }}>
                {l}
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="font-mono text-xs text-white/50 text-center mb-2">CIPHER WHEEL · TRY A SHIFT</div>
          <CipherWheel shift={shift} setShift={setShift} />
          <div className="grid grid-cols-3 gap-2 w-fit mx-auto mt-4">
            {preview.map((l, i) => (
              <div key={i} className="w-12 h-12 rounded-lg border border-cyan-300/40 bg-cyan-300/5 flex items-center justify-center font-mono font-black text-2xl text-cyan-200" data-testid={`preview-${i}`}>
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="classified-card p-4 mt-6 max-w-xl mx-auto">
        <div className="font-mono text-xs text-white/50">TYPE THE DECRYPTED MESSAGE (read the grid like a book)</div>
        <div className="flex gap-2 mt-2">
          <input
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value.toUpperCase());
              setErr("");
            }}
            onKeyDown={(e) => e.key === "Enter" && check()}
            className="flex-1 min-w-0 bg-black/50 border border-white/20 rounded px-3 py-2 font-mono text-xl tracking-widest"
            data-testid="decrypt-input"
          />
          <button className="px-4 rounded bg-cyan-300 text-black font-black" onClick={check} data-testid="decrypt-submit">
            DECRYPT
          </button>
        </div>
        {err && <p className="text-red-300 text-xs mt-2">{err}</p>}
      </div>
    </div>
  );
}

function CipherWheel({ shift, setShift }: { shift: number; setShift: (n: number) => void }) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const R = 120,
    r2 = 88;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="-150 -150 300 300" className="w-64 h-64">
        <circle r={140} fill="#0d1117" stroke="#ffffff22" />
        {A.split("").map((ch, i) => {
          const a = (i / 26) * Math.PI * 2 - Math.PI / 2;
          return (
            <text key={ch} x={Math.cos(a) * R} y={Math.sin(a) * R + 5} textAnchor="middle" className="fill-white/80 font-mono" fontSize={14}>
              {ch}
            </text>
          );
        })}
        <motion.g animate={{ rotate: (-shift * 360) / 26 }} transition={{ type: "spring", stiffness: 120, damping: 14 }}>
          <circle r={104} fill="#0b2a3a" stroke="#67e8f966" />
          {A.split("").map((ch, i) => {
            const a = (i / 26) * Math.PI * 2 - Math.PI / 2;
            return (
              <text key={ch} x={Math.cos(a) * r2} y={Math.sin(a) * r2 + 5} textAnchor="middle" className="fill-cyan-300 font-mono font-bold" fontSize={13}>
                {caesarShift(ch, 0)}
              </text>
            );
          })}
        </motion.g>
        <circle r={60} fill="#07090d" stroke="#ffffff22" />
        <text y={-6} textAnchor="middle" className="fill-white/50 font-mono" fontSize={10}>SHIFT</text>
        <text y={22} textAnchor="middle" className="fill-white font-mono font-black" fontSize={30} data-testid="shift-value">
          {shift > 0 ? `+${shift}` : shift}
        </text>
      </svg>
      <div className="flex gap-2 mt-1">
        <button className="w-12 h-12 rounded-full border border-white/20 text-2xl" onClick={() => { setShift(Math.max(-13, shift - 1)); sfx("click"); }} data-testid="shift-minus">−</button>
        <button className="px-3 h-12 rounded-full border border-white/20 text-xs font-mono" onClick={() => setShift(0)}>reset</button>
        <button className="w-12 h-12 rounded-full border border-white/20 text-2xl" onClick={() => { setShift(Math.min(13, shift + 1)); sfx("click"); }} data-testid="shift-plus">+</button>
      </div>
    </div>
  );
}

/* ---------- 2. VAULT ---------- */
function VaultStage({ onDone }: { onDone: () => void }) {
  const setVaultOpen = useGame((s) => s.setVaultOpen);
  const [digits, setDigits] = useState("");
  const [state, setState] = useState<"idle" | "wrong" | "open">("idle");
  const [tries, setTries] = useState(0);
  const press = (d: string) => {
    if (state === "open") return;
    sfx("click");
    setState("idle");
    setDigits((x) => (x + d).slice(0, 4));
  };
  const enter = () => {
    if (digits === vaultCode()) {
      setState("open");
      sfx("unlock");
      setVaultOpen(true);
      setTimeout(onDone, 2200);
    } else {
      setState("wrong");
      setTries((t) => t + 1);
      sfx("error");
      setTimeout(() => setDigits(""), 600);
    }
  };
  const quips = [
    "WRONG. The vault has notified your mother.",
    "WRONG AGAIN. The vault suggests reading Olya's investment memo. Appendix Z. Nobody reads Appendix Z.",
    "STILL WRONG. Corners. Reading order. Last digit. The vault is losing patience and gaining weight.",
  ];
  return (
    <div className="max-w-xl mx-auto p-4 sm:p-8 text-center">
      <div className="font-mono text-xs tracking-[0.35em] text-red-400">STAGE 2 / 2 · {FINALE.vaultTitle}</div>
      <h1 className="text-3xl sm:text-5xl font-black mt-2">YOU MATTER</h1>
      <p className="text-white/60 mt-2">Message accepted. The vault demands a four-digit combination.</p>
      <motion.div
        className="classified-card mt-6 p-6 mx-auto w-full max-w-sm"
        animate={state === "wrong" ? { x: [0, -12, 12, -8, 8, 0] } : state === "open" ? { scale: [1, 1.05, 0.95], rotateY: [0, 0, 90] } : {}}
        transition={{ duration: state === "open" ? 2 : 0.4 }}
      >
        <div className="flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`w-14 h-16 rounded-lg border-2 flex items-center justify-center text-3xl font-mono font-black ${state === "open" ? "border-emerald-400 text-emerald-300" : state === "wrong" ? "border-red-400 text-red-300" : "border-white/30"}`}>
              {digits[i] ?? ""}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3 mt-6">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} className="h-14 rounded-full bg-white/10 text-2xl font-bold active:bg-white/30" onClick={() => press(d)} data-testid={`key-${d}`}>
              {d}
            </button>
          ))}
          <button className="h-14 rounded-full bg-white/5 text-sm" onClick={() => setDigits("")}>CLR</button>
          <button className="h-14 rounded-full bg-white/10 text-2xl font-bold" onClick={() => press("0")} data-testid="key-0">0</button>
          <button className="h-14 rounded-full bg-emerald-400 text-black font-black" onClick={enter} data-testid="key-enter">OPEN</button>
        </div>
        {state === "wrong" && <p className="text-red-300 text-sm mt-3">{quips[Math.min(tries - 1, quips.length - 1)]}</p>}
        {state === "open" && <p className="text-emerald-300 font-mono mt-3">VAULT OPENING…</p>}
      </motion.div>
    </div>
  );
}

/* ---------- 3. REVEAL ---------- */
function RevealStage({ onDone }: { onDone: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6" data-testid="finale-reveal">
      <div className="max-w-2xl w-full">
        <Typewriter lines={FINALE.revealLines} speed={35} onDone={() => setDone(true)} className="text-lg sm:text-2xl text-white" />
      </div>
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: done ? 0 : 3 }}
        className="mt-8 px-6 py-3 rounded-xl bg-[#ffd500] text-black font-black"
        onClick={onDone}
        data-testid="reveal-continue"
      >
        {done ? "OPEN THE IDENTITY ARCHIVE" : "skip ▸"}
      </motion.button>
    </div>
  );
}

/* ---------- 4. THANK YOU ---------- */
function ThanksStage() {
  const [focus, setFocus] = useState<number>(-1);
  const ids = useMemo(() => [...FRIEND_IDS], []);
  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8" data-testid="finale-thanks">
      <Confetti count={120} />
      <div className="text-center">
        <div className="font-mono text-xs tracking-[0.35em] text-emerald-300">IDENTITY ARCHIVE · FULLY RECONSTRUCTED</div>
        <h1 className="text-4xl sm:text-6xl font-black mt-2">Thank you.</h1>
        <p className="mt-3 text-lg text-white/80 max-w-2xl mx-auto">{FINALE.groupMessage}</p>
        <p className="mt-2 font-mono text-white/50">{FINALE.signature}</p>
      </div>
      <div className="mt-8 grid lg:grid-cols-2 gap-6">
        <SongPlayer />
        <MediaSlot
          src={media.groupVideo}
          kind="video"
          className="w-full aspect-video rounded-xl bg-black"
          fallbackTitle="Group memory reel"
          fallbackText="Place group.mp4 in /public/media/finale/ to show it here."
          fallbackEmoji="💛"
          accent="#ffd500"
        />
      </div>
      <h2 className="mt-10 font-mono text-sm tracking-widest text-white/60 text-center">PERSONAL FILES — click a name</h2>
      <div className="grid sm:grid-cols-3 gap-3 mt-3">
        {ids.map((id, i) => {
          const f = FRIENDS[id];
          const open = focus === i;
          return (
            <motion.button
              key={id}
              layout
              onClick={() => setFocus(open ? -1 : i)}
              className="classified-card p-4 text-left"
              style={{ borderColor: f.accent }}
              data-testid={`thanks-${id}`}
            >
              <div className="flex items-center gap-3">
                <Avatar id={id} name={f.name} accent={f.accent} emoji={f.emoji} size={52} />
                <div>
                  <div className="font-black text-lg">{f.name}</div>
                  <div className="text-xs text-white/50">{f.identityTheme.slice(0, 70)}{f.identityTheme.length > 70 ? "…" : ""}</div>
                </div>
              </div>
              <AnimatePresence>
                {open && (
                  <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-3 text-white/90 leading-relaxed">
                    {f.appreciation.startsWith("[ORGANIZER") ? "(This message will be delivered in person.)" : f.appreciation}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>
      <div className="text-center mt-10 mb-6 font-mono text-xs text-white/40">
        ARCHIVIST-9000 has been shut down. Its last log entry: &ldquo;he did not do it alone. Happy birthday.&rdquo; · {STORY.partyDate}
      </div>
    </div>
  );
}
