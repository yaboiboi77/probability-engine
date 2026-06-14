"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, Cell, ResponsiveContainer } from "recharts";
import { buildHistogram } from "@/lib/stats";
import { fmt$ } from "@/lib/utils";

interface Props { finalPrices: number[]; currentPrice: number; }

export default function DistributionChart({ finalPrices, currentPrice }: Props) {
  const data = buildHistogram(finalPrices, 40);

  return (
    <div className="surface p-4">
      <div className="term-header mb-3">Final Price Distribution</div>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }} barCategoryGap={1}>
          <XAxis dataKey="x" tickFormatter={(v) => `$${Number(v).toFixed(0)}`}
            tick={{ fill: "#555", fontSize: 9 }} tickLine={false} axisLine={{ stroke: "#222" }}
            interval="preserveStartEnd" />
          <YAxis hide />
          <Tooltip
            contentStyle={{ background: "#0a0a0a", border: "1px solid #222", borderRadius: 0, fontSize: 10 }}
            labelFormatter={(v) => fmt$(Number(v))}
            formatter={(v: number) => [`${v} paths`, "Count"]}
          />
          <ReferenceLine x={currentPrice} stroke="rgba(255,255,255,0.4)" strokeDasharray="4 2" />
          <Bar dataKey="count" maxBarSize={20}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.x >= currentPrice ? "rgba(34,197,94,0.7)" : "rgba(239,68,68,0.7)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="flex justify-between mt-1 text-[9px] text-muted-foreground">
        <span>↑ above {fmt$(currentPrice)}: {(finalPrices.filter(p => p >= currentPrice).length / finalPrices.length * 100).toFixed(0)}%</span>
        <span>↓ below: {(finalPrices.filter(p => p < currentPrice).length / finalPrices.length * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
}
