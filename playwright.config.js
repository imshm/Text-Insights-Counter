import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  timeout: 20_000,
  expect: { timeout: 4_000 },
  fullyParallel: true,
  workers: 6,
  reporter: [['list']],
  use: { actionTimeout: 5_000 },
  // The popup has two looks with the same functions, so both have to pass the same tests.
  projects: [
    { name: 'simple', use: { look: 'simple' } },
    { name: 'new', use: { look: 'new' }, testMatch: /(popup|pro|language)\.spec\.js/ },
  ],
});
