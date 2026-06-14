import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))", hover: "hsl(var(--card-hover))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        border: "hsl(var(--border))",
        ring: "hsl(var(--ring))",
        up: "hsl(var(--up))",
        down: "hsl(var(--down))",
        gold: "hsl(var(--gold))",
      },
      fontFamily: {
        sans: ["var(--font-mono)", "'JetBrains Mono'", "ui-monospace", "monospace"],
        mono: ["var(--font-mono)", "'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      borderRadius: {
        none: "0px", sm: "0px", DEFAULT: "0px", md: "0px",
        lg: "0px", xl: "0px", "2xl": "0px", "3xl": "0px", full: "9999px",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0", transform: "translateY(3px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "cursor-blink": { "0%,49%": { opacity: "1" }, "50%,100%": { opacity: "0" } },
        "pulse-dot": { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.3" } },
      },
      animation: {
        "fade-in": "fade-in 0.15s ease-out",
        "cursor-blink": "cursor-blink 1.1s step-end infinite",
        "pulse-dot": "pulse-dot 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
