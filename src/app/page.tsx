"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { STORY } from "@/content/story";
import { Typewriter } from "@/components/ui/Typewriter";

export default function Landing() {
  const [ready, setReady] = useState(false);
  return (
    <main className="min-h-screen bg-archive text-white flex flex-col items-center justify-center p-4">
      <div className="max-w-3xl w-full">
        <div className="font-mono text-xs tracking-[0.4em] text-red-400 text-center">MINISTRY OF IDENTITY RECONSTRUCTION · FORM 29/11</div>
        <h1 className="glitch text-4xl sm:text-6xl font-black text-center mt-3" data-text={STORY.title}>
          {STORY.title}
        </h1>
        <div className="text-center text-white/60 mt-2 font-mono">{STORY.subtitle}</div>
        <div className="classified-card mt-8 p-5 sm:p-6 min-h-[220px]">
          <div className="flex items-center gap-2 font-mono text-xs text-cyan-300 mb-3">
            <span className="w-2 h-2 rounded-full bg-cyan-300 animate-pulse" /> {STORY.aiName} · NARRATOR CHANNEL
          </div>
          <Typewriter lines={STORY.introLines} onDone={() => setReady(true)} className="text-sm sm:text-base text-cyan-50" />
          {!ready && <button className="text-xs underline text-white/40" onClick={() => setReady(true)}>skip intro</button>}
        </div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0.35 }} className="grid sm:grid-cols-3 gap-3 mt-6">
          <Link href="/host" className="classified-card p-5 hover:border-cyan-300/60 transition" data-testid="go-host">
            <div className="text-3xl">📺</div>
            <div className="font-black mt-2">HOST SCREEN</div>
            <div className="text-sm text-white/60">For the laptop on the TV. Shows the archive, fragments and finale.</div>
          </Link>
          <Link href="/join" className="classified-card p-5 hover:border-amber-300/60 transition" data-testid="go-join">
            <div className="text-3xl">📱</div>
            <div className="font-black mt-2">I AM A SUSPECT</div>
            <div className="text-sm text-white/60">Join the party with a code and play your mission.</div>
          </Link>
          <Link href="/admin" className="classified-card p-5 hover:border-red-300/60 transition" data-testid="go-admin">
            <div className="text-3xl">🔏</div>
            <div className="font-black mt-2">ORGANIZER</div>
            <div className="text-sm text-white/60">PIN-protected. Demo, rehearsal, skip & reset controls.</div>
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
