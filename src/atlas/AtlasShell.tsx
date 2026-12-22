import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  initialLocation,
  locationQuery,
  readLocation,
  type Location,
} from './navigation';
import { asset } from './data';

export function AtlasHeader({
  location,
  dark,
  navigate,
  searchButton,
  openSearch,
  toggleTheme,
}: {
  location: Location;
  dark: boolean;
  navigate: (location: Location) => void;
  searchButton: RefObject<HTMLButtonElement | null>;
  openSearch: () => void;
  toggleTheme: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const current =
    location.destination === 'lesson-200' ? 'Lesson' : location.destination;
  function closeMenu() {
    if (expanded) {
      setExpanded(false);
      menu.current?.focus();
    }
  }
  useEffect(() => {
    if (!expanded) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExpanded(false);
        menu.current?.focus();
      }
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [expanded]);
  return (
    <header className="app-header">
      <a
        className="brand"
        href="?"
        onClick={(e) => {
          e.preventDefault();
          closeMenu();
          navigate(initialLocation);
        }}
      >
        <span className="brand-mark" aria-hidden="true">
          C
        </span>
        <span>
          CHRONOS <small>A WORLD HISTORY ATLAS</small>
          <span className="current-location">{current}</span>
        </span>
      </a>
      <button
        className="search-trigger"
        aria-label="Search the atlas"
        ref={searchButton}
        onClick={() => {
          closeMenu();
          openSearch();
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="19"
          height="19"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="M15 15l6 6" />
        </svg>
        Search
      </button>
      <button
        className="menu-trigger"
        ref={menu}
        aria-expanded={expanded}
        aria-controls="atlas-primary"
        onClick={() => setExpanded(!expanded)}
      >
        Menu <span aria-hidden="true">{expanded ? '−' : '+'}</span>
      </button>
      <nav id="atlas-primary" aria-label="Primary" data-expanded={expanded}>
        {(['explore', 'journeys', 'ideas', 'christmas', 'notebook'] as const).map(
          (d) => (
            <button
              key={d}
              aria-current={
                location.destination === d ||
                (d === 'explore' && location.destination === 'lesson-200')
                  ? 'page'
                  : undefined
              }
              onClick={() => {
                closeMenu();
                if (
                  d === 'explore' &&
                  ['christmas', 'ideas', 'lesson-200'].includes(location.destination)
                ) {
                  const origin = location.returnTo && readLocation(location.returnTo);
                  navigate(
                    origin && origin.destination === 'explore'
                      ? origin
                      : initialLocation,
                  );
                } else if (d === 'christmas' || d === 'ideas') {
                  navigate({
                    ...initialLocation,
                    destination: d,
                    returnTo:
                      location.destination === d
                        ? location.returnTo
                        : locationQuery({ ...location, returnTo: null }),
                  });
                } else navigate({ ...location, destination: d, section: undefined });
              }}
            >
              {d[0]!.toUpperCase() + d.slice(1)}
            </button>
          ),
        )}
        <button
          className="theme-button"
          aria-label={dark ? 'Use light appearance' : 'Use dark appearance'}
          onClick={toggleTheme}
        >
          <span aria-hidden="true">{dark ? '☀' : '☾'}</span>
          <span className="theme-label"> {dark ? 'Light' : 'Dark'} appearance</span>
        </button>
      </nav>
    </header>
  );
}

export function AtlasFooter({ packId }: { packId: string }) {
  return (
    <footer className="app-footer">
      <span>Chronos Atlas · A selective history, 3300 BCE–2000 CE</span>
      <a href="?print=catalog" target="_blank" rel="noreferrer">
        Readers &amp; worksheets ↗
      </a>
      <a href="?chart=1">Open the lineage chart</a>
      <details>
        <summary>Reading conventions, credits and exports</summary>
        <p>
          Chapter frames group questions, not universal stages of human development.
          Solid bars show dated periods or the scope of a case. Dashed bounds show a
          possible date for a single event. Separate marks show competing estimates. Map
          dots locate places and schematic lines identify sourced connections.
        </p>
        <p>
          Content source consultation and self-review by Codex. No family testing or
          independent historian approval is claimed. Historical uncertainty and
          selective coverage are recorded in dossiers and chapter notes.
        </p>
        <p>
          Map: Natural Earth, via world-atlas, public domain. Object images: museum and
          archive material with individual rights statements and credits. No analytics
          or account system; notebook entries stay in browser storage.
        </p>
        <a href={asset('/atlas/corpus.json')} download>
          Download content and source manifest
        </a>
        <a href="?print=overview" target="_blank" rel="noreferrer">
          Open printable overview
        </a>
        <a href={`?print=chapter&pack=${packId}`} target="_blank" rel="noreferrer">
          Print this chapter
        </a>
        <a href={`?print=family&pack=${packId}`} target="_blank" rel="noreferrer">
          Print an exploration sheet
        </a>
        <a href="?print=christmas" target="_blank" rel="noreferrer">
          Print the History of Christmas reader
        </a>
        <a href="?print=ideas" target="_blank" rel="noreferrer">
          Print the History of Ideas reader
        </a>
      </details>
    </footer>
  );
}
