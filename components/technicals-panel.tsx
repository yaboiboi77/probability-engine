"use client";
import { cn, fmt$, fmtPct } from "@/lib/utils";
import { rsi, macd, obv, volumeRatio, supportResistance, sma } from "@/lib/indicators";
import type { Bar } from "@/lib/monte-carlo";

interface Props { bars: Bar[]; currentPrice: number; }

export default function TechnicalsPanel({ bars, currentPrice }: Props) {
  if (!bars || bars.length < 30) {
    return (
      <div className="surface p-4">
        <div className="term-header mb-3">Technicals</div>
        <p className="text-[11px] text-muted-foreground">Insufficient price history for technical analysis.</p>
      </div>
    );
  }

  const rsiVal = rsi(bars);
  const macdResult = macd(bars);
  const obvResult = obv(bars);
  const volRatio = volumeRatio(bars);
  const levels = supportResistance(bars, 40);
  const ma20 = sma(bars, 20);
  const ma50 = bars.length >= 50 ? sma(bars, 50) : null;
  const ma200 = bars.length >= 200 ? sma(bars, 200) : null;

  const supports = levels.filter((l) => l.type === "support").sort((a, b) => b.price - a.price).slice(0, 2);
  const resistances = levels.filter((l) => l.type === "resistance").sort((a, b) => a.price - b.price).slice(0, 2);

  const rsiColor = rsiVal >= 70 ? "down" : rsiVal <= 30 ? "up" : undefined;
  const maColor = ma20 > 0 ? (currentPrice > ma20 ? "up" : "down") : undefined;

  return (
    <div className="surface p-4">
      <div className="term-header mb-3">Technicals</div>

      <div className="grid grid-cols-2 gap-px bg-border mb-3">
        <StatCell label="RSI (14)" value={rsiVal.toFixed(1)}
          tag={rsiVal >= 70 ? "overbought" : rsiVal <= 30 ? "oversold" : "neutral"}
          tagColor={rsiColor} />
        <StatCell label="MACD" value={macdResult.hist.toFixed(3)}
          tag={macdResult.trend}
          tagColor={macdResult.trend === "bullish" ? "up" : macdResult.trend === "bearish" ? "down" : undefined} />
        <StatCell label="OBV Trend" value=""
          tag={obvResult.trend}
          tagColor={obvResult.trend === "accumulation" ? "up" : obvResult.trend === "distribution" ? "down" : undefined} />
        <StatCell label="Volume vs 20d" value={`${volRatio.toFixed(2)}×`}
          tagColor={volRatio > 1.5 ? "up" : undefined} />
      </div>

      <div className="eyebrow mb-2">Moving Averages</div>
      <div className="space-y-1 mb-3">
        {[
          { label: "MA 20", val: ma20 },
          { label: "MA 50", val: ma50 },
          { label: "MA 200", val: ma200 },
        ].map(({ label, val }) => val !== null ? (
          <div key={label} className="flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">{label}</span>
            <span className={cn("font-mono font-bold", currentPrice >= val ? "text-up" : "text-down")}>
              {fmt$(val)}
            </span>
            <span className={cn("text-[10px]", currentPrice >= val ? "text-up" : "text-down")}>
              {currentPrice >= val ? "▲ above" : "▼ below"}
            </span>
          </div>
        ) : null)}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="eyebrow mb-1">Support</div>
          {supports.length === 0 ? <p className="text-[10px] text-muted-foreground">—</p> : supports.map((l) => (
            <div key={l.price} className="text-[11px] text-up font-mono">{fmt$(l.price)}</div>
          ))}
        </div>
        <div>
          <div className="eyebrow mb-1">Resistance</div>
          {resistances.length === 0 ? <p className="text-[10px] text-muted-foreground">—</p> : resistances.map((l) => (
            <div key={l.price} className="text-[11px] text-down font-mono">{fmt$(l.price)}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCell({ label, value, tag, tagColor }: {
  label: string; value: string; tag?: string; tagColor?: "up" | "down";
}) {
  return (
    <div className="bg-card p-3">
      <div className="eyebrow mb-1">{label}</div>
      {value && <div className="text-sm font-bold num">{value}</div>}
      {tag && (
        <span className={cn("tag inline-block mt-0.5", tagColor === "up" && "text-up border-up", tagColor === "down" && "text-down border-down")}>
          {tag}
        </span>
      )}
    </div>
  );
}
