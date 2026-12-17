import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Apple-inspired neutral palette
        primary: {
          50: '#f5f7f5',
          100: '#e6ebe6',
          200: '#c4d2c4',
          300: '#9eb59e',
          400: '#729072',
          500: '#4a6b4a',
          600: '#3a553a',
          700: '#2f442f',
          800: '#273627',
          900: '#212d21',
        },
        // Accent scale. Defaults in globals.css match the previous scout green.
        // A saved accent color overrides these variables from the root layout.
        scout: {
          50: 'rgb(var(--scout-50) / <alpha-value>)',
          100: 'rgb(var(--scout-100) / <alpha-value>)',
          200: 'rgb(var(--scout-200) / <alpha-value>)',
          300: 'rgb(var(--scout-300) / <alpha-value>)',
          400: 'rgb(var(--scout-400) / <alpha-value>)',
          500: 'rgb(var(--scout-500) / <alpha-value>)',
          600: 'rgb(var(--scout-600) / <alpha-value>)',
          700: 'rgb(var(--scout-700) / <alpha-value>)',
          800: 'rgb(var(--scout-800) / <alpha-value>)',
          900: 'rgb(var(--scout-900) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Display',
          'SF Pro Text',
          'system-ui',
          'sans-serif',
        ],
      },
      fontSize: {
        'display-xl': ['4.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'display-lg': ['3.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'display-md': ['2.5rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
        'display-sm': ['2rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.04), 0 8px 32px rgba(0, 0, 0, 0.08)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.08), 0 16px 48px rgba(0, 0, 0, 0.12)',
        'btn': '0 1px 2px rgba(0, 0, 0, 0.05), 0 4px 12px rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [typography],
}
export default config
