// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Hosting = {
  public: string;
  trailingSlash?: boolean;
  rewrites?: { source: string }[];
  redirects?: { source: string; destination: string; type: number }[];
};

const hosting: Hosting = JSON.parse(
  readFileSync(new URL('../firebase.json', import.meta.url), 'utf8'),
).hosting;

describe('firebase hosting', () => {
  it('serves the prerendered pages and lets missing ones fall through to 404.html', () => {
    expect(hosting.public).toBe('build');
    expect(hosting.rewrites ?? []).toEqual([]);
  });

  it('adds trailing slashes to page urls only, which is where every page is canonical', () => {
    // Unset, Hosting redirects only directory index files (about/index.html) to a trailing slash,
    // and leaves files such as /robots.txt and /sitemap.xml alone.
    expect(hosting).not.toHaveProperty('trailingSlash');
  });

  it('keeps the short links that are shared outside the site', () => {
    const redirects = Object.fromEntries(
      (hosting.redirects ?? []).map(({ source, destination, type }) => [
        source,
        { destination, type },
      ]),
    );

    expect(redirects['/discord']).toEqual({
      destination: 'https://discord.com/invite/WyPN5r9',
      type: 301,
    });
    expect(redirects['/faq']).toEqual({ destination: '/docs/faq/', type: 301 });
  });
});
