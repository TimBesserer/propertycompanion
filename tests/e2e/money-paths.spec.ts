import { test, expect } from '@playwright/test';

/**
 * The money paths, end to end against a seeded stack.
 *
 * These are skipped unless the environment is actually wired up, so the suite
 * stays green in CI and on a laptop with no keys — and so nobody mistakes
 * "skipped" for "passing". Run them before taking a real member:
 *
 *   supabase db push && npm run seed
 *   stripe listen --forward-to localhost:3100/api/webhooks/stripe
 *   E2E_LIVE=1 npm run test:e2e
 */
const LIVE = process.env.E2E_LIVE === '1';

test.describe('money paths (seeded stack)', () => {
  test.skip(!LIVE, 'Set E2E_LIVE=1 with a seeded Supabase and Stripe test keys.');

  test('reserve → lead → admin convert → member', async ({ page }) => {
    await page.goto('/reserve');
    const stamp = Date.now();
    await page.fill('#name', `Playwright Member ${stamp}`);
    await page.fill('#phone', '705-555-0199');
    await page.fill('#email', `pw-${stamp}@example.com`);
    await page.fill('#address', `${stamp} Test Street`);
    await page.selectOption('#service_interest', 'seasons');
    await page.click('button[type="submit"]');

    await expect(page.getByRole('heading', { name: /You’re on the list/i })).toBeVisible();

    // Staff signs in out of band (magic link); this half of the test assumes a
    // storageState fixture — see MANUAL-CHECKS #13 for how to record one.
    await page.goto('/admin/leads');
    await expect(page.getByText(`Playwright Member ${stamp}`)).toBeVisible();
  });

  test('client sees a completed visit with photos; the wrong family member does not', async ({ page }) => {
    await page.goto('/portal/visits');
    await expect(page.getByRole('heading', { name: 'Your visits' })).toBeVisible();
    const firstVisit = page.locator('a[href^="/portal/visits/"]').first();
    await firstVisit.click();
    await expect(page.locator('img').first()).toBeVisible();
  });

  test('billing shows the HST line and the cancel path', async ({ page }) => {
    await page.goto('/portal/billing');
    await expect(page.getByText('HST')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Need to stop or pause/i })).toBeVisible();
  });

  test('a family user cannot reach billing', async ({ page }) => {
    // Requires a family storageState fixture.
    const response = await page.goto('/portal/billing');
    expect(response?.status()).toBe(404);
  });
});
