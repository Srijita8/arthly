import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: 'index.vite.html',
    },
  },
  server: {
    port: 5173,
    open: '/index.vite.html',
  },
});
