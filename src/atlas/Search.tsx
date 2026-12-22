import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ComponentProps, Ref } from 'react';
import type { RuntimeCorpus, SearchEntry, Subject } from './model';
import { parseYearNumber, formatYear } from '../lib/years';
import { lesson200 } from './lesson-200';
import { loadSearchIndex } from './data';
import {
  textMatchesQuery,
  normalizeSearch,
  createSubjectSearch,
  explainSearchMatch,
} from './search-index';
import type { ChristmasSearchEntry } from './christmas/search-index';
import type { IdeasSearchEntry } from './ideas/search-index';
import type { IdeaPathwayId } from './ideas-model';

export function Search({
  corpus,
  close,
  openSubject,
  goYear,
  startJourney,
  openLesson,
  openChristmas,
  openIdeas,
}: {
  corpus: RuntimeCorpus;
  close: () => void;
  openSubject: (s: Subject) => void;
  goYear: (year: number) => void;
  startJourney: (id: string) => void;
  openLesson: () => void;
  openChristmas?: (section?: string) => void;
  openIdeas?: (pathway?: IdeaPathwayId, section?: string) => void;
}) {
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(12);
  const [entries, setEntries] = useState<SearchEntry[]>([]);
  const [christmasIndex, setChristmasIndex] = useState<ChristmasSearchEntry[]>([]);
  const [ideasIndex, setIdeasIndex] = useState<IdeasSearchEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLInputElement>('input')?.focus();
  }, []);
  useEffect(() => {
    let active = true;
    import('./christmas/search-index')
      .then((module) => {
        if (active) setChristmasIndex(module.CHRISTMAS_SEARCH_INDEX);
      })
      .catch(() => {});
    import('./ideas/search-index')
      .then((module) => {
        if (active) setIdeasIndex(module.IDEAS_SEARCH_INDEX);
      })
      .catch(() => {});
    loadSearchIndex()
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch((reason) => {
        if (active) setError(String(reason.message));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const findSubjects = useMemo(
    () => createSubjectSearch(corpus.subjects, entries, corpus.media),
    [corpus.subjects, entries, corpus.media],
  );
  const year = parseYearNumber(q);
  const zeroYear = year === 0;
  const query = zeroYear ? '' : normalizeSearch(q);
  const hits = query ? findSubjects(q) : [];
  const journeys = query
    ? corpus.journeys.filter((j) =>
        textMatchesQuery(`${j.title} ${j.question} ${j.introduction}`, q),
      )
    : [];
  const terms = query
    ? corpus.glossary.filter((term) =>
        textMatchesQuery(`${term.name} ${term.definition}`, q),
      )
    : [];
  const christmasHits =
    query && openChristmas
      ? christmasIndex.filter((item) =>
          textMatchesQuery(`${item.title} ${item.terms}`, q),
        )
      : [];
  const ideasHits =
    query && openIdeas
      ? ideasIndex.filter((item) => textMatchesQuery(`${item.title} ${item.terms}`, q))
      : [];
  const lessonHit =
    query &&
    textMatchesQuery(
      [
        lesson200.title,
        ...lesson200.places,
        'Central Watchtower Colima',
        lesson200.watchtower.observationPrompt,
        lesson200.temple.observationPrompt,
      ].join(' '),
      q,
    );
  const counts = [
    [Math.min(hits.length, limit), 'case'],
    [lessonHit ? 1 : 0, 'lesson'],
    [journeys.length, 'investigation'],
    [terms.length, 'glossary term'],
    [christmasHits.length + ideasHits.length, 'exhibition stop'],
  ] as const;
  const total =
    counts.reduce((sum, [n]) => sum + n, 0) + (year !== null && !zeroYear ? 1 : 0);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="search-heading"
      className="search-dialog"
      onKeyDown={(event) => {
        if (
          !(event.target instanceof HTMLElement) ||
          !['ArrowUp', 'ArrowDown'].includes(event.key) ||
          event.target.matches('input')
        )
          return;
        const choices = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>('input,button,summary'),
        ).filter((item) => item.getClientRects().length);
        const next =
          choices[choices.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1)];
        if (next) {
          event.preventDefault();
          next.focus();
        }
      }}
      onCancel={close}
      onClose={close}
    >
      <div className="search-head">
        <h2 id="search-heading">Find a place, idea or date</h2>
        <button onClick={close}>Close search</button>
      </div>
      <label htmlFor="atlas-search">Subject, concept or year</label>
      <input
        aria-describedby="search-help"
        id="atlas-search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setLimit(12);
        }}
        placeholder="Try Buddhism, water, Han, or 1200 BCE"
        type="search"
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Escape') {
            e.preventDefault();
            close();
            return;
          }
          const first = dialog.current?.querySelector<HTMLElement>(
            '.year-hit, .search-group button, .search-results button, .search-group summary',
          );
          if (first && e.key === 'Enter') {
            e.preventDefault();
            first.click();
          }
          if (first && e.key === 'ArrowDown') {
            e.preventDefault();
            first.focus();
          }
        }}
      />
      <small id="search-help">Use ↓ and ↑ to move, Enter to open, Esc to close.</small>
      {!query && !zeroYear && (
        <p>
          Search the explanations, names and glossary, or enter a date to explore the
          world at that time.
        </p>
      )}
      {loading && (
        <p role="status">Opening full-text search… Names and summaries are ready.</p>
      )}
      {error && <p role="status">{error}</p>}
      {year !== null && !zeroYear && (
        <button className="year-hit" onClick={() => goYear(year)}>
          Go to {formatYear(year)}
        </button>
      )}
      <p role="status" className="search-count">
        {zeroYear ? (
          'There is no year zero. Try 1 BCE or 1 CE.'
        ) : query ? (
          <>
            {year !== null && `Go to ${formatYear(year)} by date. `}
            {!total && !loading && '0 results'}
            {total > 0 && (
              <>
                {total} {total === 1 ? 'result' : 'results'}
                {hits.length > limit ? ' shown' : ''}
                {counts.some(([n]) => n > 0) ? ' · ' : ''}
              </>
            )}
            {counts
              .filter(([n]) => n)
              .map(([n, label]) => n + ' ' + label + (n === 1 ? '' : 's'))
              .join(' · ')}
          </>
        ) : null}
      </p>
      <div className="search-results">
        {hits.slice(0, limit).map((s) => {
          const match = explainSearchMatch(s, entries, q);
          return (
            <button key={s.id} onClick={() => openSubject(s)}>
              <strong>{s.name}</strong>
              <span>
                {s.kind} · {s.interval.label} · {s.region}
              </span>
              <small>
                {match.label}: {match.text}
              </small>
            </button>
          );
        })}
      </div>
      {lessonHit && (
        <section className="search-group">
          <h3>200 CE lesson</h3>
          <button onClick={openLesson}>
            {lesson200.title}
            <small>
              Eastern Han watchtower and the Colima model · {lesson200.durationMinutes}{' '}
              minutes
            </small>
          </button>
        </section>
      )}
      {hits.length > limit && (
        <button onClick={() => setLimit(limit + 12)}>
          Show more subjects ({hits.length - limit} remaining)
        </button>
      )}
      {journeys.length > 0 && (
        <section className="search-group">
          <h3>Investigations</h3>
          {journeys.map((j) => (
            <button key={j.id} onClick={() => startJourney(j.id)}>
              {j.title}
              <small>
                {j.duration} · {j.question}
              </small>
            </button>
          ))}
        </section>
      )}
      {terms.length > 0 && (
        <section className="search-group">
          <h3>Words and ideas</h3>
          {terms.map((term) => (
            <details key={term.id}>
              <summary>{term.name}</summary>
              <p>{term.definition}</p>
              {corpus.subjects
                .filter((s) => s.terms.includes(term.id))
                .map((s) => (
                  <button key={s.id} onClick={() => openSubject(s)}>
                    {s.name}
                  </button>
                ))}
            </details>
          ))}
        </section>
      )}
      {christmasHits.length > 0 && openChristmas && (
        <section className="search-group">
          <h3>Special exhibition · A History of Christmas</h3>
          {christmasHits.map((hit) => (
            <button key={hit.section} onClick={() => openChristmas(hit.section)}>
              {hit.title}
              <small>Open in A History of Christmas exhibition →</small>
            </button>
          ))}
        </section>
      )}
      {ideasHits.length > 0 && openIdeas && (
        <section className="search-group">
          <h3>Special wing · A History of Ideas</h3>
          {ideasHits.map((hit) => (
            <button
              key={hit.section}
              onClick={() => openIdeas(hit.pathway, hit.section)}
            >
              {hit.title}
              <small>Open in A History of Ideas wing →</small>
            </button>
          ))}
        </section>
      )}
      {query &&
        !loading &&
        !lessonHit &&
        !hits.length &&
        !journeys.length &&
        !terms.length &&
        !christmasHits.length &&
        !ideasHits.length &&
        year === null && (
          <p>
            No match in the current selection. A missing result may mean the topic has
            not been researched here. Try a broader place or idea, or a date for nearby
            context.
          </p>
        )}
    </dialog>
  );
}

export type SearchHandle = { open: () => void; close: () => void };

/** Opening a dialog must not rebuild the underlying gallery or timeline. */
export function SearchLayer({
  ref,
  ...props
}: ComponentProps<typeof Search> & { ref: Ref<SearchHandle> }) {
  const [open, setOpen] = useState(false);
  useImperativeHandle(
    ref,
    () => ({
      open: () => setOpen(true),
      close: () => setOpen(false),
    }),
    [],
  );
  return open ? (
    <Search
      {...props}
      close={() => {
        setOpen(false);
        props.close();
      }}
    />
  ) : null;
}
