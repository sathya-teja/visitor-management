/**
 * Agivant-inspired design tokens.
 * Every colour in the app flows from this file and src/index.css (:root variables).
 * To match exact brand values, change the `blue` (brand) and `slate` (navy neutrals) scales below
 * and the --brand / --ink variables in src/index.css.
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif']
      },
      colors: {
        ink: '#0D1330',
        brand: '#3B49EB',
        // Brand scale (electric blue-violet). Existing blue-* classes pick this up automatically.
        blue: {
          50: '#EFF3FF',
          100: '#DFE7FF',
          200: '#C3D1FF',
          300: '#9BB0FF',
          400: '#6F86FF',
          500: '#4D62FA',
          600: '#3B49EB',
          700: '#2F39CC',
          800: '#2A32A3',
          900: '#262E82',
          950: '#171B4D'
        },
        // Navy-tinted neutrals so greys feel part of the brand, not generic.
        slate: {
          50: '#F6F7FB',
          100: '#EDF0F7',
          200: '#DFE3EE',
          300: '#C3C9DC',
          400: '#959DBA',
          500: '#6A7497',
          600: '#4A5478',
          700: '#2C3558',
          800: '#1A2142',
          900: '#0D1330',
          950: '#070B1A'
        },
        accent: { cyan: '#22D3EE', violet: '#7A3CF0' }
      },
      boxShadow: {
        glow: '0 10px 40px -10px rgba(59,73,235,.55)'
      }
    }
  },
  plugins: []
};