import { NextRequest } from "next/server";

export const runtime = "nodejs";

export interface NewsItem { title: string; url: string; source: string; time: string; }

export async function GET(req: NextRequest) {
  const symbol = (new URL(req.url).searchParams.get("symbol") ?? "").toUpperCase();
  if (!symbol) return Response.json({ news: [] });

  const items = await fetchFinnhub(symbol) ?? await fetchGoogleRSS(symbol);
  return Response.json({ news: items.slice(0, 8) });
}

async function fetchFinnhub(symbol: string): Promise<NewsItem[] | null> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return null;
  try {
    const from = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
    const to   = new Date().toISOString().split("T")[0];
    const res = await fetch(
      `https://finnhub.io/api/v1/company-news?symbol=${symbol}&from=${from}&to=${to}&token=${key}`,
      { next: { revalidate: 900 } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || !data.length) return null;
    return data.slice(0, 8).map((n: any) => ({
      title: n.headline,
      url: n.url,
      source: n.source,
      time: new Date(n.datetime * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    }));
  } catch { return null; }
}

async function fetchGoogleRSS(symbol: string): Promise<NewsItem[]> {
  try {
    const q = encodeURIComponent(`${symbol} stock`);
    const res = await fetch(`https://news.google.com/rss/search?q=${q}&hl=en-US&gl=US&ceid=US:en`, {
      headers: { "User-Agent": "Mozilla/5.0" },
      next: { revalidate: 900 },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
    return items.slice(0, 8).map((item) => {
      const title  = item.match(/<title><!\[CDATA\[(.*?)\]\]>/)?.[1] ?? item.match(/<title>(.*?)<\/title>/)?.[1] ?? "";
      const link   = item.match(/<link>(.*?)<\/link>/)?.[1] ?? "#";
      const src    = item.match(/<source[^>]*>(.*?)<\/source>/)?.[1] ?? "Google News";
      const pubDate = item.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] ?? "";
      return { title, url: link, source: src, time: pubDate ? new Date(pubDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "" };
    });
  } catch { return []; }
}
