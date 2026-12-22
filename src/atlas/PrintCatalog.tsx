import { useEffect, useState } from 'react';
import { asset, loadCorpus } from './data';
import {
  livePrintHref,
  livePrintItems,
  loadPrintFiles,
  type PrintFile,
} from './print-catalog-data';
import type { RuntimeCorpus } from './model';

export function PrintCatalog() {
  const [files, setFiles] = useState<PrintFile[] | null>(null);
  const [index, setIndex] = useState<RuntimeCorpus>();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  useEffect(() => {
    let active = true;
    void loadPrintFiles().then(async (loaded) => {
      if (!active) return;
      setFiles(loaded);
      if (!loaded.length) {
        const fallback = await loadCorpus().catch(() => undefined);
        if (active) setIndex(fallback);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  const installed = new Map(files?.map((file) => [file.id, file]));
  // A partial archive must still expose the live student worksheet.
  const items = files?.length
    ? [...files, ...livePrintItems().filter((item) => !installed.has(item.id))]
    : livePrintItems(index);
  const term = query.trim().toLowerCase();
  const visible = items.filter(
    (item) =>
      (kind === 'all' || item.kind === kind) &&
      `${item.title} ${item.chapter} ${item.id === 'lesson-200' ? '200 CE' : ''}`
        .toLowerCase()
        .includes(term),
  );
  return (
    <section className="download-catalog">
      <h1>Readers &amp; worksheets</h1>
      <p>
        Find an individual case, a chapter guide, or an activity. Open a print view to
        print it or save a PDF.
      </p>
      {files !== null && !files.length && (
        <p>Printable views are available in this build.</p>
      )}
      <label>
        Find a printable
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <label htmlFor="download-format">Format</label>
      <select
        id="download-format"
        value={kind}
        onChange={(e) => setKind(e.target.value)}
      >
        <option value="all">All formats</option>
        {[...new Set(items.map((item) => item.kind))].map((itemKind) => (
          <option key={itemKind}>{itemKind}</option>
        ))}
      </select>
      <p role="status">
        {files === null
          ? 'Loading print inventory…'
          : `${visible.length} ${visible.length === 1 ? 'item matches' : 'items match'}.`}
      </p>
      <ul>
        {visible.map((item) => {
          const file = installed.get(item.id);
          const href = livePrintHref(item.id);
          return (
            <li key={item.id}>
              <strong>{item.title}</strong>
              <p>
                {item.chapter} · {item.kind}
                {file && (
                  <>
                    {' '}
                    · {file.pages} pages · {(file.bytes / 1_000_000).toFixed(2)} MB ·{' '}
                    {file.paper} · {file.revision}
                  </>
                )}
              </p>
              <div className="download-actions">
                {file && (
                  <a
                    href={asset(file.path)}
                    download
                    aria-label={`Download PDF: ${item.title}`}
                  >
                    Download PDF
                  </a>
                )}
                {href && (
                  <a href={href} aria-label={`Open print view: ${item.title}`}>
                    Open print view
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
