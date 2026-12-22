import { useEffect, useRef } from 'react';
import { clientDataset } from '../data/clientDataset';
import { formatYear, toT } from '../lib/years';
import { VERIFICATION } from './dossier';

export interface ChartSelection {
  id: string;
  kind: 'polity' | 'callout';
  query?: string;
}

export function ChartFocus({
  selection,
  onReturn,
  onView,
  onRead,
}: {
  selection: ChartSelection;
  onReturn: () => void;
  onView: (view: 'chart' | 'table') => void;
  onRead: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.showModal) el.showModal();
    else el.setAttribute('open', '');
    el.querySelector('h2')?.focus();
    return () => el.close?.();
  }, []);
  const dataset = clientDataset();
  const note =
    selection.kind === 'callout'
      ? dataset.callouts.find((n) => n.id === selection.id)
      : undefined;
  const polity = dataset.polities.find(
    (s) => s.id === (note ? note.attachTo : selection.id),
  );
  const record = note ?? polity;
  if (!record) return null;
  const start = 'year' in record ? record.year : record.start;
  const end = 'year' in record ? (record.endYear ?? record.year) : record.end;
  const single = start === end;
  // Give the selected interval some context. Only use dates recorded in this dataset.
  const left = Math.min(toT(start), toT(polity?.start ?? start));
  const right = Math.max(toT(end), toT(polity?.end ?? end));
  const fraction = (year: number) =>
    (100 * (toT(year) - left)) / Math.max(1, right - left);
  const dates = (a: number, b: number) =>
    a === b ? formatYear(a) : formatYear(a) + ' – ' + formatYear(b);
  return (
    <dialog
      className="chart-focus"
      ref={ref}
      aria-labelledby="record-title"
      onCancel={(event) => {
        event.preventDefault();
        onReturn();
      }}
    >
      <div className="record-controls">
        <button onClick={onReturn}>
          ← {selection.query ? 'Back to results' : 'Back to table'}
        </button>
        <button onClick={() => onView('chart')}>Overview</button>
        <button onClick={() => onView('table')}>Table</button>
      </div>
      <p className="record-type">
        {note ? 'Note' : 'Polity'} · {record.kind}
      </p>
      <h2 id="record-title" tabIndex={-1}>
        {note?.title ?? polity?.name}
      </h2>
      <p className="focus-date">{dates(start, end)}</p>
      <strong>{VERIFICATION[record.verification]}</strong> · {record.confidence} date
      <figure className="record-time">
        {polity && (
          <>
            <figcaption>
              {polity.name} · Polity
              <br />
              {dates(polity.start, polity.end)}
            </figcaption>
            <div className="record-axis">
              <span
                style={{
                  left: fraction(polity.start) + '%',
                  width: fraction(polity.end) - fraction(polity.start) + '%',
                }}
              />
            </div>
          </>
        )}
        {note && (
          <>
            <div className="record-axis note">
              <span
                className={single ? 'point' : ''}
                style={{
                  left: fraction(start) + '%',
                  width: fraction(end) - fraction(start) + '%',
                }}
              />
            </div>
            <p>Note · {dates(start, end)}</p>
          </>
        )}
      </figure>
      <p>{note?.blurb ?? polity?.summary}</p>
      {record.evidence && <p>{record.evidence}</p>}
      <h3>Listed sources</h3>
      <ul>
        {record.sourceIds.map((id) => {
          const source = dataset.sources.find((s) => s.id === id);
          return (
            <li key={id}>
              {source?.url ? (
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.title} ↗
                </a>
              ) : (
                (source?.title ?? id)
              )}
            </li>
          );
        })}
      </ul>
      {polity && (
        <button onClick={() => onRead(polity.id)}>Read the polity dossier →</button>
      )}
    </dialog>
  );
}
