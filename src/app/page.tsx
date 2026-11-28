"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { STORY } from "@/content/story";
import { FRIENDS } from "@/content/friends";
import { FRIEND_IDS } from "@/lib/game-engine/types";
import { Typewriter } from "@/components/ui/Typewriter";
import { Pixel, exhibitSize } from "@/components/pixel/Pixel";
import { SpriteToy } from "@/components/pixel/SpriteToy";
import { Archivist } from "@/components/pixel/Archivist";
import { FRIEND_SPRITES } from "@/components/pixel/friendSprites";
import { ExhibitPainting } from "@/components/art/ExhibitPainting";

const DOORS = [
  { href: "/host", id: "go-host", sprite: "archivist", no: "I", title: "Host screen", text: "For the laptop on the TV. Shows the archive, the fragments and the finale." },
  { href: "/join", id: "go-join", sprite: "folder", no: "II", title: "I am a suspect", text: "Join the party with a code and play your mission on your phone." },
  { href: "/admin", id: "go-admin", sprite: "stamp", no: "III", title: "Organizer", text: "PIN-protected. Rehearsal, skip and reset controls." },
] as const;

export default function Landing() {
  const [ready, setReady] = useState(false);
  return (
    <main className="min-h-screen bg-archive text-fg overflow-x-hidden">
      <div className="border-b border-[var(--line)]">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-3 label text-[10px] sm:text-[11px]">
          <span className="truncate">Ministry of Identity Reconstruction · Dept. of Birthdays</span>
          <span className="shrink-0 text-stamp">Form 29/11</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pt-6 pb-10 lg:pt-12 grid lg:grid-cols-[1.2fr_1fr] gap-10 lg:gap-14 items-start">
        <ExhibitPainting />

        <div>
          <div className="label text-stamp">Exhibit 29/11 · reconstruction in progress</div>
          <h1 className="display-title text-[44px] leading-[0.95] sm:text-7xl mt-3">
            Who made me
            <br />
            <span className="italic text-brass">who I am?</span>
          </h1>
          <p className="mt-3 font-display italic text-xl text-muted">{STORY.subtitle}</p>

          <div className="crt mt-6 p-4 sm:p-5 min-h-[200px]">
            <div className="flex items-center gap-2 label !text-phosphor/70 mb-3">
              <span className="w-2 h-2 bg-phosphor animate-pulse" /> {STORY.aiName} · narrator channel
            </div>
            <Typewriter lines={STORY.introLines} onDone={() => setReady(true)} className="text-[19px] sm:text-[21px] leading-snug text-phosphor" />
            {!ready && (
              <button className="relative z-10 label !text-phosphor/50 underline underline-offset-4" onClick={() => setReady(true)}>
                skip intro
              </button>
            )}
          </div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0.4 }} className="mt-6 grid gap-3">
            {DOORS.map((d) => (
              <Link
                key={d.id}
                href={d.href}
                className="group classified-card flex items-center gap-4 p-3 pr-4 hover:border-brass/60 hover:-translate-y-0.5 transition"
                data-testid={d.id}
              >
                <div className="w-14 h-14 shrink-0 grid place-items-center bg-[#120e09] border border-[var(--line)]">
                  <Pixel sprite={d.sprite} size={d.sprite === "archivist" ? 44 : 36} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display italic text-brass">{d.no}.</span>
                    <span className="font-display text-xl font-semibold">{d.title}</span>
                  </div>
                  <div className="text-sm text-muted">{d.text}</div>
                </div>
                <span className="font-display text-2xl text-faint group-hover:text-brass transition">→</span>
              </Link>
            ))}
          </motion.div>
        </div>
      </div>

      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="label">Gallery of influences</div>
            <h2 className="font-display text-2xl sm:text-3xl mt-1">Nine exhibits awaiting identification</h2>
          </div>
          <div className="hidden sm:block"><Archivist side="left" /></div>
        </div>
        <div className="mt-6 relative">
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-x-2 gap-y-6 items-start">
            {FRIEND_IDS.map((id, i) => (
              <div key={id} className="flex flex-col items-center text-center">
                <div className="h-[84px] flex items-end">
                  <SpriteToy sprite={FRIEND_SPRITES[id].emblem} size={exhibitSize(FRIEND_SPRITES[id].emblem, 60)} quip={FRIEND_SPRITES[id].quip} />
                </div>
                <div className="mt-2 w-full border-t-4 border-[#3a2a18] shadow-[0_3px_0_#0b0805]" />
                <div className="mt-2 label !text-[10px] !tracking-[0.12em]">No. {String(i + 1).padStart(2, "0")}</div>
                <div className="font-display text-sm leading-tight">{FRIENDS[id].name}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="sm:hidden mt-8"><Archivist /></div>
      </section>
    </main>
  );
}

