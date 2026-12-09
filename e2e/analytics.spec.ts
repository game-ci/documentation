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

  test('queues the page view before Tag Manager loads', async ({ page }) => {
    // Hold the idle callback, so the page can be inspected before Tag Manager loads.
    await page.addInitScript(() => {
      const held = window as unknown as { releaseIdle?: () => void };
      window.requestIdleCallback = ((callback: IdleRequestCallback) => {
        held.releaseIdle = () => callback({ didTimeout: false, timeRemaining: () => 50 });
        return 1;
      }) as typeof window.requestIdleCallback;
    });
    await page.goto('/');
    await page.waitForFunction(() => 'releaseIdle' in window);

    const queued = await page.evaluate(() => ({
      start: (window as unknown as { dataLayer: Record<string, unknown>[] }).dataLayer.find(
        (entry) => entry.event === 'gtm.js',
      ),
      tagManagerScripts: document.querySelectorAll('script[src*="googletagmanager.com/gtm.js"]')
        .length,
    }));
    expect(queued.start?.['gtm.start']).toEqual(expect.any(Number));
    expect(queued.tagManagerScripts).toBe(0);
    expect(await page.locator('noscript').innerHTML()).toContain('ns.html?id=GTM-5CRN6W9');

    await page.evaluate(() => (window as unknown as { releaseIdle: () => void }).releaseIdle());
    await page.waitForFunction(() => (window as { tagManagerRan?: boolean }).tagManagerRan);
  });
});
