/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './components/**/*.{vue,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './composables/**/*.{ts,js}',
    './plugins/**/*.{ts,js}',
    './app.vue'
  ],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        secondary: 'var(--color-secondary)',
        accent: 'var(--color-accent)',
        danger: 'var(--color-danger)',
        background: 'var(--color-background)',
        surface: 'var(--color-surface)',
        text: 'var(--color-text)',
        border: 'var(--color-border)',
        muted: 'var(--color-muted)'
      },
      fontFamily: {
        heading: ['Inter', 'Montserrat', 'sans-serif'],
        body: ['Inter', 'Open Sans', 'sans-serif']
      }
    }
  },
  plugins: []
}
