import { defineConfig, devices } from '@playwright/test';

// BASE_URL points the same tests at the live website: BASE_URL=https://mapoleo.pages.dev npm run test:ui
const live = process.env.BASE_URL;

export default defineConfig({
  testDir: 'tests/ui',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: live ?? 'http://localhost:8000', trace: 'retain-on-failure' },
  webServer: live ? undefined : { command: 'npm run serve', url: 'http://localhost:8000', stderr: 'ignore', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'computer', use: devices['Desktop Chrome'] },
    { name: 'phone', use: devices['Pixel 7'], grep: /@phone/ },
  ],
});
