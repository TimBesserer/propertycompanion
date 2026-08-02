import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

/**
 * Two suites:
 *   tests/e2e/public.spec.ts       — runs anywhere, no services needed.
 *   tests/e2e/money-paths.spec.ts  — skipped unless a seeded Supabase and
 *                                    Stripe test keys are present.
 *
 * The server is started from the production build, so what CI tests is what
 * Vercel serves.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    // The audience is phone-first; so is the suite.
    { name: 'mobile', use: { ...devices['iPhone 13'] } },
  ],
  webServer: {
    command: `npx next start --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      // Placeholders so the public suite can run with no services at all: the
      // auth client needs *a* URL to construct, and with no session cookie it
      // resolves to "signed out" without a network call — which is exactly the
      // state these tests exercise. Real values from the environment win.
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder-anon-key',
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ?? `http://127.0.0.1:${PORT}`,
    },
  },
});
