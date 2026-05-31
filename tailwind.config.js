/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          500: '#149e9e',
          600: '#0f7c7f',
          700: '#0b6366'
        }
      },
      borderRadius: {
        card: '18px',
        header: '24px',
        'compact-header': '22px',
        'compact-surface': '24px',
        section: '30px',
        hero: '32px'
      },
      boxShadow: {
        soft: '0 24px 60px rgba(16, 35, 63, 0.12)'
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif']
      }
    }
  },
};
