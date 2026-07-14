import { defineConfig } from 'vitest/config';

// Separate from Angular's own `ng test` (tsconfig.spec.json, scoped to src/**).
// This config runs the content-pipeline tests under plain Node — no browser,
// no Angular TestBed — since scripts/ never ships to the browser.
export default defineConfig({
  test: {
    include: ['scripts/**/*.spec.mjs'],
    environment: 'node',
  },
});
