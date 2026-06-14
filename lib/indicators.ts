import type { Bar } from "./monte-carlo";

// ── RSI ──────────────────────────────────────────────────────────────────────
export function rsi(bars: Bar[], period = 14): number {
  if (bars.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = bars.length - period; i < bars.length; i++) {
    const diff = bars[i].c - bars[i - 1].c;
    if (diff > 0) gains += diff; else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

// ── EMA ───────────────────────────────────────────────────────────────────────
export function ema(values: number[], period: number): number[] {
  const k = 2 / (period + 1);
  const out: number[] = [];
  let e = values[0];
  for (const v of values) { e = v * k + e * (1 - k); out.push(e); }
  return out;
}

// ── MACD ─────────────────────────────────────────────────────────────────────
export interface MACDResult {
  macd: number;   // current MACD line
  signal: number; // current signal line
  hist: number;   // histogram (macd - signal)
  trend: "bullish" | "bearish" | "neutral";
}
export function macd(bars: Bar[], fast = 12, slow = 26, signal = 9): MACDResult {
  const closes = bars.map((b) => b.c);
  const ema12 = ema(closes, fast);
  const ema26 = ema(closes, slow);
  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const signalLine = ema(macdLine, signal);
  const hist = macdLine.map((v, i) => v - signalLine[i]);

  const cur = macdLine[macdLine.length - 1];
  const sig = signalLine[signalLine.length - 1];
  const h = hist[hist.length - 1];
  const hPrev = hist[hist.length - 2] ?? h;

  let trend: MACDResult["trend"] = "neutral";
  if (cur > sig && h > hPrev) trend = "bullish";
  else if (cur < sig && h < hPrev) trend = "bearish";

  return { macd: cur, signal: sig, hist: h, trend };
}

// ── OBV ──────────────────────────────────────────────────────────────────────
export interface OBVResult { current: number; trend: "accumulation" | "distribution" | "neutral"; }
export function obv(bars: Bar[]): OBVResult {
  let total = 0;
  const vals: number[] = [];
  for (let i = 1; i < bars.length; i++) {
    if (bars[i].c > bars[i - 1].c)      total += bars[i].v;
    else if (bars[i].c < bars[i - 1].c) total -= bars[i].v;
    vals.push(total);
  }
  const cur = vals[vals.length - 1] ?? 0;
  const avg = vals.slice(-20).reduce((s, v) => s + v, 0) / Math.min(20, vals.length);
  const trend = cur > avg * 1.02 ? "accumulation" : cur < avg * 0.98 ? "distribution" : "neutral";
  return { current: cur, trend };
}

// ── Volume Ratio ──────────────────────────────────────────────────────────────
export function volumeRatio(bars: Bar[], window = 20): number {
  if (bars.length < 2) return 1;
  const avg = bars.slice(-window - 1, -1).reduce((s, b) => s + b.v, 0) / window;
  return avg > 0 ? bars[bars.length - 1].v / avg : 1;
}

// ── Moving Averages ───────────────────────────────────────────────────────────
export function sma(bars: Bar[], period: number): number {
  const slice = bars.slice(-period);
  return slice.reduce((s, b) => s + b.c, 0) / slice.length;
}

// ── Support / Resistance ─────────────────────────────────────────────────────
export interface Level { price: number; type: "support" | "resistance"; strength: number; }
export function supportResistance(bars: Bar[], lookback = 30): Level[] {
  const recent = bars.slice(-lookback);
  const levels: Level[] = [];
  for (let i = 2; i < recent.length - 2; i++) {
    const b = recent[i];
    // Local high (resistance)
    if (b.h > recent[i - 1].h && b.h > recent[i - 2].h && b.h > recent[i + 1].h && b.h > recent[i + 2].h) {
      levels.push({ price: b.h, type: "resistance", strength: 1 });
    }
    // Local low (support)
    if (b.l < recent[i - 1].l && b.l < recent[i - 2].l && b.l < recent[i + 1].l && b.l < recent[i + 2].l) {
      levels.push({ price: b.l, type: "support", strength: 1 });
    }
  }
  // Merge levels within 0.5%
  const merged: Level[] = [];
  for (const lvl of levels.sort((a, b) => a.price - b.price)) {
    const last = merged[merged.length - 1];
    if (last && Math.abs(lvl.price - last.price) / last.price < 0.005 && lvl.type === last.type) {
      last.strength++; last.price = (last.price + lvl.price) / 2;
    } else { merged.push({ ...lvl }); }
  }
  return merged.sort((a, b) => b.strength - a.strength).slice(0, 6);
}

// ── Pivot Points (classic) ────────────────────────────────────────────────────
export interface PivotPoints { pp: number; r1: number; r2: number; s1: number; s2: number; }
export function pivotPoints(bars: Bar[]): PivotPoints {
  const prev = bars[bars.length - 2] ?? bars[bars.length - 1];
  const pp = (prev.h + prev.l + prev.c) / 3;
  return { pp, r1: 2 * pp - prev.l, r2: pp + (prev.h - prev.l), s1: 2 * pp - prev.h, s2: pp - (prev.h - prev.l) };
}

// ── Historical Volatility ─────────────────────────────────────────────────────
export function historicalVol(bars: Bar[], window = 20): number {
  if (bars.length < window + 1) return 0;
  const returns: number[] = [];
  const sl = bars.slice(-window - 1);
  for (let i = 1; i < sl.length; i++) returns.push(Math.log(sl[i].c / sl[i - 1].c));
  const mu = returns.reduce((s, r) => s + r, 0) / returns.length;
  const variance = returns.reduce((s, r) => s + (r - mu) ** 2, 0) / returns.length;
  return Math.sqrt(variance * 252);
}
