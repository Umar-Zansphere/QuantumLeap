// tailwind.config.js

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'primary': '#0D1117',
        'secondary': '#161B22',
        'accent': '#38BDF8',
        'accent-hover': '#7DD3FC',
        'text-primary': '#E6EDF3',
        'text-secondary': '#7D8590',
        'border-color': 'rgba(229, 231, 235, 0.1)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      backdropBlur: {
        'xl': '24px',
      },
    },
  },
  plugins: [],
}