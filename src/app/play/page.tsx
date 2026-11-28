"use client";
import Link from "next/link";
import { FRIEND_IDS } from "@/lib/game-engine/types";
import { FRIENDS } from "@/content/friends";
import { useGame } from "@/lib/persistence/store";
import { Avatar } from "@/components/media/MediaSlot";
import { SyncBadge } from "@/components/ui/SyncBadge";
import { ManualCodeEntry } from "@/components/game/ManualCodeEntry";
import { useHydrated } from "@/lib/useHydrated";

export default function PlayerHub() {
  const hydrated = useHydrated();
  const completed = useGame((s) => s.completed);
  const n = Object.keys(completed).length;
  if (!hydrated) return <main className="min-h-screen bg-archive" />;
  return (
    <main className="min-h-screen bg-archive text-white p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/" className="font-mono text-xs text-white/50">← ARCHIVE ENTRANCE</Link>
          <SyncBadge />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black mt-4">Choose your file, suspect.</h1>
        <p className="text-white/60 mt-1">
          Each of you has one mission. Friends may assist (the AI calls this &ldquo;collusion&rdquo; and allows it). {n}/9 fragments recovered.
        </p>
        <div className="mt-2 h-2 rounded bg-white/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#005bbb] to-[#ffd500] transition-all" style={{ width: `${(n / 9) * 100}%` }} />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
          {FRIEND_IDS.map((id) => {
            const f = FRIENDS[id];
            const done = !!completed[id];
            return (
              <Link
                key={id}
                href={`/mission/${id}`}
                className="classified-card p-4 flex gap-3 items-center hover:translate-y-[-2px] transition"
                style={{ borderColor: done ? f.accent : undefined }}
                data-testid={`mission-card-${id}`}
              >
                <Avatar id={id} name={f.name} accent={f.accent} emoji={f.emoji} size={56} />
                <div className="min-w-0">
                  <div className="font-mono text-[10px] tracking-widest text-white/40">SUSPECT: {f.name.toUpperCase()}</div>
                  <div className="font-bold truncate">{f.missionTitle}</div>
                  <div className="text-xs text-white/50 line-clamp-2">{f.missionTagline}</div>
                  <div className="mt-1">
                    {done ? (
                      <span className="stamp text-emerald-400 text-[10px]">RECOVERED</span>
                    ) : (
                      <span className="font-mono text-[10px] text-red-300">● RECORD CORRUPTED</span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
        <div className="classified-card p-4 mt-6 max-w-lg">
          <div className="font-mono text-xs text-white/50 mb-2">GOT A COMPLETION CODE FROM ANOTHER DEVICE?</div>
          <ManualCodeEntry />
        </div>
        {n === 9 && (
          <Link href="/finale" className="block mt-6 text-center py-4 rounded-xl bg-[#ffd500] text-black font-black text-xl" data-testid="go-finale">
            ALL FRAGMENTS RECOVERED → OPEN THE ARCHIVE
          </Link>
        )}
      </div>
    </main>
  );
}
