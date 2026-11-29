"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMission, useMissionState } from "@/lib/game-engine/missionContext";
import {
  CLIPS,
  CLIP_BY_ID,
  TRANSITIONS,
  type ClipId,
  type TransitionId,
} from "./data";
import { ClipFrame, ProgramFrame } from "./Frames";
import { MapPanel } from "./MapPanel";
import { Notes } from "./Notes";
import { Premiere } from "./Premiere";
import { Timeline, type Selection, type TimelineHandle } from "./Timeline";
import { checkRoute, itemLen, locate, makeItem, moveItem, setDuration, setIn, setInKeepLength, setOut, startOf, syncTransitions, totalDuration, type Evidence, type TimelineItem } from "./logic";
import { validate } from "./validate";

type Page = "scout" | "edit" | "deliver";

const ACCENT = "#ff4d6d";

function tc(t: number) {
  const s = Math.floor(t);
  const f = Math.floor((t - s) * 24);
  return `00:00:${String(s).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
}

let uidSeq = 0;
const newUid = () => `${Date.now().toString(36)}${(uidSeq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

// ───────────────────────── small UI bits ─────────────────────────
function Panel({ title, right, children, className = "" }: { title: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col min-w-0 bg-[#17191f] border border-black/60 ${className}`}>
      <header className="flex items-center gap-2 h-7 px-2 bg-[#1f222a] border-b border-black/60 font-mono text-[10px] tracking-widest text-white/55 uppercase">
        <span className="flex-1 truncate">{title}</span>
        {right}
      </header>
      <div className="p-2 flex-1 min-h-0">{children}</div>
    </section>
  );
}

function NumField({ value, onCommit, testid, label, sub }: { value: number; onCommit: (v: number) => void; testid: string; label: string; sub?: string }) {
  const [draft, setDraft] = useState(value.toFixed(1));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(value.toFixed(1));
  }, [value, focused]);
  const commit = () => {
    const v = parseFloat(draft.replace(",", "."));
    if (isFinite(v)) onCommit(v);
    else setDraft(value.toFixed(1));
  };
  return (
    <div className="flex items-center gap-1">
      <span className="w-16 shrink-0 font-mono text-[11px] leading-tight text-white/70">
        {label}
        {sub && <span className="block text-[10px] text-white/40">{sub}</span>}
      </span>
      <button className="w-10 h-11 lg:w-7 lg:h-7 rounded bg-white/10 hover:bg-white/15 text-xs" onClick={() => onCommit(value - 0.5)} data-testid={`${testid}-m5`}>
        −½
      </button>
      <button className="w-10 h-11 lg:w-7 lg:h-7 rounded bg-white/10 hover:bg-white/15 text-xs" onClick={() => onCommit(value - 0.1)} data-testid={`${testid}-m1`}>
        −
      </button>
      <input
        className="w-14 h-11 lg:h-7 rounded bg-black/50 border border-white/15 text-center font-mono text-sm"
        inputMode="decimal"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          commit();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        data-testid={testid}
      />
      <button className="w-10 h-11 lg:w-7 lg:h-7 rounded bg-white/10 hover:bg-white/15 text-xs" onClick={() => onCommit(value + 0.1)} data-testid={`${testid}-p1`}>
        +
      </button>
      <button className="w-10 h-11 lg:w-7 lg:h-7 rounded bg-white/10 hover:bg-white/15 text-xs" onClick={() => onCommit(value + 0.5)} data-testid={`${testid}-p5`}>
        +½
      </button>
      <span className="font-mono text-[10px] text-white/40">s</span>
    </div>
  );
}

// ───────────────────────── render (export) modal ─────────────────────────
const RENDER_MESSAGES = [
  "Rendering pixels by hand…",
  "Teaching the night market to hold still…",
  "Removing the camera operator's thumb (emotionally)…",
  "Negotiating with the bubble-tea shop about product placement…",
  "Asking the temple for render-farm blessings…",
  "Upscaling dramatic coat to 8K…",
  "Translating 淡入 into Ukrainian and back…",
  "Why is there a runway in this project file?…",
  "Applying 1000% slow motion to something…",
  "Muxing audio (it is just the director saying 'wow')…",
];

function RenderModal({ failure, isTest, onDone, onClose }: { failure: string | null; isTest: boolean; onDone: () => void; onClose: () => void }) {
  const failAt = useRef(failure ? 30 + Math.floor(Math.random() * 30) : 101);
  const [pct, setPct] = useState(0);
  const failed = failure !== null && pct >= failAt.current;
  useEffect(() => {
    if (failed) return;
    if (pct >= 100) {
      const t = setTimeout(onDone, isTest ? 0 : 250);
      return () => clearTimeout(t);
    }
    // ~1.2 s total: quick enough to feel like a gag, not a wait
    const t = setTimeout(() => setPct((p) => Math.min(100, p + (isTest ? 50 : 5 + Math.random() * 5))), isTest ? 10 : 70);
    return () => clearTimeout(t);
  }, [pct, failed, isTest, onDone]);
  const msg = RENDER_MESSAGES[Math.min(RENDER_MESSAGES.length - 1, Math.floor((pct / 100) * RENDER_MESSAGES.length))];
  return (
    <div className="fixed inset-0 z-30 bg-black/80 flex items-center justify-center p-4" data-testid="render-modal">
      <div className="w-full max-w-md rounded-lg bg-[#1b1d23] border border-white/15 p-5 font-mono">
        <div className="text-xs tracking-widest text-white/50">RENDER QUEUE · 失落的影片_FINAL_final_v3.mp4</div>
        <div className="mt-4 h-3 rounded bg-black/60 overflow-hidden">
          <div className={`h-full transition-all ${failed ? "bg-red-600" : "bg-[#ff4d6d]"}`} style={{ width: `${Math.min(pct, failAt.current)}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-xs text-white/60">
          <span>{Math.floor(Math.min(pct, failAt.current))}%</span>
          <span>ETA: {failed ? "never" : `${Math.max(0, Math.round((100 - pct) / 9))} min (lie)`}</span>
        </div>
        {!failed ? (
          <div className="mt-3 text-sm text-white/80 min-h-[2.5em]">{msg}</div>
        ) : (
          <div className="mt-3" data-testid="render-error">
            <div className="text-red-400 font-black">✖ RENDER FAILED</div>
            <div className="mt-1 text-sm text-white/85">{failure}</div>
            <div className="mt-1 text-xs text-white/40">The director re-read the notes and is staring at you.</div>
            <button className="mt-4 px-4 py-2 rounded bg-white/10 hover:bg-white/20 text-sm" onClick={onClose} data-testid="render-close">
              {failure?.startsWith("MAP") ? "Back to the map" : "Back to the edit"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ───────────────────────── main ─────────────────────────
export default function Mission() {
  const api = useMission();
  const [page, setPage] = useMissionState<Page>("page", "scout");
  const [route, setRoute] = useMissionState<string[]>("route", []);
  const [items, setItems] = useMissionState<TimelineItem[]>("items", []);
  const [transitions, setTransitions] = useMissionState<TransitionId[]>("transitions", []);
  const [interrupted, setInterrupted] = useMissionState<boolean[]>("interrupted", [false, false]);
  const [exports, setExports] = useMissionState<number>("exports", 0);

  const [selection, setSelection] = useState<Selection>(null);
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [viewer, setViewer] = useState<"program" | "source">("program");
  const [srcClip, setSrcClip] = useState<ClipId>("exit1");
  const [srcTime, setSrcTime] = useState(0);
  const [srcPlaying, setSrcPlaying] = useState(false);
  const [render, setRender] = useState<{ failure: string | null } | null>(null);
  const [premiere, setPremiere] = useState(false);
  const [binDrag, setBinDrag] = useState<{ clipId: ClipId; sx: number; sy: number; x: number; y: number; active: boolean } | null>(null);
  const [dropHint, setDropHint] = useState<number | null>(null);
  /** tap-to-place: tap a bin clip (arms it), then tap a ⤓ slot on the timeline */
  const [armed, setArmed] = useState<ClipId | null>(null);
  const timelineRef = useRef<TimelineHandle>(null);

  const total = totalDuration(items);
  const trs = syncTransitions(transitions, items.length);

  // ── timeline mutations ──
  const commitItems = useCallback(
    (next: TimelineItem[], nextTrs?: TransitionId[]) => {
      setItems(next);
      setTransitions(syncTransitions(nextTrs ?? transitions, next.length));
    },
    [setItems, setTransitions, transitions],
  );

  const insertClip = (clipId: ClipId, index?: number) => {
    const it = makeItem(clipId, newUid());
    const at = index ?? items.length;
    const next = items.slice();
    next.splice(at, 0, it);
    const nt = trs.slice();
    if (next.length > 1) nt.splice(Math.max(0, Math.min(at, nt.length)), 0, "cut");
    commitItems(next, nt);
    setSelection({ kind: "clip", uid: it.uid });
    setPlayhead(startOf(next, at));
    setArmed(null);
  };

  const reorder = (from: number, to: number) => commitItems(moveItem(items, from, to), trs);
  const removeAt = (index: number) => {
    const next = items.filter((_, i) => i !== index);
    const nt = trs.slice();
    nt.splice(Math.max(0, index - 1), 1);
    commitItems(next, nt);
    setSelection(null);
  };
  const trim = (uid: string, edge: "in" | "out", v: number) =>
    setItems((arr) => arr.map((it) => (it.uid !== uid ? it : edge === "in" ? setIn(it, v) : setOut(it, v))));
  const setTransition = (index: number, id: TransitionId) => {
    const nt = trs.slice();
    nt[index] = id;
    setTransitions(nt);
    setPlayhead(Math.max(0, startOf(items, index + 1) - 0.6));
  };

  // first funny interruption: sequence is getting serious
  useEffect(() => {
    if (items.length >= 3 && !interrupted[0]) {
      setInterrupted([true, interrupted[1]]);
      api.interrupt(0);
    }
  }, [items.length, interrupted, setInterrupted, api]);

  // keep playhead inside the sequence
  useEffect(() => {
    if (playhead > total) setPlayhead(total);
  }, [total, playhead]);

  // ── program playback ──
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      let stop = false;
      setPlayhead((p) => {
        const n = p + dt;
        if (n >= total) {
          stop = true;
          return total;
        }
        return n;
      });
      if (stop) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total]);

  // ── source playback ──
  const srcDur = CLIP_BY_ID[srcClip].duration;
  useEffect(() => {
    if (!srcPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setSrcTime((p) => (p + dt >= srcDur ? 0 : p + dt));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [srcPlaying, srcDur]);

  // ── drag from bin to timeline (pointer events: mouse + touch) ──
  useEffect(() => {
    if (!binDrag) return;
    const move = (e: PointerEvent) => {
      setBinDrag((d) => {
        if (!d) return d;
        const active = d.active || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8;
        return { ...d, x: e.clientX, y: e.clientY, active };
      });
      setDropHint(timelineRef.current?.dropIndexAt(e.clientX, e.clientY) ?? null);
    };
    const up = (e: PointerEvent) => {
      const d = binDrag;
      const idx = timelineRef.current?.dropIndexAt(e.clientX, e.clientY) ?? null;
      const moved = Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8;
      if (moved && idx !== null) insertClip(d.clipId, idx);
      else if (!moved) {
        setArmed(d.clipId);
        setSrcClip(d.clipId);
        setSrcTime(0);
        setSrcPlaying(false);
        setViewer("source");
      }
      setBinDrag(null);
      setDropHint(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [binDrag?.clipId, binDrag?.sx, binDrag?.sy]);

  // ── export ──
  const evidence = (): Evidence => ({
    route,
    timeline: items.map((it) => ({ clipId: it.clipId, in: it.in, out: it.out })),
    transitions: trs,
  });
  const startExport = () => {
    setPlaying(false);
    setExports((n) => n + 1);
    if (!interrupted[1]) {
      setInterrupted([interrupted[0], true]);
      api.interrupt(1);
    }
    const res = validate(evidence());
    setRender({ failure: res.ok ? null : res.reason });
  };

  const selClipIndex = selection?.kind === "clip" ? items.findIndex((i) => i.uid === selection.uid) : -1;
  const selItem = selClipIndex >= 0 ? items[selClipIndex] : null;
  const loc = locate(items, playhead);

  // ───────────────────────── panels ─────────────────────────
  const bin = (
    <Panel title={`Media Bin · ${CLIPS.length} clips`} className="order-2 lg:order-1 lg:min-h-0 lg:overflow-y-auto">
      <div className="grid grid-cols-3 lg:grid-cols-2 gap-2" data-testid="media-bin">
        {CLIPS.map((c) => {
          const used = items.filter((i) => i.clipId === c.id).length;
          return (
            <div
              key={c.id}
              className={`group relative rounded overflow-hidden border cursor-grab touch-none ${srcClip === c.id && viewer === "source" ? "border-[#ff4d6d]" : "border-white/10"}`}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                setBinDrag({ clipId: c.id, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, active: false });
              }}
              data-testid={`bin-clip-${c.id}`}
            >
              <div className="aspect-video bg-black pointer-events-none">
                <ClipFrame clip={c.id} t={c.id === "market" ? 4.2 : c.duration * 0.5} className="w-full h-full" />
              </div>
              <div className="px-1.5 py-1 bg-black/70 flex items-center gap-1">
                <span className="flex-1 font-mono text-[9px] truncate text-white/80">{c.file}</span>
                <span className="font-mono text-[9px] text-white/40">{c.duration}s</span>
              </div>
              <div className="absolute top-0 left-0 h-1 w-full" style={{ background: c.color }} />
              {used > 0 && <div className="absolute bottom-7 left-1 px-1 rounded bg-black/70 font-mono text-[9px] text-yellow-300">IN SEQ ×{used}</div>}
              <button
                className="absolute top-1 right-1 w-7 h-7 rounded-full bg-[#ff4d6d] text-white font-black shadow"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => insertClip(c.id)}
                title="Append to timeline"
                data-testid={`bin-add-${c.id}`}
              >
                ＋
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] font-mono text-white/50">Tap a clip = preview it, then tap a ⤓ slot on the timeline · ＋ = append · or drag onto V1</p>
    </Panel>
  );

  const viewerPanel = (
    <Panel
      title={viewer === "program" ? "Program · Sequence 01" : `Source · ${CLIP_BY_ID[srcClip].file}`}
      className="order-1 lg:order-2 lg:min-h-0"
      right={
        <div className="flex gap-1">
          {(["source", "program"] as const).map((v) => (
            <button
              key={v}
              className={`px-2 rounded ${viewer === v ? "bg-white/15 text-white" : "text-white/40"}`}
              onClick={() => setViewer(v)}
              data-testid={`viewer-${v}`}
            >
              {v}
            </button>
          ))}
        </div>
      }
    >
      <div className="relative w-full lg:max-w-[calc((100vh-470px)*16/9)] mx-auto aspect-video bg-black overflow-hidden rounded-sm" data-testid="viewer">
        {viewer === "program" ? (
          <ProgramFrame items={items} transitions={trs} T={playhead} playing={playing} />
        ) : (
          <div className="absolute inset-0">
            <ClipFrame clip={srcClip} t={srcTime} playing={srcPlaying} className="w-full h-full" />
          </div>
        )}
      </div>
      {viewer === "program" ? (
        <div className="mt-2 flex items-center gap-2 font-mono text-xs">
          <button className="w-8 h-8 rounded bg-white/5 hover:bg-white/15" onClick={() => setPlayhead(0)} title="Go to start" data-testid="prog-start">
            ⏮
          </button>
          <button
            className="w-10 h-8 rounded bg-[#ff4d6d] text-white font-bold disabled:opacity-40"
            disabled={!items.length}
            onClick={() => {
              if (!playing && playhead >= total - 0.01) setPlayhead(0);
              setPlaying(!playing);
            }}
            data-testid="prog-play"
          >
            {playing ? "❚❚" : "▶"}
          </button>
          <span className="text-[#ff4d6d]">{tc(playhead)}</span>
          <span className="text-white/30">/ {tc(total)}</span>
          {loc && <span className="ml-auto text-white/40 truncate">shot {loc.index + 1}: {CLIP_BY_ID[items[loc.index].clipId].file}</span>}
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-2 font-mono text-xs">
          <button className="w-10 h-8 rounded bg-white/10 hover:bg-white/20" onClick={() => setSrcPlaying(!srcPlaying)} data-testid="src-play">
            {srcPlaying ? "❚❚" : "▶"}
          </button>
          <input
            type="range"
            min={0}
            max={srcDur}
            step={0.05}
            value={srcTime}
            onChange={(e) => {
              setSrcPlaying(false);
              setSrcTime(parseFloat(e.target.value));
            }}
            className="flex-1 accent-[#ff4d6d]"
            data-testid="src-scrub"
          />
          <span className="text-white/60">{srcTime.toFixed(1)}s</span>
          <button className="px-2 h-8 rounded bg-[#ff4d6d] text-white font-bold" onClick={() => insertClip(srcClip)} data-testid="src-insert">
            ＋ V1
          </button>
        </div>
      )}
    </Panel>
  );

  const inspector = (
    <Panel title="Inspector">
      <div data-testid="inspector">
        {!selection && <p className="text-xs text-white/40 font-mono">Select a clip or a transition (●) on the timeline.</p>}
        {selItem && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm" style={{ background: CLIP_BY_ID[selItem.clipId].color }} />
              <span className="font-mono text-xs">
                Shot {selClipIndex + 1} · {CLIP_BY_ID[selItem.clipId].file}
              </span>
            </div>
            <NumField key={`in-${selItem.uid}`} label="IN" sub={`src ${tc(selItem.in)}`} value={selItem.in} onCommit={(v) => setItems((arr) => arr.map((it) => (it.uid === selItem.uid ? setInKeepLength(it, v) : it)))} testid="insp-in" />
            <NumField key={`len-${selItem.uid}`} label="LENGTH" sub="on timeline" value={itemLen(selItem)} onCommit={(v) => setItems((arr) => arr.map((it) => (it.uid === selItem.uid ? setDuration(it, v) : it)))} testid="insp-len" />
            <NumField key={`out-${selItem.uid}`} label="OUT" sub={`src ${tc(selItem.out)}`} value={selItem.out} onCommit={(v) => trim(selItem.uid, "out", v)} testid="insp-out" />
            <div className="font-mono text-[11px] text-white/60">
              DURATION <b className="text-white" data-testid="insp-duration">{itemLen(selItem).toFixed(1)}s</b> · source clip 0–{CLIP_BY_ID[selItem.clipId].duration}s · IN/OUT are positions inside the source clip
            </div>
            <div className="flex gap-1 flex-wrap pt-1">
              <button className="px-3 py-2 lg:px-2 lg:py-1 rounded bg-white/5 hover:bg-white/15 text-xs disabled:opacity-30" disabled={selClipIndex === 0} onClick={() => reorder(selClipIndex, selClipIndex - 1)} data-testid="insp-left">
                ◀ Move
              </button>
              <button
                className="px-3 py-2 lg:px-2 lg:py-1 rounded bg-white/5 hover:bg-white/15 text-xs disabled:opacity-30"
                disabled={selClipIndex === items.length - 1}
                onClick={() => reorder(selClipIndex, selClipIndex + 1)}
                data-testid="insp-right"
              >
                Move ▶
              </button>
              <button className="px-3 py-2 lg:px-2 lg:py-1 rounded bg-white/5 hover:bg-white/15 text-xs" onClick={() => setPlayhead(startOf(items, selClipIndex))}>
                ⇥ Playhead here
              </button>
              <button className="px-3 py-2 lg:px-2 lg:py-1 rounded bg-red-500/20 hover:bg-red-500/40 text-xs text-red-200" onClick={() => removeAt(selClipIndex)} data-testid="insp-delete">
                ✕ Delete
              </button>
            </div>
          </div>
        )}
        {selection?.kind === "transition" && selection.index < trs.length && (
          <div className="space-y-1">
            <div className="font-mono text-xs text-white/70 mb-1">
              Transition {selection.index + 1}: shot {selection.index + 1} → shot {selection.index + 2}
            </div>
            {TRANSITIONS.map((t) => (
              <label
                key={t.id}
                className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-sm ${trs[selection.index] === t.id ? "bg-[#ff4d6d]/25 border border-[#ff4d6d]/60" : "bg-white/5 border border-transparent hover:bg-white/10"}`}
                data-testid={`tr-opt-${t.id}`}
              >
                <input type="radio" className="accent-[#ff4d6d]" checked={trs[selection.index] === t.id} onChange={() => setTransition(selection.index, t.id)} />
                <span className="w-4 text-center">{t.icon}</span>
                <span className="font-bold">{t.zh}</span>
                <span className="text-white/50 text-xs">{t.label}</span>
              </label>
            ))}
            <p className="text-[10px] text-white/35 font-mono pt-1">Effects play over the first 0.5s of the incoming shot. Press ▶ to preview.</p>
          </div>
        )}
      </div>
    </Panel>
  );

  const timeline = (
    <Panel
      title={`Timeline · Sequence 01 · ${total.toFixed(1)}s`}
      className="order-3 lg:order-4 lg:col-span-3"
      right={<span className="normal-case tracking-normal hidden sm:inline">tap clip = select · yellow [ ] = trim · ● = transition</span>}
    >
      <Timeline
        ref={timelineRef}
        items={items}
        transitions={trs}
        selection={selection}
        playhead={playhead}
        dropHint={binDrag?.active ? dropHint : null}
        onSelect={setSelection}
        onSeek={(t) => {
          setPlaying(false);
          setPlayhead(t);
          setViewer("program");
        }}
        onReorder={reorder}
        onTrim={trim}
        armed={armed}
        onSlot={(i) => {
          if (!armed) return;
          insertClip(armed, i);
          setViewer("program");
        }}
      />
      {armed && (
        <div className="mt-1 flex items-center gap-2 text-[12px] font-mono text-yellow-200" data-testid="armed-banner">
          <span className="flex-1">Tap a ⤓ slot to place {CLIP_BY_ID[armed].file}</span>
          <button className="min-h-9 px-3 rounded bg-white/10" onClick={() => setArmed(null)} data-testid="armed-cancel">
            Cancel
          </button>
        </div>
      )}
    </Panel>
  );

  const routeDone = route[route.length - 1] === "studio";
  const routeOk = routeDone && checkRoute(route) === null;
  const objective: Record<Page, [string, string]> = {
    scout: ["1/3 SCOUT", "Read 路線 in the director's notes and tap the walk on the map, from the metro exit to the 攝影棚."],
    edit: ["2/3 EDIT", "Build the film the 剪輯 notes describe: right shots, in order, trimmed, with the right transitions."],
    deliver: ["3/3 DELIVER", "Export. The render farm checks everything against the notes."],
  };

  return (
    <div className="min-h-[calc(100vh-48px)] flex flex-col bg-[#0e0f12] text-white pb-14" data-testid="ytw-root">
      {/* app title bar */}
      <div className="flex items-center gap-3 h-8 px-3 bg-[#1a1c22] border-b border-black font-mono text-[11px] text-white/60">
        <span style={{ color: ACCENT }}>◆</span>
        <span className="text-white/85">失落的影片.prproj</span>
        <span className="hidden sm:inline">— DaVinchenko Resolve™ Free Trial (day 9,412)</span>
        <span className="ml-auto">{routeOk ? "📍 route ✓" : routeDone ? "📍 route ✖" : "📍 route —"}</span>
        <span>🎞 {items.length} shots</span>
      </div>

      {/* objective banner */}
      <div className="flex items-center gap-2 min-h-10 px-3 py-1.5 bg-[#ff4d6d]/10 border-b border-[#ff4d6d]/30 text-[12px] sm:text-[13px] leading-snug" data-testid="objective">
        <span className="shrink-0 font-mono font-black text-[#ff4d6d]">{objective[page][0]}</span>
        <span className="text-white/85">{objective[page][1]}</span>
      </div>

      {page === "scout" && (
        <div className="grid gap-1 p-1 lg:grid-cols-[1fr_360px] flex-1">
          <Panel title="Location Scout · 星光站 area map">
            <div className="max-w-[640px] mx-auto">
              <MapPanel route={route} setRoute={setRoute} />
            </div>
          </Panel>
          <Panel title="Script / Notes">
            <Notes focus="route" />
            <button
              className={`mt-3 w-full py-3 rounded font-bold text-black ${routeOk ? "animate-pulse" : "opacity-70"}`}
              style={{ background: ACCENT }}
              onClick={() => setPage("edit")}
              data-testid="goto-edit"
            >
              {routeOk ? "Route approved — continue to EDIT ✂" : "Continue to EDIT ✂"}
            </button>
          </Panel>
        </div>
      )}

      {page === "edit" && (
        <div className="grid gap-1 p-1 lg:grid-cols-[260px_1fr_320px] lg:grid-rows-[minmax(0,1fr)_auto] lg:h-[calc(100vh-48px-32px-40px-56px)] lg:min-h-[460px] flex-1 lg:flex-none content-start select-none isolate">
          {bin}
          {viewerPanel}
          <div className="order-4 lg:order-3 flex flex-col gap-1 lg:min-h-0 lg:overflow-y-auto">
            {inspector}
            <Panel title="Script / Notes">
              <Notes focus="edit" />
            </Panel>
          </div>
          {timeline}
        </div>
      )}

      {page === "deliver" && (
        <div className="p-2 sm:p-6 flex-1">
          <div className="max-w-xl mx-auto rounded-lg border border-white/10 bg-[#17191f] p-4 sm:p-6">
            <div className="font-mono text-xs tracking-widest text-white/50">DELIVER · RENDER SETTINGS</div>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-sm">
              <dt className="text-white/40">Format</dt>
              <dd>H.265 · Ultra Dramatic Profile</dd>
              <dt className="text-white/40">Resolution</dt>
              <dd>8K vertical (runway-ready)</dd>
              <dt className="text-white/40">Route</dt>
              <dd data-testid="deliver-route">{route.length ? `${route.length} waypoints${routeDone ? " → 攝影棚" : " (unfinished)"}` : "not scouted"}</dd>
              <dt className="text-white/40">Sequence</dt>
              <dd>
                {items.length} shots · {total.toFixed(1)}s
              </dd>
              <dt className="text-white/40">Transitions</dt>
              <dd>{trs.length ? trs.map((t) => TRANSITIONS.find((x) => x.id === t)!.zh).join(" · ") : "—"}</dd>
              <dt className="text-white/40">Attempts</dt>
              <dd>{exports}</dd>
            </dl>
            <button
              className="mt-6 w-full py-3 rounded-lg font-black text-lg text-black disabled:opacity-40"
              style={{ background: ACCENT }}
              disabled={!items.length}
              onClick={startExport}
              data-testid="export-button"
            >
              🚀 EXPORT FILM
            </button>
            <p className="mt-2 text-xs text-white/40">The render farm double-checks the whole edit against the director&apos;s notes and the scouted route.</p>
          </div>
        </div>
      )}

      {/* DaVinci-style page bar */}
      <nav className="fixed bottom-0 inset-x-0 z-20 h-12 flex justify-center gap-1 bg-[#1a1c22] border-t border-black">
        {(
          [
            ["scout", "🗺", "Scout"],
            ["edit", "✂", "Edit"],
            ["deliver", "🚀", "Deliver"],
          ] as const
        ).map(([id, icon, label]) => (
          <button
            key={id}
            className={`px-5 flex flex-col items-center justify-center text-[10px] font-mono uppercase tracking-wider ${page === id ? "text-white border-t-2" : "text-white/40 hover:text-white/70 border-t-2 border-transparent"}`}
            style={page === id ? { borderColor: ACCENT } : undefined}
            onClick={() => {
              setPlaying(false);
              setPage(id);
            }}
            data-testid={`page-${id}`}
          >
            <span className="text-base leading-none">{icon}</span>
            {label}
          </button>
        ))}
      </nav>

      {/* ghost while dragging a clip from the bin */}
      {binDrag?.active && (
        <div
          className="fixed z-50 pointer-events-none w-28 rounded overflow-hidden border-2 shadow-2xl opacity-90"
          style={{ left: binDrag.x - 56, top: binDrag.y - 20, borderColor: CLIP_BY_ID[binDrag.clipId].color }}
        >
          <div className="aspect-video bg-black">
            <ClipFrame clip={binDrag.clipId} t={1} className="w-full h-full" />
          </div>
        </div>
      )}

      {render && (
        <RenderModal
          failure={render.failure}
          isTest={api.isTest}
          onClose={() => {
            const f = render.failure ?? "";
            setRender(null);
            setPage(f.startsWith("MAP") ? "scout" : "edit");
          }}
          onDone={() => {
            setRender(null);
            setPremiere(true);
          }}
        />
      )}
      {premiere && (
        <Premiere
          items={items}
          transitions={trs}
          isTest={api.isTest}
          onClose={() => setPremiere(false)}
          onSubmit={() => {
            const r = api.submit(evidence());
            return r.ok ? null : r.reason;
          }}
        />
      )}
    </div>
  );
}
