import { test, expect } from '@playwright/test';

/**
 * The public site and the promises it makes. None of this needs a database, so
 * it runs in CI on every push and is the suite that catches a broken build.
 */

const PUBLIC_ROUTES = ['/', '/property-watch', '/lawn-care', '/families', '/faq', '/contact', '/reserve'];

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

  test('home leads with Property Watch, then Lawn Care', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('We check on the house');
    // The first h2 on the page is the Lawn Care band, straight under the hero.
    await expect(page.locator('main h2').first()).toContainText('Lawn Care');
    await expect(page.getByText('Billed monthly').first()).toBeVisible();
  });

  test('no price for Property Watch or Lawn Care; both are quoted per property', async ({ page }) => {
    for (const route of ['/', '/property-watch', '/lawn-care']) {
      await page.goto(route);
      const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
      expect(body, route).toMatch(/quoted per property/i);
      expect(body, route).not.toContain('+ HST');
      expect(body, route).not.toMatch(/\/month/);
      // The only dollar figure on these pages is the referral credit.
      const dollars = body.replace(/\$50 off/g, '').match(/\$\d/g) ?? [];
      expect(dollars, `${route} shows a price`).toEqual([]);
    }
  });

  test('paying up front is only ever offered beside monthly, and never required', async ({ page }) => {
    for (const route of PUBLIC_ROUTES) {
      await page.goto(route);
      const body = (await page.locator('body').innerText()).toLowerCase();
      expect(body).not.toContain('annual plan');
      if (body.includes('up front')) {
        expect(body, route).toContain('billed monthly');
        expect(body, route).toContain('never required');
      }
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

  test('reserve preselects the service from the query string', async ({ page }) => {
    await page.goto('/reserve?tier=lawn_care');
    await expect(page.locator('#service_interest')).toHaveValue('lawn_care');
    // Old links carry the retired tier ids and still land somewhere sensible.
    await page.goto('/reserve?tier=cottage_watch');
    await expect(page.locator('#service_interest')).toHaveValue('property_watch');
  });

  test('reserve offers exactly the four current choices', async ({ page }) => {
    await page.goto('/reserve');
    const values = await page.locator('#service_interest option').evaluateAll((els) =>
      els.map((el) => (el as HTMLOptionElement).value),
    );
    expect(values).toEqual(['property_watch', 'lawn_care', 'both', 'not_sure']);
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

  test('ticking "my parents\' place" reveals the second address block', async ({ page }) => {
    await page.goto('/reserve', { waitUntil: 'networkidle' });
    await expect(page.locator('#parents_address')).toHaveCount(0);
    await page.check('#for_parents');
    await expect(page.locator('#parents_address')).toBeVisible();
    // The families page links here with it already ticked.
    await page.goto('/reserve?tier=parents');
    await expect(page.locator('#parents_address')).toBeVisible();
  });
});

test.describe('routing and errors', () => {
  test('the old service pages redirect permanently', async ({ request }) => {
    for (const [from, to] of [
      ['/cottage-watch', '/property-watch'],
      ['/memberships', '/lawn-care'],
    ]) {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status(), from).toBe(308);
      expect(response.headers()['location'], from).toBe(to);
    }
  });

  test('a signed-out visitor is sent to login from the portal', async ({ page }) => {
    await page.goto('/portal');
    await expect(page).toHaveURL(/\/login/);
  });

  test('a signed-out visitor is sent to the staff sign-in from admin', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/staff$/);
    await expect(page.getByLabel('Password')).toBeVisible();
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
    expect(body).toContain('/property-watch');
    expect(body).toContain('/lawn-care');
    expect(body).toContain('/privacy');
    expect(body).not.toContain('/memberships');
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
