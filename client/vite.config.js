import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // A mesma porta do CRA: o CLIENT_URL padrão do server (CORS) aponta para ela.
    port: 3000,
    // Em desenvolvimento, as chamadas para /api vão para o backend local.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
  preview: {
    port: 3000,
  },
  // Testes (Vitest): navegador simulado com o jsdom.
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
  },
});
