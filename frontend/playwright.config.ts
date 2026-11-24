/** Chromium browser checks against the selected test origin; no production data fixture setup. */
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '../e2e',
  tsconfig: './tsconfig.node.json',
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    browserName: 'chromium',
    launchOptions: {
      args: process.env.E2E_TRUSTED_ORIGIN
        ? [
            `--unsafely-treat-insecure-origin-as-secure=${process.env.E2E_TRUSTED_ORIGIN}`,
          ]
        : [],
    },
  },
  reporter: 'list',
});
