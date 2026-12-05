import { defineConfig } from '@playwright/test';

// The project does not depend on @types/node, so declare the one global this file reads.
declare const process: { env: Record<string, string | undefined> };
const ci = !!process.env.CI;

export default defineConfig({
  testDir: 'tests/e2e',
  // One retry in CI only, with a trace on that retry, so a real flake shows up as "flaky" in the report instead of being hidden.
  retries: ci ? 1 : 0,
  reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4173', browserName: 'webkit', hasTouch: true, trace: 'on-first-retry' },
  webServer: { command: 'npm run build && npm run preview', port: 4173, reuseExistingServer: true, timeout: 120000 },
  projects: [
    { name: 'ipad-portrait', use: { viewport: { width: 834, height: 1194 } } },
    { name: 'ipad-landscape', use: { viewport: { width: 1194, height: 834 } } },
  ],
});
