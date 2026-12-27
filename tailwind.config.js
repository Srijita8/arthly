/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FBF8F3',
        ink: '#36454F',
        muted: '#5F6E78',
        primary: '#000080',
        'primary-soft': '#1A2398',
        'primary-deep': '#000060',
        accent: '#C19A6B',
        success: '#C19A6B',
        border: '#E3DDD3',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 20px -4px rgba(36, 33, 42, 0.06), 0 1px 3px rgba(36, 33, 42, 0.04)',
        'card-hover': '0 12px 28px -8px rgba(36, 33, 42, 0.11), 0 2px 6px rgba(36, 33, 42, 0.05)',
        pink: '0 10px 24px -8px rgba(242, 10, 131, 0.36)',
      },
      borderRadius: {
        xl2: '1.25rem',
        xl3: '1.5rem',
      },
    },
  },
  plugins: [],
};
