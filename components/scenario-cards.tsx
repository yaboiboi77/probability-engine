"use client";
import { cn, fmt$, fmtPct } from "@/lib/utils";
import { scenarioSummary } from "@/lib/stats";

interface Props { finalPrices: number[]; currentPrice: number; }

export default function ScenarioCards({ finalPrices, currentPrice }: Props) {
  const { bull, base, bear, bullPct, basePct, bearPct } = scenarioSummary(currentPrice, finalPrices);

  const cards = [
    { label: "Bull Case", sub: "P75 outcome", price: bull, pct: bullPct, color: "up" as const },
    { label: "Base Case", sub: "P50 median", price: base, pct: basePct, color: "neutral" as const },
    { label: "Bear Case", sub: "P25 outcome", price: bear, pct: bearPct, color: "down" as const },
  ];

  return (
    <div className="grid grid-cols-3 gap-px bg-border">
      {cards.map(({ label, sub, price, pct, color }) => (
        <div key={label} className="surface p-4">
          <div className="eyebrow mb-1">{label}</div>
          <div className={cn("text-xl font-bold num",
            color === "up" && "text-up",
            color === "down" && "text-down",
            color === "neutral" && "text-foreground")}>
            {fmt$(price)}
          </div>
          <div className={cn("text-sm font-bold",
            color === "up" && "text-up",
            color === "down" && "text-down",
            color === "neutral" && "text-muted-foreground")}>
            {pct >= 0 ? "+" : ""}{fmtPct(pct)}
          </div>
          <div className="text-[10px] text-muted-foreground mt-1">{sub}</div>
        </div>
      ))}
    </div>
  );
}
