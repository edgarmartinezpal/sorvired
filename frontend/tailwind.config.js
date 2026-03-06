/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/app/**/*.{js,jsx,ts,tsx}',
    './src/componentes/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      fontFamily: {
        poppins: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        sorvired: {
          50: '#EBF0FF',
          100: '#D6E0FF',
          200: '#ADCAFF',
          300: '#7AA3FF',
          400: '#4A7AFF',
          500: 'var(--color-brand)',
          600: 'var(--color-brand-hover)',
          700: '#0D3891',
          800: '#082A6B',
          900: '#041C47',
        },
        exito: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          400: '#34D399',
          500: 'var(--color-exito)',
          600: 'var(--color-exito-hover)',
          700: '#065F46',
        },
        peligro: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          400: '#F87171',
          500: 'var(--color-peligro)',
          600: 'var(--color-peligro-hover)',
          700: '#991B1B',
        },
        advertencia: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          400: '#FBBF24',
          500: 'var(--color-advertencia)',
          600: 'var(--color-advertencia-hover)',
        },
        superficie: {
          // Dark theme surfaces
          900: '#0F0F1A',
          800: '#1A1A2E',
          700: '#16213E',
          600: '#1E293B',
          500: '#2D3548',
          400: '#3D4559',
          // Light theme surfaces
          300: '#CBD5E1',
          200: '#E2E8F0',
          100: '#F1F5F9',
          50: '#F8FAFC',
        },
        texto: {
          primario: {
            dark: '#F8FAFC',
            light: '#0F172A',
          },
          secundario: {
            dark: '#94A3B8',
            light: '#475569',
          },
        },
      },
      spacing: {
        'touch': '56px',
      },
      fontSize: {
        'accesible-sm': ['1rem', { lineHeight: '1.6' }],          // 16px (was 15px)
        'accesible-base': ['1.125rem', { lineHeight: '1.7' }],   // 18px (was 17px)
        'accesible-lg': ['1.25rem', { lineHeight: '1.65' }],     // 20px (was 19px)
        'accesible-xl': ['1.5rem', { lineHeight: '1.5' }],       // 24px (was 22px)
        'accesible-2xl': ['1.875rem', { lineHeight: '1.35' }],   // 30px (was 28px)
      },
      minWidth: {
        'touch': '56px',
      },
      minHeight: {
        'touch': '56px',
      },
      keyframes: {
        'slide-in': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-out': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-out': {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'pulse-badge': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.15)' },
        },
      },
      animation: {
        'slide-in': 'slide-in 0.3s ease-out',
        'slide-out': 'slide-out 0.3s ease-out',
        'fade-in': 'fade-in 0.3s ease-out',
        'fade-out': 'fade-out 0.2s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
        'pulse-badge': 'pulse-badge 2s ease-in-out infinite',
      },
    },
  },
  darkMode: 'class',
  plugins: [],
}
