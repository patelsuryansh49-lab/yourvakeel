/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f1f8',
          100: '#d8daf0',
          200: '#b0b6e0',
          300: '#8891d1',
          400: '#606dc1',
          500: '#3849b2',
          600: '#2a3a96',
          700: '#1c2b7a',
          800: '#0e1c5e',
          900: '#060e3d',
          950: '#030820',
        },
        gold: {
          50: '#fdf9ef',
          100: '#faefd8',
          200: '#f5dcaa',
          300: '#eec47a',
          400: '#e8a84a',
          500: '#c9872a',
          600: '#b06a20',
          700: '#8a4e1c',
          800: '#6b3819',
          900: '#542c16',
        },
        ink: {
          50: '#f5f5f0',
          100: '#ebebdf',
          200: '#d6d6be',
          300: '#bfbf9c',
          400: '#a8a87a',
          500: '#8c8c5a',
          600: '#706f45',
          700: '#555434',
          800: '#3a3924',
          900: '#201e14',
          950: '#0f0e09',
        }
      },
      opacity: {
        2: '0.02',
        3: '0.03',
        4: '0.04',
        6: '0.06',
        7: '0.07',
        8: '0.08',
        12: '0.12',
        85: '0.85',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'fade-up': 'fadeUp 0.5s ease-out forwards',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'slide-in': 'slideIn 0.3s ease-out forwards',
        'pulse-gold': 'pulseGold 2s infinite',
        'typing': 'typing 1.2s steps(3, end) infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(201, 135, 42, 0.4)' },
          '50%': { boxShadow: '0 0 0 12px rgba(201, 135, 42, 0)' },
        },
        typing: {
          '0%': { content: '.' },
          '33%': { content: '..' },
          '66%': { content: '...' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-pattern': "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23c9872a' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
      }
    },
  },
  plugins: [],
}
