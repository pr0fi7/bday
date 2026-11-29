"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { getMe, setMe, useSync } from "@/lib/session/client";
import { PersonalLetter } from "@/app/finale/PersonalLetter";
import { FRIENDS } from "@/content/friends";
import { useGame } from "@/lib/persistence/store";
import { SyncBadge } from "@/components/ui/SyncBadge";
import { ManualCodeEntry } from "@/components/game/ManualCodeEntry";
import { useHydrated } from "@/lib/useHydrated";
import { FRIEND_SPRITES } from "@/components/pixel/friendSprites";
import { SpriteToy } from "@/components/pixel/SpriteToy";
import { Archivist } from "@/components/pixel/Archivist";
import { exhibitSize } from "@/components/pixel/Pixel";

export default function PlayerHub() {
  const hydrated = useHydrated();
  const completed = useGame((s) => s.completed);
  const code = useGame((s) => s.sessionCode);
  const vaultOpen = useGame((s) => s.vaultOpen);
  const status = useSync((s) => s.status);
  const [me, setMeState] = useState<FriendId | null>(null);
  useEffect(() => setMeState(getMe()), []);
  const n = Object.keys(completed).length;
  if (!hydrated) return <main className="min-h-screen bg-archive" />;
  return (
    <main className="min-h-screen bg-archive text-fg p-4 sm:p-8 overflow-x-hidden">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/" className="font-mono text-xs tracking-wider text-muted hover:text-fg">← ARCHIVE ENTRANCE</Link>
          <SyncBadge />
        </div>
        <div className="mt-6 flex items-end justify-between gap-4">
          <div>
            <div className="label text-stamp">Card catalogue · suspects</div>
            <h1 className="display-title text-4xl sm:text-5xl mt-2">
              Choose your file, <span className="italic text-brass">suspect.</span>
            </h1>
          </div>
          <div className="hidden sm:block"><Archivist side="left" /></div>
        </div>
        <p className="text-muted mt-3 max-w-2xl">
          Each of you has one mission. Friends may assist (the AI calls this &ldquo;collusion&rdquo; and allows it). {n}/9 fragments recovered.
        </p>
        {(!code || status === "offline") && (
          <p className="mt-3 text-sm text-phosphor" data-testid="play-fallback">
            {code ? "Connection to the TV lost — keep playing, it reconnects by itself. " : ""}Can&apos;t connect? Finish your mission and read your completion code to the host.
          </p>
        )}
        {vaultOpen && me && (
          <div className="mt-5">
            <PersonalLetter id={me} />
          </div>
        )}
        <div className="classified-card p-3 mt-4 flex flex-wrap items-center gap-2 text-sm" data-testid="play-me">
          <span className="text-muted">This phone belongs to</span>
          <select
            value={me ?? ""}
            onChange={(e) => {
              const v = (e.target.value || null) as FriendId | null;
              setMe(v);
              setMeState(v);
            }}
            className="input px-2 py-2 min-h-[44px] font-display"
            aria-label="Who are you?"
            data-testid="play-me-select"
          >
            <option value="">— choose your name —</option>
            {FRIEND_IDS.map((id) => (
              <option key={id} value={id}>
                {FRIENDS[id].name}
              </option>
            ))}
          </select>
          {me && (
            <Link href={`/mission/${me}`} className="font-mono text-xs text-brass underline underline-offset-4">
              open my file →
            </Link>
          )}
        </div>
        <div className="mt-3 grid grid-cols-9 gap-1" aria-hidden>
          {FRIEND_IDS.map((id, i) => (
            <div key={id} className="h-2 transition-colors" style={{ background: i < n ? "var(--brass)" : "rgba(236,225,200,0.1)" }} />
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-7">
          {FRIEND_IDS.map((id, i) => {
            const f = FRIENDS[id];
            const s = FRIEND_SPRITES[id];
            const done = !!completed[id];
            return (
              <Link
                key={id}
                href={`/mission/${id}`}
                className="group classified-card flex flex-col hover:-translate-y-0.5 hover:border-[var(--line-strong)] transition"
                style={{ borderColor: done ? f.accent : undefined }}
                data-testid={`mission-card-${id}`}
              >
                <div className="flex items-center justify-between px-3 pt-2 font-mono text-[10px] tracking-[0.18em] text-faint">
                  <span>FILE No. {String(i + 1).padStart(2, "0")}</span>
                  <span className="uppercase truncate ml-2">{f.name}</span>
                </div>
                <div className="flex gap-3 items-center p-3 pt-2">
                  <div
                    className="w-[76px] h-[76px] shrink-0 grid place-items-center rounded-[2px]"
                    style={{ background: `color-mix(in srgb, ${f.accent} ${done ? 22 : 10}%, #120e09)`, boxShadow: `inset 0 0 0 1px ${f.accent}55` }}
                  >
                    <SpriteToy sprite={s.emblem} size={exhibitSize(s.emblem, 46)} quip={s.quip} bubbleSide="bottom" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg font-semibold leading-tight">{f.missionTitle}</div>
                    <div className="text-[13px] text-muted line-clamp-2 mt-0.5 leading-snug">{f.missionTagline}</div>
                  </div>
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-[var(--line)] px-3 py-2">
                  {done ? (
                    <span className="stamp text-verdigris text-[10px]">Recovered</span>
                  ) : (
                    <span className="font-mono text-[11px] text-stamp">● record corrupted</span>
                  )}
                  <span className="font-mono text-[11px] text-faint group-hover:text-brass transition">OPEN FILE →</span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="classified-card p-4 mt-7 max-w-lg">
          <div className="label mb-2">Got a completion code from another device?</div>
          <ManualCodeEntry />
        </div>
        {n === 9 && (
          <Link href="/finale" className="btn btn-primary w-full mt-6 !py-4 !text-lg" data-testid="go-finale">
            All fragments recovered → open the archive
          </Link>
        )}
        <div className="sm:hidden mt-8"><Archivist /></div>
      </div>
    </main>
  );
}
