import fs from 'node:fs/promises';
import { URL } from 'node:url';

const images = JSON.parse(
  await fs.readFile(new URL('../../src/atlas/print-media-index.json', import.meta.url)),
);

export function printImagePath(source) {
  return images[source] ?? source;
}

export function printImageLocator(page, source) {
  return page.locator(`img[src$="${printImagePath(source)}"]`);
}
