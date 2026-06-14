import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbol = (searchParams.get("symbol") ?? "").toUpperCase();
  const days   = parseInt(searchParams.get("days") ?? "365");
  if (!symbol) return Response.json({ error: "symbol required" }, { status: 400 });

  const bars = await fetchAlpaca(symbol, days) ?? await fetchYahoo(symbol, days);
  if (!bars || bars.length === 0) return Response.json({ error: "No data" }, { status: 404 });

  const currentPrice = bars[bars.length - 1].c;
  const prevClose    = bars[bars.length - 2]?.c ?? currentPrice;
  const change1d     = currentPrice - prevClose;
  const changePct1d  = prevClose > 0 ? (change1d / prevClose) * 100 : 0;

  return Response.json({ symbol, currentPrice, change1d, changePct1d, bars });
}

async function fetchAlpaca(symbol: string, days: number) {
  const key    = process.env.ALPACA_API_KEY;
  const secret = process.env.ALPACA_API_SECRET;
  if (!key || !secret) return null;
  try {
    const start = new Date(Date.now() - days * 86400000 * 1.5).toISOString().split("T")[0];
    const url = `https://data.alpaca.markets/v2/stocks/${symbol}/bars?timeframe=1Day&start=${start}&limit=${days + 30}&adjustment=split&feed=iex`;
    const res = await fetch(url, {
      headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret },
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.bars ?? []).slice(-days).map((b: any) => ({
      t: new Date(b.t).getTime() / 1000,
      o: b.o, h: b.h, l: b.l, c: b.c, v: b.v,
    }));
  } catch { return null; }
}

async function fetchYahoo(symbol: string, days: number) {
  try {
    const period1 = Math.floor(Date.now() / 1000 - days * 1.5 * 86400);
    const period2 = Math.floor(Date.now() / 1000);
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?period1=${period1}&period2=${period2}&interval=1d`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const result = data?.chart?.result?.[0];
    if (!result) return null;
    const ts = result.timestamp ?? [];
    const q  = result.indicators?.quote?.[0] ?? {};
    return ts.slice(-days).map((t: number, i: number) => ({
      t, o: q.open?.[i] ?? 0, h: q.high?.[i] ?? 0,
      l: q.low?.[i] ?? 0, c: q.close?.[i] ?? 0, v: q.volume?.[i] ?? 0,
    })).filter((b: any) => b.c > 0);
  } catch { return null; }
}
