export const theme = {
  extend: {
    colors: {
      primary: {
        50: '#f0f9ff',
        100: '#e0f2fe',
        200: '#bae6fd',
        300: '#7dd3fc',
        400: '#38bdf8',
        500: '#0ea5e9',
        600: '#0284c7',
        700: '#0369a1',
        800: '#075985',
        900: '#0c4a6e',
        950: '#082f49',
        DEFAULT: '#0ea5e9',
      },
      success: {
        DEFAULT: '#22c55e',
        light: '#86efac',
        dark: '#15803d',
      },
      warning: {
        DEFAULT: '#f59e0b',
        light: '#fde68a',
        dark: '#b45309',
      },
      danger: {
        DEFAULT: '#ef4444',
        light: '#fca5a5',
        dark: '#b91c1c',
      },
    },
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
    screens: {
      kiosk: '1080px',
      'kiosk-wide': '1920px',
      tablet: '768px',
    },
    keyframes: {
      'fade-in': {
        '0%': { opacity: '0' },
        '100%': { opacity: '1' },
      },
      'slide-up': {
        '0%': { transform: 'translateY(10px)', opacity: '0' },
        '100%': { transform: 'translateY(0)', opacity: '1' },
      },
      'slide-down': {
        '0%': { transform: 'translateY(-10px)', opacity: '0' },
        '100%': { transform: 'translateY(0)', opacity: '1' },
      },
      'scale-in': {
        '0%': { transform: 'scale(0.95)', opacity: '0' },
        '100%': { transform: 'scale(1)', opacity: '1' },
      },
      float: {
        '0%, 100%': { transform: 'translateY(0px)' },
        '50%': { transform: 'translateY(-10px)' },
      },
    },
    animation: {
      'fade-in': 'fade-in 0.2s ease-out',
      'slide-up': 'slide-up 0.3s ease-out',
      'slide-down': 'slide-down 0.3s ease-out',
      'scale-in': 'scale-in 0.2s ease-out',
      float: 'float 3s ease-in-out infinite',
    },
  },
};

export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
