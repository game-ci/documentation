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
