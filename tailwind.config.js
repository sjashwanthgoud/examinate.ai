/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        navy: {
          950: '#070b18',
          900: '#0b1224',
          850: '#0f1830',
          800: '#15213f',
          700: '#1e2f56',
        },
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(99, 102, 241, 0.35)',
        card: '0 10px 30px -12px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
};
