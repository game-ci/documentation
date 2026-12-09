import { test, expect } from '@playwright/test';

test.describe('bundles shared by every page', () => {
  test.skip(({ isMobile }) => isMobile, 'bundles do not depend on the viewport');

  test('leave the Firebase SDK to the docker versions page', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const entryScripts = [...html.matchAll(/<script src="([^"]+\.js)"/g)].map(([, src]) => src);
    expect(entryScripts.length).toBeGreaterThan(0);

    for (const src of entryScripts) {
      const script = await (await request.get(src)).text();
      const firebaseEndpoints = ['firestore.googleapis.com', 'identitytoolkit'];
      expect(
        firebaseEndpoints.filter((endpoint) => script.includes(endpoint)),
        src,
      ).toEqual([]);
    }
  });
});
