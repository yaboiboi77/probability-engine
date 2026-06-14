"use client";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function Nav({ name, price, changePct }: { name?: string; price?: number; changePct?: number }) {
  const params = useParams<{ ticker?: string }>();
  const ticker = params?.ticker?.toUpperCase();
  const up = (changePct ?? 0) >= 0;

  return (
    <header className="border-b border-border bg-black sticky top-0 z-50">
      <div className="flex items-center gap-0 px-4 h-10">
        <Link href="/" className="text-accent font-bold text-sm tracking-widest uppercase mr-6 hover:opacity-80">
          PROBABILITY ENGINE
        </Link>
        {ticker && (
          <>
            <span className="text-border mr-4 select-none">|</span>
            <span className="text-foreground font-bold mr-2">{ticker}</span>
            {name && <span className="text-muted-foreground text-[11px] mr-4">{name}</span>}
            {price !== undefined && (
              <span className="text-foreground font-bold mr-2">${price.toFixed(2)}</span>
            )}
            {changePct !== undefined && (
              <span className={`text-[11px] font-bold ${up ? "text-up" : "text-down"}`}>
                {up ? "+" : ""}{changePct.toFixed(2)}%
              </span>
            )}
          </>
        )}
        <div className="ml-auto text-[9px] uppercase tracking-widest text-muted-foreground">
          Monte Carlo · Flow · AI
        </div>
      </div>
    </header>
  );
}
