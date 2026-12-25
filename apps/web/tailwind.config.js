/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(0, 0, 0, 0.25)",
        overlay: "0 16px 32px -8px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(99, 102, 241, 0.35)",
      },
    },
  },
  plugins: [],
};
