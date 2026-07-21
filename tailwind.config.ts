import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0D1117",
        panel: "#151B23",
        edge: "#232B36",
        fog: "#8A96A3",
        paper: "#E9EEF4",
        pulse: "#37D4B5",
        fat: "#F0A44B",
        aqua: "#5FA8F5",
      },
      fontFamily: {
        display: ["Space Grotesk", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
