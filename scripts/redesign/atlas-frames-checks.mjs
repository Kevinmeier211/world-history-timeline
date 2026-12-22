import process from 'node:process';
import { URL, URLSearchParams } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { expect } from '@playwright/test';

const root = process.env.ATLAS_URL;
if (!root) throw Error('Set ATLAS_URL to the isolated local preview.');
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    const page = await context.newPage();
    const visit = async (
      year,
      pack,
      view = 'timeline',
      scale = 'world',
      region = 'all',
    ) => {
      const query = new URLSearchParams({
        page: 'explore',
        view,
        scale,
        pack,
        year,
        region,
      });
      await page.goto(`${root}/?${query}`);
    };

    await visit('400 BCE', 'C3');
    const gap = page.locator('.living-region[data-region="West/Central Asia"]');
    await expect(gap.locator('.coverage-gap')).toHaveText(
      'Not yet covered in this atlas.',
    );
    await expect(gap.locator('.living-bar')).toHaveCount(0);
    // A gap at the selected year can still show dated frames elsewhere on the
    // full-history axis.
    await expect(gap.locator('.timeline-frame-band').first()).toBeVisible();

    await visit('400 BCE', 'C3', 'world');
    const cards = page.locator('.meanwhile-cards');
    await expect(cards.locator(':scope > [data-region]')).toHaveCount(7);
    await expect(
      cards.locator('.coverage-gap[data-region="West/Central Asia"]'),
    ).toContainText('Not yet covered in this atlas.');
    await expect(page.locator('.snapshot-orientation')).toContainText(
      'A missing frame means this atlas has not covered that region at this date.',
    );

    await visit('1400 BCE', 'C2');
    await expect(page.locator('.living-track[data-subject="uluburun"]')).toContainText(
      'estimated window 65 years later',
    );
    await visit('1400 BCE', 'C2', 'world');
    await expect(cards.locator('[data-subject="uluburun"]')).toContainText(
      'estimated window 65 years later',
    );
    for (const year of ['1335 BCE', '1320 BCE']) {
      await visit(year, 'C2', 'world');
      await expect(cards.locator('[data-subject="uluburun"]')).toContainText(
        `${year} is a possible year for one event`,
      );
    }
    await visit('1320 BCE', 'C2', 'timeline', 'era');
    const wreck = page.locator('.living-track[data-subject="uluburun"]');
    const estimate = wreck.locator('.living-event-window.spans-year');
    await expect(estimate).toHaveCSS('border-top-style', 'dashed');
    await expect(wreck).toHaveAccessibleName(/Estimated date for one event/);
    await expect(wreck.locator('.living-bar')).toHaveCount(0);
    await page.goto(`${root}/?print=reader&subject=uluburun`);
    await expect(page.locator('.reader-print header')).toContainText(
      'Estimated date for one event',
    );

    for (const [year, id] of [
      ['1950 CE', 'ghana-independence'],
      ['1994 CE', 'south-africa-rights'],
    ]) {
      await visit(year, 'C8', 'world', 'era', 'Africa');
      const africa = cards.locator(':scope > [data-region="Africa"]');
      await expect(africa.locator('.meanwhile-card')).toHaveAttribute(
        'data-subject',
        id,
      );
      await africa.getByText('More regional cases', { exact: true }).click();
      await africa.getByRole('button', { name: /Kongo/ }).click();
      await expect(africa.locator('.meanwhile-card')).toHaveAttribute(
        'data-subject',
        'kongo-translation',
      );
      await expect(africa.locator('.meanwhile-card')).toContainText('Open-ended case');
      await expect(page.locator('.meanwhile-preview')).toContainText('Kongo');
      await page.reload();
      await expect(africa.locator('.meanwhile-card')).toHaveAttribute(
        'data-subject',
        'kongo-translation',
      );
    }

    for (const [year, chapter, region, label, locator, section] of [
      [
        '1937 CE',
        'C8',
        'East Asia',
        'Civilian refuge at Ginling College in Nanjing',
        'Berlin',
        'Ginling’s workers prepared rooms and disagreed about safety',
      ],
      [
        '1600 CE',
        'C7',
        'Southeast Asia/Oceania',
        'The Manila–Acapulco galleon trade',
        'Acapulco',
        'Moving goods required several kinds of work',
      ],
    ]) {
      await visit(year, chapter, 'stories', 'era', region);
      const directory = page.locator('.story-directory');
      await directory.locator('summary').click();
      const related = directory.getByRole('button', { name: new RegExp(label) });
      await expect(related).toContainText(locator);
      await expect(related).toContainText('Map · ');
      await related.click();
      assert.equal(new URL(page.url()).searchParams.get('section'), section);
      await expect(
        page.getByRole('heading', { name: section, exact: true }),
      ).toBeFocused();
      await expect(page.locator('.route-line')).toHaveCount(0);
    }
    await visit('2400 BCE', 'C1', 'timeline', 'era', 'Southeast Asia/Oceania');
    const kuk = page.locator('.living-track[data-subject="kuk-wetland-cultivation"]');
    await expect(kuk).toContainText('c. 2400–2030 BCE');
    await kuk.click();
    const kukPreview = page.locator('.living-preview');
    await expect(kukPreview).toContainText('Kuk Swamp');
    await kukPreview.getByRole('button', { name: /^Read this (case|story)/ }).click();
    await expect(
      page.getByRole('heading', { name: 'Kuk Swamp: making wet ground workable' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'A sample dates part of the work' }),
    ).toBeVisible();
    await expect(page.locator('.route-line')).toHaveCount(0);

    await visit('1600 CE', 'C7');
    await page.getByRole('button', { name: /Browse all/ }).click();
    const undated = page.locator('.living-track[data-subject="ocmulgee-council"]');
    await expect(undated).toContainText('Undated: chronology under revision');
    await expect(undated).not.toContainText('Outside this window');
    const ozette = page.locator('.living-track[data-subject="ozette-makah"]');
    await expect(ozette.locator('.living-rival-date')).toHaveCount(2);
    await expect(ozette.locator('.living-bar')).toHaveCount(0);
    await expect(ozette).toHaveAccessibleName(/Date precision: disputed/);
    const kongo = page.locator('.living-track[data-subject="kongo-translation"]');
    await expect(kongo.locator('.living-open-end.spans-year')).toBeVisible();
    await expect(kongo).toHaveAccessibleName(/No end date assigned/);

    await visit('200 CE', 'C4');
    const europe = page.locator('.living-region[data-region="Europe"]');
    const romanFrame = europe.getByRole('button', {
      name: /^Wider frame: Roman imperial rule, 27 BCE–284 CE/,
    });
    const romanCase = europe.locator(
      '.living-track[data-subject="roman-world"] .living-bar',
    );
    await expect(romanFrame).toBeVisible();
    await expect(romanCase).toBeVisible();
    await expect(romanCase.locator('.living-date-fade')).toHaveCount(0);
    const approximate = page.locator(
      '.living-track[data-subject="teotihuacan"] .living-bar',
    );
    await expect(approximate).toHaveAttribute('data-precision', 'approximate');
    await expect(approximate.locator('.living-date-fade')).toHaveCount(2);
    const frameBox = await romanFrame.boundingBox();
    const caseBox = await romanCase.boundingBox();
    assert.ok(
      caseBox.x >= frameBox.x &&
        caseBox.x + caseBox.width <= frameBox.x + frameBox.width,
    );
    assert.ok(caseBox.y >= frameBox.y + frameBox.height);
    const fullTicks = await page.locator('.living-axis > div > span').allTextContents();
    assert.deepEqual(fullTicks, [
      '3000 BCE',
      '2000 BCE',
      '1000 BCE',
      '1000 CE',
      '2000 CE',
    ]);

    await romanFrame.click();
    const notes = page.getByRole('dialog', { name: 'A wider historical frame' });
    await expect(notes).toContainText(
      'The Severans came after two centuries of imperial government.',
    );
    await notes.getByText('Evidence and source notes').click();
    await expect(
      notes.getByText(/Julio-Claudians; Severans; Diocletian sections/),
    ).toBeVisible();
    await notes.getByRole('button', { name: 'Close frame notes' }).click();
    await expect(notes).toBeHidden();
    await expect(romanFrame).toBeFocused();

    await visit('200 CE', 'C4', 'timeline', 'era');
    await expect(page.locator('.living-axis > div > span')).toHaveText([
      '100 CE',
      '200 CE',
      '300 CE',
      '400 CE',
      '500 CE',
    ]);

    await visit('1684 BCE', 'C2', 'timeline', 'era');
    const bronzeFrame = europe.getByRole('button', {
      name: /^Wider frame: Aegean centres and British farms, c. 1900–1100 BCE/,
    });
    await expect(bronzeFrame).toBeVisible();
    await expect(bronzeFrame).toHaveCSS(
      'background-image',
      /repeating-linear-gradient/,
    );
    await expect(europe.locator('.living-track')).toHaveCount(0);
    await expect(europe).not.toContainText('Skara Brae');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await expect(bronzeFrame).toHaveCSS('border-top-style', 'dashed');
    await expect(page.locator('.living-year-line').first()).toHaveCSS(
      'transition-duration',
      '0s',
    );
    await page.emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' });

    await page.setViewportSize({ width: 390, height: 844 });
    await visit('200 CE', 'C4');
    await expect(romanFrame).toBeVisible();
    await expect(europe.locator('.timeline-frame-lane:visible')).toHaveCount(1);
    await expect(europe.locator('.timeline-frame-name:visible')).toContainText(
      'Roman imperial rule',
    );
  } finally {
    await context.close();
  }
  process.stdout.write(
    'Atlas coverage, nearby dates, frame bands, notes, focus, ticks and uncertainty passed.\n',
  );
} finally {
  await browser.close();
}
