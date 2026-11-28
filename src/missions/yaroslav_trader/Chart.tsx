"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ColorType,
  CrosshairMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type IPriceLine,
  type Logical,
  type SeriesMarker,
  type Time,
} from "lightweight-charts";
import { BARS, type Sym } from "./data";
import type { Fill } from "./engine";
import { fibLabel, fibLevels, makeDrawing, type ChartPoint, type Drawing, type Tool } from "./drawings";
import type { OHLC } from "./intraday";

export const TV = {
  bg: "#131722",
  panel: "#1e222d",
  border: "#2a2e39",
  text: "#d1d4dc",
  dim: "#787b86",
  up: "#26a69a",
  down: "#ef5350",
  blue: "#2962ff",
  amber: "#f7a600",
};

const volColor = (b: OHLC) => (b.close >= b.open ? "rgba(38,166,154,0.45)" : "rgba(239,83,80,0.45)");

export interface ChartLine {
  price: number;
  color: string;
  title: string;
  dashed?: boolean;
}

/**
 * Candles + volume for one symbol, revealing bars only up to `day` (no look-ahead).
 * `live` = the session `day` still forming (cosmetic intraday animation of the real bar).
 * Drawing tools (trend line, horizontal line, Fibonacci) live in an SVG overlay synced to the
 * chart's coordinate API; points are stored as (bar index, price) so they survive scroll / zoom.
 */
