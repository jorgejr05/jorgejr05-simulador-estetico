import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { ink: "#2a1a2e", rose: { 50: "#fdf3f4", 100: "#fbe4e7", 200: "#f6c9d0", 400: "#e58b9b", 500: "#d6657a", 600: "#bd4a62" }, sand: "#faf6f1" },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
