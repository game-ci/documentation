import { test, expect, type APIRequestContext } from '@playwright/test';

const siteUrl = 'https://game.ci';

const sitemapPaths = async (request: APIRequestContext) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url.replace(siteUrl, ''));
};

const head = async (request: APIRequestContext, path: string) => {
  const html = await (await request.get(path)).text();
  const attribute = (pattern: RegExp) => html.match(pattern)?.[1];
  return {
    title: attribute(/<title[^>]*>([^<]*)<\/title>/),
    canonical: attribute(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/),
    description: attribute(/<meta[^>]*name="description"[^>]*content="([^"]*)"/),
    robots: attribute(/<meta[^>]*name="robots"[^>]*content="([^"]*)"/),
  };
};

test.describe('search engine optimisation', () => {
  test.skip(({ isMobile }) => isMobile, 'markup does not depend on the viewport');

  test('serves a robots.txt that points at the sitemap', async ({ request }) => {
    const response = await request.get('/robots.txt');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/plain');
    const body = await response.text();
    expect(body).toMatch(/^User-agent: \*$/m);
    expect(body).toContain(`Sitemap: ${siteUrl}/sitemap.xml`);
  });

  test('answers an unknown page with a 404', async ({ request }) => {
    const response = await request.get('/this-page-does-not-exist/');

    expect(response.status()).toBe(404);
    expect(await response.text()).toContain('Page Not Found');
  });

  test('lists only canonical, trailing slash urls in the sitemap', async ({ request }) => {
    const paths = await sitemapPaths(request);

    expect(paths.length).toBeGreaterThan(100);
    expect(paths.filter((path) => !path.endsWith('/'))).toEqual([]);
    expect(paths.filter((path) => /^\/docs\/\d+\//.test(path))).toEqual([]);
    expect(paths).not.toContain('/search/');
  });

  test('gives every page in the sitemap a self canonical, a title and a description', async ({
    request,
  }) => {
    const problems: string[] = [];

    for (const path of await sitemapPaths(request)) {
      const { title, canonical, description } = await head(request, path);
      if (canonical !== `${siteUrl}${path}`) problems.push(`${path}: canonical is ${canonical}`);
      if (!title || title === 'GameCI') problems.push(`${path}: title is "${title}"`);
      if (!description || description.length < 50 || description.length > 160) {
        problems.push(`${path}: description has ${description?.length ?? 0} characters`);
      } else if (!/[.!?]$/.test(description)) {
        problems.push(`${path}: description stops mid-sentence: ${description}`);
      }
    }

    expect(problems).toEqual([]);
  });

  test('keeps documentation of older versions out of the index', async ({ request }) => {
    for (const path of ['/docs/1/', '/docs/2/github/getting-started/', '/docs/3/faq/']) {
      const { robots } = await head(request, path);
      expect(robots, path).toContain('noindex');
    }
    expect((await head(request, '/docs/')).robots).toBeUndefined();
  });

  test('names what GameCI does in the home page title', async ({ request }) => {
    const { title } = await head(request, '/');

    expect(title).toMatch(/Unity/);
    expect(title).toMatch(/CI\/CD/);
  });
});
