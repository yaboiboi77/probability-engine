"use client";
import { useEffect, useRef } from "react";
import type { SimResult, Bar } from "@/lib/monte-carlo";

interface Props {
  bars: Bar[];
  result: SimResult;
  currentPrice: number;
}

export default function SimulationChart({ bars, result, currentPrice }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    let chart: any;

    async function init() {
      const { createChart, ColorType, CrosshairMode } = await import("lightweight-charts");
      if (!containerRef.current) return;

      chart = createChart(containerRef.current, {
        layout: { background: { type: ColorType.Solid, color: "#000000" }, textColor: "#888888" },
        grid: { vertLines: { color: "#111111" }, horzLines: { color: "#111111" } },
        crosshair: { mode: CrosshairMode.Normal },
        rightPriceScale: { borderColor: "#222222" },
        timeScale: { borderColor: "#222222", timeVisible: true },
        handleScroll: true,
        handleScale: true,
      });

      // Historical candlesticks
      const candleSeries = chart.addCandlestickSeries({
        upColor: "#22c55e",
        downColor: "#ef4444",
        borderVisible: false,
        wickUpColor: "#22c55e",
        wickDownColor: "#ef4444",
      });

      const histData = bars.map((b) => ({
        time: Math.floor(b.t / 1000) as any,
        open: b.o, high: b.h, low: b.l, close: b.c,
      })).sort((a, b) => a.time - b.time);
      candleSeries.setData(histData);

      const lastHistTime = histData[histData.length - 1]?.time ?? 0;
      const dayMs = 86400;

      function futureTimes(days: number): number[] {
        const times: number[] = [];
        let t = lastHistTime;
        for (let i = 0; i < days; i++) {
          t += dayMs;
          // skip Sat/Sun for display purposes
          const d = new Date(t * 1000);
          const dow = d.getUTCDay();
          if (dow === 6) t += dayMs;
          if (dow === 0) t += dayMs * 2;
          times.push(t);
        }
        return times;
      }

      const times = futureTimes(result.days);
      const { bands } = result;

      function makeBandData(upper: number[], lower: number[]) {
        return times.map((time, i) => ({ time: time as any, value: upper[i] ?? currentPrice, topValue: upper[i] ?? currentPrice })).filter((_, i) => bands.p10[i] !== undefined);
      }

      // Outer band P10–P90 (very transparent)
      const outerBand = chart.addAreaSeries({
        topColor: "rgba(245, 158, 11, 0.06)",
        bottomColor: "rgba(245, 158, 11, 0.01)",
        lineColor: "rgba(245, 158, 11, 0.15)",
        lineWidth: 1,
        priceLineVisible: false,
      });
      outerBand.setData(times.map((time, i) => ({ time: time as any, value: bands.p90[i] ?? currentPrice })).filter((_, i) => bands.p90[i] !== undefined));

      const innerLowBand = chart.addAreaSeries({
        topColor: "rgba(0,0,0,0)",
        bottomColor: "rgba(0,0,0,0)",
        lineColor: "rgba(245, 158, 11, 0.15)",
        lineWidth: 1,
        priceLineVisible: false,
      });
      innerLowBand.setData(times.map((time, i) => ({ time: time as any, value: bands.p10[i] ?? currentPrice })).filter((_, i) => bands.p10[i] !== undefined));

      // Inner band P25–P75
      const p75Band = chart.addAreaSeries({
        topColor: "rgba(245, 158, 11, 0.12)",
        bottomColor: "rgba(245, 158, 11, 0.04)",
        lineColor: "rgba(245, 158, 11, 0.25)",
        lineWidth: 1,
        priceLineVisible: false,
      });
      p75Band.setData(times.map((time, i) => ({ time: time as any, value: bands.p75[i] ?? currentPrice })).filter((_, i) => bands.p75[i] !== undefined));

      const p25Band = chart.addAreaSeries({
        topColor: "rgba(0,0,0,0)",
        bottomColor: "rgba(0,0,0,0)",
        lineColor: "rgba(245, 158, 11, 0.25)",
        lineWidth: 1,
        priceLineVisible: false,
      });
      p25Band.setData(times.map((time, i) => ({ time: time as any, value: bands.p25[i] ?? currentPrice })).filter((_, i) => bands.p25[i] !== undefined));

      // Median P50
      const medianLine = chart.addLineSeries({
        color: "rgba(245, 158, 11, 0.9)",
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        title: "P50",
      });
      medianLine.setData(times.map((time, i) => ({ time: time as any, value: bands.p50[i] ?? currentPrice })).filter((_, i) => bands.p50[i] !== undefined));

      // 30 sampled paths
      const step = Math.max(1, Math.floor(result.samplePaths.length / 30));
      for (let i = 0; i < result.samplePaths.length; i += step) {
        const pathSeries = chart.addLineSeries({
          color: "rgba(245, 158, 11, 0.06)",
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
          crossHairMarkerVisible: false,
        });
        pathSeries.setData(times.map((time, j) => ({ time: time as any, value: result.samplePaths[i][j] ?? currentPrice })).filter((_, j) => result.samplePaths[i][j] !== undefined));
      }

      // Current price line on candle series
      candleSeries.createPriceLine({
        price: currentPrice,
        color: "rgba(255,255,255,0.3)",
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: "now",
      });

      chart.timeScale().fitContent();
    }

    init();
    return () => { chart?.remove(); };
  }, [bars, result, currentPrice]);

  return (
    <div className="surface">
      <div className="term-header px-4 pt-4">Monte Carlo Fan Chart</div>
      <div ref={containerRef} className="w-full h-[420px]" />
    </div>
  );
}
