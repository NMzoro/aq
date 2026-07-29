/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        apex: {
          50: '#f0f6fc',
          100: '#dce8f5',
          200: '#b8d1eb',
          300: '#8ab5dc',
          400: '#5a94ca',
          500: '#3a7cb8',
          600: '#0572CE',
          700: '#045da8',
          800: '#034a86',
          900: '#023764',
          950: '#011f3d',
        },
        oracle: {
          red: '#C74634',
          darkred: '#A13525',
          green: '#548235',
          darkgreen: '#3d6b24',
          amber: '#E8A735',
          navy: '#012B5B',
          darknavy: '#001A3A',
          slate: '#43525D',
          lightgray: '#F2F2F2',
          border: '#D6D6D6',
          rowalt: '#F7F7F7',
          text: '#333333',
          muted: '#707070',
          headerbg: '#012B5B',
          sidebarbg: '#001A3A',
        },
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'Arial', 'Helvetica', 'sans-serif'],
        mono: ['"Courier New"', 'Courier', 'monospace'],
      },
      borderRadius: {
        none: '0',
        sm: '2px',
        DEFAULT: '3px',
        md: '4px',
        lg: '6px',
      },
      boxShadow: {
        'apex': '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.08)',
        'apex-md': '0 2px 6px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.1)',
        'apex-lg': '0 4px 12px rgba(0,0,0,0.15)',
        'region': '0 1px 4px rgba(0,0,0,0.1)',
      },
    },
  },
  plugins: [],
};
