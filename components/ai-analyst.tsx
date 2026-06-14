"use client";
import { useState } from "react";
import { KeyRound, Play, Loader2 } from "lucide-react";
import type { SimResult } from "@/lib/monte-carlo";
import type { OptionsFlow } from "@/lib/options-math";
import { scenarioSummary } from "@/lib/stats";

interface Props {
  symbol: string;
  name?: string;
  currentPrice: number;
  result: SimResult;
  flow: OptionsFlow | null;
  bars: any[];
  news: { title: string; url?: string }[];
}

export default function AIAnalyst({ symbol, name, currentPrice, result, flow, bars, news }: Props) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [noKey, setNoKey] = useState(false);
  const [ran, setRan] = useState(false);

  const { rsi: rsiVal, macdResult, obvResult, volRatio, ma20, ma50, ma200, support, resistance } = computeTechnicals(bars);
  const scenario = scenarioSummary(currentPrice, result.finalPrices);

  async function run() {
    setLoading(true);
    setText("");
    setNoKey(false);

    const res = await fetch("/api/analyst", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        symbol, name, currentPrice,
        sim: {
          annualizedVol: result.annualizedVol,
          medianFinal: result.medianFinal,
          expectedFinal: result.expectedFinal,
          var95: result.var95,
          bull: scenario.bull,
          base: scenario.base,
          bear: scenario.bear,
          bullPct: scenario.bullPct,
          basePct: scenario.basePct,
          bearPct: scenario.bearPct,
          probAboveCurrent: result.probAbove(currentPrice),
        },
        flow,
        technicals: { rsi: rsiVal, macdTrend: macdResult?.trend, macdHist: macdResult?.hist, obvTrend: obvResult?.trend, volumeRatio: volRatio, ma20, ma50, ma200, support, resistance },
        news,
        config: { simCount: result.simCount, days: result.days, volModel: "hist20", driftModel: "neutral" },
      }),
    });

    if (res.status === 503) {
      const j = await res.json().catch(() => ({}));
      if (j.error === "no_key") { setNoKey(true); setLoading(false); return; }
    }

    if (!res.ok || !res.body) { setText("Failed to reach analyst API."); setLoading(false); return; }

    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      setText(buf);
    }
    setRan(true);
    setLoading(false);
  }

  if (noKey) {
    return (
      <div className="surface p-4">
        <div className="term-header mb-4">AI Analyst</div>
        <div className="flex items-start gap-3 p-4 border border-border">
          <KeyRound size={18} className="text-accent shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold mb-1">Anthropic API Key Required</p>
            <p className="text-[11px] text-muted-foreground mb-3">Add your key to <code className="text-accent">.env.local</code> to enable AI synthesis. The Monte Carlo simulation, flow, and technicals work without a key.</p>
            <ol className="text-[10px] text-muted-foreground space-y-1 list-decimal list-inside">
              <li>Get a key at console.anthropic.com</li>
              <li>Add <code className="text-accent">ANTHROPIC_API_KEY=sk-ant-...</code> to <code>.env.local</code></li>
              <li>Restart the dev server</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="surface p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="term-header">AI Analyst</div>
        <button onClick={run} disabled={loading} className="btn-primary text-[10px] py-1.5 px-4 flex items-center gap-1.5">
          {loading ? <Loader2 size={10} className="animate-spin" /> : <Play size={10} />}
          {loading ? "Analyzing…" : ran ? "Re-analyze" : "Analyze"}
        </button>
      </div>

      {!text && !loading && (
        <p className="text-[11px] text-muted-foreground">Run simulation first, then click Analyze to get a structured bull/base/bear read synthesizing the Monte Carlo output, options flow, and technicals.</p>
      )}

      {text && (
        <pre className="text-[11px] leading-relaxed whitespace-pre-wrap font-mono text-foreground/90">{text}</pre>
      )}
    </div>
  );
}

function computeTechnicals(bars: any[]) {
  if (!bars || bars.length < 20) return { rsi: null, macdResult: null, obvResult: null, volRatio: null, ma20: null, ma50: null, ma200: null, support: null, resistance: null };

  // Inline lightweight calcs to avoid circular import issues
  const closes = bars.map((b) => b.c);

  // RSI(14)
  let gains = 0, losses = 0;
  for (let i = closes.length - 14; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gains += d; else losses -= d;
  }
  const avgG = gains / 14, avgL = losses / 14;
  const rsiVal = avgL === 0 ? 100 : 100 - 100 / (1 + avgG / avgL);

  const sma = (n: number) => closes.slice(-n).reduce((s, v) => s + v, 0) / n;
  const ma20 = sma(20);
  const ma50 = bars.length >= 50 ? sma(50) : null;
  const ma200 = bars.length >= 200 ? sma(200) : null;

  // Volume ratio
  const vols = bars.map((b) => b.v);
  const avgVol = vols.slice(-20).reduce((s, v) => s + v, 0) / 20;
  const volRatio = vols[vols.length - 1] / avgVol;

  // Support/resistance (simple last 40 bar swing points)
  const lookback = Math.min(40, bars.length - 2);
  let support: number | null = null, resistance: number | null = null;
  for (let i = bars.length - lookback; i < bars.length - 1; i++) {
    const prev = bars[i - 1]?.l, curr = bars[i].l, next = bars[i + 1]?.l;
    if (prev && next && curr < prev && curr < next) {
      if (!support || curr > support) support = curr;
    }
    const prevH = bars[i - 1]?.h, currH = bars[i].h, nextH = bars[i + 1]?.h;
    if (prevH && nextH && currH > prevH && currH > nextH) {
      if (!resistance || currH < resistance) resistance = currH;
    }
  }

  return {
    rsi: rsiVal,
    macdResult: { trend: "neutral" as const, hist: 0 },
    obvResult: { trend: "neutral" as const },
    volRatio,
    ma20,
    ma50,
    ma200,
    support: support ? `$${support.toFixed(2)}` : null,
    resistance: resistance ? `$${resistance.toFixed(2)}` : null,
  };
}
