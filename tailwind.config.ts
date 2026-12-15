import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1280px" } },
    extend: {
      // Colours are CSS variables so the same components render in the light
      // theme (gate, marketing) and the dark "glass" workspace theme.
      colors: {
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--c-ink) / <alpha-value>)",
          soft: "rgb(var(--c-ink-soft) / <alpha-value>)",
          muted: "rgb(var(--c-ink-muted) / <alpha-value>)",
          faint: "rgb(var(--c-ink-faint) / <alpha-value>)",
        },
        brand: {
          DEFAULT: "rgb(var(--c-brand) / <alpha-value>)",
          50: "rgb(var(--c-brand-50) / <alpha-value>)",
          100: "rgb(var(--c-brand-100) / <alpha-value>)",
          600: "rgb(var(--c-brand) / <alpha-value>)",
          700: "rgb(var(--c-brand-700) / <alpha-value>)",
          800: "rgb(var(--c-brand-800) / <alpha-value>)",
        },
        paid: {
          DEFAULT: "rgb(var(--c-paid) / <alpha-value>)",
          50: "rgb(var(--c-paid-50) / <alpha-value>)",
          100: "rgb(var(--c-paid-100) / <alpha-value>)",
          700: "rgb(var(--c-paid-700) / <alpha-value>)",
        },
        overdue: {
          DEFAULT: "rgb(var(--c-overdue) / <alpha-value>)",
          50: "rgb(var(--c-overdue-50) / <alpha-value>)",
          100: "rgb(var(--c-overdue-100) / <alpha-value>)",
          700: "rgb(var(--c-overdue-700) / <alpha-value>)",
        },
        due: {
          DEFAULT: "rgb(var(--c-due) / <alpha-value>)",
          50: "rgb(var(--c-due-50) / <alpha-value>)",
          100: "rgb(var(--c-due-100) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: { "2xs": ["0.6875rem", { lineHeight: "1rem" }] },
      boxShadow: {
        card: "0 1px 2px 0 rgba(15,23,42,0.04)",
        pop: "0 8px 24px -6px rgba(15,23,42,0.18), 0 2px 6px -2px rgba(15,23,42,0.08)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "slide-up": { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        flicker: {
          "0%, 100%": { transform: "scaleY(1) translateY(0)", opacity: "1" },
          "40%": { transform: "scaleY(1.12) translateY(-0.5px)", opacity: "0.92" },
          "70%": { transform: "scaleY(0.94) translateY(0.4px)", opacity: "1" },
        },
        sway: { "0%, 100%": { transform: "rotate(-1.2deg)" }, "50%": { transform: "rotate(1.2deg)" } },
        progress: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        "workspace-in": {
          from: { opacity: "0", transform: "translateY(10px) scale(0.995)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "drawer-in": { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } },
        "sweep": { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(100%)" } },
      },
      animation: {
        "fade-in": "fade-in 120ms ease-out",
        "slide-up": "slide-up 160ms ease-out",
        flicker: "flicker 1.6s ease-in-out infinite",
        sway: "sway 5s ease-in-out infinite",
        "workspace-in": "workspace-in 420ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        "drawer-in": "drawer-in 260ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        sweep: "sweep 1.1s cubic-bezier(0.4, 0, 0.2, 1) infinite",
      },
    },
  },
  plugins: [],
};
export default config;
