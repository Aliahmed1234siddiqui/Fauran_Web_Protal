/** Colours come from CSS variables (src/index.css) so light and dark themes switch without touching components. */
const c = (name) => `rgb(var(--rgb-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        app: c("bg"),
        card: c("surface"),
        surface2: c("surface-2"),
        surface3: c("surface-3"),
        line: { DEFAULT: c("border"), strong: c("border-strong") },
        ink: { DEFAULT: c("text"), 2: c("text-2"), 3: c("text-3") },
        brand: { DEFAULT: c("brand"), dark: c("brand-strong"), solid: c("brand-solid"), surface: c("surface-2"), amber: c("accent") },
        success: c("success"),
        warning: c("warning"),
        danger: c("danger"),
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "var(--shadow-sm)",
        pop: "var(--shadow-md)",
      },
      borderRadius: { card: "22px" },
    },
  },
  plugins: [],
};
