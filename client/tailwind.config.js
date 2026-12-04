/**
 * Agivant design tokens (light theme: white + pastel gradients, vivid purple accent, black pill CTAs).
 * Existing blue-* classes in the app now resolve to the brand purple, and slate-* to soft violet-tinted neutrals.
 * To fine-tune against exact brand values, edit the scales below and the :root variables in src/index.css.
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif']
      },
      colors: {
        ink: '#0B0A14',
        brand: '#7B14D9',
        navy: '#26358C',      // wordmark navy
        flame: '#E5322D',     // logo red accent
        blue: {               // brand purple (kept under the "blue" key so existing classes re-theme)
          50: '#F8F0FF',
          100: '#F0DFFF',
          200: '#E2C2FF',
          300: '#CF9BFF',
          400: '#B96BFA',
          500: '#A042F0',
          600: '#7B14D9',
          700: '#650FB5',
          800: '#520F92',
          900: '#430F75',
          950: '#2A0850'
        },
        slate: {
          50: '#F9F8FC',
          100: '#F1EFF6',
          200: '#E4E1ED',
          300: '#CBC7D8',
          400: '#9C97B0',
          500: '#6F6A86',
          600: '#4F4A66',
          700: '#36324A',
          800: '#221F33',
          900: '#14121F',
          950: '#0B0A14'
        }
      },
      boxShadow: {
        glow: '0 14px 40px -12px rgba(123,20,217,.45)'
      }
    }
  },
  plugins: []
};