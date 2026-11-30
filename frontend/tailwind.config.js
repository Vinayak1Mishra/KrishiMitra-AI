/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          950: '#081C15',
          900: '#1B4332',
          800: '#2D6A4F',
          700: '#40916C',
          600: '#52B788',
        },
        leaf: {
          500: '#52B788',
          400: '#74C69D',
          300: '#95D5B2',
          200: '#D8F3DC',
          100: '#EBF9EE',
          50: '#F4FCF6',
        },
        cream: {
          DEFAULT: '#FAF8F5',
          50: '#FFFFFF',
          100: '#FAF8F5',
          200: '#F4F1EA',
          300: '#ECE6DA',
        },
        earth: {
          800: '#582F0E',
          700: '#7F4F24',
          600: '#936639',
          500: '#A68A56',
          400: '#B6AD90',
        },
        amberGold: {
          500: '#D4A373',
          400: '#E9C46A',
          300: '#F4A261',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(27, 67, 50, 0.06), 0 2px 6px -1px rgba(27, 67, 50, 0.04)',
        'soft-lg': '0 10px 30px -4px rgba(27, 67, 50, 0.1), 0 4px 10px -2px rgba(27, 67, 50, 0.05)',
        'glow': '0 0 25px rgba(82, 183, 136, 0.35)',
      }
    },
  },
  plugins: [],
}
