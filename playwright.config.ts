import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5182'

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.ts',
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 1366, height: 820 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 5182 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
