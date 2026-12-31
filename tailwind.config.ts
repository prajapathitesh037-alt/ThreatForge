import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./modules/**/*.{js,ts,jsx,tsx,mdx}",
    "./skills/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "var(--tf-bg)",
        surface: "var(--tf-surface)",
        "surface-elevated": "var(--tf-surface-elevated)",
        border: "var(--tf-border)",
        text: "var(--tf-text)",
        muted: "var(--tf-muted)",
        accent: "var(--tf-accent)",
        "accent-soft": "var(--tf-accent-soft)",
        "accent-contrast": "var(--tf-accent-contrast)",
        danger: "var(--tf-danger)",
        warning: "var(--tf-warning)",
        info: "var(--tf-info)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px -6px var(--tf-accent-glow)",
      },
    },
  },
  plugins: [],
};

export default config;
