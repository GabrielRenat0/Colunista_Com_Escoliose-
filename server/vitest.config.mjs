import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // describe, it, expect etc. sem import: os testes são CommonJS, como o server.
    globals: true,
    environment: 'node',
    include: ['test/**/*.test.js'],
    globalSetup: ['./test/globalSetup.mjs'],
    // Os arquivos dividem o mesmo banco: um de cada vez.
    fileParallelism: false,
    // O Neon pode levar alguns segundos para acordar.
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
