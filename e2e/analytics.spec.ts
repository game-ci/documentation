import { test, expect } from '@playwright/test';

const tagManager = /https:\/\/www\.googletagmanager\.com\/gtm\.js\?id=GTM-5CRN6W9/;

test.describe('analytics', () => {
  test.skip(({ isMobile }) => isMobile, 'loading order does not depend on the viewport');

  test.beforeEach(async ({ page }) => {
    await page.route(tagManager, (route) =>
      route.fulfill({ contentType: 'text/javascript', body: 'window.tagManagerRan = true;' }),
    );
  });

  test('loads Google Tag Manager only once the page has loaded', async ({ page }) => {
    const html = await (await page.request.get('/')).text();
    expect(html).not.toMatch(/<script[^>]+src="https:\/\/www\.googletagmanager\.com/);

    await page.goto('/');
    await page.waitForFunction(() => (window as { tagManagerRan?: boolean }).tagManagerRan);

    const timing = await page.evaluate(() => {
      const [navigation] = performance.getEntriesByType(
        'navigation',
      ) as PerformanceNavigationTiming[];
      const [script] = performance
        .getEntriesByType('resource')
        .filter((entry) => entry.name.includes('googletagmanager.com/gtm.js'));
      return { loadEnd: navigation.loadEventEnd, scriptStart: script.startTime };
    });
    expect(timing.scriptStart).toBeGreaterThanOrEqual(timing.loadEnd);
  });

  test('keeps the page view queued from the start of the visit', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => (window as { tagManagerRan?: boolean }).tagManagerRan);

    const start = await page.evaluate(() =>
      (window as unknown as { dataLayer: Record<string, unknown>[] }).dataLayer.find(
        (entry) => entry.event === 'gtm.js',
      ),
    );
    expect(start?.['gtm.start']).toBeLessThan(Date.now());
    expect(await page.locator('noscript').innerHTML()).toContain('ns.html?id=GTM-5CRN6W9');
  });
});
