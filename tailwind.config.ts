import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Формат rgb(var(--x) / <alpha-value>) — обязателен для Tailwind v3,
        // чтобы модификаторы прозрачности (bg-cream/8, border-brandy/25 и т.д.)
        // генерировались в итоговом CSS. Переменные в :root заданы как
        // "R G B" без запятых и без обёртки rgb() — см. app/globals.css.
        "pine-tree": "rgb(var(--pine-tree) / <alpha-value>)",
        "kombu-green": "rgb(var(--kombu-green) / <alpha-value>)",
        dingley: "rgb(var(--dingley) / <alpha-value>)",
        brandy: "rgb(var(--brandy) / <alpha-value>)",
        "pale-copper": "rgb(var(--pale-copper) / <alpha-value>)",
        copper: "rgb(var(--copper) / <alpha-value>)",
        cream: "rgb(var(--white) / <alpha-value>)",
        "muted-green": "rgb(var(--muted) / <alpha-value>)",
        "dim-green": "rgb(var(--dim) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        "surface-elevated": "rgb(var(--surface-elevated) / <alpha-value>)",
        // --hairline уже содержит альфу внутри HEX/rgba — модификатор /NN
        // к ней не применяется и не нужен, оставляем как полноценный цвет.
        hairline: "var(--hairline)",
        // Redesign demo (/redesign/city/[slug]) — отдельная палитра, см.
        // блок --rd-* в app/globals.css. Не используется на боевых страницах.
        "rd-sand": "rgb(var(--rd-sand) / <alpha-value>)",
        "rd-paper": "rgb(var(--rd-paper) / <alpha-value>)",
        "rd-card": "rgb(var(--rd-card) / <alpha-value>)",
        "rd-line": "rgb(var(--rd-line) / <alpha-value>)",
        "rd-ink": "rgb(var(--rd-ink) / <alpha-value>)",
        "rd-ink-soft": "rgb(var(--rd-ink-soft) / <alpha-value>)",
        "rd-muted": "rgb(var(--rd-muted) / <alpha-value>)",
        "rd-pine": "rgb(var(--rd-pine) / <alpha-value>)",
        "rd-pine-2": "rgb(var(--rd-pine-2) / <alpha-value>)",
        "rd-copper": "rgb(var(--rd-copper) / <alpha-value>)",
        "rd-copper-dark": "rgb(var(--rd-copper-dark) / <alpha-value>)",
        "rd-clay": "rgb(var(--rd-clay) / <alpha-value>)",
        "rd-good": "rgb(var(--rd-good) / <alpha-value>)",
        "rd-bad": "rgb(var(--rd-bad) / <alpha-value>)",
        "rd-track": "rgb(var(--rd-track) / <alpha-value>)",
        "rd-dark-heading": "rgb(var(--rd-dark-heading) / <alpha-value>)",
        "rd-dark-text": "rgb(var(--rd-dark-text) / <alpha-value>)",
        "rd-dark-caption": "rgb(var(--rd-dark-caption) / <alpha-value>)",
        "rd-good-bg": "rgb(var(--rd-good-bg) / <alpha-value>)",
        "rd-bad-bg": "rgb(var(--rd-bad-bg) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-manrope)", "system-ui", "sans-serif"],
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
        // Redesign demo (/redesign/city/[slug]) — Prata + Golos Text,
        // подключены через next/font/google в app/[locale]/redesign/layout.tsx.
        // Не используются на боевых страницах.
        prata: ["var(--font-prata)", "Georgia", "serif"],
        golos: ["var(--font-golos)", "system-ui", "sans-serif"],
      },
      fontSize: {
        display: ["clamp(2.75rem, 6vw + 1rem, 6rem)", { lineHeight: "1.02", letterSpacing: "-0.02em" }],
      },
      borderRadius: {
        pill: "100px",
      },
      boxShadow: {
        glow: "0 24px 80px -32px rgba(196, 134, 109, 0.55)",
        card: "0 32px 64px -32px rgba(0, 0, 0, 0.6)",
      },
      backgroundImage: {
        "noise": "url(\"data:image/svg+xml;utf8,<svg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.06 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
export default config;
