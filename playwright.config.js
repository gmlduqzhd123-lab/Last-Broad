import { defineConfig, devices } from '@playwright/test';

const port = 4173;
export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${port}/`, locale: 'ko-KR', trace: 'off', serviceWorkers: 'block' },
  webServer: { command: `node tools/serve.mjs ${port}`, url: `http://localhost:${port}/`, reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'phone-320', use: { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true } },
    { name: 'phone', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    { name: 'phone-landscape', use: { ...devices['iPhone 13 landscape'], browserName: 'chromium' } },
    { name: 'desktop', use: { viewport: { width: 1366, height: 860 } } },
  ],
});
