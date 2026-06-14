"use client";
import { use, useEffect, useState, useCallback } from "react";
import Nav from "@/components/nav";
import SimConfig, { type SimParams } from "@/components/sim-config";
import SimulationChart from "@/components/simulation-chart";
import DistributionChart from "@/components/distribution-chart";
import ProbabilityPanel from "@/components/probability-panel";
import FlowPanel from "@/components/flow-panel";
import TechnicalsPanel from "@/components/technicals-panel";
import ScenarioCards from "@/components/scenario-cards";
import AIAnalyst from "@/components/ai-analyst";
import { runSimulation, type SimResult, type Bar } from "@/lib/monte-carlo";
import { pushRecent } from "@/lib/utils";
import type { OptionsFlow } from "@/lib/options-math";

interface StockData {
  symbol: string;
  currentPrice: number;
  change1d: number;
  changePct1d: number;
  bars: Bar[];
  name?: string;
}

const DEFAULT_PARAMS: SimParams = {
  days: 21,
  simCount: 1000,
  volModel: "hist20",
  driftModel: "neutral",
};

export default function TickerPage({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = use(params);
  const symbol = ticker.toUpperCase();

  const [stockData, setStockData] = useState<StockData | null>(null);
  const [flow, setFlow] = useState<OptionsFlow | null>(null);
  const [news, setNews] = useState<{ title: string; url?: string }[]>([]);
  const [simParams, setSimParams] = useState<SimParams>(DEFAULT_PARAMS);
  const [result, setResult] = useState<SimResult | null>(null);
  const [running, setRunning] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Load stock data + flow + news in parallel on mount
  useEffect(() => {
    pushRecent(symbol);
    setLoading(true);
    setLoadError(null);

    Promise.all([
      fetch(`/api/history?symbol=${symbol}`).then((r) => r.json()),
      fetch(`/api/options?symbol=${symbol}`).then((r) => r.json()).catch(() => null),
      fetch(`/api/news?symbol=${symbol}`).then((r) => r.json()).catch(() => ({ news: [] })),
    ]).then(([hist, opts, newsData]) => {
      if (hist.error) {
        setLoadError(hist.error);
        setLoading(false);
        return;
      }
      setStockData(hist);
      setFlow(opts?.putCallRatio !== undefined ? opts : null);
      setNews(newsData?.news ?? []);
      setLoading(false);
    }).catch((e) => {
      setLoadError(e.message ?? "Failed to load data");
      setLoading(false);
    });
  }, [symbol]);

  const runSim = useCallback(() => {
    if (!stockData) return;
    setRunning(true);
    setTimeout(() => {
      const r = runSimulation({
        currentPrice: stockData.currentPrice,
        bars: stockData.bars,
        volModel: simParams.volModel,
        driftModel: simParams.driftModel,
        days: simParams.days,
        simCount: simParams.simCount,
      });
      setResult(r);
      setRunning(false);
    }, 0);
  }, [stockData, simParams]);

  if (loading) {
    return (
      <main className="min-h-screen">
        <Nav />
        <div className="flex items-center justify-center h-[calc(100vh-40px)]">
          <span className="text-accent text-sm animate-pulse">Loading {symbol}…</span>
        </div>
      </main>
    );
  }

  if (loadError || !stockData) {
    return (
      <main className="min-h-screen">
        <Nav />
        <div className="flex items-center justify-center h-[calc(100vh-40px)]">
          <div className="text-center">
            <p className="text-down font-bold mb-2">Failed to load {symbol}</p>
            <p className="text-muted-foreground text-[11px]">{loadError ?? "Unknown error"}</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <Nav name={stockData.name} price={stockData.currentPrice} changePct={stockData.changePct1d} />

      <div className="p-4 space-y-4">
        {/* Top: chart + config */}
        <div className="grid grid-cols-[1fr_280px] gap-4">
          <div>
            {result ? (
              <SimulationChart bars={stockData.bars} result={result} currentPrice={stockData.currentPrice} />
            ) : (
              <div className="surface flex items-center justify-center h-[420px]">
                <div className="text-center">
                  <p className="text-muted-foreground text-sm mb-2">Configure and run simulation</p>
                  <p className="text-[10px] text-muted-foreground">{stockData.bars.length} bars loaded · {symbol}</p>
                </div>
              </div>
            )}
          </div>
          <SimConfig params={simParams} onChange={setSimParams} onRun={runSim} running={running} hasResult={!!result} />
        </div>

        {/* Scenario cards — only when result available */}
        {result && (
          <ScenarioCards finalPrices={result.finalPrices} currentPrice={stockData.currentPrice} />
        )}

        {/* Distribution + probabilities */}
        {result && (
          <div className="grid grid-cols-[1fr_320px] gap-4">
            <DistributionChart finalPrices={result.finalPrices} currentPrice={stockData.currentPrice} />
            <ProbabilityPanel result={result} currentPrice={stockData.currentPrice} />
          </div>
        )}

        {/* Flow + Technicals */}
        <div className="grid grid-cols-2 gap-4">
          <FlowPanel flow={flow} currentPrice={stockData.currentPrice} />
          <TechnicalsPanel bars={stockData.bars} currentPrice={stockData.currentPrice} />
        </div>

        {/* AI Analyst — only after simulation runs */}
        {result && (
          <AIAnalyst
            symbol={symbol}
            name={stockData.name}
            currentPrice={stockData.currentPrice}
            result={result}
            flow={flow}
            bars={stockData.bars}
            news={news}
          />
        )}

        {/* News */}
        {news.length > 0 && (
          <div className="surface p-4">
            <div className="term-header mb-3">Recent News</div>
            <div className="space-y-2">
              {news.slice(0, 6).map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-[9px] text-muted-foreground shrink-0 mt-0.5">{i + 1}.</span>
                  {item.url ? (
                    <a href={item.url} target="_blank" rel="noreferrer"
                      className="text-[11px] text-foreground hover:text-accent transition-colors leading-snug">
                      {item.title}
                    </a>
                  ) : (
                    <span className="text-[11px] text-foreground leading-snug">{item.title}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
