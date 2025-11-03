
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'brand-blue': '#6366f1',
        'brand-green': '#2ECC71',
        'brand-red': '#E74C3C',
        'light-gray': '#F5F5F5',
      }
    },
  },
  plugins: [],
}
