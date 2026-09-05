import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '../e2e',
  tsconfig: './tsconfig.node.json',
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    browserName: 'chromium',
  },
  reporter: 'list',
});
