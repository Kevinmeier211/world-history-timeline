#!/usr/bin/env node
/* global console, document, process, URL, window */
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DIST = path.join(ROOT, 'dist');
const SHOT_DIR =
  process.env.XMAS_SHOT_DIR || path.join(ROOT, 'output', 'christmas-verify');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};

async function startServer() {
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(
        new URL(req.url || '/', 'http://localhost').pathname,
      );
      const target = path.resolve(
        DIST,
        `.${pathname === '/' ? '/index.html' : pathname}`,
      );
      if (!target.startsWith(`${DIST}${path.sep}`)) {
        res.writeHead(403);
        res.end();
        return;
      }
      const bytes = await fs.readFile(target);
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(target)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(bytes);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

async function main() {
  await fs.mkdir(SHOT_DIR, { recursive: true });
  const { server, baseUrl } = await startServer();
  const browser = await chromium.launch({ headless: true });

  try {
    const errors = [];
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    // 1. Desktop light mode
    await page.goto(`${baseUrl}/?page=christmas`, { waitUntil: 'networkidle' });
    await page
      .getByRole('heading', { level: 1, name: /A History of Christmas/i })
      .waitFor();

    // Ensure hero plate loaded cleanly
    const heroLoaded = await page.evaluate(() => {
      const img = document.querySelector('.xmas-hero-artwork img');
      return Boolean(img && img.complete && img.naturalWidth > 0);
    });
    assert.ok(heroLoaded, 'Hero museum plate W.850 failed to load');

    await page.screenshot({ path: path.join(SHOT_DIR, 'christmas-hero-desktop.png') });

    // Run axe-core WCAG AA check in light mode
    const lightAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    if (lightAxe.violations.length > 0) {
      console.error(
        'LIGHT AXE VIOLATIONS:',
        JSON.stringify(
          lightAxe.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.slice(0, 3).map((n) => n.html),
          })),
          null,
          2,
        ),
      );
    }
    assert.equal(
      lightAxe.violations.length,
      0,
      'Light mode axe-core WCAG AA violations',
    );

    // Interactive checks
    await page.getByRole('button', { name: /Decode VIII kal\. Ian\./i }).click();
    await page.getByText(/Dec 25 \(VIII kal\. Ian\.\)/i).waitFor();
    await page.locator('#room-2 .xmas-two-col-stage').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(SHOT_DIR, 'christmas-room2-calendar.png'),
    });

    // Room 9 1848↔1850 Windsor/Godey compare check
    await page.locator('#room-9').scrollIntoViewIfNeeded();
    await page.getByRole('tab', { name: /4 Removed Details/i }).click();
    await page.getByText(/Victoria’s tiara erased/i).waitFor();
    await page.getByRole('tab', { name: /1848 ↔ 1850 Compare/i }).click();
    await page.getByText(/December 1850 · Godey’s Lady’s Book/i).waitFor();

    await page.getByRole('button', { name: /Turn rotor one step/i }).click();
    await page.getByText(/Step 2 · Inner Petal Ring/i).waitFor();
    await page.locator('.xmas-parol-stage').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(SHOT_DIR, 'christmas-room10-parol.png') });

    // Notebook round-trip
    await page
      .getByRole('button', { name: /Save my personal timeline to Notebook/i })
      .click();
    await page.getByRole('button', { name: /Save on this device/i }).click();
    await page.getByRole('button', { name: 'Notebook', exact: true }).click();
    await page.getByText(/How old is my Christmas\?/i).waitFor();

    // 2. Dark mode check
    await page.goto(`${baseUrl}/?page=christmas`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Use dark appearance/i }).click();
    const darkAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    if (darkAxe.violations.length > 0) {
      console.error(
        'DARK AXE VIOLATIONS:',
        JSON.stringify(
          darkAxe.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.slice(0, 3).map((n) => n.html),
          })),
          null,
          2,
        ),
      );
    }
    assert.equal(darkAxe.violations.length, 0, 'Dark mode axe-core WCAG AA violations');
    await page.screenshot({ path: path.join(SHOT_DIR, 'christmas-dark-desktop.png') });

    // 3. Mobile 390px check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/?page=christmas`, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(overflow <= 2, `Horizontal overflow at 390px: ${overflow}px`);
    await page.screenshot({ path: path.join(SHOT_DIR, 'christmas-mobile-390.png') });

    // 4. Print views
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto(`${baseUrl}/?print=christmas`, { waitUntil: 'networkidle' });
    await page
      .getByRole('heading', { level: 1, name: /A History of Christmas/i })
      .waitFor();
    await page.goto(`${baseUrl}/?print=christmas-family`, { waitUntil: 'networkidle' });
    await page
      .getByRole('heading', { level: 1, name: /Four Objects to Look At Together/i })
      .waitFor();

    assert.equal(errors.length, 0, `Console/page errors:\n${errors.join('\n')}`);
    console.log(
      `christmas browser verification OK — desktop light/dark axe 0 violations, 390px overflow=${overflow}px, Notebook round-trip & print verified.`,
    );
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
