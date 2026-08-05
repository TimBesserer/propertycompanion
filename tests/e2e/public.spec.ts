import { test, expect } from '@playwright/test';

/**
 * The public site and the promises it makes. None of this needs a database, so
 * it runs in CI on every push and is the suite that catches a broken build.
 */

const PUBLIC_ROUTES = ['/', '/memberships', '/cottage-watch', '/families', '/faq', '/contact', '/reserve'];

test.describe('marketing site', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} renders with exactly one h1 and the phone number`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);

      await expect(page.locator('h1')).toHaveCount(1);

      // The escape hatch is on every single page.
      await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
    });
  }

  test('the phone number is reachable without scrolling on a phone', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'mobile viewport only');
    await page.goto('/');
    const phone = page.locator('header a[href^="tel:"]').first();
    await expect(phone).toBeInViewport();
  });

  test('home carries the tested hero copy and the trust line', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('One local team, every season');
    // Appears in the trust band and again in the footer — both are intentional.
    await expect(page.getByText('Billed monthly, never a season ahead').first()).toBeVisible();
  });

  test('every displayed price carries + HST', async ({ page }) => {
    for (const route of ['/', '/memberships', '/cottage-watch']) {
      await page.goto(route);
      // The struck-through regular price beside the founding rate is the old
      // price, shown deliberately without the suffix — exclude <s> elements.
      const body = await page
        .locator('body')
        .evaluate((el) => {
          el.querySelectorAll('s').forEach((s) => s.remove());
          return (el.innerText ?? '').replace(/\s+/g, ' ');
        });
      const prices = body.match(/\$\d[\d,.]*(?:–\$\d[\d,.]*)?\/month/g) ?? [];
      expect(prices.length, `${route} should show at least one monthly price`).toBeGreaterThan(0);
      for (const price of prices) {
        const index = body.indexOf(price);
        expect(body.slice(index, index + price.length + 8), `"${price}" on ${route}`).toContain('+ HST');
      }
    }
  });

  test('no prepay is offered anywhere', async ({ page }) => {
    for (const route of PUBLIC_ROUTES) {
      await page.goto(route);
      const body = (await page.locator('body').innerText()).toLowerCase();
      expect(body).not.toContain('pay for the season');
      expect(body).not.toContain('annual plan');
      expect(body).not.toContain('season upfront');
    }
  });

  test('the pesticide compliance line is published', async ({ page }) => {
    // The line lives in the "Do you spray for weeds?" answer, rendered inside
    // collapsed <details> on the home page and /faq — so assert on text
    // content, not visibility.
    for (const route of ['/', '/faq']) {
      await page.goto(route);
      await expect(page.locator('main')).toContainText(/licensed exterminator/i);
    }
  });

  test('FAQ answers open without JavaScript state', async ({ page }) => {
    await page.goto('/faq');
    // Scoped to main: the header's mobile menu is a <details> too.
    const first = page.locator('main details').first();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
  });

  test('reserve preselects the tier from the query string', async ({ page }) => {
    await page.goto('/reserve?tier=seasons_plus');
    await expect(page.locator('#service_interest')).toHaveValue('seasons_plus');
  });

  test('the reserve form refuses a bad phone number', async ({ page }) => {
    // networkidle: these two tests drive React state, so they need hydration to
    // have finished — everything else on the site works without it.
    await page.goto('/reserve', { waitUntil: 'networkidle' });
    await page.fill('#name', 'Test Person');
    await page.fill('#phone', '123');
    await page.fill('#address', '1 Test Street');
    await page.click('button[type="submit"]');
    await expect(page.getByRole('alert').first()).toBeVisible();
  });

  test('choosing "for my parents" reveals the second address block', async ({ page }) => {
    await page.goto('/reserve', { waitUntil: 'networkidle' });
    await page.selectOption('#service_interest', 'parents');
    await expect(page.locator('#parents_address')).toBeVisible();
  });
});

test.describe('routing and errors', () => {
  test('a signed-out visitor is sent to login from the portal', async ({ page }) => {
    await page.goto('/portal');
    await expect(page).toHaveURL(/\/login/);
  });

  test('a signed-out visitor is sent to login from admin', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login/);
  });

  test('the 404 page is on-brand and shows the phone number', async ({ page }) => {
    const response = await page.goto('/no-such-page');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('can’t find that page');
    await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  });

  test('an expired magic link lands somewhere warm', async ({ page }) => {
    await page.goto('/auth/auth-code-error');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('didn’t work');
    await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  });
});

test.describe('SEO and ops', () => {
  test('health route answers', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);
    expect((await response.json()).status).toBe('ok');
  });

  test('robots disallows the private areas', async ({ request }) => {
    const body = await (await request.get('/robots.txt')).text();
    expect(body).toContain('/portal');
    expect(body).toContain('/admin');
    expect(body).toContain('Sitemap:');
  });

  test('sitemap lists the public pages only', async ({ request }) => {
    const body = await (await request.get('/sitemap.xml')).text();
    expect(body).toContain('/memberships');
    expect(body).not.toContain('/admin');
  });

  test('home carries LocalBusiness structured data', async ({ page }) => {
    await page.goto('/');
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const data = JSON.parse(raw ?? '{}');
    expect(data['@type']).toBe('HomeAndConstructionBusiness');
    expect(data.telephone).toBeTruthy();
    expect(JSON.stringify(data.areaServed)).toContain('Sault Ste. Marie');
    expect(data.openingHoursSpecification[0].opens).toBe('07:00');
  });

  test('security headers are set', async ({ request }) => {
    const response = await request.get('/');
    const headers = response.headers();
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['strict-transport-security']).toContain('max-age=');
  });

  test('no secret leaks into the client bundle', async ({ page }) => {
    const scripts: string[] = [];
    page.on('response', async (response) => {
      if (response.url().endsWith('.js') && response.status() === 200) {
        scripts.push(await response.text().catch(() => ''));
      }
    });
    await page.goto('/', { waitUntil: 'networkidle' });
    const all = scripts.join('\n');
    expect(all).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(all).not.toMatch(/sk_(test|live)_/);
    expect(all).not.toMatch(/re_[A-Za-z0-9]{20,}/);
    expect(all).not.toMatch(/whsec_/);
  });
});
