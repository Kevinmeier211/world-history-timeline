import fs from 'node:fs/promises';
import { URL } from 'node:url';

const updates = JSON.parse(
  await fs.readFile(new URL('./reviewed-media-updates.json', import.meta.url)),
);

export function reviewedMedia(record) {
  return { ...record, ...updates.media[record.id] };
}

export function reviewedImageHash(record) {
  return updates.assetSHA256[record.path] ?? record.sha256;
}
