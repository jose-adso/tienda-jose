/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class', // Modo oscuro
  theme: {
    extend: {
      colors: {
        // Verde botella: acciones y enlaces
        primary: {
          50: '#eaf7f0',
          100: '#cdebdb',
          200: '#9dd8ba',
          300: '#64be93',
          400: '#35a172',
          500: '#178557',
          600: '#0b6b45',
          700: '#085638',
          800: '#07442d',
          900: '#063524',
          950: '#031f15',
        },
        // Ámbar: solo etiquetas de oferta y avisos
        accent: {
          50: '#fff9e6',
          100: '#ffefbd',
          200: '#ffe28a',
          300: '#ffd35c',
          400: '#ffc533',
          500: '#f7b000',
          600: '#c98a00',
          700: '#966500',
          800: '#6b4800',
          900: '#452e00',
          950: '#2b1d00',
        },
        // Neutros
        dark: {
          50: '#f5f7f5',
          100: '#eaeeea',
          200: '#d7ddd8',
          300: '#b7c1ba',
          400: '#8a968e',
          500: '#66726a',
          600: '#4c574f',
          700: '#374039',
          800: '#232a25',
          900: '#151a17',
          950: '#0c100e',
        },
      },
      fontFamily: {
        sans: ['Archivo', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
