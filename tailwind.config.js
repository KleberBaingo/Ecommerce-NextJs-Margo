/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      minWidth: { 5: '1.25rem', 6: '1.5rem', 7: '1.75rem' },
      // O painel usa classes "violet"; aqui elas viram os tons de cacau/rosa da Margo
      colors: {
        violet: {
          50: '#fbf5f4',
          100: '#f7e7e6',
          200: '#f1d5d4',
          300: '#e4b3ae',
          400: '#cf8a80',
          500: '#b4234f',
          600: '#8f4a3a',
          700: '#6e3a2c',
          800: '#5a3125',
          900: '#4a2a1f',
          950: '#2f1a13',
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
    },
  },
  plugins: [],
}
