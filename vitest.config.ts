import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  resolve: {
    alias: { '@': resolve(__dirname, 'src') },
  },
  test: {
    environment: 'node',
    include: ['pruebas/**/*.test.ts'],
    // Los cálculos de fecha dependen de Europe/Madrid.
    env: { TZ: 'Europe/Madrid' },
  },
});
