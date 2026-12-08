import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50: "#f6f2ff", 100: "#ece4ff", 200: "#dacbff", 300: "#bfa3ff", 400: "#9f6ffc", 500: "#7c3aed", 600: "#6928d4", 700: "#5a21b5", 800: "#4a1d91", 900: "#3d1a74" },
        ink: { 900: "#1e1033", 800: "#2c1a47", 700: "#3d2a5c", 500: "#6b5b80", 300: "#b4a9c4", 100: "#ece8f3" },
        leaf: { 500: "#1f9d55", 600: "#17803f" },
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgba(30,16,51,.06), 0 8px 24px -12px rgba(30,16,51,.18)" },
    },
  },
  plugins: [],
} satisfies Config;
