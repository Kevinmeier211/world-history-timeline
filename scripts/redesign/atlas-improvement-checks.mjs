/* global document, innerWidth, window */
import { expect } from '@playwright/test';
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import process from 'node:process';
import { URL } from 'node:url';

const origin = process.env.ATLAS_URL;
if (!origin) throw Error('Set ATLAS_URL to the built atlas.');
const report = process.env.ATLAS_REPORT_DIR;
const start = `${origin}/?view=timeline&scale=era&pack=C4&year=200`;
const browser = await chromium.launch();

try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    const page = await desktop.newPage();
    const button = (name) => page.getByRole('button', { name, exact: true });
    const date = () => new URL(page.url()).searchParams.get('year');
    for (const action of ['Map', 'Map this year →']) {
      await page.goto(start);
      await page.getByRole('slider').press('End');
      await expect(page.getByRole('slider')).toHaveAttribute(
        'aria-valuetext',
        '500 CE',
      );
      await button(action).click();
      await expect(page.locator('.meanwhile-view h1')).toHaveText(
        'Meanwhile, around 500 CE…',
      );
      expect(date()).toBe('500 CE');
      await page.goBack();
      await expect(page.getByRole('slider')).toHaveAttribute(
        'aria-valuetext',
        '200 CE',
      );
      await page.goForward();
      await expect(page.locator('.meanwhile-view h1')).toHaveText(
        'Meanwhile, around 500 CE…',
      );
    }
    await page.goto(start);
    await page.getByLabel('Go to year').fill('1200 BCE');
    await button('Go').click();
    await expect(page.getByRole('slider')).toHaveAttribute(
      'aria-valuetext',
      '1200 BCE',
    );
    expect(date()).toBe('1200 BCE');
    await page.goto(start);
    await page.getByRole('slider').press('ArrowRight');
    await button('Read this case →').click();
    await expect(page.locator('.dossier h1')).toHaveText('Eastern Han');
    expect(date()).toBe('201 CE');
    await button('Stories').click();
    await expect(page.locator('.story-gallery h1')).toBeVisible();
    await expect(page.locator('.dossier')).toHaveCount(0);

    await page.goto(
      `${origin}/?view=world&journey=world-200&step=0&subject=eastern-han&pack=C4&scale=local&year=200`,
    );
    await expect(page.locator('.journey-context h2')).toHaveText(
      'A building for another life',
    );
    await button('Journeys').click();
    await page.locator('.short-activity-choices summary').first().click();
    await page
      .locator('.short-activity-choices article')
      .filter({ hasText: 'Uruk and the work of recordkeeping' })
      .getByRole('button', { name: 'Open short activity' })
      .click();
    await expect(page.locator('.dossier h1')).toHaveText(
      'Uruk and the work of recordkeeping',
    );
    await expect(page.locator('.journey-context')).toHaveCount(0);
    await expect(page.getByText('A short starting activity')).toBeVisible();
    expect(new URL(page.url()).searchParams.has('journey')).toBe(false);
    await page.goBack();
    await expect(page.locator('.journeys-page h1')).toBeVisible();
    await page.goBack();
    await expect(page.locator('.journey-context h2')).toHaveText(
      'A building for another life',
    );
    await expect(page.locator('.dossier h1')).toHaveText('Eastern Han');

    await page.goto(
      `${origin}/?view=world&journey=world-200&step=0&subject=eastern-han&pack=C4&scale=local&year=200&jtrack=family`,
    );
    const family = page.locator('.journey-family-task');
    await expect(family).toHaveJSProperty('open', true);
    await expect(
      family.getByRole('heading', { name: 'One model, a wider inquiry' }),
    ).toBeVisible();
    await expect(family.getByRole('img')).toBeVisible();
    await page.goto(
      `${origin}/?view=world&journey=world-200&step=7&subject=colima&pack=C4&scale=local&year=200`,
    );
    const exercise = page.locator('.evidence-exercise');
    await exercise.locator('.answer-options button').first().click();
    await expect(button('Check my choice')).toBeDisabled();
    const reasoning =
      'I can see roofs on both models. Exchange needs its own evidence.';
    await exercise.getByLabel('Your reasoning').fill(reasoning);
    await button('Check my choice').click();
    await expect(exercise.locator('.feedback')).toBeVisible();
    await button('Save my reasoning').click();
    await expect(
      page.getByLabel('Your thinking, if you want to record it'),
    ).toHaveValue(reasoning);
    await button('Cancel').click();

    await page.goto(`${origin}/?page=journeys&jtheme=THEME01`);
    const reading = page.getByRole('region', { name: 'Three-stop theme reading' });
    await reading.getByRole('link', { name: /Qin/ }).click();
    const passage = page.getByRole('heading', {
      name: 'A local office had to make records usable',
    });
    await expect(passage).toBeFocused();
    await expect(page.getByText(/Find one job a local office had to do/)).toBeVisible();
    await button('← Back to Journeys').click();
    await expect(
      page.locator('.journey-filters select:has(option[value="THEME01"])'),
    ).toHaveValue('THEME01');

    await page.goto(start);
    await button('Full history').click();
    const chart = page.locator('.living-chart');
    await expect(chart.locator('.living-region')).toHaveCount(7);
    const before = await chart.locator('.living-frame-band').count();
    await chart
      .getByRole('button', { name: /^Browse \d+ cases in East Asia$/ })
      .click();
    await expect(
      chart.getByRole('button', { name: 'Show fewer cases in East Asia' }),
    ).toHaveAttribute('aria-expanded', 'true');
    await chart.getByRole('button', { name: /^Browse all/ }).click();
    await expect(chart.locator('.living-region')).toHaveCount(7);
    expect(await chart.locator('.living-frame-band').count()).toBe(before);
    const indexResponse = await page.request.get(`${origin}/atlas/index.json`);
    const payload = await indexResponse.json();
    await expect(chart.locator('.living-track')).toHaveCount(payload.subjects.length);
    await button('Pin to compare: The Roman world around 200').click();
    await expect(button('Pin to compare: Eastern Han')).toHaveAccessibleDescription(
      'Guided comparison',
    );
    await button('Pin to compare: Eastern Han').click();
    await button('Compare 2 →').click();
    await expect(page.locator('.comparison-dimension')).toHaveCount(4);
    await button('← Return to exploration').click();
    await expect(chart.locator('.living-region')).toHaveCount(7);
    await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '200 CE');
    process.stdout.write(
      'Date switches, theme and activity returns, grouped full history and pin comparison passed.\n',
    );
  } finally {
    await desktop.close();
  }
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  try {
    const page = await phone.newPage();
    await page.goto(origin);
    await expect(page.getByRole('button', { name: 'Read Eastern Han' })).toBeInViewport(
      { ratio: 1 },
    );
    await expect(
      page.getByRole('button', { name: /^Start the 8-minute lesson/ }),
    ).toBeInViewport({ ratio: 1 });
    const editYear = page.getByRole('button', { name: 'Edit year, 200 CE' });
    await expect(editYear).toBeInViewport({ ratio: 1 });
    await editYear.tap();
    await expect(page.getByLabel('Go to year')).toBeFocused();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(
      page.getByRole('link', { name: 'Find East Asia on the timeline ↓' }),
    ).toHaveAttribute('href', '#timeline-east-asia');
    if (report) {
      await fs.mkdir(report, { recursive: true });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${report}/phone-entry.png` });
    }
    const chart = page.locator('.living-chart');
    expect(
      await chart
        .locator('.living-legend')
        .evaluate(
          (legend) =>
            !!(
              legend.compareDocumentPosition(document.querySelector('.living-region')) &
              4
            ),
        ),
    ).toBe(true);
    await expect(
      chart.locator('[data-region="Europe"] .timeline-frame-name'),
    ).toContainText(/Roman imperial rule/);
    await page.getByRole('button', { name: 'Map', exact: true }).tap();
    const jump = page.getByRole('link', { name: 'Jump to map ↓' });
    await expect(jump).toBeInViewport({ ratio: 1 });
    await jump.tap();
    await expect(page.locator('.map-panel')).toBeInViewport();
    expect(
      await page
        .locator('.map-panel')
        .evaluate(
          (map) =>
            !!(
              map.compareDocumentPosition(
                document.querySelector('.snapshot-orientation'),
              ) & 4
            ),
        ),
    ).toBe(true);
    await page.goto(
      `${origin}/?subject=roman-world&compare=eastern-han&pack=C4&scale=local&year=200`,
    );
    const paired = page.locator('.comparison-dimension').first();
    await expect(paired.locator('article')).toHaveCount(2);
    await expect(paired).toContainText('Earlier Han court arguments');
    await expect(paired).toContainText('An emperor relied on military support');
    await expect(page.locator('.compare-background')).toHaveJSProperty('open', false);
    expect((await paired.boundingBox()).y).toBeLessThan(920);
    await page.locator('.compare-background > summary').tap();
    await expect(page.locator('.compare-background img').first()).toBeVisible();
    await page.setViewportSize({ width: 320, height: 700 });
    for (const url of [
      start,
      `${origin}/?view=world&pack=C4&scale=era&year=200`,
      `${origin}/?subject=roman-world&compare=eastern-han&pack=C4&scale=local&year=200`,
    ]) {
      await page.goto(url);
      await expect(page.locator('main h1')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
    }
    process.stdout.write(
      'Phone entry, jump to map, paired evidence and 320px reflow passed.\n',
    );
  } finally {
    await phone.close();
  }
} finally {
  await browser.close();
}
