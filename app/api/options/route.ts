import { NextRequest } from "next/server";
import { calcMaxPain } from "@/lib/options-math";
import type { OptionsFlow } from "@/lib/options-math";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbol = (searchParams.get("symbol") ?? "").toUpperCase();
  const price  = parseFloat(searchParams.get("price") ?? "0");
  if (!symbol) return Response.json({ error: "symbol required" }, { status: 400 });

  const flow = await fetchAlpacaOptions(symbol, price)
            ?? await fetchFMPOptions(symbol, price)
            ?? nullFlow();

  return Response.json(flow);
}

async function fetchAlpacaOptions(symbol: string, underlyingPrice: number): Promise<OptionsFlow | null> {
  const key    = process.env.ALPACA_API_KEY;
  const secret = process.env.ALPACA_API_SECRET;
  if (!key || !secret) return null;
  try {
    // Alpaca options snapshots — near-term expiry
    const url = `https://data.alpaca.markets/v1beta1/options/snapshots/${symbol}?limit=200&type=call&feed=indicative`;
    const res = await fetch(url, {
      headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret },
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const snapshots: any[] = Object.values(data.snapshots ?? {});
    if (!snapshots.length) return null;

    // Find near-ATM, nearest expiry
    const now = Date.now();
    const near = snapshots
      .filter((s) => {
        const exp = new Date(s.details?.expiration_date ?? "").getTime();
        return exp > now && exp - now < 60 * 86400000; // within 60 days
      })
      .sort((a, b) => {
        const da = Math.abs((a.details?.strike_price ?? 0) - underlyingPrice);
        const db = Math.abs((b.details?.strike_price ?? 0) - underlyingPrice);
        return da - db;
      })
      .slice(0, 30);

    if (!near.length) return null;

    // Build strike data
    const strikeMap: Record<number, { callOI: number; putOI: number; iv: number[] }> = {};
    let totalCallOI = 0, totalPutOI = 0;

    for (const s of near) {
      const strike = s.details?.strike_price ?? 0;
      const oi     = s.greeks?.open_interest ?? s.latestQuote?.ask_size ?? 0;
      const iv     = s.impliedVolatility ?? s.greeks?.implied_volatility ?? 0;
      if (!strikeMap[strike]) strikeMap[strike] = { callOI: 0, putOI: 0, iv: [] };
      if (s.details?.option_type === "C" || s.details?.option_type === "call") {
        strikeMap[strike].callOI += oi; totalCallOI += oi;
      } else {
        strikeMap[strike].putOI += oi; totalPutOI += oi;
      }
      if (iv > 0) strikeMap[strike].iv.push(iv);
    }

    const topStrikes = Object.entries(strikeMap)
      .map(([k, v]) => ({ strike: +k, callOI: v.callOI, putOI: v.putOI }))
      .sort((a, b) => (b.callOI + b.putOI) - (a.callOI + a.putOI))
      .slice(0, 10);

    const allIVs = near.flatMap((s) => [s.impliedVolatility ?? 0]).filter((v) => v > 0);
    const avgIV  = allIVs.length ? allIVs.reduce((a, b) => a + b, 0) / allIVs.length : null;

    const pcr = totalCallOI > 0 ? totalPutOI / totalCallOI : null;
    const maxPain = topStrikes.length ? calcMaxPain(topStrikes) : null;
    const nearestExpiry = near[0]?.details?.expiration_date;
    const dte = nearestExpiry ? Math.max(1, Math.round((new Date(nearestExpiry).getTime() - now) / 86400000)) : 30;
    const expectedMove = avgIV && underlyingPrice ? underlyingPrice * avgIV * Math.sqrt(dte / 365) : null;

    return { putCallRatio: pcr, maxPain, expectedMove, ivRank: null, avgIV, topStrikes };
  } catch { return null; }
}

async function fetchFMPOptions(symbol: string, underlyingPrice: number): Promise<OptionsFlow | null> {
  const key = process.env.FMP_API_KEY;
  if (!key) return null;
  try {
    const url = `https://financialmodelingprep.com/api/v4/options/${symbol}?apikey=${key}`;
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    const data: any[] = await res.json();
    if (!Array.isArray(data) || !data.length) return null;

    // Near-term contracts (within 45 days)
    const now = Date.now();
    const near = data.filter((c) => {
      const exp = new Date(c.expiration).getTime();
      return exp > now && exp - now < 45 * 86400000;
    });

    let totalCallOI = 0, totalPutOI = 0;
    const strikeMap: Record<number, { callOI: number; putOI: number }> = {};
    const ivs: number[] = [];

    for (const c of near) {
      const strike = c.strike ?? 0;
      const oi     = c.openInterest ?? 0;
      const iv     = c.impliedVolatility ?? 0;
      if (!strikeMap[strike]) strikeMap[strike] = { callOI: 0, putOI: 0 };
      if (c.type === "call") { strikeMap[strike].callOI += oi; totalCallOI += oi; }
      else                   { strikeMap[strike].putOI  += oi; totalPutOI  += oi; }
      if (iv > 0) ivs.push(iv);
    }

    const topStrikes = Object.entries(strikeMap)
      .map(([k, v]) => ({ strike: +k, ...v }))
      .sort((a, b) => (b.callOI + b.putOI) - (a.callOI + a.putOI))
      .slice(0, 10);

    const avgIV = ivs.length ? ivs.reduce((a, b) => a + b, 0) / ivs.length : null;
    const pcr = totalCallOI > 0 ? totalPutOI / totalCallOI : null;
    const maxPain = topStrikes.length ? calcMaxPain(topStrikes) : null;
    const expectedMove = avgIV && underlyingPrice ? underlyingPrice * avgIV * Math.sqrt(30 / 365) : null;

    return { putCallRatio: pcr, maxPain, expectedMove, ivRank: null, avgIV, topStrikes };
  } catch { return null; }
}

function nullFlow(): OptionsFlow {
  return { putCallRatio: null, maxPain: null, expectedMove: null, ivRank: null, avgIV: null, topStrikes: [] };
}
