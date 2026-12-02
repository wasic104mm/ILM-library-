export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        emerald: { deep: '#06352b', mid: '#0b4d3f', soft: '#14624f' },
        cream: { DEFAULT: '#f6efdc', dark: '#e9dfc2' },
        gold: { DEFAULT: '#c9a54a', light: '#e2c97e' },
      },
      fontFamily: {
        arabic: ['Amiri', 'serif'],
        display: ['"Cormorant Garamond"', 'serif'],
        body: ['"Source Serif 4"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
