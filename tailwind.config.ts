import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        geist: ["Geist", "system-ui", "sans-serif"],
        inter: ["Inter", "Arial", "sans-serif"],
        serif: ["Instrument Serif", "Georgia", "serif"],
        hn: ['"Helvetica Neue ME"', "Helvetica", "Arial", "sans-serif"],
      },
      colors: {
        cream: "#efeee9",
        primary: {
          50: "#fbf8f3",
          100: "#f5ede0",
          200: "#ead8be",
          300: "#dcc097",
          400: "#cea36e",
          500: "#c28b4e",
          600: "#ab723b",
          700: "#8e5a31",
          800: "#73492c",
          900: "#5e3d26",
        },
      },
    },
  },
  plugins: [],
};
export default config;
