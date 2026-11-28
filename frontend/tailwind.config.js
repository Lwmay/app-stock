/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#FF8C42',
        'primary-dark': '#E6721C',
        'primary-light': '#FFF1E6',
        'app-bg': '#FFFDF9',
        'app-text': '#2D2A32',
        'app-muted': '#6B6375',
      },
    },
  },
  plugins: [],
}

