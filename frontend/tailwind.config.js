/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page: '#F4F8F3',
        line: '#D7E0D5',
        ink: { DEFAULT: '#1F2A22', soft: '#536057' },
        leaf: { 50: '#EDF6EE', 100: '#DCEEDF', 300: '#9FCFAC', 500: '#2E8B57', 600: '#1E7A48', 700: '#17603A', 800: '#114A2C' },
        // Black cotton soil (regur)
        soil: { 300: '#B9A99D', 400: '#A08E81', 600: '#5E4B3F', 700: '#463830', 800: '#382C26', 900: '#2A211C' },
        // Mustard flower
        sarson: { 100: '#FFF1C4', 300: '#FFD95C', 400: '#F7BF1B', 700: '#7A5600' },
        sky: { 100: '#E4F1F5', 200: '#CFE6EE', 700: '#1C5A75' },
        alert: { 100: '#FBE6E2', 600: '#A93226' },
      },
      fontFamily: {
        sans: ['Mukta', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
        display: ['"Anek Devanagari Variable"', 'Mukta', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        sm: ['0.9375rem', '1.5'],
        base: ['1.0625rem', '1.6'],
      },
    },
  },
  plugins: [],
};