export function PriceChart({
  symbol,
  day,
  fills,
  lines,
  fromDay = 0,
  live,
  drawings,
  onDrawingsChange,
  tool,
  onToolChange,
}: {
  symbol: Sym;
  day: number;
  fills: Fill[];
  lines: ChartLine[];
  fromDay?: number;
  live?: (OHLC & { frac: number }) | null;
  drawings: Drawing[];
  onDrawingsChange: (d: Drawing[]) => void;
  tool: Tool;
  onToolChange: (t: Tool) => void;
}) {
  const liveRef = useRef(live);
  liveRef.current = live;
  const isLive = !!live;
  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const candles = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volume = useRef<ISeriesApi<"Histogram"> | null>(null);
  const priceLines = useRef<IPriceLine[]>([]);
  // overlay state
  const [ver, setVer] = useState(0);
  const bump = useCallback(() => setVer((v) => (v + 1) % 1e9), []);
  const [draft, setDraft] = useState<ChartPoint[]>([]);
  const [hover, setHover] = useState<ChartPoint | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const c = createChart(box.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: TV.bg }, textColor: TV.dim, fontSize: 11 },
      grid: { vertLines: { color: "#1f2330" }, horzLines: { color: "#1f2330" } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: TV.border },
      timeScale: { borderColor: TV.border, rightOffset: 3, barSpacing: 9 },
      handleScroll: { vertTouchDrag: false },
    });
    candles.current = c.addCandlestickSeries({
      upColor: TV.up,
      downColor: TV.down,
      borderVisible: false,
      wickUpColor: TV.up,
      wickDownColor: TV.down,
    });
    volume.current = c.addHistogramSeries({ priceFormat: { type: "volume" }, priceScaleId: "" });
    volume.current.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    candles.current.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: 0.24 } });
    chart.current = c;
    // re-project drawings whenever the view moves
    const ts = c.timeScale();
    ts.subscribeVisibleLogicalRangeChange(bump);
    ts.subscribeSizeChange(bump);
    c.subscribeCrosshairMove(bump);
    const deselect = () => setSelected(null);
    c.subscribeClick(deselect);
    return () => {
      ts.unsubscribeVisibleLogicalRangeChange(bump);
      ts.unsubscribeSizeChange(bump);
      c.unsubscribeCrosshairMove(bump);
      c.unsubscribeClick(deselect);
      c.remove();
      chart.current = null;
    };
  }, [bump]);

  useEffect(() => {
    if (!candles.current || !volume.current || !chart.current) return;
    const lv = liveRef.current;
    const bars = BARS[symbol].slice(fromDay, day + 1).map((b, i, a) =>
      lv && i === a.length - 1 ? { ...b, open: lv.open, high: lv.high, low: lv.low, close: lv.close, volume: b.volume * lv.frac } : b,
    );
    candles.current.setData(bars.map((b) => ({ time: b.date as Time, open: b.open, high: b.high, low: b.low, close: b.close })));
    volume.current.setData(bars.map((b) => ({ time: b.date as Time, value: b.volume, color: volColor(b) })));
    const markers: SeriesMarker<Time>[] = fills
      .filter((f) => f.status === "filled" && f.order.symbol === symbol && f.day <= day && f.kind !== "bracket" && f.kind !== "cancel")
      .map((f) => {
        const isOpen = f.kind === "entry" || f.kind === "limit";
        const up = isOpen && f.order.side === "long";
        const exitText: Record<string, string> = { close: "CLOSE", stop: "STOP", takeprofit: "TP", liquidation: "LIQ" };
        return {
          time: f.date as Time,
          position: up ? "belowBar" : "aboveBar",
          color: isOpen ? (f.order.side === "long" ? TV.up : TV.down) : f.kind === "liquidation" ? "#ff00aa" : TV.amber,
          shape: isOpen ? (f.order.side === "long" ? "arrowUp" : "arrowDown") : "circle",
          text: isOpen ? `${f.order.side === "long" ? "LONG" : "SHORT"}${(f.order.leverage ?? 1) > 1 ? ` ${f.order.leverage}×` : ""}` : exitText[f.kind],
        };
      });
    candles.current.setMarkers(markers);
    chart.current.timeScale().fitContent();
    bump();
  }, [symbol, day, fills, fromDay, isLive, bump]);

  const linesKey = JSON.stringify(lines);
  useEffect(() => {
    const ser = candles.current;
    if (!ser) return;
    for (const l of priceLines.current) ser.removePriceLine(l);
    priceLines.current = lines.map((l) =>
      ser.createPriceLine({ price: l.price, color: l.color, lineWidth: 1, lineStyle: l.dashed ? 2 : 0, axisLabelVisible: true, title: l.title }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey]);

  // cheap per-frame update of the forming candle
  useEffect(() => {
    if (!live || !candles.current || !volume.current) return;
    const b = BARS[symbol][day];
    if (!b) return;
    const time = b.date as Time;
    candles.current.update({ time, open: live.open, high: live.high, low: live.low, close: live.close });
    volume.current.update({ time, value: b.volume * live.frac, color: volColor(live) });
    if (drawings.length) bump();
  }, [live, symbol, day, drawings.length, bump]);

  // switching symbol / tool drops any half-finished drawing
  useEffect(() => {
    setDraft([]);
    setHover(null);
  }, [tool, symbol]);
  useEffect(() => setSelected(null), [symbol]);

  const deleteSelected = useCallback(() => {
    if (!selected) return;
    onDrawingsChange(drawings.filter((d) => d.id !== selected));
    setSelected(null);
  }, [selected, drawings, onDrawingsChange]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if ((e.key === "Delete" || e.key === "Backspace") && selected) deleteSelected();
      if (e.key === "Escape") onToolChange("cursor");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, deleteSelected, onToolChange]);

  // ---- projection helpers (valid after the chart exists) ----
  void ver;
  const c = chart.current;
  const ser = candles.current;
  const width = c ? c.timeScale().width() : 0;
  const X = (i: number) => (c ? c.timeScale().logicalToCoordinate(i as Logical) : null);
  const Y = (p: number) => (ser ? ser.priceToCoordinate(p) : null);
  const toPoint = (e: React.PointerEvent | React.MouseEvent): ChartPoint | null => {
    if (!c || !ser) return null;
    const r = (e.currentTarget as Element).getBoundingClientRect();
    const x = Math.min(e.clientX - r.left, width);
    const lg = c.timeScale().coordinateToLogical(x);
    const price = ser.coordinateToPrice(e.clientY - r.top);
    if (lg === null || price === null) return null;
    return { i: Math.round(lg * 4) / 4, price: Math.round(price * 100) / 100 };
  };

  const onCanvasClick = (e: React.MouseEvent) => {
    if (tool === "cursor") return;
    const p = toPoint(e);
    if (!p) return;
    const pts = [...draft, p];
    const d = makeDrawing(tool, pts, `${tool}-${Date.now().toString(36)}-${drawings.length}`);
    if (d) {
      onDrawingsChange([...drawings, d]);
      setDraft([]);
      setSelected(d.id);
      onToolChange("cursor");
    } else setDraft(pts);
  };

  const shapes: React.ReactNode[] = [];
  const hit = (id: string, el: React.ReactNode) => (
    <g
      key={id}
      style={{ pointerEvents: tool === "cursor" ? "auto" : "none", cursor: "pointer" }}
      onClick={(e) => {
        e.stopPropagation();
        setSelected(id);
      }}
      data-testid={id === "preview" ? "drawing-preview" : "drawing"}
      data-kind={id.split("-")[0]}
    >
      {el}
    </g>
  );
  const renderOne = (d: Drawing | { id: string; kind: Drawing["kind"]; a: ChartPoint; b?: ChartPoint }, preview = false) => {
    const sel = !preview && selected === d.id;
    const col = sel ? "#ffffff" : preview ? "#90a4ff" : TV.amber;
    const xa = X(d.a.i);
    const ya = Y(d.a.price);
    if (xa === null || ya === null) return;
    if (d.kind === "hline") {
      shapes.push(
        hit(
          d.id,
          <>
            <line x1={0} x2={width} y1={ya} y2={ya} stroke="transparent" strokeWidth={16} />
            <line x1={0} x2={width} y1={ya} y2={ya} stroke={col} strokeWidth={sel ? 2 : 1.5} />
            <text x={4} y={ya - 4} fill={col} fontSize={10} fontFamily="monospace">
              {d.a.price.toFixed(2)}
            </text>
          </>,
        ),
      );
      return;
    }
    if (!d.b) return;
    const xb = X(d.b.i);
    const yb = Y(d.b.price);
    if (xb === null || yb === null) return;
    if (d.kind === "trend") {
      shapes.push(
        hit(
          d.id,
          <>
            <line x1={xa} y1={ya} x2={xb} y2={yb} stroke="transparent" strokeWidth={16} />
            <line x1={xa} y1={ya} x2={xb} y2={yb} stroke={col} strokeWidth={sel ? 2.5 : 2} />
            {(sel || preview) && (
              <>
                <circle cx={xa} cy={ya} r={4} fill={TV.bg} stroke={col} />
                <circle cx={xb} cy={yb} r={4} fill={TV.bg} stroke={col} />
              </>
            )}
          </>,
        ),
      );
      return;
    }
    // Fibonacci retracement
    const x0 = Math.min(xa, xb);
    const x1 = Math.max(xa, xb, x0 + 60);
    const lv = fibLevels(d.a, d.b);
    shapes.push(
      hit(
        d.id,
        <>
          <line x1={xa} y1={ya} x2={xb} y2={yb} stroke={col} strokeWidth={1} strokeDasharray="4 3" />
          {lv.map(({ r, price }, k) => {
            const y = Y(price);
            if (y === null) return null;
            const ny = k + 1 < lv.length ? Y(lv[k + 1].price) : null;
            return (
              <g key={r}>
                {ny !== null && <rect x={x0} y={Math.min(y, ny)} width={x1 - x0} height={Math.abs(ny - y)} fill={FIB_COLORS[k]} opacity={0.08} />}
                <line x1={x0} x2={x1} y1={y} y2={y} stroke="transparent" strokeWidth={10} />
                <line x1={x0} x2={x1} y1={y} y2={y} stroke={sel ? "#fff" : FIB_COLORS[k]} strokeWidth={1} />
                <text x={x0 + 2} y={y - 3} fill={FIB_COLORS[k]} fontSize={10} fontFamily="monospace">
                  {fibLabel(r)} ({price.toFixed(2)})
                </text>
              </g>
            );
          })}
        </>,
      ),
    );
  };
  if (c && ser) {
    for (const d of drawings) renderOne(d);
    if (tool !== "cursor" && draft.length) {
      const b = hover ?? draft[0];
      renderOne({ id: "preview", kind: tool, a: draft[0], b }, true);
      const x = X(draft[0].i);
      const y = Y(draft[0].price);
      if (x !== null && y !== null) shapes.push(<circle key="anchor" cx={x} cy={y} r={5} fill={TV.amber} />);
    }
  }

  const tools: [Tool, string, string][] = [
    ["cursor", "↖", "Select / pan"],
    ["trend", "╱", "Trend line (2 clicks)"],
    ["hline", "—", "Horizontal line (1 click)"],
    ["fib", "Fib", "Fibonacci retracement (2 clicks: swing start, swing end)"],
  ];
  const btn = "w-8 h-8 rounded text-xs font-mono flex items-center justify-center";
  return (
    <div className="absolute inset-0">
      <div ref={box} className="absolute inset-0" data-testid="price-chart" />
      <svg
        className="absolute inset-0 w-full h-full"
        style={{ zIndex: 5, pointerEvents: tool === "cursor" ? "none" : "auto", cursor: tool === "cursor" ? "default" : "crosshair", touchAction: "none" }}
        onClick={onCanvasClick}
        onPointerMove={(e) => tool !== "cursor" && draft.length && setHover(toPoint(e))}
        data-testid="draw-layer"
        data-tool={tool}
      >
        {shapes}
      </svg>
      <div className="absolute left-1 top-1 flex flex-col gap-1 p-0.5 rounded z-10" style={{ background: "rgba(30,34,45,0.92)", border: `1px solid ${TV.border}` }}>
        {tools.map(([t, icon, title]) => (
          <button
            key={t}
            className={btn}
            style={{ background: tool === t ? TV.blue : "transparent", color: tool === t ? "#fff" : TV.text }}
            title={title}
            aria-label={title}
            onClick={() => onToolChange(tool === t ? "cursor" : t)}
            data-testid={`draw-${t}`}
          >
            {icon}
          </button>
        ))}
        <button className={`${btn} disabled:opacity-30`} style={{ color: TV.down }} disabled={!selected} onClick={deleteSelected} title="Delete selected drawing" aria-label="Delete selected drawing" data-testid="draw-delete">
          ⌫
        </button>
        <button
          className={`${btn} disabled:opacity-30 text-[9px]`}
          style={{ color: TV.dim }}
          disabled={!drawings.length}
          onClick={() => {
            onDrawingsChange([]);
            setSelected(null);
          }}
          title="Remove all drawings on this symbol"
          aria-label="Remove all drawings"
          data-testid="draw-clear"
        >
          CLR
        </button>
      </div>
      {tool !== "cursor" && (
        <div className="absolute left-11 top-1 px-2 py-1 rounded font-mono text-[10px] z-10" style={{ background: "rgba(41,98,255,0.9)", color: "#fff" }} data-testid="draw-hint">
          {tool === "hline" ? "tap a price level" : draft.length ? "tap the second point" : tool === "fib" ? "tap swing start (100%)" : "tap the first point"} · Esc cancels
        </div>
      )}
    </div>
  );
}

