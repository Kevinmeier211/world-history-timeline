import { asset } from './data';
import type { RuntimeCorpus } from './model';
import chapterLearning from './chapter-learning.json';
import { lesson200 } from './lesson-200';

interface PrintItem {
  id: string;
  title: string;
  kind: string;
  chapter: string;
}

export interface PrintFile extends PrintItem {
  path: string;
  pages: number;
  bytes: number;
  paper: string;
  revision: string;
}

function isPrintFile(value: unknown): value is PrintFile {
  if (typeof value !== 'object' || !value) return false;
  const row = value as Partial<PrintFile>;
  return (
    typeof row.id === 'string' &&
    /^[a-z0-9-]+$/i.test(row.id) &&
    row.path === `/atlas/exports/${row.id}.pdf` &&
    typeof row.title === 'string' &&
    typeof row.chapter === 'string' &&
    typeof row.kind === 'string' &&
    typeof row.paper === 'string' &&
    typeof row.revision === 'string' &&
    typeof row.pages === 'number' &&
    Number.isSafeInteger(row.pages) &&
    row.pages > 0 &&
    typeof row.bytes === 'number' &&
    Number.isSafeInteger(row.bytes) &&
    row.bytes > 0
  );
}

let downloads: Promise<PrintFile[]> | undefined;

export function loadPrintFiles() {
  downloads ??= Promise.all([
    fetch(asset('/atlas/exports/catalog.json'), { cache: 'no-cache' }),
    fetch(asset('/atlas/print-revision.json'), { cache: 'no-cache' }),
  ])
    .then(async ([response, revisionResponse]) => {
      if (!response.ok || !revisionResponse.ok)
        throw Error('Download inventory is unavailable.');
      const revision = await revisionResponse.json();
      const { files, corpusSHA256 } = await response.json();
      if (
        typeof corpusSHA256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(corpusSHA256) ||
        revision.corpusSHA256 !== corpusSHA256 ||
        !Array.isArray(files) ||
        !files.length ||
        !files.every(isPrintFile) ||
        new Set(files.map((row) => row.id)).size !== files.length
      )
        throw Error('Download inventory is invalid.');
      return files;
    })
    .catch(() => []);
  return downloads;
}

const collections: readonly (PrintItem & { query: string })[] = [
  {
    id: 'lesson-200',
    title: lesson200.title,
    kind: 'Short activity',
    chapter: 'C4',
    query: 'lesson-200',
  },
  {
    id: 'world-overview',
    title: 'World overview poster',
    kind: 'Complete collection',
    chapter: 'All chapters',
    query: 'overview',
  },
  {
    id: 'world-overview-notes',
    title: 'World overview source companion',
    kind: 'Complete collection',
    chapter: 'All chapters',
    query: 'overview-notes',
  },
  {
    id: 'chapter-spreads',
    title: 'Complete chapter collection',
    kind: 'Complete collection',
    chapter: 'All chapters',
    query: 'chapter',
  },
  {
    id: 'family-explorations',
    title: 'Complete family sheet collection',
    kind: 'Complete collection',
    chapter: 'All chapters',
    query: 'family',
  },
];

export function livePrintHref(id: string) {
  const query = collections.find((entry) => entry.id === id)?.query;
  if (query) return `?print=${query}`;
  if (id.startsWith('reader-'))
    return `?print=reader&subject=${encodeURIComponent(id.slice(7))}`;
  if (id.startsWith('family-'))
    return `?print=family&journey=${encodeURIComponent(id.slice(7))}`;
  if (/^chapter-C[1-8]$/.test(id)) return `?print=chapter&pack=${id.slice(8)}`;
  if (/^regional-C[1-8]$/.test(id)) return `?print=regional&pack=${id.slice(9)}`;
  const chapter = chapterLearning.find((entry) => id === `short-${entry.chapter}`);
  if (chapter) return `?print=reader&subject=${encodeURIComponent(chapter.subject)}`;
}

export function livePrintItems(corpus?: RuntimeCorpus): PrintItem[] {
  if (!corpus) return [...collections];
  return [
    ...collections,
    ...corpus.packs.flatMap((pack) => [
      {
        id: `chapter-${pack.id}`,
        title: pack.title,
        kind: 'Chapter bundle',
        chapter: pack.id,
      },
      {
        id: `regional-${pack.id}`,
        title: `Regional settings: ${pack.title}`,
        kind: 'Regional reading companion',
        chapter: pack.id,
      },
    ]),
    ...corpus.subjects.map((subject) => ({
      id: `reader-${subject.id}`,
      title: subject.name,
      kind: 'Investigation reader',
      chapter: subject.packs.join(', '),
    })),
    ...corpus.journeys.map((journey) => ({
      id: `family-${journey.id}`,
      title: journey.title,
      kind: 'Family investigation sheet',
      chapter: corpus.packs
        .filter(
          (pack) =>
            pack.journey === journey.id ||
            pack.investigations?.some((item) => item.journey === journey.id),
        )
        .map((pack) => pack.id)
        .join(', '),
    })),
  ];
}
