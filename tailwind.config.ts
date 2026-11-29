import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#fbf9f6",
        foreground: "#302823",
        primary: "#713d49",
        "primary-foreground": "#ffffff",
        muted: "#eee9e2",
        "muted-foreground": "#786e66",
        border: "#e5ded5",
        ring: "#713d49",
        blush: "#f1e5e1",
      },
      fontFamily: {
        sans: ["Arial", "Helvetica", "sans-serif"],
        serif: ["Georgia", "Times New Roman", "serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
