import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))"
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))"
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))"
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))"
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))"
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))"
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))"
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        navy: {
          DEFAULT: "#0f172a",
          light: "#1e293b"
        },
        "super-dream": "#7c3aed",
        dream: "#2563eb",
        standard: "#16a34a",
        regular: "#d97706",
        expert: "#ef4444",
        advanced: "#ea580c",
        pro: "#2563eb",
        beginner: "#16a34a",
        sidebar: {
          DEFAULT: "#F8FAFC",
          foreground: "#334155",
          border: "#E5E7EB",
          accent: "#EFF6FF",
          "accent-foreground": "#2563EB"
        }
      },
      fontFamily: {
        heading: ["Outfit", "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"]
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)"
      },
      keyframes: {
        glow: {
          "0%, 100%": { opacity: "1", filter: "drop-shadow(0 0 6px rgba(124, 58, 237, 0.6))" },
          "50%": { opacity: "0.6", filter: "drop-shadow(0 0 2px rgba(124, 58, 237, 0.2))" }
        }
      },
      animation: {
        glow: "glow 2s ease-in-out infinite"
      }
    }
  },
  plugins: []
} satisfies Config;
