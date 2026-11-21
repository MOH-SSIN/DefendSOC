import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  envDir: '../../',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3177,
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