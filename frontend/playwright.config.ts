import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'line' : 'html',
  use: {
    baseURL: process.env.CI ? 'http://localhost:3001' : 'http://localhost:3000',
    // Las pruebas comparan con los textos en español de lib/i18n/messages.
    locale: 'es-CO',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Don't use webServer - we'll start the dev server manually
  // webServer: { ... },
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
});