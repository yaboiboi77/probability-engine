export interface OptionsFlow {
  putCallRatio: number | null;
  maxPain: number | null;
  expectedMove: number | null;   // $ 1-sigma move
  ivRank: number | null;         // 0–100
  avgIV: number | null;          // annualized decimal e.g. 0.35
  topStrikes: { strike: number; callOI: number; putOI: number }[];
}

// Expected move from options market: price × IV × √(DTE/365)
export function expectedMove(price: number, iv: number, dte: number): number {
  return price * iv * Math.sqrt(dte / 365);
}

// Max pain: strike where total options dollar loss is minimized for market makers
export function calcMaxPain(
  strikes: { strike: number; callOI: number; putOI: number }[],
): number {
  let minPain = Infinity, maxPainStrike = 0;
  for (const candidate of strikes) {
    let pain = 0;
    for (const s of strikes) {
      pain += Math.max(0, candidate.strike - s.strike) * s.callOI;  // calls expire worthless
      pain += Math.max(0, s.strike - candidate.strike) * s.putOI;   // puts expire worthless
    }
    if (pain < minPain) { minPain = pain; maxPainStrike = candidate.strike; }
  }
  return maxPainStrike;
}

export function ivSignal(ivRank: number | null): "high" | "normal" | "low" {
  if (ivRank === null) return "normal";
  if (ivRank > 70) return "high";
  if (ivRank < 30) return "low";
  return "normal";
}

export function flowBias(pcr: number | null): "bullish" | "bearish" | "neutral" {
  if (pcr === null) return "neutral";
  if (pcr < 0.7) return "bullish";   // more calls than puts
  if (pcr > 1.2) return "bearish";
  return "neutral";
}
