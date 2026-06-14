import TickerSearch from "@/components/ticker-search";
import Nav from "@/components/nav";

export default function Home() {
  return (
    <main className="min-h-screen">
      <Nav />
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-40px)] px-4">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-accent tracking-wider mb-2">PROBABILITY ENGINE</h1>
          <p className="text-[12px] text-muted-foreground max-w-md">
            Monte Carlo simulation · Options flow · AI synthesis.
            Enter any ticker to generate thousands of price scenarios.
          </p>
        </div>
        <TickerSearch />
        <div className="mt-12 grid grid-cols-3 gap-px bg-border max-w-lg w-full">
          {[
            { label: "GBM Simulation", desc: "Geometric Brownian Motion with configurable drift & volatility" },
            { label: "Market Flow", desc: "Options P/C ratio, max pain, IV rank, OI by strike" },
            { label: "AI Synthesis", desc: "Claude reads the distribution and gives a structured bull/base/bear read" },
          ].map(({ label, desc }) => (
            <div key={label} className="surface p-4 text-center">
              <div className="text-[10px] font-bold text-accent uppercase tracking-widest mb-1">{label}</div>
              <div className="text-[10px] text-muted-foreground">{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
