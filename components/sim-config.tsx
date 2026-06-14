"use client";
import { Play } from "lucide-react";
import type { VolModel, DriftModel } from "@/lib/monte-carlo";
import { cn } from "@/lib/utils";

export interface SimParams {
  days: number;
  simCount: number;
  volModel: VolModel;
  driftModel: DriftModel;
}

interface Props {
  params: SimParams;
  onChange: (p: SimParams) => void;
  onRun: () => void;
  running: boolean;
  hasResult: boolean;
}

const HORIZONS = [{ label: "1W", days: 5 }, { label: "2W", days: 10 }, { label: "1M", days: 21 }, { label: "3M", days: 63 }, { label: "6M", days: 126 }, { label: "1Y", days: 252 }];
const SIM_COUNTS = [500, 1000, 5000];
const VOL_MODELS: { value: VolModel; label: string }[] = [
  { value: "hist20", label: "Hist 20d" },
  { value: "hist60", label: "Hist 60d" },
  { value: "iv",     label: "Impl. Vol" },
];
const DRIFT_MODELS: { value: DriftModel; label: string }[] = [
  { value: "neutral",    label: "Neutral" },
  { value: "historical", label: "Historical" },
  { value: "bull",       label: "Bull (+20%)" },
  { value: "bear",       label: "Bear (-20%)" },
];

function set<K extends keyof SimParams>(params: SimParams, k: K, v: SimParams[K], onChange: Props["onChange"]) {
  onChange({ ...params, [k]: v });
}

export default function SimConfig({ params, onChange, onRun, running, hasResult }: Props) {
  return (
    <div className="surface p-4 space-y-4">
      <div className="term-header">Simulation Config</div>

      <div>
        <div className="eyebrow mb-2">Horizon</div>
        <div className="flex flex-wrap gap-1">
          {HORIZONS.map(({ label, days }) => (
            <button key={label} onClick={() => set(params, "days", days, onChange)}
              className={cn("btn-ghost text-[10px] py-1 px-2", params.days === days && "active")}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="eyebrow mb-2">Simulations</div>
        <div className="flex gap-1">
          {SIM_COUNTS.map((n) => (
            <button key={n} onClick={() => set(params, "simCount", n, onChange)}
              className={cn("btn-ghost text-[10px] py-1 px-3", params.simCount === n && "active")}>
              {n.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="eyebrow mb-2">Volatility Model</div>
        <div className="flex gap-1 flex-wrap">
          {VOL_MODELS.map(({ value, label }) => (
            <button key={value} onClick={() => set(params, "volModel", value, onChange)}
              className={cn("btn-ghost text-[10px] py-1 px-2", params.volModel === value && "active")}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="eyebrow mb-2">Drift Assumption</div>
        <div className="flex gap-1 flex-wrap">
          {DRIFT_MODELS.map(({ value, label }) => (
            <button key={value} onClick={() => set(params, "driftModel", value, onChange)}
              className={cn("btn-ghost text-[10px] py-1 px-2", params.driftModel === value && "active")}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <button onClick={onRun} disabled={running} className="btn-primary w-full flex items-center justify-center gap-2 py-2.5">
        <Play size={12} />
        {running ? "Running…" : hasResult ? "Re-run" : "Run Simulations"}
      </button>
    </div>
  );
}
