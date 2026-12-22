import { AxeBuilder } from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { chromium } from 'playwright';

const origin = process.env.ATLAS_URL;
if (!origin) throw Error('ATLAS_URL is required.');
const firstAnswer =
  'The tower has several roofs and the Colima building sits on a platform. The Met suggests the Colima model may be an incense-burner lid, and contact would require separate evidence.';
const revision =
  'The well-head model has an arched top. The museum calls it a well-head model, and I would compare an excavated full-size well to learn how it worked.';
const browser = await chromium.launch();

try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const context = await browser.newContext({
      viewport: { width, height: mobile ? 844 : 900 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    try {
      const page = await context.newPage();
      const activate = (locator) => (mobile ? locator.tap() : locator.click());
      const button = (name) => page.getByRole('button', { name, exact: true });
      await page.goto(origin);
      const start = page.getByRole('button', { name: /^Start the 8-minute lesson/ });
      await expect(start).toBeInViewport({ ratio: 1 });
      await activate(start);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Two building models',
      );
      await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
      const pair = page.locator('.lesson-pair');
      await expect(pair).toContainText('1st–early 3rd century');
      await expect(pair).toContainText('200 BCE–200 CE');
      await expect(pair).toBeInViewport({ ratio: 1 });
      await activate(button('Inspect object: Central Watchtower'));
      const inspection = page.getByRole('dialog', { name: 'Central Watchtower' });
      await expect(inspection).toBeVisible();
      await activate(inspection.getByRole('button', { name: 'Zoom in' }));
      await expect(inspection.getByText('150%')).toBeVisible();
      await activate(inspection.getByRole('button', { name: 'Close inspection' }));
      await expect(inspection).toBeHidden();
      await expect(button('Inspect object: Central Watchtower')).toBeFocused();
      await activate(page.getByText('Read the museum’s interpretations and credits'));
      const colima = page.locator('.lesson-objects details[open]');
      await expect(colima.getByText('25–220 CE', { exact: true })).toBeVisible();
      await expect(
        colima.getByText('1st–early 3rd century', { exact: true }),
      ).toBeVisible();
      await expect(
        colima.getByText('200 BCE–200 CE', { exact: true }).last(),
      ).toBeVisible();
      await expect(colima.getByText(/may have served as the lid/)).toBeVisible();
      await expect(
        colima.getByRole('link', { name: 'Temple Model at The Met ↗' }),
      ).toHaveAttribute(
        'href',
        'https://www.metmuseum.org/art/collection/search/317600',
      );
      await expect(button('Save to Notebook')).toBeDisabled();
      const draft = page.getByLabel('Your two sentences');
      const example = firstAnswer + '\nA second look · café';
      await draft.fill(example);
      if (mobile) {
        const again = button('Inspect again: Han watchtower');
        await activate(again);
        await expect(inspection).toBeVisible();
        await activate(inspection.getByRole('button', { name: 'Close inspection' }));
        await expect(again).toBeFocused();
        await expect(draft).toHaveValue(example);
      }
      await activate(button('View Notebook'));
      await expect(button('Return to your draft')).toBeVisible();
      await expect(button('Export notebook')).toHaveCount(0);
      await page.goBack();
      await expect(draft).toHaveValue(example);
      await page.goForward();
      await page.goBack();
      await page.reload();
      await expect(draft).toHaveValue(example);
      await activate(button('Save to Notebook'));
      await activate(button('Cancel'));
      await expect(draft).toHaveValue(example);
      await draft.fill(firstAnswer);
      await activate(button('Save to Notebook'));
      const saveDialog = page.getByRole('dialog', { name: 'Review your claim' });
      await expect(
        saveDialog.getByLabel('Your thinking, if you want to record it'),
      ).toHaveValue(firstAnswer);
      if (mobile) {
        const axe = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        expect(axe.violations.map((violation) => violation.id)).toEqual([]);
      }
      await activate(button('Save on this device'));
      await expect(page.getByText('Saved on this device')).toBeVisible();
      await activate(button('View saved claim'));
      await expect(page.locator('[data-saved-claim]')).toBeFocused();
      await expect(page.locator('[data-saved-claim]')).toBeInViewport({ ratio: 1 });
      await expect(
        page.getByRole('heading', { name: 'Two building models' }),
      ).toBeVisible();
      await expect(page.getByText(firstAnswer, { exact: true })).toBeHidden();
      await activate(button('Try the method on another object'));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Try the same method on a new object',
      );
      await expect(
        page.getByRole('heading', { name: 'Look at the well-head model' }),
      ).toBeVisible();
      await expect(page.getByText(firstAnswer, { exact: true })).toBeHidden();
      await activate(button('Open Notebook to revise'));
      await activate(button('Revise thinking'));
      await expect(page.getByText(firstAnswer, { exact: true })).toBeHidden();
      await page.getByLabel('Your thinking now').fill(revision);
      await page
        .getByLabel('What evidence helped?', { exact: false })
        .fill('Met accession 27.119.23');
      await activate(button('Save revision'));
      await expect(
        page.getByText('Revision saved; your earlier thinking is preserved.'),
      ).toBeVisible();
      const waitingDownload = page.waitForEvent('download');
      await activate(button('Export notebook'));
      const downloaded = await waitingDownload;
      const bytes = await readFile(await downloaded.path());
      const exported = JSON.parse(bytes.toString('utf8'));
      expect(exported.notes).toHaveLength(1);
      expect(exported.notes[0]).toMatchObject({
        kind: 'comparison',
        answer: firstAnswer,
        context: {
          year: 200,
          object: 'met-49519',
          subject: 'eastern-han',
          compare: 'colima',
          sources: [
            {
              id: 'met-49519',
              locator: 'Accession 1984.397a, b · Description and Artwork Details',
            },
            {
              id: 'met-317600',
              locator: 'Accession 1995.63.5 · Description and Artwork Details',
            },
          ],
        },
        revisions: [{ answer: revision, evidence: 'Met accession 27.119.23' }],
      });

      if (mobile) {
        await page.route('**/atlas/index.json', (route) => route.abort());
        try {
          await page.reload();
          await expect(
            page.getByRole('heading', { name: 'Atlas content could not load' }),
          ).toBeVisible();
          const fallbackDownload = page.waitForEvent('download');
          await activate(button('Export notebook'));
          const recovered = await fallbackDownload;
          expect(await readFile(await recovered.path())).toEqual(bytes);
        } finally {
          await page.unroute('**/atlas/index.json');
        }

        const fresh = await browser.newContext();
        try {
          const other = await fresh.newPage();
          await other.goto(`${origin}/?page=notebook`);
          await other.locator('input[type=file]').setInputFiles({
            name: 'chronos-household-notebook.json',
            mimeType: 'application/json',
            buffer: bytes,
          });
          await other.getByRole('button', { name: 'Add imported entries' }).click();
          await expect(other.getByText(firstAnswer, { exact: true })).toBeHidden();
          await other
            .getByRole('button', { name: 'Reveal my earlier thinking' })
            .click();
          await expect(other.getByText(firstAnswer, { exact: true })).toBeVisible();
          await expect(other.getByText(revision, { exact: true })).toBeVisible();
          await other.getByText('Saved sources and context', { exact: true }).click();
          await expect(other.getByText(/Accession 1995\.63\.5/)).toBeVisible();
        } finally {
          await fresh.close();
        }
      }
      await page.goto(`${origin}/?print=lesson-200`);
      await expect(page.locator('.lesson-print.print-page')).toHaveCount(2);
      await page.emulateMedia({ media: 'print' });
      await page
        .locator('.lesson-print img')
        .evaluateAll((nodes) => Promise.all(nodes.map((node) => node.decode())));
      const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
      expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(2);
      const student = page.locator('.lesson-print.print-page').first();
      await expect(student).toContainText('What possible use');
      await expect(student).not.toContainText('may have served as the lid');
      await expect(page.locator('.lesson-print.print-page').last()).toContainText(
        'may have served as the lid',
      );
      await expect(page.locator('.lesson-print.print-page').last()).toContainText(
        /facilitator/i,
      );
      process.stdout.write(
        `200 CE activity, notebook and print passed at ${width}px.\n`,
      );
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
