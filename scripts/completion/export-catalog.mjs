/* global document */
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import process from 'node:process';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { URL } from 'node:url';
import { Buffer } from 'node:buffer';
import { lesson200 } from '../../src/atlas/lesson-200.ts';
const origin = process.env.ATLAS_URL;
const build = process.env.ATLAS_BUILD_ROOT;
if (!origin || !build)
  throw Error('Set ATLAS_URL and ATLAS_BUILD_ROOT to the frozen candidate.');
const { values } = parseArgs({
  options: {
    from: { type: 'string' },
    out: { type: 'string' },
    ids: { type: 'string' },
  },
});
if (!values.out || !values.from)
  throw Error(
    'Supply --out for a new staged export directory and --from for the reviewed baseline.',
  );
const folder = path.resolve(values.out);
const baseline = path.resolve(values.from);
for (const protectedDirectory of [path.resolve('public'), path.resolve(build)]) {
  const relative = path.relative(protectedDirectory, folder);
  if (
    !relative ||
    (!path.isAbsolute(relative) && !relative.startsWith('..' + path.sep))
  )
    throw Error(
      'Staged PDF exports must be outside the source and built site directories.',
    );
}
const corpusBytes = await fs.readFile(`${build}/atlas/corpus.json`);
const corpus = JSON.parse(corpusBytes);
const revision = createHash('sha256').update(corpusBytes).digest('hex');
const html = await fs.readFile(path.join(build, 'index.html'));
const entryPath = html.toString().match(/<script\b[^>]*\bsrc="([^"]+\.js)"/)?.[1];
if (!entryPath) throw Error('The built HTML has no JavaScript entry.');
for (const [file, expected] of [
  ['index.html', html],
  ['atlas/corpus.json', corpusBytes],
  [entryPath, await fs.readFile(path.join(build, entryPath))],
]) {
  const response = await globalThis.fetch(new URL(file, origin));
  if (!response.ok || !Buffer.from(await response.arrayBuffer()).equals(expected))
    throw Error('The print server differs from the staged build at ' + file);
}
const jobs = [
  {
    id: 'lesson-200',
    title: lesson200.title,
    chapter: 'C4',
    kind: 'Short activity',
    query: 'lesson-200',
    limit: 2_000_000,
  },
  ...[...new Set(corpus.orientations?.map((r) => r.chapter) ?? [])].map((chapter) => ({
    id: `regional-${chapter}`,
    title: `Regional settings: ${corpus.packs.find((p) => p.id === chapter).title}`,
    chapter,
    kind: 'Regional reading companion',
    query: `regional&pack=${chapter}`,
    limit: 5_000_000,
  })),
  ...corpus.subjects.map((s) => ({
    id: `reader-${s.id}`,
    title: s.name,
    chapter: s.packs.join(', '),
    kind: 'Investigation reader',
    query: `reader&subject=${s.id}`,
    limit: 5_000_000,
  })),
  ...corpus.packs.map((p) => ({
    id: `chapter-${p.id}`,
    title: p.title,
    chapter: p.id,
    kind: 'Chapter bundle',
    query: `chapter&pack=${p.id}`,
    limit: 10_000_000,
  })),
  ...corpus.journeys.map((j) => ({
    id: `family-${j.id}`,
    title: j.title,
    chapter: corpus.packs
      .filter(
        (p) => p.journey === j.id || p.investigations?.some((i) => i.journey === j.id),
      )
      .map((p) => p.id)
      .join(', '),
    kind: 'Family investigation sheet',
    query: `family&journey=${j.id}`,
    limit: 2_000_000,
  })),
  ...[
    ['world-overview', 'overview', 'World overview poster', 'A3 landscape'],
    [
      'world-overview-notes',
      'overview-notes',
      'World overview source companion',
      'US Letter portrait',
    ],
    ['chapter-spreads', 'chapter', 'Complete chapter collection', 'US Letter portrait'],
    [
      'family-explorations',
      'family',
      'Complete family sheet collection',
      'US Letter portrait',
    ],
  ].map(([id, query, title, paper]) => ({
    id,
    query,
    title,
    paper,
    chapter: 'All chapters',
    kind: 'Complete collection',
    limit: null,
  })),
];
const selectedIds = values.ids ? new Set(values.ids.split(',')) : null;
const selectedJobs = selectedIds ? jobs.filter((job) => selectedIds.has(job.id)) : jobs;
if (selectedIds && selectedJobs.length !== selectedIds.size) {
  throw Error('Unknown print export ID.');
}
const baselineRows = new Map(
  JSON.parse(await fs.readFile(path.join(baseline, 'catalog.json'), 'utf8')).files.map(
    (row) => [row.id, row],
  ),
);
const reusedIds = [
  ...(selectedIds
    ? jobs.filter((job) => !selectedIds.has(job.id)).map((job) => job.id)
    : []),
  ...corpus.packs.map((pack) => `short-${pack.id}`),
];
const missing = reusedIds.filter((id) => !baselineRows.has(id));
if (missing.length) throw Error(`Baseline is missing ${missing.join(', ')}.`);
await fs.mkdir(path.dirname(folder), { recursive: true });
await fs.mkdir(folder);
const files = [];
for (const id of reusedIds) {
  const row = baselineRows.get(id);
  const name = `${id}.pdf`;
  const bytes = await fs.readFile(path.join(baseline, name));
  if (
    createHash('sha256').update(bytes).digest('hex') !== row.sha256 ||
    bytes.length !== row.bytes
  )
    throw Error(`Baseline PDF differs from its inventory for ${name}.`);
  await fs.writeFile(path.join(folder, name), bytes);
  files.push(row);
}
const browser = await chromium.launch();
let context;
try {
  context = await browser.newContext();
  const page = await context.newPage();
  for (const job of selectedJobs) {
    await page.goto(`${origin}/?print=${job.query}`);
    await page
      .locator(
        /^(reader|regional)/.test(job.query) ? '.reader-print h1' : '.print-page',
      )
      .first()
      .waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    await page.emulateMedia({ media: 'print' });
    const paper = job.paper ?? 'US Letter portrait';
    await page.addStyleTag({
      content: `@page{size:${paper.startsWith('A3') ? 'A3 landscape' : 'Letter portrait'};${/^(reader|regional)/.test(job.query) ? '' : 'margin:0'}}`,
    });
    const filename = `${folder}/${job.id}.pdf`;
    await page.evaluate((title) => {
      document.title = title;
    }, job.title);
    await page.pdf({
      path: filename,
      printBackground: true,
      preferCSSPageSize: true,
      tagged: true,
      outline: true,
    });
    const validation = JSON.parse(
      execFileSync(
        'python3',
        [
          '-c',
          'from pypdf import PdfReader;import json,sys;r=PdfReader(sys.argv[1]);print(json.dumps({"pages":len(r.pages),"textLengths":[len(p.extract_text() or "") for p in r.pages],"sizes":[[round(float(p.mediabox.width)),round(float(p.mediabox.height))] for p in r.pages],"tagged":bool(r.trailer["/Root"].get("/StructTreeRoot"))}))',
          filename,
        ],
        { encoding: 'utf8' },
      ),
    );
    if (!validation.pages || validation.textLengths.some((n) => n < 20))
      throw Error(`Blank or unreadable page in ${job.id}`);
    const expectedSize = paper.startsWith('A3') ? [1191, 842] : [612, 792];
    if (
      !validation.tagged ||
      validation.sizes.some(
        ([width, height]) => width !== expectedSize[0] || height !== expectedSize[1],
      ) ||
      (job.id === 'lesson-200' && validation.pages !== 2)
    )
      throw Error(`Unexpected paper geometry, tagging or page count in ${job.id}.`);
    const bytes = await fs.readFile(filename);
    if (job.kind === 'Investigation reader') {
      const subject = corpus.subjects.find((item) => 'reader-' + item.id === job.id);
      const claimBoxes = page.locator('.reader-claims .reader-block');
      if ((await claimBoxes.count()) !== subject.claims.length)
        throw Error('Missing print claims in ' + job.id);
      for (const [index, claim] of subject.claims.entries()) {
        const rendered = await claimBoxes.nth(index).innerText();
        const expected = [
          claim.text,
          claim.uncertainty,
          ...claim.citations.map((ref) => ref.locator),
        ].filter(Boolean);
        if (expected.some((part) => !rendered.includes(part)))
          throw Error('Missing claim or locator in ' + claim.id);
      }
    }
    const row = {
      id: job.id,
      title: job.title,
      chapter: job.chapter,
      kind: job.kind,
      path: `/atlas/exports/${job.id}.pdf`,
      pages: validation.pages,
      bytes: bytes.length,
      paper,
      revision: `${new Date().toISOString().slice(0, 10)} · ${revision.slice(0, 12)}`,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      tagged: validation.tagged,
      budget: job.limit,
      withinBudget: job.limit === null || bytes.length <= job.limit,
      renderReview: 'pending',
      physicalPrint: 'pending',
    };
    files.push(row);
    process.stdout.write(
      `${job.id}: ${row.pages} pages, ${row.bytes} bytes${row.withinBudget ? '' : ' OVER BUDGET'}\n`,
    );
  }
  files.sort((left, right) => left.id.localeCompare(right.id, 'en'));
  const manifest =
    JSON.stringify(
      { status: 'local_review_candidate', corpusSHA256: revision, files },
      null,
      2,
    ) + '\n';
  if (files.some((f) => !f.withinBudget))
    throw Error(
      'One or more downloads exceed their unchanged budget. See catalog.json.',
    );
  await fs.writeFile(path.join(folder, 'catalog.json'), manifest);
} finally {
  try {
    await context?.close();
  } finally {
    await browser.close();
  }
}
