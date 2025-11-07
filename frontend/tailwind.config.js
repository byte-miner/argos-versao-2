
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
        'brand-blue': '#4c6ef5',
        'brand-green': '#34d399',
        'brand-red': '#ef4444',
        'brand-ink': '#1f2937',
        'brand-sand': '#f3f5ff',
        'brand-midnight': '#101323',
        'brand-iris': '#7c8cff',
        'brand-rose': '#f472b6',
        'light-gray': '#f5f7ff',
      }
    },
  },
  plugins: [],
}
