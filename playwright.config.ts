import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);
const testDatabasePath = process.env.E2E_DATABASE_PATH ?? './data/test-e2e.db';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: 1,
  reporter: isCI ? [['html', { open: 'never' }], ['list']] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:3100',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'mobile',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: 'npm run db:reset && npm run build && npm run start -- -p 3100',
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: !isCI,
    timeout: 180_000,
    env: {
      DATABASE_PATH: testDatabasePath,
      CART_COOKIE_SECURE: 'false',
      RATE_LIMIT_SECRET:
        process.env.RATE_LIMIT_SECRET ??
        '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    },
  },
});
