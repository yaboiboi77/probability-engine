import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === "your_key_here") return Response.json({ error: "no_key" }, { status: 503 });

  const { symbol, name, currentPrice, sim, flow, technicals, news, config } = await req.json();
  const client = new Anthropic({ apiKey: key });

  const prompt = `You are a quantitative equity analyst. Synthesize the following data into a structured, actionable read. Be direct and concise — no fluff. Use plain text, no markdown symbols like ** or ##.

STOCK: ${symbol} ${name ? `(${name})` : ""}
Current Price: $${currentPrice?.toFixed(2)}

MONTE CARLO SIMULATION (${config?.simCount} paths, ${config?.days}-day horizon)
Vol model: ${config?.volModel} | Drift: ${config?.driftModel}
Annualized Vol: ${(sim?.annualizedVol * 100)?.toFixed(1)}%
Median outcome: $${sim?.medianFinal?.toFixed(2)} (${((sim?.medianFinal / currentPrice - 1) * 100)?.toFixed(1)}%)
Bull case (P75): $${sim?.bull?.toFixed(2)} (+${sim?.bullPct?.toFixed(1)}%)
Base case (P50): $${sim?.base?.toFixed(2)} (${sim?.basePct?.toFixed(1)}%)
Bear case (P25): $${sim?.bear?.toFixed(2)} (${sim?.bearPct?.toFixed(1)}%)
95% VaR: -$${sim?.var95?.toFixed(2)}
Prob above current: ${(sim?.probAboveCurrent * 100)?.toFixed(0)}%

OPTIONS FLOW
Put/Call Ratio: ${flow?.putCallRatio?.toFixed(2) ?? "N/A"}
Max Pain: $${flow?.maxPain?.toFixed(2) ?? "N/A"}
Expected Move (options-implied): ${flow?.expectedMove ? "$" + flow.expectedMove.toFixed(2) : "N/A"}
Avg IV: ${flow?.avgIV ? (flow.avgIV * 100).toFixed(1) + "%" : "N/A"}

TECHNICALS
RSI(14): ${technicals?.rsi?.toFixed(1)}
MACD: ${technicals?.macdTrend} (hist: ${technicals?.macdHist?.toFixed(3)})
OBV trend: ${technicals?.obvTrend}
Volume ratio vs 20d avg: ${technicals?.volumeRatio?.toFixed(2)}x
MA20: $${technicals?.ma20?.toFixed(2)} | MA50: $${technicals?.ma50?.toFixed(2)} | MA200: $${technicals?.ma200?.toFixed(2)}
Key support: ${technicals?.support ?? "N/A"}
Key resistance: ${technicals?.resistance ?? "N/A"}

RECENT NEWS
${(news ?? []).slice(0, 4).map((n: any, i: number) => `${i + 1}. ${n.title}`).join("\n")}

Write your analysis in this exact structure:

PROBABILITY READ
One paragraph interpreting the Monte Carlo output. What does the distribution shape tell you? Is vol high or low for this name? How does the expected move compare to the options-implied move?

FLOW SIGNALS
One paragraph on what the options flow suggests about positioning. Is the put/call ratio showing hedging or speculation? What does max pain suggest about where price may gravitate near expiry?

TECHNICAL CONTEXT
One paragraph on the technical setup — where is price relative to key MAs, what is momentum (RSI, MACD) telling you, is volume confirming the move?

BULL CASE
Two sentences max. What has to be true for the P75 scenario to play out?

BEAR CASE
Two sentences max. What has to be true for the P25 scenario to play out?

RISK MANAGEMENT NOTE
One sentence on position sizing given the 95% VaR of $${sim?.var95?.toFixed(2)}.`;

  const stream = client.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 1200,
    messages: [{ role: "user", content: prompt }],
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          if (chunk.type === "content_block_delta" && chunk.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(chunk.delta.text));
          }
        }
        controller.close();
      } catch (e) { controller.error(e); }
    },
  });

  return new Response(readable, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
