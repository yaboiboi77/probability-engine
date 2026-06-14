export function percentile(sorted: number[], p: number): number {
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx), hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function buildHistogram(prices: number[], bins = 40): { x: number; count: number; pct: number }[] {
  if (!prices.length) return [];
  const min = prices[0], max = prices[prices.length - 1];
  const width = (max - min) / bins;
  const out = Array.from({ length: bins }, (_, i) => ({
    x: min + (i + 0.5) * width,
    count: 0,
    pct: 0,
  }));
  for (const p of prices) {
    const idx = Math.min(bins - 1, Math.floor((p - min) / width));
    out[idx].count++;
  }
  const total = prices.length;
  for (const b of out) b.pct = (b.count / total) * 100;
  return out;
}

export function scenarioSummary(
  currentPrice: number,
  finalPrices: number[],
): { bull: number; base: number; bear: number; bullPct: number; basePct: number; bearPct: number } {
  const bull = percentile(finalPrices, 75);
  const base = percentile(finalPrices, 50);
  const bear = percentile(finalPrices, 25);
  return {
    bull, base, bear,
    bullPct: (bull / currentPrice - 1) * 100,
    basePct: (base / currentPrice - 1) * 100,
    bearPct: (bear / currentPrice - 1) * 100,
  };
}
