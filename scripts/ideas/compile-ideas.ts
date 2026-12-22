#!/usr/bin/env node
/**
 * Compile and validate the canonical Chronos "History of Ideas" exhibition
 * packet into public/atlas/ideas/exhibition.json.
 *
 * Enforces Chronos evidence, link-epistemology, and atlas cross-link rules
 * without altering the 78-dossier corpus.json hash or the 140-PDF print archive.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SRC_DIR = path.join(ROOT, 'scripts', 'redesign', 'content-ideas');
const OUT_DIR = path.join(ROOT, 'public', 'atlas', 'ideas');
const OUT_FILE = path.join(OUT_DIR, 'exhibition.json');
const INDEX_FILE = path.join(ROOT, 'public', 'atlas', 'index.json');

const VALID_PATHWAYS = new Set(['democracy', 'evidence', 'mind']);
const VALID_GRADES = new Set(['documented', 'debated', 'tradition', 'not-supported']);
const VALID_LINK_KINDS = new Set(['documented', 'debated', 'parallel']);
const VALID_STATUS = new Set(['verified', 'research-queued']);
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
  const [
    meta,
    sources,
    plates,
    stopsDemocracy,
    stopsEvidence,
    stopsMind,
    ledger,
    atlasIndex,
  ] = await Promise.all([
    readJson(path.join(SRC_DIR, 'exhibition.json')),
    readJson(path.join(SRC_DIR, 'sources.json')),
    readJson(path.join(SRC_DIR, 'plates.json')),
    readJson(path.join(SRC_DIR, 'stops-democracy.json')),
    readJson(path.join(SRC_DIR, 'stops-evidence.json')),
    readJson(path.join(SRC_DIR, 'stops-mind.json')),
    readJson(path.join(SRC_DIR, 'ledger.json')),
    readJson(INDEX_FILE),
  ]);
  const stops = [...stopsDemocracy, ...stopsEvidence, ...stopsMind];

  const subjectIds = new Set<string>(
    (atlasIndex.subjects ?? []).map((s: { id: string }) => s.id),
  );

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
    required: boolean,
  ) {
    assert.ok(Array.isArray(citations), `${label}: citations must be an array`);
    if (required) {
      assert.ok(citations.length > 0, `${label}: verified entry requires citations`);
    }
    for (const c of citations) {
      assert.ok(sourceIds.has(c.source), `${label}: unknown source "${c.source}"`);
      assert.ok(c.locator?.trim(), `${label}: empty locator for "${c.source}"`);
    }
  }

  // 2. Validate pathways
  const pathwayIds = new Set<string>();
  for (const p of meta.pathways) {
    assert.ok(VALID_PATHWAYS.has(p.id), `Invalid pathway ID: ${p.id}`);
    assert.ok(!pathwayIds.has(p.id), `Duplicate pathway ID: ${p.id}`);
    assert.ok(
      p.title?.trim() && p.question?.trim(),
      `Pathway ${p.id} missing title/question`,
    );
    pathwayIds.add(p.id);
  }

  // 3. Validate plates (if any are present)
  const plateIds = new Set<string>();
  for (const plate of plates) {
    assert.ok(
      plate.id && !plateIds.has(plate.id),
      `Duplicate or missing plate ID: ${plate.id}`,
    );
    assert.ok(
      sourceIds.has(plate.source),
      `Plate ${plate.id} unknown source ${plate.source}`,
    );
    assert.ok(plate.alt?.trim().length >= 20, `Plate ${plate.id} alt text too short`);
    assert.ok(
      plate.caption?.trim().length >= 20,
      `Plate ${plate.id} caption too short`,
    );
    assert.ok(plate.sourceSha256?.length === 64, `Plate ${plate.id} missing SHA-256`);
    assertHttpUrl(plate.recordUrl, `Plate ${plate.id} recordUrl`);
    assertHttpUrl(plate.licenseUrl, `Plate ${plate.id} licenseUrl`);
    await fs.access(path.join(ROOT, 'public', plate.image.replace(/^\//, '')));
    await fs.access(path.join(ROOT, 'public', plate.thumbnail.replace(/^\//, '')));
    plateIds.add(plate.id);
  }

  // 4. Validate stops
  const stopIds = new Set<string>(stops.map((s: { id: string }) => s.id));
  assert.equal(stopIds.size, stops.length, 'Duplicate stop ID detected');

  for (const stop of stops) {
    assert.ok(VALID_PATHWAYS.has(stop.pathwayId), `Stop ${stop.id}: invalid pathway`);
    assert.ok(VALID_GRADES.has(stop.grade), `Stop ${stop.id}: invalid grade`);
    assert.ok(VALID_STATUS.has(stop.status), `Stop ${stop.id}: invalid status`);
    assert.ok(
      VALID_REGIONS.has(stop.region),
      `Stop ${stop.id}: invalid region ${stop.region}`,
    );
    assert.ok(
      typeof stop.year === 'number' && stop.year >= -3300 && stop.year <= 2000,
      `Stop ${stop.id}: year ${stop.year} outside Chronos bounds (-3300..2000)`,
    );
    const strict = stop.status === 'verified';
    if (stop.leadPlateId) {
      assert.ok(plateIds.has(stop.leadPlateId), `Stop ${stop.id}: unknown leadPlateId`);
    }
    for (const para of stop.coreParagraphs ?? []) {
      assertCitations(para.citations, `Stop ${stop.id} paragraph`, strict);
    }
    if (stop.passage) {
      assertCitations(stop.passage.citations, `Stop ${stop.id} passage`, strict);
    }
    if (stop.objection) {
      assertCitations(stop.objection.citations, `Stop ${stop.id} objection`, strict);
    }
    if (stop.namedParticipant) {
      assertCitations(
        stop.namedParticipant.citations,
        `Stop ${stop.id} namedParticipant`,
        strict,
      );
    }
    if (stop.objectRecord?.recordUrl) {
      assertHttpUrl(stop.objectRecord.recordUrl, `Stop ${stop.id} objectRecord`);
    }
    for (const fork of stop.forks ?? []) {
      assert.ok(
        VALID_LINK_KINDS.has(fork.kind),
        `Stop ${stop.id} fork ${fork.id}: invalid kind`,
      );
      assert.ok(
        stopIds.has(fork.targetStopId),
        `Stop ${stop.id} fork ${fork.id}: unknown targetStopId "${fork.targetStopId}"`,
      );
      assertCitations(fork.citations, `Stop ${stop.id} fork ${fork.id}`, strict);
    }
    for (const link of stop.atlasLinks ?? []) {
      assert.ok(
        subjectIds.has(link.subjectId),
        `Stop ${stop.id}: unknown Chronos subject "${link.subjectId}"`,
      );
    }
    assertCitations(
      stop.notebookPrompt.citations,
      `Stop ${stop.id} notebookPrompt`,
      strict,
    );
  }

  // 5. Validate ledger
  const ledgerIds = new Set<string>();
  for (const claim of ledger) {
    assert.ok(claim.id && !ledgerIds.has(claim.id), `Duplicate ledger ID: ${claim.id}`);
    assert.ok(
      VALID_PATHWAYS.has(claim.pathwayId),
      `Ledger ${claim.id}: invalid pathway`,
    );
    assert.ok(VALID_GRADES.has(claim.grade), `Ledger ${claim.id}: invalid grade`);
    assert.ok(
      stopIds.has(claim.stopId),
      `Ledger ${claim.id}: unknown stopId ${claim.stopId}`,
    );
    assertCitations(claim.citations, `Ledger ${claim.id}`, false);
    ledgerIds.add(claim.id);
  }

  // 6. Build chronological braided strata marks from stops
  const strata = [...stops]
    .sort((a, b) => a.year - b.year || a.order - b.order)
    .map((stop) => ({
      id: `strata-${stop.id}`,
      year: stop.year,
      yearLabel: stop.dateLabel,
      pathwayId: stop.pathwayId,
      title: stop.title,
      summary: stop.subtitle,
      grade: stop.grade,
      stopId: stop.id,
      citations: stop.coreParagraphs?.[0]?.citations ?? [],
    }));

  const compiled = {
    schemaVersion: 1,
    id: 'history-of-ideas',
    title: meta.title,
    subtitle: meta.subtitle,
    dateSpan: meta.dateSpan,
    introNote: meta.introNote,
    methodologyNote: meta.methodologyNote,
    pathways: meta.pathways,
    stops,
    media: plates,
    ledger,
    strata,
    sources,
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_FILE, `${JSON.stringify(compiled, null, 2)}\n`, 'utf8');

  const verifiedCount = stops.filter(
    (s: { status: string }) => s.status === 'verified',
  ).length;
  console.log(
    `Compiled History of Ideas: ${meta.pathways.length} pathways, ${stops.length} stops (${verifiedCount} verified, ${stops.length - verifiedCount} queued), ${plates.length} plates, ${ledger.length} ledger claims -> ${path.relative(ROOT, OUT_FILE)}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
