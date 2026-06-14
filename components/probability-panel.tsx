"use client";
import { useState } from "react";
import { cn, fmt$, fmtPct, fmtPctAbs } from "@/lib/utils";
import type { SimResult } from "@/lib/monte-carlo";

interface Props { result: SimResult; currentPrice: number; }

export default function ProbabilityPanel({ result, currentPrice }: Props) {
  const [customTarget, setCustomTarget] = useState("");

  const targets = [
    { label: "+5%",  price: currentPrice * 1.05 },
    { label: "+10%", price: currentPrice * 1.10 },
    { label: "+20%", price: currentPrice * 1.20 },
    { label: "−5%",  price: currentPrice * 0.95 },
    { label: "−10%", price: currentPrice * 0.90 },
    { label: "−20%", price: currentPrice * 0.80 },
  ];

  const customPrice = parseFloat(customTarget);
  const customProb = !isNaN(customPrice) && customPrice > 0
    ? (customPrice > currentPrice ? result.probAbove(customPrice) : result.probBelow(customPrice)) * 100
    : null;

  return (
    <div className="surface p-4">
      <div className="term-header">Key Probabilities</div>

      <div className="grid grid-cols-2 gap-px bg-border mb-4">
        <StatBox label="Expected Outcome" value={fmt$(result.expectedFinal)}
          sub={fmtPct((result.expectedFinal / currentPrice - 1) * 100)} color={result.expectedFinal >= currentPrice ? "up" : "down"} />
        <StatBox label="Median Outcome"   value={fmt$(result.medianFinal)}
          sub={fmtPct((result.medianFinal / currentPrice - 1) * 100)} color={result.medianFinal >= currentPrice ? "up" : "down"} />
        <StatBox label="95% VaR"          value={fmt$(result.var95)}
          sub="max loss @ 95% conf." color="down" prefix="-" />
        <StatBox label="Annualized Vol"   value={fmtPctAbs(result.annualizedVol * 100)}
          sub={`${result.simCount.toLocaleString()} paths · ${result.days}d`} />
      </div>

      <div className="space-y-1 mb-4">
        {targets.map(({ label, price }) => {
          const above = price >= currentPrice;
          const prob = above ? result.probAbove(price) * 100 : result.probBelow(price) * 100;
          return (
            <div key={label} className="flex items-center gap-2">
              <span className={cn("text-[10px] w-10 font-bold", above ? "text-up" : "text-down")}>{label}</span>
              <span className="text-[10px] text-muted-foreground w-16">{fmt$(price)}</span>
              <div className="flex-1 h-1 bg-border">
                <div className="h-full bg-accent transition-all" style={{ width: `${prob}%` }} />
              </div>
              <span className="text-[11px] font-bold w-10 text-right">{prob.toFixed(0)}%</span>
            </div>
          );
        })}
      </div>

      <div className="border-t border-border pt-3">
        <div className="eyebrow mb-2">Custom Target</div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs">$</span>
          <input
            type="number"
            className="flex-1 text-right"
            placeholder={currentPrice.toFixed(2)}
            value={customTarget}
            onChange={(e) => setCustomTarget(e.target.value)}
          />
          {customProb !== null && (
            <span className="text-[12px] font-bold text-accent w-12 text-right">{customProb.toFixed(0)}%</span>
          )}
        </div>
        {customProb !== null && customPrice > 0 && (
          <p className="text-[10px] text-muted-foreground mt-1">
            Probability {customPrice > currentPrice ? "above" : "below"} {fmt$(customPrice)}: <span className="text-accent font-bold">{customProb.toFixed(1)}%</span>
          </p>
        )}
      </div>
    </div>
  );
}

function StatBox({ label, value, sub, color, prefix }: {
  label: string; value: string; sub?: string; color?: "up" | "down"; prefix?: string;
}) {
  return (
    <div className="bg-card p-3">
      <div className="eyebrow mb-1">{label}</div>
      <div className={cn("text-base font-bold num", color === "up" && "text-up", color === "down" && "text-down")}>
        {prefix}{value}
      </div>
      {sub && <div className="text-[10px] text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}
