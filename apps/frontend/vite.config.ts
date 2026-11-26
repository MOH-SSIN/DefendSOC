import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

const srcPath = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],

  // Must be the directory containing .env, not the .env file itself
  envDir: '../../',

  resolve: {
    alias: {
      '@': srcPath,
    },
  },

  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3166',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:3166',
        ws: true,
        changeOrigin: true,
      },
    },
  },
});