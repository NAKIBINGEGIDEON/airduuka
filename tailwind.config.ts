import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50: "#f6f2ff", 100: "#ece4ff", 200: "#dacbff", 300: "#bfa3ff", 400: "#9f6ffc", 500: "#7c3aed", 600: "#6928d4", 700: "#5a21b5", 800: "#4a1d91", 900: "#3d1a74" },
        ink: { 900: "#0a0a0a", 800: "#1f1f1f", 700: "#333333", 500: "#666666", 300: "#b3b3b3", 100: "#ececec" },
        leaf: { 500: "#7c3aed", 600: "#5a21b5" },
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgba(0,0,0,.06), 0 8px 24px -12px rgba(0,0,0,.18)" },
    },
  },
  plugins: [],
} satisfies Config;
