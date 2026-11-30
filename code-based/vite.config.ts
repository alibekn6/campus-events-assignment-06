import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths so the built page works from any sub-path.
  base: './',
  test: {
    environment: 'jsdom',
  },
});
