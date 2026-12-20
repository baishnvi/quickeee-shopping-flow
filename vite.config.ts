import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
    css: false,
    restoreMocks: true,
    // Integration tests drive the real UI with real timers (850 ms catalogue
    // load, 260 ms coupon apply, 1.8 s mock payment) inside jsdom.
    testTimeout: 25000,
    hookTimeout: 25000,
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
  },
});
