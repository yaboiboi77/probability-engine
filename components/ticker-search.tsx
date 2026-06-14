"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { getRecent } from "@/lib/utils";

export default function TickerSearch() {
  const [input, setInput] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const router = useRouter();

  useEffect(() => { setRecent(getRecent()); }, []);

  function go(ticker: string) {
    const t = ticker.trim().toUpperCase();
    if (t) router.push(`/${t}`);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") go(input);
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center gap-2 surface p-3">
        <Search size={14} className="text-muted-foreground shrink-0" />
        <input
          autoFocus
          className="flex-1 bg-transparent border-none outline-none text-foreground text-sm placeholder:text-muted-foreground"
          placeholder="Enter ticker — AAPL, NVDA, SPY…"
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          onKeyDown={onKey}
        />
        <button onClick={() => go(input)} className="btn-primary text-[10px] py-1.5 px-4">Run →</button>
      </div>
      {recent.length > 0 && (
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <span className="text-[9px] text-muted-foreground uppercase tracking-wider">Recent:</span>
          {recent.map((t) => (
            <button key={t} onClick={() => go(t)} className="text-[10px] text-muted-foreground hover:text-accent border border-border px-2 py-0.5 transition-colors">
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
