/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        taj: {
          gold: "#e2b66c",
          dusk: "#1b2735",
          blush: "#f0d7b1",
          ember: "#d9822b"
        }
      },
      fontFamily: {
        display: ["'Playfair Display'", "serif"],
        body: ["'Source Sans Pro'", "ui-sans-serif", "system-ui"]
      }
    }
  },
  plugins: []
};
