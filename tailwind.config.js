// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  // tailwind.config.js
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "bg-canvas": "rgb(var(--color-bg-canvas) / <alpha-value>)",
        "bg-chrome": "rgb(var(--color-bg-chrome) / <alpha-value>)",
        "bg-surface": "rgb(var(--color-bg-surface) / <alpha-value>)",
        "bg-elevated": "rgb(var(--color-bg-elevated) / <alpha-value>)",
        border: "rgb(var(--color-border) / <alpha-value>)",
        "border-soft": "rgb(var(--color-border-soft) / <alpha-value>)",
        "text-hi": "rgb(var(--color-text-hi) / <alpha-value>)",
        "text-mid": "rgb(var(--color-text-mid) / <alpha-value>)",
        "text-low": "rgb(var(--color-text-low) / <alpha-value>)",
        primary: "rgb(var(--color-primary) / <alpha-value>)",
        teal: "rgb(var(--color-teal) / <alpha-value>)",
        amber: "rgb(var(--color-amber) / <alpha-value>)",
        violet: "rgb(var(--color-violet) / <alpha-value>)",
      },
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
      plugins: [],
    }
  }
}