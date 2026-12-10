import { test, expect, type Page } from '@playwright/test';

const analyticsHosts = ['google-analytics.com', 'googletagmanager.com'];

const isAnalytics = (url: string) => analyticsHosts.some((host) => url.includes(host));

const collectProblems = (page: Page) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('requestfailed', (request) => {
    if (isAnalytics(request.url())) return;
    if (request.failure()?.errorText === 'net::ERR_ABORTED') return;
    problems.push(`request failed: ${request.url()} ${request.failure()?.errorText}`);
  });
  return problems;
};

const openVersionsPage = async (page: Page) => {
  await page.goto('/docs/docker/versions/');
  await expect(page.getByRole('heading', { name: 'Supported Editor Versions' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText('Fetching versions...')).toHaveCount(0, { timeout: 30_000 });
};

const majorVersionButtons = (page: Page) =>
  page
    .locator('[class*=majorEditorVersion]')
    .getByRole('heading', { level: 2 })
    .getByRole('button');

const editorVersionRows = (page: Page) => page.locator('[class*=versionButton]');

test.describe('docker versions page', () => {
  test('lists the docker repo versions from the versioning backend', async ({ page }) => {
    const problems = collectProblems(page);

    await openVersionsPage(page);

    const repoVersionOptions = page.getByRole('combobox').first().locator('option');
    expect(await repoVersionOptions.count()).toBeGreaterThan(1);
    await expect(repoVersionOptions.first()).toHaveText(/^\d+\.\d+\.\d+$/);
    expect(problems).toEqual([]);
  });

  test('expands a major version into its editor versions and their builds', async ({ page }) => {
    const problems = collectProblems(page);
    await openVersionsPage(page);

    const majors = majorVersionButtons(page);
    await expect(majors.first()).toHaveText(/\d{4}/);
    await majors.first().click();

    const firstEditorVersion = editorVersionRows(page).first();
    await expect(firstEditorVersion).toContainText(/editor-\d{4}\.\d+\.\d+f\d+/);
    await firstEditorVersion.click();

    const builds = firstEditorVersion.locator('xpath=following-sibling::span');
    await expect(builds.getByText('Target Platform')).toBeVisible({ timeout: 30_000 });
    await expect(builds.getByText(/editor-ubuntu-.*-base-/).first()).toBeVisible();
    expect(problems).toEqual([]);
  });

  test('renders its title before any script runs', async ({ request }) => {
    const html = await (await request.get('/docs/docker/versions/')).text();

    expect(html).toContain('<h1 id="supported-editor-versions">Supported Editor Versions</h1>');
  });

  test('shows build counts that add up', async ({ page }) => {
    await openVersionsPage(page);

    const labels = ['Total', 'Published', 'In progress', 'Failed'];
    for (const label of labels) {
      await expect(
        page
          .locator('span')
          .filter({ hasText: new RegExp(`^${label}:\\s`) })
          .locator('> strong'),
      ).toHaveText(/^\d+$/, { timeout: 30_000 });
    }

    // One snapshot, so a live update between reads cannot make correct counts disagree.
    const [total, published, inProgress, failed] = await page.evaluate((names) => {
      const spans = [...document.querySelectorAll('span')];
      return names.map((name) => {
        const span = spans.find((element) => element.textContent?.startsWith(`${name}:`));
        return Number(span?.querySelector(':scope > strong')?.textContent);
      });
    }, labels);

    expect(total).toBeGreaterThan(0);
    expect(published + inProgress + failed).toBe(total);
  });

  test('keeps room for the warning chips, so their arrival moves nothing below', async ({
    page,
  }) => {
    await openVersionsPage(page);
    const oldestStarted = page.locator('span').filter({ hasText: /^Oldest started:\s/ });
    await expect(oldestStarted.locator('> strong')).not.toHaveText('…', { timeout: 30_000 });
    const warnings = page.locator('[class*=warnings]');
    const search = page.getByPlaceholder('Search by version, platform, OS...');

    // Live data decides which warnings show, so the test sets both states itself.
    await warnings.evaluate((row) => row.replaceChildren());
    const before = await search.boundingBox();
    await warnings.evaluate((row) => {
      const chip = [...document.querySelectorAll('span')].find((span) =>
        span.textContent?.startsWith('Failed:'),
      )!;
      for (const label of ['Stuck (15+): ', 'Started 45m+: ']) {
        const warning = chip.cloneNode(true) as HTMLElement;
        warning.firstChild!.textContent = label;
        warning.querySelector('strong')!.textContent = '12';
        row.append(warning);
      }
    });
    const after = await search.boundingBox();

    expect(after?.y).toBe(before?.y);
  });

  test('offers admins a named sign in button', async ({ page }) => {
    await openVersionsPage(page);

    await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  test('filters editor versions by search query', async ({ page }) => {
    await openVersionsPage(page);

    await page.getByPlaceholder('Search by version, platform, OS...').fill('no-such-editor');

    await expect(page.getByText(/^Showing 0 of \d+ versions$/)).toBeVisible();
    await expect(majorVersionButtons(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(majorVersionButtons(page).first()).toBeVisible();
  });
});
