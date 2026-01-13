import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // MUDE AQUI AS CORES DO SISTEMA INTEIRO
        primary: {
          500: "#f97316", // laranja (preparando)
          600: "#ea580c",
        },
        success: {
          500: "#22c55e", // verde (pronto)
          600: "#16a34a",
        },
        background: "#000000",     // fundo preto
        card: "#0f3a1f",           // card preparando
        cardReady: "#166534",      // card pronto
        text: "#ffffff",
        muted: "#9ca3af",
      },
      fontFamily: {
        sans: ['"Bebas Neue"', 'sans-serif'], // fonte gigante e foda
      },
    },
  },
  plugins: [],
};

export default config;