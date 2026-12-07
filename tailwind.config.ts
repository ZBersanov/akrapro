import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0A0A0B",
        graphite: "#121214",
        card: "#17181A",
        paper: "#F2EFE9",
        "paper-2": "#E9E5DD",
        line: "rgba(255,255,255,0.10)",
        "line-strong": "rgba(255,255,255,0.22)",
        "line-dark": "rgba(20,20,22,0.10)",
        ink: "#F4F2EE",
        "ink-dark": "#141416",
        muted: "#8B8B8B",
        "muted-dark": "#6B6862",
        accent: "#FF6B1A",
        burnt: "#9C3D16",
        "burnt-deep": "#722A0E",
        dark: "#0A0A0B",
      },
      fontFamily: {
        display: ["Unbounded", "Arial", "sans-serif"],
        sans: ["Manrope", "Arial", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
        "6xl": "3rem",
      },
      boxShadow: {
        soft: "0 24px 70px -40px rgba(0,0,0,0.35)",
        lift: "0 40px 100px -50px rgba(0,0,0,0.55)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        marqueeReverse: {
          "0%": { transform: "translateX(-50%)" },
          "100%": { transform: "translateX(0)" },
        },
      },
      animation: {
        marquee: "marquee 56s linear infinite",
        "marquee-reverse": "marqueeReverse 70s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
