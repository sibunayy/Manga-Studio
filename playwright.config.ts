import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173', browserName: 'webkit', hasTouch: true },
  webServer: { command: 'npm run build && npm run preview', port: 4173, reuseExistingServer: true, timeout: 120000 },
  projects: [
    { name: 'ipad-portrait', use: { viewport: { width: 834, height: 1194 } } },
    { name: 'ipad-landscape', use: { viewport: { width: 1194, height: 834 } } },
  ],
});
