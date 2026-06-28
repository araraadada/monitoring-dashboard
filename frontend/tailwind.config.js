/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        border: '#222',
        input: '#222',
        ring: '#3b82f6',
        background: '#000',
        foreground: '#fff',
        primary: {
          DEFAULT: '#fff',
          foreground: '#000',
        },
        secondary: {
          DEFAULT: '#111',
          foreground: '#fff',
        },
        destructive: {
          DEFAULT: '#7f1d1d',
          foreground: '#fff',
        },
        muted: {
          DEFAULT: '#111',
          foreground: '#888',
        },
        accent: {
          DEFAULT: '#111',
          foreground: '#fff',
        },
        popover: {
          DEFAULT: '#0a0a0a',
          foreground: '#fff',
        },
        card: {
          DEFAULT: '#111',
          foreground: '#fff',
        },
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s ease-out',
        'slide-up': 'slide-up 0.3s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
