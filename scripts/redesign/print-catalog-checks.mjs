/* global document */
import { URL } from 'node:url';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';
import process from 'node:process';

const origin = process.env.ATLAS_URL;
if (!origin) throw Error('ATLAS_URL is required.');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    const inventory = await page.request.get(origin + '/atlas/exports/catalog.json');
    const revision = await page.request.get(origin + '/atlas/print-revision.json');
    if (
      inventory.ok() &&
      inventory.headers()['content-type']?.includes('application/json') &&
      revision.ok() &&
      (await inventory.json()).corpusSHA256 === (await revision.json()).corpusSHA256
    ) {
      const requestedContent = [];
      page.on('request', (request) => {
        if (/\/atlas\/(corpus|index)\.json$/.test(request.url()))
          requestedContent.push(request.url());
      });
      await page.route('**/atlas/corpus.json', (route) => route.abort());
      await page.goto(origin + '/?print=catalog');
      await expect(page.locator('.download-catalog a[download]').first()).toBeVisible();
      await page.getByRole('searchbox').fill('Haiti');
      await expect(page.locator('.download-catalog li')).toHaveCount(2);
      const pdfLinks = page.locator('.download-catalog a[download]');
      await expect(pdfLinks).toHaveCount(2);
      for (const anchor of await pdfLinks.all()) {
        const response = await page.request.get(
          new URL(await anchor.getAttribute('href'), origin).href,
        );
        expect(response.ok()).toBe(true);
        expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
      }
      expect(requestedContent).toEqual([]);
      await page.unroute('**/atlas/corpus.json');
    }

    if (
      inventory.ok() &&
      inventory.headers()['content-type']?.includes('application/json')
    ) {
      await page.route('**/atlas/exports/catalog.json', async (route) =>
        route.fulfill({
          json: { ...(await inventory.json()), corpusSHA256: '0'.repeat(64) },
        }),
      );
      await page.goto(origin + '/?print=catalog');
      await expect(
        page.getByText('Printable views are available in this build.'),
      ).toBeVisible();
      await expect(page.locator('.download-catalog a[download]')).toHaveCount(0);
      await page.unroute('**/atlas/exports/catalog.json');
    }

    await page.route('**/atlas/exports/catalog.json', (route) =>
      route.fulfill({ status: 404 }),
    );
    await page.goto(origin + '/?print=catalog');
    await expect(
      page.getByText('Printable views are available in this build.'),
    ).toBeVisible();
    await page.getByRole('searchbox').fill('Haiti');
    const liveReader = page.getByRole('link', { name: /Open print view: Haiti/ });
    await expect(liveReader).toHaveCount(1);
    await expect(page.locator('.download-catalog a[download]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await liveReader.click();
    await expect(page.locator('.reader-print h1')).toContainText('Haiti');
    await expect(page.locator('.family-print')).toBeVisible();

    await page.goto(origin + '/?page=journeys&jtrack=family');
    await page.locator('.short-activity-choices > summary').click();
    const shortFallback = page
      .getByRole('link', { name: 'Print this case and its activity' })
      .first();
    await expect(shortFallback).toBeVisible();
    const familyFallback = page
      .getByRole('link', { name: 'Open printable family activity' })
      .first();
    await expect(familyFallback).toBeVisible();
    await expect(page.locator('.journeys-page a[download]')).toHaveCount(0);
    await familyFallback.click();
    await expect(page.locator('.family-sheet')).toHaveCount(1);

    await page.goto(origin + '/?print=catalog');
    await page.getByRole('searchbox').fill('200 CE');
    await page
      .getByRole('link', { name: 'Open print view: Two building models' })
      .click();
    await expect(page.locator('.lesson-print')).toHaveCount(2);
  } finally {
    await page.close();
  }
  process.stdout.write(
    'Independent print inventory and lean-build print alternatives passed.\n',
  );
} finally {
  await browser.close();
}
