import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Accessibility is a product requirement here, not a checkbox: the audience is
 * 65+ and reads at 200% zoom. Zero critical or serious violations on every
 * public route, on both a desktop and an iPhone viewport.
 */
const ROUTES = ['/', '/property-watch', '/lawn-care', '/families', '/faq', '/contact', '/reserve', '/privacy', '/login', '/staff', '/staff/code'];

for (const route of ROUTES) {
  test(`${route} has no critical or serious accessibility violations`, async ({ page }) => {
    await page.goto(route);

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

    const serious = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');

    if (serious.length > 0) {
      console.error(
        `${route}:\n` +
          serious.map((v) => `  [${v.impact}] ${v.id} — ${v.help}\n    ${v.nodes[0]?.html ?? ''}`).join('\n'),
      );
    }

    expect(serious, `${route} accessibility violations`).toEqual([]);
  });
}

test('body text is at least 19px and the page survives 200% zoom', async ({ page }) => {
  await page.goto('/');

  const fontSize = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  expect(fontSize).toBeGreaterThanOrEqual(19);

  // WCAG 2.1 Reflow (1.4.10): no horizontal scrolling at a 320px-wide
  // viewport, which is what 400% zoom on a 1280px screen comes out as.
  await page.setViewportSize({ width: 320, height: 640 });

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  // A few pixels of rounding is fine; a sideways-scrolling page is not.
  expect(overflow).toBeLessThanOrEqual(4);
});