const FIB_COLORS = ["#787b86", "#f23645", "#ff9800", "#4caf50", "#089981", "#00bcd4", "#787b86"];

/** Tiny equity sparkline with floor/goal guides. */
export function EquitySpark({ curve, floor, goal }: { curve: { day: number; equity: number }[]; floor: number; goal: number }) {
  const w = 280,
    h = 64;
  const lo = Math.min(floor - 200, ...curve.map((c) => c.equity));
  const hi = Math.max(goal + 200, ...curve.map((c) => c.equity));
  const y = (v: number) => h - ((v - lo) / (hi - lo)) * h;
  const n = Math.max(curve.length - 1, 1);
  const pts = curve.map((c, i) => `${(i / n) * w},${y(c.equity)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-16" preserveAspectRatio="none" aria-label="equity curve">
      <line x1={0} x2={w} y1={y(goal)} y2={y(goal)} stroke={TV.up} strokeDasharray="4 3" strokeWidth={1} />
      <line x1={0} x2={w} y1={y(floor)} y2={y(floor)} stroke={TV.down} strokeDasharray="4 3" strokeWidth={1} />
      <line x1={0} x2={w} y1={y(10000)} y2={y(10000)} stroke={TV.border} strokeWidth={1} />
      {curve.length > 1 && <polyline points={pts} fill="none" stroke={TV.blue} strokeWidth={2} vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}
