"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { getMe, getRole, setMe } from "@/lib/session/client";
import { onHostCommand } from "@/lib/session/sync";
import { PersonalLetter, isPlaceholder } from "./PersonalLetter";
import { caesarShift, gridInReadingOrder, normalizeMessage, vaultCode } from "@/lib/game-engine/cipher";
import { useGame } from "@/lib/persistence/store";
import { FRIENDS } from "@/content/friends";
import { FINALE } from "@/content/finale";
import { STORY } from "@/content/story";
import { media } from "@/content/media";
import { Avatar, MediaSlot } from "@/components/media/MediaSlot";
import { Confetti } from "@/components/ui/Confetti";
import { Typewriter } from "@/components/ui/Typewriter";
import { SongPlayer, songControl } from "@/components/media/SongPlayer";
import { useHydrated } from "@/lib/useHydrated";
import { sfx } from "@/lib/sfx";
import { Pixel, exhibitSize } from "@/components/pixel/Pixel";
import { SpriteToy } from "@/components/pixel/SpriteToy";
import { FRIEND_SPRITES } from "@/components/pixel/friendSprites";
import { ExhibitPainting } from "@/components/art/ExhibitPainting";

type Stage = "decrypt" | "vault" | "reveal" | "thanks";

export default function Finale() {
  const hydrated = useHydrated();
  const completed = useGame((s) => s.completed);
  const decodedSolved = useGame((s) => s.decodedSolved);
  const vaultOpen = useGame((s) => s.vaultOpen);
  const organizer = useGame((s) => s.organizer);
  const sessionCode = useGame((s) => s.sessionCode);
  const [stage, setStage] = useState<Stage>("decrypt");
  const [role, setRoleState] = useState<string | null>(null);
  useEffect(() => setRoleState(getRole()), []);

  // organizer media commands reach the TV here too (song only ever plays on the host)
  useEffect(
    () =>
      onHostCommand((c) => {
        if (c.type === "song") {
          if (c.arg === "play") songControl.play();
          else if (c.arg === "pause") songControl.pause();
          else songControl.toggle();
        } else if (c.type === "skipMedia") songControl.skipToLyrics();
      }),
    [],
  );

  useEffect(() => {
    if (!hydrated) return;
    if (vaultOpen) setStage((s) => (s === "decrypt" || s === "vault" ? "reveal" : s));
    else if (decodedSolved) setStage((s) => (s === "decrypt" ? "vault" : s));
  }, [hydrated, decodedSolved, vaultOpen]);

  if (!hydrated) return <main className="min-h-screen bg-black" />;
  // a phone in a shared party never runs the group finale (or its audio): it shows its own letter
  if (role === "player" && sessionCode && sessionCode !== "LOCAL" && !organizer) return <PlayerFinale />;
  const n = FRIEND_IDS.filter((id) => completed[id]).length;
  if (n < 9 && !organizer && !vaultOpen)
    return (
      <main className="min-h-screen bg-archive text-fg flex items-center justify-center p-6">
        <div className="classified-card p-8 max-w-lg text-center">
          <Pixel sprite="vault" scale={5} className="mx-auto" />
          <div className="stamp text-stamp text-xl mt-5">ACCESS DENIED</div>
          <p className="mt-4 font-display text-lg">The archive is sealed until all nine fragments are recovered ({n}/9).</p>
          <Link href="/host" className="inline-block mt-4 font-mono text-sm underline text-muted">Back to the host screen</Link>
        </div>
      </main>
    );

  return (
    <main className="min-h-screen bg-archive text-fg overflow-x-hidden">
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
      <div className="label text-stamp text-center">Stage 1 / 2 · decryption console</div>
      <h1 className="display-title text-4xl sm:text-6xl text-center mt-2">The message is <span className="italic text-brass">encrypted.</span></h1>
      <div className="crt p-4 mt-5">
        <Typewriter lines={STORY.allDoneLines} className="text-[19px] leading-snug text-phosphor" />
      </div>
      <div className="grid md:grid-cols-2 gap-6 mt-6 items-center">
        <div>
          <div className="label text-center mb-2">Encrypted grid</div>
          <div className="grid grid-cols-3 gap-2 w-fit mx-auto">
            {letters.map((l, i) => (
              <div key={i} className="w-16 h-16 sm:w-20 sm:h-20 rounded-[3px] border-2 border-[var(--line-strong)] bg-[#100c08] flex items-center justify-center font-display font-bold text-4xl" style={{ color: FRIENDS[order[i]].accent }}>
                {l}
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="label text-center mb-2">Cipher wheel · try a shift</div>
          <CipherWheel shift={shift} setShift={setShift} />
          <div className="grid grid-cols-3 gap-2 w-fit mx-auto mt-4">
            {preview.map((l, i) => (
              <div key={i} className="w-12 h-12 rounded-[3px] border border-phosphor/40 bg-phosphor/5 flex items-center justify-center font-crt text-3xl text-phosphor" data-testid={`preview-${i}`}>
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="classified-card p-4 mt-6 max-w-xl mx-auto">
        <div className="label">Type the decrypted message (read the grid like a book)</div>
        <div className="flex gap-2 mt-2">
          <input
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value.toUpperCase());
              setErr("");
            }}
            onKeyDown={(e) => e.key === "Enter" && check()}
            className="input flex-1 min-w-0 px-3 py-2 font-mono text-xl tracking-widest"
            data-testid="decrypt-input"
          />
          <button className="btn btn-primary" onClick={check} data-testid="decrypt-submit">
            DECRYPT
          </button>
        </div>
        {err && <p className="text-stamp text-xs mt-2 font-mono">{err}</p>}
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
        <circle r={140} fill="#120e09" stroke="#d4a93a66" strokeWidth={2} />
        {A.split("").map((ch, i) => {
          const a = (i / 26) * Math.PI * 2 - Math.PI / 2;
          return (
            <text key={ch} x={Math.cos(a) * R} y={Math.sin(a) * R + 5} textAnchor="middle" className="fill-[#ece2cc] font-mono" fontSize={14}>
              {ch}
            </text>
          );
        })}
        <motion.g animate={{ rotate: (-shift * 360) / 26 }} transition={{ type: "spring", stiffness: 120, damping: 14 }}>
          <circle r={104} fill="#2a1f12" stroke="#d4a93a88" />
          {A.split("").map((ch, i) => {
            const a = (i / 26) * Math.PI * 2 - Math.PI / 2;
            return (
              <text key={ch} x={Math.cos(a) * r2} y={Math.sin(a) * r2 + 5} textAnchor="middle" className="fill-[#f5b754] font-mono font-bold" fontSize={13}>
                {caesarShift(ch, 0)}
              </text>
            );
          })}
        </motion.g>
        <circle r={60} fill="#15110c" stroke="#ece2cc33" />
        <text y={-6} textAnchor="middle" className="fill-[#b3a68d] font-mono" fontSize={10}>SHIFT</text>
        <text y={22} textAnchor="middle" className="fill-[#ece2cc] font-display font-bold" fontSize={30} data-testid="shift-value">
          {shift > 0 ? `+${shift}` : shift}
        </text>
      </svg>
      <div className="flex gap-2 mt-1">
        <button className="w-12 h-12 rounded-full border border-[var(--line-strong)] text-2xl hover:bg-white/5" onClick={() => { setShift(Math.max(-13, shift - 1)); sfx("click"); }} data-testid="shift-minus">−</button>
        <button className="px-3 h-12 rounded-full border border-[var(--line-strong)] text-xs font-mono" onClick={() => setShift(0)}>reset</button>
        <button className="w-12 h-12 rounded-full border border-[var(--line-strong)] text-2xl hover:bg-white/5" onClick={() => { setShift(Math.min(13, shift + 1)); sfx("click"); }} data-testid="shift-plus">+</button>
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
    `WRONG AGAIN. The vault suggests reading ${FRIENDS.olya.name}'s investment memo. Appendix Z. Nobody reads Appendix Z.`,
    "STILL WRONG. Corners. Reading order. Last digit. The vault is losing patience and gaining weight.",
  ];
  return (
    <div className="max-w-xl mx-auto p-4 sm:p-8 text-center">
      <Pixel sprite="vault" scale={4} className="mx-auto mb-3" /><div className="label text-stamp">Stage 2 / 2 · {FINALE.vaultTitle}</div>
      <h1 className="display-title text-5xl sm:text-7xl mt-2 italic text-brass">You matter</h1>
      <p className="text-muted mt-2">Message accepted. The vault demands a four-digit combination.</p>
      <motion.div
        className="classified-card mt-6 p-6 mx-auto w-full max-w-sm"
        animate={state === "wrong" ? { x: [0, -12, 12, -8, 8, 0] } : state === "open" ? { scale: [1, 1.05, 0.95], rotateY: [0, 0, 90] } : {}}
        transition={{ duration: state === "open" ? 2 : 0.4 }}
      >
        <div className="flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`w-14 h-16 rounded-[3px] border-2 bg-[#100c08] flex items-center justify-center text-3xl font-display font-bold ${state === "open" ? "border-verdigris text-verdigris" : state === "wrong" ? "border-stamp text-stamp" : "border-[var(--line-strong)]"}`}>
              {digits[i] ?? ""}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3 mt-6">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} className="h-14 rounded-full bg-ink-3 border border-[var(--line)] shadow-[0_3px_0_#000] text-2xl font-display font-semibold active:translate-y-[2px] active:shadow-none" onClick={() => press(d)} data-testid={`key-${d}`}>
              {d}
            </button>
          ))}
          <button className="h-14 rounded-full bg-transparent border border-[var(--line)] text-xs font-mono" onClick={() => setDigits("")}>CLR</button>
          <button className="h-14 rounded-full bg-ink-3 border border-[var(--line)] shadow-[0_3px_0_#000] text-2xl font-display font-semibold active:translate-y-[2px] active:shadow-none" onClick={() => press("0")} data-testid="key-0">0</button>
          <button className="h-14 rounded-full bg-brass text-ink font-mono font-bold shadow-[0_3px_0_#000] active:translate-y-[2px] active:shadow-none" onClick={enter} data-testid="key-enter">OPEN</button>
        </div>
        {state === "wrong" && <p className="text-stamp text-sm mt-3">{quips[Math.min(tries - 1, quips.length - 1)]}</p>}
        {state === "open" && <p className="text-verdigris font-crt text-xl mt-3">VAULT OPENING…</p>}
      </motion.div>
    </div>
  );
}

/* ---------- 3. REVEAL ---------- */
function RevealStage({ onDone }: { onDone: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <div className="min-h-screen bg-[#0b0805] flex flex-col items-center justify-center p-6" data-testid="finale-reveal">
      <div className="max-w-2xl w-full">
        <Typewriter lines={FINALE.revealLines} speed={35} onDone={() => setDone(true)} className="text-2xl sm:text-3xl leading-snug text-phosphor" />
      </div>
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: done ? 0 : 3 }}
        className="btn btn-primary mt-8"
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
  const [blown, setBlown] = useState(0);
  const ids = useMemo(() => [...FRIEND_IDS], []);
  const out = blown >= 3;
  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8" data-testid="finale-thanks">
      <Confetti count={120} />
      {out && <Confetti key="again" count={160} />}
      <div className="text-center">
        <div className="stamp text-verdigris text-xs">Identity archive · fully reconstructed</div>
        <h1 className="display-title text-6xl sm:text-8xl mt-5 italic text-brass">Thank you.</h1>
        <p className="mt-4 font-display text-xl sm:text-2xl leading-snug text-fg/90 max-w-2xl mx-auto">{FINALE.groupMessage}</p>
        <p className="mt-3 font-display italic text-muted">{FINALE.signature}</p>
      </div>

      {/* the gathering: everybody's exhibits around the cake */}
      <div className="mt-10 flex flex-col items-center">
        <button
          type="button"
          className="relative"
          onClick={() => {
            setBlown((b) => b + 1);
            sfx(blown >= 2 ? "win" : "click");
          }}
          aria-label="Birthday cake — make a wish"
          data-testid="finale-cake"
        >
          <Pixel sprite={out ? "cake_big_out" : "cake_big"} scale={6} />
        </button>
        <div className="mt-2 font-crt text-lg text-phosphor/80 h-6">
          {blown === 0 ? "make a wish, then blow (tap the cake)" : out ? "WISH FILED. Status: confidential. Happy birthday!" : `${3 - blown} more puff${3 - blown === 1 ? "" : "s"}…`}
        </div>
        <div className="mt-6 w-full overflow-hidden">
          <div className="flex flex-wrap justify-center items-end gap-x-4 gap-y-6">
            {ids.map((id, i) => (
              <div key={id} style={{ animation: `bob 1.6s ${i * 0.15}s ease-in-out infinite` }}>
                <SpriteToy sprite={FRIEND_SPRITES[id].emblem} size={exhibitSize(FRIEND_SPRITES[id].emblem, 48)} quip={`${FRIENDS[id].name}: ${FRIEND_SPRITES[id].quip}`} />
              </div>
            ))}
          </div>
          <div className="mt-2 h-[6px] bg-[#4a3520] border-t-2 border-[#6b4d2c] shadow-[0_4px_0_#0b0805]" />
        </div>
      </div>

      <div className="mt-12 grid lg:grid-cols-[1.1fr_1fr] gap-8 items-start">
        <ExhibitPainting state="restored" />
        <div className="grid gap-6">
          <SongPlayer />
          <MediaSlot
            src={media.groupVideo}
            kind="video"
            className="w-full aspect-video bg-black"
            fallbackTitle="Group memory reel"
            fallbackText="Nine people, one archive. Every memory in it was made together."
            fallbackEmoji="💛"
            fallbackSprite="heart"
            accent="#d4a93a"
          />
        </div>
      </div>

      <div className="mt-12 text-center">
        <div className="label">Personal files</div>
        <h2 className="font-display text-3xl mt-1">One letter for each co-author</h2>
        <p className="text-muted text-sm mt-1">click a name</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5 items-start">
        {ids.map((id, i) => {
          const f = FRIENDS[id];
          const open = focus === i;
          return (
            <motion.button
              key={id}
              layout
              onClick={() => setFocus(open ? -1 : i)}
              className={`text-left p-4 ${open ? "paper" : "classified-card"}`}
              style={{ borderColor: f.accent, borderTop: `4px solid ${f.accent}` }}
              data-testid={`thanks-${id}`}
            >
              <div className="flex items-center gap-3">
                <Avatar id={id} name={f.name} accent={f.accent} emoji={f.emoji} size={52} />
                <div className="min-w-0">
                  <div className="font-display font-semibold text-xl leading-tight">{f.name}</div>
                  <div className={`text-xs ${open ? "text-paper-ink/70" : "text-muted"}`}>{f.identityTheme.slice(0, 70)}{f.identityTheme.length > 70 ? "…" : ""}</div>
                </div>
              </div>
              <AnimatePresence>
                {open && (
                  <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-3 font-display text-[17px] leading-relaxed whitespace-pre-line">
                    {isPlaceholder(f.appreciation) ? "(This message will be delivered in person.)" : f.appreciation}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>
      <div className="text-center mt-12 mb-6 flex flex-col items-center gap-3">
        <Pixel sprite="archivist" scale={2} frame={1} />
        <div className="font-crt text-lg text-phosphor/70 max-w-xl">
          ARCHIVIST-9000 has been shut down. Its last log entry: &ldquo;he did not do it alone. Happy birthday.&rdquo; · {STORY.partyDate}
        </div>
      </div>
    </div>
  );
}

/* ---------- PHONE: only the player's own letter ---------- */
function PlayerFinale() {
  const vaultOpen = useGame((s) => s.vaultOpen);
  const [me, setMeState] = useState<FriendId | null>(null);
  useEffect(() => setMeState(getMe()), []);
  return (
    <main className="min-h-screen bg-archive text-fg p-4 sm:p-8" data-testid="finale-phone">
      <div className="max-w-xl mx-auto">
        <div className="label text-stamp text-center">Identity archive</div>
        {!vaultOpen ? (
          <div className="classified-card p-6 mt-4 text-center">
            <Pixel sprite="vault" scale={4} className="mx-auto" />
            <h1 className="display-title text-3xl mt-4">Look at the big screen.</h1>
            <p className="text-muted mt-3">The group finale happens on the TV. Your personal file opens here once the vault is open.</p>
            <Link href="/play" className="inline-block mt-4 font-mono text-sm underline text-muted">← back to the missions</Link>
          </div>
        ) : me ? (
          <div className="mt-4">
            <PersonalLetter id={me} />
            <button className="mt-3 font-mono text-xs underline text-muted" onClick={() => { setMe(null); setMeState(null); }}>
              not {FRIENDS[me].name}? choose again
            </button>
          </div>
        ) : (
          <div className="classified-card p-5 mt-4">
            <h1 className="display-title text-3xl text-center">Who are you?</h1>
            <p className="text-muted text-sm text-center mt-2">Pick your name to open your personal file.</p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              {FRIEND_IDS.map((id) => (
                <button key={id} className="btn btn-ghost !py-3 !normal-case !tracking-normal" onClick={() => { setMe(id); setMeState(id); }} data-testid={`finale-me-${id}`}>
                  {FRIENDS[id].name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
