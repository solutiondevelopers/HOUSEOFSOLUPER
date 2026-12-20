/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        amber: {
          50: '#fdf2f2',
          100: '#fae5e5',
          200: '#e8baba',
          300: '#cf8080',
          400: '#a83838',
          500: '#580000',
          600: '#580000',
          700: '#470000',
          800: '#380000',
          900: '#290000',
          950: '#1c0000',
        },
        orange: {
          50: '#fdf2f2',
          100: '#fae5e5',
          200: '#e8baba',
          300: '#cf8080',
          400: '#a83838',
          500: '#580000',
          600: '#580000',
          700: '#470000',
          800: '#380000',
          900: '#290000',
          950: '#1c0000',
        },
      },
      animation: {
        'shimmer': 'shimmer 2s linear infinite',
        'fade-in': 'fade-in 1s ease-in',
        'fadeIn': 'fade-in 0.25s ease-out',
        'scale-up': 'scale-up 0.3s ease-out',
      },
      keyframes: {
        shimmer: {
          from: { backgroundPosition: '0 0' },
          to: { backgroundPosition: '-200% 0' },
        },
        'fade-in': {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
        'scale-up': {
          from: { opacity: 0, transform: 'scale(0.95)' },
          to: { opacity: 1, transform: 'scale(1)' },
        },
      }
    },
  },
  plugins: [],
}