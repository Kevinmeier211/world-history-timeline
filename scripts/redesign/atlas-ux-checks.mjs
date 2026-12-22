/* global document, window, Storage, sessionStorage, localStorage, DOMException */
import { chromium } from 'playwright';
import { expect } from '@playwright/test';
import process from 'node:process';
import { URL } from 'node:url';

const origin = process.env.ATLAS_URL;
if (!origin || !['127.0.0.1', 'localhost'].includes(new URL(origin).hostname))
  throw Error('Use the isolated test preview.');
const browser = await chromium.launch();
try {
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [375, 812],
    [390, 844],
    [412, 915],
    [768, 1024],
    [1280, 800],
    [1440, 900],
  ]) {
    const mobile = width < 800;
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'reduce',
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(7000);
      const button = (name) => page.getByRole('button', { name, exact: true });
      const activate = (locator) => (mobile ? locator.tap() : locator.click());
      const fit = async () => {
        await page.evaluate(() => document.fonts.ready);
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth,
          ),
        ).toBe(true);
        expect(
          await page.locator('.app-header :is(button,a):visible').evaluateAll((nodes) =>
            nodes.every((node) => {
              const r = node.getBoundingClientRect();
              return (
                r.left >= 0 && r.right <= window.innerWidth + 0.1 && r.height >= 44
              );
            }),
          ),
        ).toBe(true);
      };
      await page.goto(origin);
      await expect(page.locator('.model-opening button.active')).toBeInViewport({
        ratio: 1,
      });
      await fit();
      if (mobile) {
        await activate(page.locator('.menu-trigger'));
        await fit();
        await expect(page.locator('#atlas-primary button:visible')).toHaveCount(6);
        await page.keyboard.press('Escape');
        await expect(page.locator('.menu-trigger')).toBeFocused();
        await expect(page.locator('#atlas-primary')).toBeHidden();
      }
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
      await fit();
      await page.evaluate(() =>
        document.documentElement.style.removeProperty('font-size'),
      );
      process.stdout.write('Header and initial reading at ' + width + 'px passed.\n');
      if (![320, 390, 1440].includes(width)) continue;

      await page.goto(origin + '/?page=christmas');
      for (const [index, id] of ['room-1', 'room-1', 'strata'].entries()) {
        await activate(page.locator('.xmas-hero-actions button').nth(index));
        const title = page.locator('#' + id + ' h2').first();
        await expect(title).toBeFocused();
        await expect(title).toBeInViewport({ ratio: 1 });
        if (index === 1) {
          await expect(page).toHaveURL(/ctrack=family/);
          await expect(page.locator('.xmas-room')).toHaveCount(4);
        }
        await page.goBack();
        await expect(
          page.locator('.xmas-hero-actions button').nth(index),
        ).toBeFocused();
        await page.goForward();
        await expect(title).toBeFocused();
        await page.goBack();
        await expect(
          page.locator('.xmas-hero-actions button').nth(index),
        ).toBeFocused();
      }
      await page.goto(origin + '/?page=christmas&ctrack=family&section=room-1');
      await expect(page.locator('#room-1-title')).toBeFocused();
      await activate(page.locator('#room-1 .xmas-room-header button').first());
      await expect(page.locator('.xmas-room h2').nth(1)).toBeFocused();

      await page.goto(origin + '/?view=world&year=1200&pack=C6&scale=era');
      await expect(page.locator('.named-places button')).toHaveCount(8);
      await activate(
        page.locator('.named-places button').filter({ hasText: 'Abbasid Iraq' }),
      );
      const open = page.locator('.meanwhile-preview .preview-read');
      await activate(open);
      await expect(page.locator('.dossier h1')).toContainText('Abbasid Iraq');
      if (width === 390) await page.setViewportSize({ width, height: 740 });
      await page.goBack();
      await expect(open).toBeFocused();
      await expect(open).toBeInViewport({ ratio: 1 });
      await activate(button('Stories'));
      await expect(page.locator('.story-feature')).toContainText('Abbasid Iraq');
      await activate(page.locator('.story-gallery-intro button').last());
      const kongo = page.locator('.story-feature .story-read-button');
      await expect(kongo).toContainText('1491 CE');
      await activate(kongo);
      await expect(page.locator('.dossier h1')).toContainText('Kongo');
      await page.goBack();
      await expect(kongo).toBeFocused();
      await expect(kongo).toBeInViewport({ ratio: 1 });

      await page.goto(origin + '/?page=lesson-200');
      await page.evaluate(() => {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (this === sessionStorage || key === 'chronos.household.v1')
            throw new DOMException('Blocked by fixture', 'QuotaExceededError');
          return write.call(this, key, value);
        };
        window.restoreWrite = () => (Storage.prototype.setItem = write);
      });
      const answer = page.locator('#lesson-answer');
      const sample = 'Un árbol.\nCan the roof tell us anything?';
      await answer.fill(sample);
      await expect(page.locator('.draft-status')).toContainText('Copy your answer');
      await activate(button('Select text'));
      expect(
        await answer.evaluate((field) => field.selectionEnd - field.selectionStart),
      ).toBe(sample.length);
      await activate(button('View Notebook'));
      await activate(button('Return to your draft'));
      await expect(answer).toHaveValue(sample);
      await activate(button('Save to Notebook'));
      await activate(button('Save on this device'));
      await expect(page.locator('.save-dialog [role="alert"]')).toBeVisible();
      await expect(page.locator('.save-dialog textarea[name=answer]')).toHaveValue(
        sample,
      );
      await page.evaluate(() => window.restoreWrite());
      await activate(button('Save on this device'));
      await expect(page.locator('.draft-status')).toHaveText('Saved on this device');
      expect(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem('chronos.household.v1')).notes.length,
        ),
      ).toBe(1);
      await expect(answer).toHaveValue('');

      await page.goto(origin + '/?chart=1');
      const search = page.locator('#poster-search');
      await search.fill('Eastern Han');
      await expect(page.locator('.search-hit')).toHaveCount(2);
      await search.press('Enter');
      const record = page.locator('.chart-focus');
      await expect(record).toContainText('Note · event');
      await expect(record).toContainText('Not yet cross-checked');
      await activate(record.locator('.record-controls button').first());
      await expect(search).toHaveValue('Eastern Han');
      await search.press('ArrowDown');
      await search.press('Enter');
      await expect(record).toContainText('Polity · empire');
      await expect(record.locator('.focus-date')).toHaveText('25 CE – 220 CE');
      await activate(record.locator('.record-controls button').last());
      await expect(page.locator('.table-body .table-row')).toHaveCount(2);
      await expect(page.locator('.table-body .table-row').last()).toContainText('Note');
      await expect
        .poll(() =>
          page
            .locator('.table-scroll')
            .evaluate((el) => el.scrollWidth <= el.clientWidth),
        )
        .toBe(true);
      process.stdout.write(
        'Exhibition, map, draft recovery and chart at ' + width + 'px passed.\n',
      );
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
