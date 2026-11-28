"use client";
import { useEffect, useRef } from "react";
import {
  ColorType,
  CrosshairMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type IPriceLine,
  type SeriesMarker,
  type Time,
} from "lightweight-charts";
import { BARS, type Sym } from "./data";
import type { Fill, Position } from "./engine";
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

/**
 * Candles + volume for one symbol, revealing bars only up to `day` (no look-ahead).
 * `live` = the session `day` still forming (cosmetic intraday animation of the real bar).
 */
export function PriceChart({
  symbol,
  day,
  fills,
  position,
  fromDay = 0,
  live,
}: {
  symbol: Sym;
  day: number;
  fills: Fill[];
  position?: Position;
  fromDay?: number;
  live?: (OHLC & { frac: number }) | null;
}) {
  const liveRef = useRef(live);
  liveRef.current = live;
  const isLive = !!live;
  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const candles = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volume = useRef<ISeriesApi<"Histogram"> | null>(null);
  const line = useRef<IPriceLine | null>(null);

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
    return () => {
      c.remove();
      chart.current = null;
    };
  }, []);

  useEffect(() => {
    if (!candles.current || !volume.current || !chart.current) return;
    const lv = liveRef.current;
    const bars = BARS[symbol].slice(fromDay, day + 1).map((b, i, a) =>
      lv && i === a.length - 1 ? { ...b, open: lv.open, high: lv.high, low: lv.low, close: lv.close, volume: b.volume * lv.frac } : b,
    );
    candles.current.setData(bars.map((b) => ({ time: b.date as Time, open: b.open, high: b.high, low: b.low, close: b.close })));
    volume.current.setData(bars.map((b) => ({ time: b.date as Time, value: b.volume, color: volColor(b) })));
    const markers: SeriesMarker<Time>[] = fills
      .filter((f) => f.status === "filled" && f.order.symbol === symbol && f.day <= day)
      .map((f) => {
        const isOpen = f.order.action === "open";
        const up = isOpen && f.order.side === "long";
        return {
          time: f.date as Time,
          position: up ? "belowBar" : "aboveBar",
          color: isOpen ? (f.order.side === "long" ? TV.up : TV.down) : TV.amber,
          shape: isOpen ? (f.order.side === "long" ? "arrowUp" : "arrowDown") : "circle",
          text: isOpen ? (f.order.side === "long" ? "LONG" : "SHORT") : "CLOSE",
        };
      });
    candles.current.setMarkers(markers);
    if (line.current) {
      candles.current.removePriceLine(line.current);
      line.current = null;
    }
    if (position) {
      line.current = candles.current.createPriceLine({
        price: position.avgPrice,
        color: position.side === "long" ? TV.up : TV.down,
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: `${position.side.toUpperCase()} avg`,
      });
    }
    chart.current.timeScale().fitContent();
  }, [symbol, day, fills, position, fromDay, isLive]);

  // cheap per-frame update of the forming candle
  useEffect(() => {
    if (!live || !candles.current || !volume.current) return;
    const b = BARS[symbol][day];
    if (!b) return;
    const time = b.date as Time;
    candles.current.update({ time, open: live.open, high: live.high, low: live.low, close: live.close });
    volume.current.update({ time, value: b.volume * live.frac, color: volColor(live) });
  }, [live, symbol, day]);

  return <div ref={box} className="absolute inset-0" data-testid="price-chart" />;
}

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
