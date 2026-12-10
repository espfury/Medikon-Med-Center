/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#00429A', 50: '#EAF1FB', 100: '#D3E2F6', 500: '#00429A', 600: '#003A88', 700: '#002E6C' },
        teal: { DEFAULT: '#009C77', 50: '#E6F7F2', 100: '#C7EDE2', 500: '#009C77', 600: '#008566' },
        canvas: '#FFFFFF',
        surface: '#F8FAFC',
        night: { DEFAULT: '#070D19', 800: '#0C1526', 700: '#0F1A2B' },
      },
      fontFamily: {
        sans: ['Helvetica', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        display: ['DrukWide', '"Archivo Black"', 'Helvetica', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0, 66, 154, 0.06)',
        'glass-lg': '0 18px 60px rgba(0, 66, 154, 0.10)',
      },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
};
