#!/usr/bin/env node
/**
 * Compile and strictly validate the canonical Chronos "History of Christmas"
 * exhibition packet into public/atlas/christmas/exhibition.json.
 *
 * Enforces Chronos evidence and media rules without altering the 78-dossier
 * corpus.json hash or invalidating the November 19 140-PDF print archive.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SRC_DIR = path.join(ROOT, 'scripts', 'redesign', 'content-christmas');
const OUT_FILE = path.join(ROOT, 'public', 'atlas', 'christmas', 'exhibition.json');
const INDEX_FILE = path.join(ROOT, 'public', 'atlas', 'index.json');

const VALID_GRADES = new Set(['documented', 'debated', 'tradition', 'not-supported']);
const VALID_STRANDS = new Set([
  'calendar',
  'images',
  'feast',
  'gifts',
  'tree',
  'music',
  'law',
]);
const VALID_REGIONS = new Set([
  'Americas',
  'Africa',
  'Europe',
  'West/Central Asia',
  'South Asia',
  'East Asia',
  'Southeast Asia/Oceania',
]);

async function readJson(filePath: string) {
  return JSON.parse(await fs.readFile(filePath, 'utf8'));
}

function assertHttpUrl(url: string, label: string) {
  assert.equal(typeof url, 'string', `${label}: URL must be a string`);
  const parsed = new URL(url);
  assert.ok(
    parsed.protocol === 'https:' || parsed.protocol === 'http:',
    `${label}: URL must use http(s)`,
  );
}

async function main() {
  const [sources, manifest, plates, rooms, interactives, atlasIndex] =
    await Promise.all([
      readJson(path.join(SRC_DIR, 'sources.json')),
      readJson(path.join(SRC_DIR, 'media-manifest.json')),
      readJson(path.join(SRC_DIR, 'plates.json')),
      readJson(path.join(SRC_DIR, 'rooms.json')),
      readJson(path.join(SRC_DIR, 'interactives.json')),
      readJson(INDEX_FILE),
    ]);

  // 1. Validate sources
  const sourceIds = new Set<string>();
  for (const s of sources) {
    assert.ok(s.id && !sourceIds.has(s.id), `Duplicate or missing source ID: ${s.id}`);
    assert.ok(s.title?.trim(), `Source ${s.id} missing title`);
    assert.ok(s.institution?.trim(), `Source ${s.id} missing institution`);
    assert.ok(s.accessed?.trim(), `Source ${s.id} missing accessed date`);
    assert.ok(
      typeof s.scope === 'string' && s.scope.trim(),
      `Source ${s.id} missing scope`,
    );
    assertHttpUrl(s.url, `Source ${s.id}`);
    sourceIds.add(s.id);
  }

  function assertCitations(
    citations: { source: string; locator: string }[],
    label: string,
  ) {
    assert.ok(
      Array.isArray(citations) && citations.length > 0,
      `${label}: missing citations`,
    );
    for (const c of citations) {
      assert.ok(sourceIds.has(c.source), `${label}: unknown source "${c.source}"`);
      assert.ok(c.locator?.trim(), `${label}: empty locator for "${c.source}"`);
    }
  }

  // 2. Merge & validate media plates against manifest + disk
  const manifestById = new Map<string, (typeof manifest.items)[number]>();
  for (const item of manifest.items) {
    manifestById.set(item.id, item);
  }

  const mediaIds = new Set<string>();
  const compiledMedia = [];
  for (const plate of plates) {
    assert.ok(!mediaIds.has(plate.id), `Duplicate plate ID: ${plate.id}`);
    const m = manifestById.get(plate.id);
    assert.ok(m, `Plate ${plate.id} missing from media-manifest.json`);
    assert.ok(
      sourceIds.has(plate.source),
      `Plate ${plate.id} references unknown source ${plate.source}`,
    );
    assert.ok(plate.alt?.trim().length >= 20, `Plate ${plate.id} alt text too short`);
    assert.ok(
      plate.caption?.trim().length >= 20,
      `Plate ${plate.id} caption too short`,
    );
    assert.ok(m.sourceSha256?.length === 64, `Plate ${plate.id} missing SHA-256`);
    assertHttpUrl(m.recordUrl, `Plate ${plate.id} recordUrl`);
    assertHttpUrl(plate.licenseUrl, `Plate ${plate.id} licenseUrl`);

    // Verify both WebP derivatives exist on disk
    await fs.access(path.join(ROOT, 'public', m.image.replace(/^\//, '')));
    await fs.access(path.join(ROOT, 'public', m.thumbnail.replace(/^\//, '')));

    if (plate.annotations) {
      for (const pin of plate.annotations.items) {
        assert.ok(
          pin.x >= 0 && pin.x <= 1 && pin.y >= 0 && pin.y <= 1,
          `Pin ${pin.id} out of bounds`,
        );
        assertCitations(pin.citations, `Plate ${plate.id} pin ${pin.id}`);
      }
    }

    mediaIds.add(plate.id);
    compiledMedia.push({
      ...plate,
      accession: m.accession,
      rights: m.rights,
      recordUrl: m.recordUrl,
      sourceImage: m.sourceImage,
      image: m.image,
      thumbnail: m.thumbnail,
      width: m.width,
      height: m.height,
      sourceSha256: m.sourceSha256,
    });
  }

  // 3. Validate Atlas subject IDs for cross-links
  const atlasSubjects = new Set<string>(
    atlasIndex.subjects.map((s: { id: string }) => s.id),
  );

  // 4. Validate all 10 rooms
  assert.equal(rooms.length, 10, 'Exhibition must define exactly 10 rooms');
  const roomIds = new Set<string>();
  for (const room of rooms) {
    assert.ok(!roomIds.has(room.id), `Duplicate room ID: ${room.id}`);
    roomIds.add(room.id);
    assert.ok(
      mediaIds.has(room.leadMediaId),
      `Room ${room.id} unknown leadMediaId ${room.leadMediaId}`,
    );
    assert.ok(
      VALID_GRADES.has(room.grade),
      `Room ${room.id} invalid grade ${room.grade}`,
    );
    for (const mId of room.secondaryMediaIds) {
      assert.ok(mediaIds.has(mId), `Room ${room.id} unknown secondaryMediaId ${mId}`);
    }
    for (const p of room.coreParagraphs) {
      assertCitations(p.citations, `Room ${room.id} core`);
    }
    for (const s of room.drawerSections) {
      assertCitations(s.citations, `Room ${room.id} drawer "${s.heading}"`);
    }
    for (const link of room.atlasLinks) {
      assert.ok(
        atlasSubjects.has(link.subjectId),
        `Room ${room.id} atlasLink "${link.subjectId}" does not exist in public/atlas/index.json`,
      );
    }
    assertCitations(room.notebookPrompt.citations, `Room ${room.id} notebookPrompt`);
  }

  // 5. Validate strata (1..2000 CE boundary!), ledger (20 claims), world places, customs
  for (const mark of interactives.strata) {
    assert.ok(
      Number.isInteger(mark.year) && mark.year >= 1 && mark.year <= 2000,
      `Strata mark ${mark.id} year ${mark.year} outside 1..2000 CE atlas boundary`,
    );
    assert.ok(
      VALID_STRANDS.has(mark.strand),
      `Strata ${mark.id} invalid strand ${mark.strand}`,
    );
    assert.ok(
      VALID_GRADES.has(mark.grade),
      `Strata ${mark.id} invalid grade ${mark.grade}`,
    );
    assert.ok(
      roomIds.has(mark.roomId),
      `Strata ${mark.id} invalid roomId ${mark.roomId}`,
    );
    assertCitations(mark.citations, `Strata ${mark.id}`);
  }

  assert.equal(
    interactives.ledger.length,
    20,
    'Myth & evidence ledger must contain 20 graded claims',
  );
  const ledgerIds = new Set<string>();
  for (const item of interactives.ledger) {
    assert.ok(!ledgerIds.has(item.id), `Duplicate ledger ID ${item.id}`);
    ledgerIds.add(item.id);
    assert.ok(VALID_GRADES.has(item.grade), `Ledger ${item.id} invalid grade`);
    assert.ok(roomIds.has(item.roomId), `Ledger ${item.id} invalid roomId`);
    assertCitations(item.citations, `Ledger ${item.id}`);
  }

  for (const pre of interactives.openingSort) {
    assert.ok(
      ledgerIds.has(pre.ledgerId),
      `Opening sort ${pre.id} references unknown ledgerId ${pre.ledgerId}`,
    );
  }

  for (const place of interactives.worldPlaces) {
    assert.ok(
      VALID_REGIONS.has(place.region),
      `Place ${place.id} invalid region ${place.region}`,
    );
    assert.ok(roomIds.has(place.roomId), `Place ${place.id} invalid roomId`);
    assertCitations(place.citations, `Place ${place.id}`);
  }

  for (const custom of interactives.personalCustoms) {
    assert.ok(
      Number.isInteger(custom.firstYear) &&
        custom.firstYear >= 1 &&
        custom.firstYear <= 2000,
      `Personal custom ${custom.id} firstYear ${custom.firstYear} outside 1..2000`,
    );
    assert.ok(
      roomIds.has(custom.roomId),
      `Personal custom ${custom.id} invalid roomId`,
    );
    assertCitations(custom.citations, `Personal custom ${custom.id}`);
  }

  for (const lt of interactives.livingTraditions) {
    assertCitations(lt.citations, `Living tradition ${lt.id}`);
  }

  assert.ok(mediaIds.has(interactives.meta.heroMediaId), 'Invalid heroMediaId');
  assert.ok(mediaIds.has(interactives.meta.prologueMediaId), 'Invalid prologueMediaId');

  const compiled = {
    version: interactives.meta.version,
    generatedOn: manifest.generatedOn,
    title: interactives.meta.title,
    subtitle: interactives.meta.subtitle,
    guidingQuestion: interactives.meta.guidingQuestion,
    heroMediaId: interactives.meta.heroMediaId,
    prologueMediaId: interactives.meta.prologueMediaId,
    dateScope: interactives.meta.dateScope,
    tracks: interactives.meta.tracks,
    openingSort: interactives.openingSort,
    strata: interactives.strata,
    rooms,
    pictureStrip: interactives.pictureStrip,
    calendarCommunities: interactives.calendarCommunities,
    seasonWalk: interactives.seasonWalk,
    giftLineages: interactives.giftLineages,
    worldPlaces: interactives.worldPlaces,
    livingTraditions: interactives.livingTraditions,
    ledger: interactives.ledger,
    personalCustoms: interactives.personalCustoms,
    media: compiledMedia,
    sources,
  };

  await fs.mkdir(path.dirname(OUT_FILE), { recursive: true });
  await fs.writeFile(OUT_FILE, `${JSON.stringify(compiled, null, 2)}\n`);
  console.log(
    `christmas:build ok — ${rooms.length} rooms, ${compiledMedia.length} plates, ${interactives.strata.length} strata marks, ${interactives.ledger.length} ledger claims, ${sources.length} sources → public/atlas/christmas/exhibition.json`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
