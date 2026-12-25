import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  timeout: 30_000,
  expect: { timeout: 4_000 },
  fullyParallel: true,
  workers: 6,
  reporter: [['list']],
});
