import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50: "#fff8eb", 100: "#feeac7", 200: "#fdd28a", 300: "#fcb44d", 400: "#fb9824", 500: "#f5760b", 600: "#d95406", 700: "#b43909", 800: "#922c0e", 900: "#78260f" },
        ink: { 900: "#0f1b2d", 800: "#1b2a40", 700: "#2b3d57", 500: "#5b6b82", 300: "#a9b4c4", 100: "#e8edf3" },
        leaf: { 500: "#1f9d55", 600: "#17803f" },
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgba(15,27,45,.06), 0 8px 24px -12px rgba(15,27,45,.18)" },
    },
  },
  plugins: [],
} satisfies Config;
