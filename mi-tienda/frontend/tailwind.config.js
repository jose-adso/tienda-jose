/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class', // Modo oscuro
  theme: {
    extend: {
      colors: {
        // Azul mezclilla: enlaces, selección y gráficos. Los botones van en negro
        primary: {
          50: '#f1f4fa',
          100: '#dfe6f4',
          200: '#bccae8',
          300: '#93abdc',
          400: '#6189d6',
          500: '#3f66b8',
          600: '#2b4f9e',
          700: '#234182',
          800: '#1d3567',
          900: '#182a50',
          950: '#101b34',
        },
        // Rojo de rebaja: solo precios y etiquetas con descuento
        sale: { DEFAULT: '#c4122f', light: '#ff7b86' },
        // Ámbar: solo avisos (stock bajo, pendientes)
        accent: {
          50: '#fdf8ec',
          100: '#f8ebc8',
          200: '#efd694',
          300: '#e4bd5c',
          400: '#d9a634',
          500: '#bd8a1c',
          600: '#9a6e12',
          700: '#7c570f',
          800: '#61440f',
          900: '#45310d',
          950: '#2a1d07',
        },
        // Grises puros: un tinte competiría con las fotos de producto
        dark: {
          50: '#f6f6f6',
          100: '#ededed',
          200: '#dedede',
          300: '#c2c2c2',
          400: '#979797',
          500: '#6e6e6e',
          600: '#545454',
          700: '#3d3d3d',
          800: '#2a2a2a',
          900: '#1c1c1c',
          950: '#121212',
        },
      },
      borderRadius: { md: '3px', lg: '4px', xl: '6px' },
      fontFamily: {
        sans: ['Archivo', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
