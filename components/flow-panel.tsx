"use client";
import { cn, fmtPctAbs, fmt$ } from "@/lib/utils";
import { ivSignal, flowBias } from "@/lib/options-math";
import type { OptionsFlow } from "@/lib/options-math";

interface Props { flow: OptionsFlow | null; currentPrice: number; }

export default function FlowPanel({ flow, currentPrice }: Props) {
  if (!flow) {
    return (
      <div className="surface p-4">
        <div className="term-header mb-3">Options Flow</div>
        <p className="text-[11px] text-muted-foreground">Options data unavailable — Alpaca options subscription or FMP key required.</p>
      </div>
    );
  }

  const bias = flowBias(flow.putCallRatio);
  const iv = ivSignal(flow.ivRank);

  return (
    <div className="surface p-4">
      <div className="term-header mb-3">Options Flow</div>

      <div className="grid grid-cols-2 gap-px bg-border mb-3">
        <Metric label="Put / Call Ratio" value={flow.putCallRatio.toFixed(2)}
          tag={bias === "bullish" ? "bullish" : bias === "bearish" ? "bearish" : "neutral"}
          tagColor={bias === "bullish" ? "up" : bias === "bearish" ? "down" : undefined} />
        <Metric label="Max Pain" value={fmt$(flow.maxPain)} sub="pin risk" />
        <Metric label="Expected Move" value={`±${fmt$(flow.expectedMove)}`} sub="options-implied" />
        <Metric label="IV Rank" value={`${(flow.ivRank * 100).toFixed(0)}`}
          tag={iv}
          tagColor={iv === "high" ? "down" : iv === "low" ? "up" : undefined} />
      </div>

      {flow.topStrikes.length > 0 && (
        <>
          <div className="eyebrow mb-2">OI by Strike</div>
          <div className="space-y-1">
            {flow.topStrikes.slice(0, 6).map((s) => {
              const total = s.callOI + s.putOI;
              const callPct = total > 0 ? (s.callOI / total) * 100 : 50;
              const atm = Math.abs(s.strike - currentPrice) < currentPrice * 0.01;
              return (
                <div key={s.strike} className="flex items-center gap-2">
                  <span className={cn("text-[10px] font-mono w-14", atm && "text-accent font-bold")}>
                    ${s.strike.toFixed(0)}
                  </span>
                  <div className="flex-1 flex h-2">
                    <div className="bg-up opacity-70" style={{ width: `${callPct}%` }} />
                    <div className="bg-down opacity-70" style={{ width: `${100 - callPct}%` }} />
                  </div>
                  <span className="text-[9px] text-up w-8 text-right">{(s.callOI / 1000).toFixed(0)}k</span>
                  <span className="text-[9px] text-down w-8 text-right">{(s.putOI / 1000).toFixed(0)}k</span>
                </div>
              );
            })}
            <div className="flex justify-end gap-4 mt-1">
              <span className="text-[9px] text-up">calls</span>
              <span className="text-[9px] text-down">puts</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Metric({ label, value, sub, tag, tagColor }: {
  label: string; value: string; sub?: string; tag?: string; tagColor?: "up" | "down";
}) {
  return (
    <div className="bg-card p-3">
      <div className="eyebrow mb-1">{label}</div>
      <div className="text-sm font-bold num">{value}</div>
      {sub && <div className="text-[10px] text-muted-foreground">{sub}</div>}
      {tag && (
        <span className={cn("tag mt-1 inline-block", tagColor === "up" && "text-up border-up", tagColor === "down" && "text-down border-down")}>
          {tag}
        </span>
      )}
    </div>
  );
}
