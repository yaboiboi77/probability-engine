export interface Bar { t: number; o: number; h: number; l: number; c: number; v: number; }

export type VolModel = "hist20" | "hist60" | "iv";
export type DriftModel = "neutral" | "historical" | "bull" | "bear";

export interface SimConfig {
  currentPrice: number;
  bars: Bar[];
  volModel: VolModel;
  driftModel: DriftModel;
  customIV?: number;       // annualized, e.g. 0.35 for 35%
  days: number;
  simCount: number;
}

export interface SimBands {
  p5: number[]; p10: number[]; p25: number[];
  p50: number[];
  p75: number[]; p90: number[]; p95: number[];
}

export interface SimResult {
  bands: SimBands;
  samplePaths: number[][];   // 40 random paths for visual overlay
  finalPrices: number[];     // sorted, for histogram
  probAbove: (target: number) => number;
  probBelow: (target: number) => number;
  var95: number;             // absolute $ loss at 95% VaR
  cvar95: number;            // expected shortfall beyond VaR
  expectedFinal: number;     // mean final price
  medianFinal: number;
  annualizedVol: number;     // σ used
  annualizedDrift: number;   // μ used
  simCount: number;
  days: number;
}

// Box-Muller: standard normal sample
function randn(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function logReturns(bars: Bar[]): number[] {
  const r: number[] = [];
  for (let i = 1; i < bars.length; i++) {
    if (bars[i - 1].c > 0 && bars[i].c > 0) r.push(Math.log(bars[i].c / bars[i - 1].c));
  }
  return r;
}

function mean(arr: number[]): number { return arr.reduce((s, x) => s + x, 0) / arr.length; }
function std(arr: number[], m?: number): number {
  const mu = m ?? mean(arr);
  return Math.sqrt(arr.reduce((s, x) => s + (x - mu) ** 2, 0) / arr.length);
}

export function calcVol(bars: Bar[], model: VolModel, customIV?: number): number {
  if (model === "iv" && customIV) return customIV;
  const window = model === "hist20" ? 20 : 60;
  const slice = bars.slice(-window - 1);
  const r = logReturns(slice);
  if (r.length < 2) return 0.25; // fallback
  return std(r) * Math.sqrt(252);
}

export function calcDrift(bars: Bar[], model: DriftModel): number {
  if (model === "neutral") return 0;
  if (model === "bull") return 0.20;   // +20% annualized bias
  if (model === "bear") return -0.20;
  // historical: mean log return × 252
  const r = logReturns(bars.slice(-252));
  return r.length > 0 ? mean(r) * 252 : 0;
}

export function runSimulation(cfg: SimConfig): SimResult {
  const { currentPrice, bars, volModel, driftModel, customIV, days, simCount } = cfg;

  const sigma = calcVol(bars, volModel, customIV);
  const mu    = calcDrift(bars, driftModel);
  const dt    = 1 / 252;
  const drift = (mu - 0.5 * sigma * sigma) * dt;
  const vol   = sigma * Math.sqrt(dt);

  // Run simulations — store only final prices + compute bands day-by-day
  const allPaths: number[][] = [];
  const dayPrices: number[][] = Array.from({ length: days }, () => []);

  for (let s = 0; s < simCount; s++) {
    let price = currentPrice;
    const path: number[] = [price];
    for (let d = 0; d < days; d++) {
      price = price * Math.exp(drift + vol * randn());
      dayPrices[d].push(price);
      path.push(price);
    }
    allPaths.push(path);
  }

  // Compute percentile bands at each day
  function pct(arr: number[], p: number): number {
    const sorted = [...arr].sort((a, b) => a - b);
    const idx = (p / 100) * (sorted.length - 1);
    const lo = Math.floor(idx), hi = Math.ceil(idx);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  }

  const bands: SimBands = { p5: [], p10: [], p25: [], p50: [], p75: [], p90: [], p95: [] };
  for (const prices of dayPrices) {
    bands.p5.push(pct(prices, 5));
    bands.p10.push(pct(prices, 10));
    bands.p25.push(pct(prices, 25));
    bands.p50.push(pct(prices, 50));
    bands.p75.push(pct(prices, 75));
    bands.p90.push(pct(prices, 90));
    bands.p95.push(pct(prices, 95));
  }

  // Final prices
  const finalPrices = dayPrices[days - 1].sort((a, b) => a - b);
  const expectedFinal = mean(finalPrices);
  const medianFinal   = pct(finalPrices, 50);

  // VaR and CVaR (95%)
  const varIdx = Math.floor(0.05 * finalPrices.length);
  const var95  = currentPrice - finalPrices[varIdx];
  const cvar95 = currentPrice - mean(finalPrices.slice(0, varIdx + 1));

  // Sample 40 paths for visual overlay
  const step = Math.max(1, Math.floor(simCount / 40));
  const samplePaths = allPaths.filter((_, i) => i % step === 0).slice(0, 40);

  return {
    bands, samplePaths, finalPrices,
    probAbove: (t) => finalPrices.filter((p) => p > t).length / finalPrices.length,
    probBelow: (t) => finalPrices.filter((p) => p < t).length / finalPrices.length,
    var95, cvar95, expectedFinal, medianFinal,
    annualizedVol: sigma, annualizedDrift: mu,
    simCount, days,
  };
}
