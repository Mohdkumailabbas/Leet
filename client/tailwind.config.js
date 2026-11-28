/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#090b10',
        panel: '#10131a',
        line: '#252a35',
        muted: '#858b98',
        accent: '#a3e635'
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(163, 230, 53, .12), 0 16px 50px rgba(0,0,0,.2)'
      }
    }
  },
  plugins: []
};
