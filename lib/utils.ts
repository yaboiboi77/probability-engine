import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...i: ClassValue[]) { return twMerge(clsx(i)); }

export const fmt$ = (n: number) => "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtPct = (n: number, d = 1) => (n >= 0 ? "+" : "") + n.toFixed(d) + "%";
export const fmtPctAbs = (n: number, d = 1) => n.toFixed(d) + "%";
export const fmtNum = (n: number, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtVol = (v: number) => v >= 1_000_000 ? (v / 1_000_000).toFixed(1) + "M" : v >= 1000 ? (v / 1000).toFixed(0) + "K" : v.toString();

export function uid() { return Math.random().toString(36).slice(2, 9); }

export const RECENT_KEY = "pe_recent";
export function getRecent(): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; }
}
export function pushRecent(ticker: string) {
  const prev = getRecent().filter((t) => t !== ticker);
  localStorage.setItem(RECENT_KEY, JSON.stringify([ticker.toUpperCase(), ...prev].slice(0, 8)));
}
