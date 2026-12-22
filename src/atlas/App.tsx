import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { JourneySummary, RuntimePack as Pack, Subject } from './model';
import { regions } from './model';
import { formatYear, parseYearQuery, toT } from '../lib/years';
import { AtlasHeader, AtlasFooter } from './AtlasShell';
import { asset } from './data';
import {
  initialLocation,
  locationQuery,
  readLocation,
  fullHistory,
  goToTime,
  caseLocation,
  type Location,
} from './navigation';
import { Timeline } from './Timeline';
import { StoryGallery } from './StoryGallery';
import { WorldContextLoader } from './WorldContextLoader';
import { includesYear } from './chronology';
import { ComparePinTray } from './ComparisonPins';
import { comparisonScope } from './comparisons';
import { DossierContext } from './DossierContext';
import { DossierLoader } from './DossierLoader';
import { SearchLayer, type SearchHandle } from './Search';
import { JourneyLibraryLoader } from './JourneyLibraryLoader';
import { VisitEntry } from './VisitEntry';
import { EvidenceExercise, JourneyFamilyTask } from './Evidence';
import { useJourneyDetails, type JourneyReadingState } from './use-journey-details';
import type { Note, NotebookSession } from './Notebook';
import { NotebookLoader } from './NotebookLoader';
import { captureNoteContext, downloadNotebook, mergeNotebooks } from './notebook-data';
import { useLessonDraft, answerLimit } from './use-lesson-draft';
import { useNotebook } from './use-notebook';
import { useAtlasData } from './use-atlas-data';
import { useAtlasNavigation, type ReadingTarget } from './use-atlas-navigation';
import {
  readResume,
  readQuestionDraft,
  readEditDraft,
  saveSessionDraft,
  type QuestionDraft,
} from './visit-state';
import './atlas.css';
import './exploration.css';
import legacyTargets from './legacy-targets.json';
import { lesson200 } from './lesson-200';
import { NotebookRecovery } from './NotebookRecovery';
const Lesson200 = lazy(() =>
  import('./Lesson200').then(
    (module) => ({ default: module.Lesson200 }),
    () => ({
      default: ({ onClose }: { onClose: () => void }) => (
        <section className="page-reading" role="alert">
          <h1>The 200 CE lesson could not open</h1>
          <div className="actions">
            <button onClick={() => window.location.reload()}>Reload the lesson</button>
            <button onClick={onClose}>Back to the atlas</button>
          </div>
        </section>
      ),
    }),
  ),
);
const ChristmasExhibition = lazy(() =>
  import('./christmas/ChristmasExhibition').then(
    (module) => ({ default: module.ChristmasExhibition }),
    () => ({
      default: ({ onClose }: { onClose: () => void }) => (
        <section className="page-reading" role="alert">
          <h1>A History of Christmas could not open</h1>
          <div className="actions">
            <button onClick={() => window.location.reload()}>Reload exhibition</button>
            <button onClick={onClose}>Back to the atlas</button>
          </div>
        </section>
      ),
    }),
  ),
);
const IdeasExhibition = lazy(() =>
  import('./ideas/IdeasExhibition').then(
    (module) => ({ default: module.IdeasExhibition }),
    () => ({
      default: ({ onClose }: { onClose: () => void }) => (
        <section className="page-reading" role="alert">
          <h1>A History of Ideas could not open</h1>
          <div className="actions">
            <button onClick={() => window.location.reload()}>Reload exhibition</button>
            <button onClick={onClose}>Back to the atlas</button>
          </div>
        </section>
      ),
    }),
  ),
);
const Compare = lazy(() =>
  import('./Compare').then(
    (module) => ({ default: module.Compare }),
    () => ({
      default: ({ close }: { close: () => void }) => (
        <section role="alert">
          <p>The comparison could not load. Reload the atlas to try again.</p>
          <button onClick={close}>Return to subject</button>
        </section>
      ),
    }),
  ),
);
function readTheme() {
  try {
    return localStorage.getItem('chronos.theme') === 'dark';
  } catch {
    return false;
  }
}
function JourneyInvitation({
  inquiry,
  onStart,
}: {
  inquiry: JourneySummary;
  onStart: (id: string) => void;
}) {
  return (
    <section className="journey-invitation">
      <p className="eyebrow">Follow an investigation</p>
      <h2>{inquiry.question}</h2>
      <p>{inquiry.introduction}</p>
      <button onClick={() => onStart(inquiry.id)}>Begin {inquiry.title} →</button>
    </section>
  );
}
function JourneyReadingNotice({
  reading,
  retry,
}: {
  reading: JourneyReadingState;
  retry: () => void;
}) {
  if (reading.status === 'loading')
    return <p role="status">Loading journey reading…</p>;
  if (reading.status !== 'failed') return null;
  return (
    <div role="status">
      <p>
        Journey reading is unavailable. The cases, source records and stop navigation
        remain available.
      </p>
      {reading.recovery === 'reload' ? (
        <button onClick={() => window.location.reload()}>Reload atlas</button>
      ) : (
        <button onClick={retry}>Retry journey reading</button>
      )}
    </div>
  );
}
export function Atlas() {
  const {
    corpus,
    error,
    bibliography,
    bibliographyNotice,
    bibliographyRetry,
    retryBibliography,
  } = useAtlasData();
  const {
    location,
    yearText,
    setYearText,
    navigate: changeLocation,
    requestReadingTarget,
    focusReading,
    refineControls,
  } = useAtlasNavigation(!!corpus);
  const momentScope = [
    location.destination,
    location.view,
    location.scale,
    location.pack,
    location.region,
    location.year,
    location.subject,
  ].join(':');
  const draftMoment = useRef<{ scope: string; year: number } | null>(null);
  useEffect(
    () => () => {
      if (draftMoment.current?.scope === momentScope) draftMoment.current = null;
    },
    [momentScope],
  );
  function rememberPreview(year: number) {
    draftMoment.current = { scope: momentScope, year };
  }
  function visibleYear() {
    return draftMoment.current?.scope === momentScope
      ? draftMoment.current.year
      : location.year;
  }
  const [pinnedSubjects, setPinnedSubjects] = useState<string[]>([]);
  const firstPin = corpus?.subjects.find((subject) => subject.id === pinnedSubjects[0]);
  const pins = {
    ids: pinnedSubjects,
    describePartner: (subject: Subject) =>
      corpus && firstPin ? comparisonScope(corpus, firstPin, subject) : undefined,
    toggle: (id: string) =>
      setPinnedSubjects((current) =>
        current.includes(id)
          ? current.filter((pinned) => pinned !== id)
          : current.length < 2
            ? [...current, id]
            : current,
      ),
  };
  useEffect(() => {
    if (!location.compare) return;
    const clearPins = () =>
      setPinnedSubjects((current) => (current.length ? [] : current));
    window.addEventListener('popstate', clearPins);
    return () => window.removeEventListener('popstate', clearPins);
  }, [location.compare]);
  const search = useRef<SearchHandle>(null);
  const [notebookSession, setNotebookSession] = useState<NotebookSession>({
    draft: readEditDraft(),
    removed: [],
  });
  const [saving, setSaving] = useState(false);
  const saveToken = useRef(0);
  const [message, setMessage] = useState('');
  const { book, getLatestBook, notebookPersisted, updateBook, recoverBook } =
    useNotebook(setMessage);
  const notebookReady = useCallback(
    (editing: boolean) => {
      if (editing) requestReadingTarget(null);
      else focusReading();
    },
    [requestReadingTarget, focusReading],
  );
  const [resume, setResume] = useState(readResume);
  const [dark, setDark] = useState(readTheme);
  const [saveDraft, setSaveDraft] = useState<QuestionDraft | null>(readQuestionDraft);
  const lessonDraft = useLessonDraft();
  const reviewingClaim =
    saveDraft?.location.destination === 'lesson-200' &&
    !saveDraft.location.lessonRevisit;
  const [saveError, setSaveError] = useState('');
  const [retriedSources, setRetriedSources] = useState(false);
  const [draftPersisted, setDraftPersisted] = useState(true);
  const saveDialog = useRef<HTMLDialogElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem('chronos.theme', dark ? 'dark' : 'light');
    } catch {
      /* Appearance still works for this visit. */
    }
  }, [dark]);
  useEffect(() => {
    if (saveDraft) {
      if (!saveDialog.current?.open) saveDialog.current?.showModal();
    } else saveDialog.current?.close();
  }, [saveDraft]);
  useEffect(() => {
    const questionSaved = saveSessionDraft(
      'chronos.question-draft',
      saveDraft
        ? { ...saveDraft, locationQuery: locationQuery(saveDraft.location) }
        : null,
    );
    const editSaved = saveSessionDraft('chronos.edit-draft', notebookSession.draft);
    // Report the result of writing to external browser storage, not derived form state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraftPersisted(questionSaved && editSaved);
  }, [saveDraft, notebookSession.draft]);
  useEffect(() => {
    if (
      location.destination !== 'lesson-200' &&
      location.destination !== 'christmas' &&
      location.destination !== 'ideas' &&
      (location.destination !== 'explore' || (!location.subject && !location.journey))
    )
      return;
    try {
      const position = locationQuery(location);
      localStorage.setItem('chronos.resume', position);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResume(position);
    } catch {
      /* Current navigation still works. */
    }
  }, [location]);
  const navigate = useCallback(
    (next: Location, replace = false) => {
      changeLocation(next, replace);
      search.current?.close();
      setMessage('');
    },
    [changeLocation, setMessage],
  );
  const patch = (next: Partial<Location>, focus?: ReadingTarget | null) => {
    navigate({ ...location, ...next });
    if (focus !== undefined) requestReadingTarget(focus);
  };
  function openSubject(
    s: Subject,
    objectId?: string,
    atYear = visibleYear(),
    options?: { section?: string },
  ) {
    const preferred = s.packs.includes(location.pack)
      ? location.pack
      : (s.packs[0] ?? 'C4');
    const chapter = corpus?.packs.find((p) => p.id === preferred);
    navigate(
      caseLocation(location, s, chapter, {
        object: objectId,
        year: atYear,
        section: options?.section,
      }),
    );
  }
  function openPack(p: Pack) {
    navigate({
      ...goToTime(location, p.anchor, p.id),
      scale: 'era',
    });
    window.scrollTo({ top: 0 });
  }
  function chapterAt(year: number) {
    return corpus?.packs.find(
      (chapter) => toT(chapter.start) <= toT(year) && toT(chapter.end) >= toT(year),
    );
  }
  function goYear(year: number) {
    if (!corpus) return;
    if (year < -3300 || year > 2000) {
      setMessage(
        'This atlas covers 3300 BCE–2000 CE. Choose a date within that program.',
      );
      search.current?.close();
      return;
    }
    const p = chapterAt(year);
    if (!p) {
      setMessage('That date is outside the currently compiled chapters.');
      return;
    }
    navigate(goToTime(location, year, p.id));
  }
  function switchExploration(
    view: Location['view'],
    year = visibleYear(),
    preview = location.preview,
  ) {
    if (location.view === view && !location.subject && year === location.year) return;
    const chapter = chapterAt(year);
    navigate({
      ...goToTime(location, year, chapter?.id ?? location.pack),
      view,
      storyMoment: view === 'stories' ? true : undefined,
      preview,
    });
  }
  function startLesson() {
    const year = visibleYear();
    const origin =
      location.destination === 'explore' && !location.subject && year !== location.year
        ? { ...location, year, pack: chapterAt(year)?.id ?? location.pack }
        : location;
    navigate({
      ...initialLocation,
      destination: 'lesson-200',
      returnTo: locationQuery(origin),
    });
  }
  function openChristmas(options?: { track?: 'full' | 'family'; section?: string }) {
    const year = visibleYear();
    const origin =
      location.destination === 'explore' && !location.subject && year !== location.year
        ? { ...location, year, pack: chapterAt(year)?.id ?? location.pack }
        : location;
    navigate({
      ...initialLocation,
      destination: 'christmas',
      christmasTrack: options?.track === 'family' ? 'family' : undefined,
      section: options?.section,
      returnTo:
        location.destination === 'christmas'
          ? location.returnTo
          : locationQuery(origin),
    });
  }
  function openIdeas(options?: {
    pathway?: 'democracy' | 'evidence' | 'mind';
    section?: string;
  }) {
    const year = visibleYear();
    const origin =
      location.destination === 'explore' && !location.subject && year !== location.year
        ? { ...location, year, pack: chapterAt(year)?.id ?? location.pack }
        : location;
    navigate({
      ...initialLocation,
      destination: 'ideas',
      ideasPathway: options?.pathway,
      section: options?.section,
      returnTo:
        location.destination === 'ideas' ? location.returnTo : locationQuery(origin),
    });
  }
  function save(title: string, question: string, kind: Note['kind'], answer = '') {
    if (saveDraft) {
      setMessage('Finish or cancel your open question first.');
      return;
    }
    setSaveDraft({
      title,
      question,
      kind,
      answer,
      collection: 'Household',
      location: { ...location },
    });
  }
  function closeSave() {
    setSaveError('');
    saveToken.current++;
    setSaving(false);
    setSaveDraft(null);
  }
  const pack = corpus?.packs.find((p) => p.id === location.pack) ?? corpus?.packs[0];
  const journey = corpus?.journeys.find((j) => j.id === location.journey);
  const journeyReading = useJourneyDetails(
    location.destination === 'explore' ? journey : undefined,
    corpus?.journeyDetailsDeferred === true,
  );
  const resolvedJourney =
    journeyReading.status === 'ready' ? journeyReading.journey : undefined;
  function retryJourneyReading() {
    requestReadingTarget(null);
    // The recovery button disappears while pending. Keep keyboard focus on the
    // existing stop heading, then leave it there when verified prose arrives.
    document
      .querySelector<HTMLElement>('.journey-context [data-journey-title]')
      ?.focus({ preventScroll: true });
    journeyReading.retry();
  }
  const step = journey ? Math.min(location.step, journey.stops.length - 1) : 0;
  const stop = journey?.stops[step];
  const familyTask = resolvedJourney?.familyEvidence;
  const familyStop = familyTask?.object
    ? Math.max(
        0,
        journey?.stops.findIndex((item) => item.object === familyTask.object) ?? 0,
      )
    : 0;
  function goStop(index: number) {
    if (!journey || !corpus) return;
    const i = Math.min(journey.stops.length - 1, Math.max(0, index));
    const s = journey.stops[i]!;
    const subject = corpus.subjects.find((x) => x.id === s.subject)!;
    patch({
      journey: journey.id,
      step: i,
      subject: s.subject,
      section: undefined,
      object: s.object ?? null,
      year: s.year,
      scale: 'local',
      pack: subject.packs.includes(location.pack) ? location.pack : subject.packs[0]!,
      compare: null,
      evidence: false,
      destination: 'explore',
    });
    window.scrollTo({ top: 0 });
  }
  function startJourney(id: string) {
    const j = corpus?.journeys.find((j) => j.id === id);
    const s = j?.stops[0];
    const target = corpus?.subjects.find((x) => x.id === s?.subject);
    if (!j || !s || !target) return;
    patch({
      journey: id,
      step: 0,
      subject: s.subject,
      section: undefined,
      object: s.object ?? null,
      year: s.year,
      pack: target.packs[0]!,
      region: 'all',
      scale: 'local',
      view: 'world',
      compare: null,
      evidence: false,
      destination: 'explore',
      returnTo: locationQuery({
        ...location,
        section: undefined,
        journey: null,
        returnTo: null,
      }),
    });
  }
  function exitJourney() {
    navigate(
      readLocation(
        location.returnTo ??
          locationQuery({ ...initialLocation, pack: location.pack, scale: 'era' }),
      ),
    );
  }
  const last = resume && readLocation(resume);
  const resumeTitle =
    last &&
    (last.destination === 'christmas'
      ? 'A History of Christmas'
      : last.destination === 'ideas'
        ? 'A History of Ideas'
        : last.destination === 'lesson-200'
          ? lesson200.title
          : (corpus?.journeys.find((j) => j.id === last.journey)?.title ??
            corpus?.subjects.find((s) => s.id === last.subject)?.name));
  const selected = corpus?.subjects.find((s) => s.id === location.subject);
  let pageTitle = 'Chronos Atlas';
  if (error) pageTitle = 'Content unavailable · Chronos Atlas';
  else if (location.destination === 'lesson-200')
    pageTitle = `${lesson200.title} · Chronos Atlas`;
  else if (location.destination === 'christmas')
    pageTitle = 'A History of Christmas · Chronos Atlas';
  else if (location.destination === 'ideas')
    pageTitle = 'A History of Ideas · Chronos Atlas';
  else if (location.destination === 'notebook') pageTitle = 'Notebook · Chronos Atlas';
  else if (location.destination === 'journeys')
    pageTitle = 'Investigations · Chronos Atlas';
  else if (selected) {
    const other = corpus?.subjects.find((subject) => subject.id === location.compare);
    const reading = other
      ? `${selected.name} and ${other.name} · Comparison`
      : `${selected.name}${location.evidence ? ' · Sources' : ''}`;
    pageTitle = `${reading} · Chronos Atlas`;
  } else if (location.subject) pageTitle = 'Case unavailable · Chronos Atlas';
  else {
    const viewTitle = {
      timeline: 'Living timeline',
      world: 'Meanwhile elsewhere',
      stories: 'Historical stories',
    }[location.view];
    pageTitle = `${viewTitle} · ${formatYear(location.year)} · Chronos Atlas`;
  }
  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);
  const activeRelation = corpus?.relations.find((r) => {
    if (!(
      r.id === stop?.relation ||
      r.from === location.subject ||
      r.to === location.subject
    ))
      return false;
    if (r.notBefore && location.year < r.notBefore) return false;
    return [r.from, r.to].every((id) => {
      const s = corpus.subjects.find((s) => s.id === id);
      return s && includesYear(s.interval, location.year);
    });
  });
  const worldPanel = corpus && pack && (
    <WorldContextLoader
      onReady={location.subject ? undefined : focusReading}
      key={`${location.year}:${location.region}:${location.pack}`}
      corpus={corpus}
      year={location.year}
      region={location.region}
      selected={location.preview ?? location.subject}
      openSubject={openSubject}
      goYear={goYear}
      relation={activeRelation}
      pack={pack}
      previewSubject={(id) => patch({ preview: id }, 'preview')}
      pins={pins}
      inDossier={!!location.subject}
      allHistory={location.scale === 'world'}
      onTimePreview={location.subject ? undefined : rememberPreview}
      showTimeline={(year, preview) => switchExploration('timeline', year, preview)}
    />
  );
  if (error)
    return (
      <main className="page-reading">
        <h1>Atlas content could not load</h1>
        <p>
          Check your connection and reload the atlas. Your notebook is stored
          separately.
        </p>
        <p>{error}</p>
        <div className="actions">
          <button onClick={() => window.location.reload()}>Reload</button>
          {book.notes.length > 0 && (
            <button onClick={() => downloadNotebook(book)}>Export notebook</button>
          )}
        </div>
        <NotebookRecovery book={book} recovered={recoverBook} />
      </main>
    );
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to atlas
      </a>
      <AtlasHeader
        key={location.destination}
        location={location}
        dark={dark}
        navigate={navigate}
        searchButton={searchButton}
        openSearch={() => search.current?.open()}
        toggleTheme={() => setDark((value) => !value)}
      />
      {(bibliography === 'loading' || bibliography === 'failed') && (
        <div
          className="app-message bibliography-status"
          role="status"
          tabIndex={-1}
          ref={bibliographyNotice}
        >
          <span>
            {bibliography === 'loading'
              ? 'Loading source titles and record links. Reading and pictures stay available.'
              : 'Source titles and record links could not load. Reading and pictures stay available.'}
          </span>
          {bibliography === 'failed' && (
            <button
              ref={bibliographyRetry}
              onClick={() => {
                setRetriedSources(true);
                retryBibliography();
              }}
            >
              Retry source records
            </button>
          )}
        </div>
      )}
      {retriedSources && (
        <span role="status" className="sr-only">
          {bibliography === 'ready' ? 'Source titles and links are available.' : ''}
        </span>
      )}
      {!corpus || !pack ? (
        <main id="main" className="page-reading" tabIndex={-1}>
          <h1>Opening the atlas…</h1>
          <p>Loading the local content index.</p>
        </main>
      ) : (
        <>
          <main id="main" tabIndex={-1}>
            {location.destination === 'explore' && (
              <>
                <section
                  className={`orientation exploration-controls ${location.subject ? 'reading-mode' : ''}`}
                  aria-label="Time and geographic scope"
                  data-presentation={location.view}
                  data-scale={location.scale}
                >
                  <div className="view-switch" aria-label="Explore presentation">
                    <button
                      aria-pressed={!location.subject && location.view === 'timeline'}
                      onClick={() => switchExploration('timeline')}
                    >
                      Timeline
                    </button>
                    <button
                      aria-pressed={!location.subject && location.view === 'world'}
                      onClick={() => switchExploration('world')}
                    >
                      Map
                    </button>
                    <button
                      aria-pressed={!location.subject && location.view === 'stories'}
                      onClick={() => switchExploration('stories')}
                    >
                      Stories
                    </button>
                  </div>
                  <div className="explore-scope">
                    <button
                      className={
                        location.scale === 'world' && location.view === 'timeline'
                          ? 'active'
                          : ''
                      }
                      onClick={() =>
                        navigate(fullHistory({ ...location, year: visibleYear() }))
                      }
                    >
                      Full history
                    </button>
                    <details className="explore-refine" ref={refineControls}>
                      <summary>
                        Refine view
                        {location.region !== 'all' ? ` · ${location.region}` : ''}
                      </summary>
                      <div className="scope-controls">
                        <select
                          aria-label="Chapter"
                          value={location.scale === 'world' ? 'overview' : pack.id}
                          onChange={(e) =>
                            openPack(corpus.packs.find((p) => p.id === e.target.value)!)
                          }
                        >
                          <option value="overview" disabled>
                            Choose a chapter
                          </option>
                          {corpus.packs.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Region"
                          value={location.region}
                          onChange={(e) =>
                            patch({
                              ...goToTime(location, visibleYear(), location.pack),
                              region: e.target.value,
                            })
                          }
                        >
                          <option value="all">All regions</option>
                          {regions.map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                      </div>
                    </details>
                  </div>
                  {!location.subject && location.view !== 'stories' && (
                    <button
                      className="edit-visible-year"
                      aria-label={'Edit year, ' + formatYear(location.year)}
                      onClick={() => {
                        document
                          .querySelector<HTMLInputElement>('.date-jump input')
                          ?.focus();
                      }}
                    >
                      {formatYear(location.year)}
                    </button>
                  )}
                  {(location.subject || location.view === 'stories') && (
                    <form
                      className="year-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const year = parseYearQuery(yearText);
                        if (year === null)
                          setMessage(
                            'Enter a year such as 1200 BCE or 200 CE. Historical dates have no year zero.',
                          );
                        else goYear(year);
                      }}
                    >
                      <label className="sr-only" htmlFor="year-input">
                        Go to year
                      </label>
                      <input
                        id="year-input"
                        value={yearText}
                        onChange={(e) => setYearText(e.target.value)}
                        aria-label="Go to year"
                      />
                      <button>Go</button>
                    </form>
                  )}
                </section>
                {resume &&
                  !location.subject &&
                  !location.journey &&
                  location.view === 'timeline' &&
                  !location.preview && (
                    <div className="continue-reading">
                      <button onClick={() => navigate(readLocation(resume))}>
                        Continue {resumeTitle || 'previous reading'} →
                      </button>
                    </div>
                  )}
                {location.journey && !journey && (
                  <aside role="status" className="page-reading">
                    <h2>This saved investigation is unavailable</h2>
                    <p>Choose an investigation from the library to continue.</p>
                    <button
                      onClick={() =>
                        patch({ destination: 'journeys', journey: null, step: 0 })
                      }
                    >
                      Open investigations
                    </button>
                  </aside>
                )}
                {journey && location.step !== step && (
                  <p role="status">
                    This saved stop exceeds the current investigation. Showing its final
                    stop.
                  </p>
                )}
                {journey && stop && (
                  <section
                    className="journey-context"
                    data-journey-id={journey.id}
                    data-journey-status={journeyReading.status}
                  >
                    <div>
                      <p className="eyebrow">
                        {journey.title} · Stop {step + 1} of {journey.stops.length}
                      </p>
                      <h2 data-journey-title tabIndex={-1}>
                        {stop.title}
                      </h2>
                      {resolvedJourney ? (
                        <p>{resolvedJourney.stops[step]!.narrative}</p>
                      ) : (
                        <JourneyReadingNotice
                          reading={journeyReading}
                          retry={retryJourneyReading}
                        />
                      )}
                      {familyTask &&
                        step === familyStop &&
                        location.subject === stop.subject && (
                          <JourneyFamilyTask
                            evidence={familyTask}
                            corpus={corpus}
                            initiallyOpen={location.journeyFilters?.track === 'family'}
                            onSave={() =>
                              save(journey.title, familyTask.claimPrompt, 'question')
                            }
                          />
                        )}
                    </div>
                    <div className="actions">
                      <button disabled={step === 0} onClick={() => goStop(step - 1)}>
                        Previous stop
                      </button>
                      {step < journey.stops.length - 1 ? (
                        <button onClick={() => goStop(step + 1)}>Next stop →</button>
                      ) : (
                        <button
                          onClick={() =>
                            document
                              .getElementById('journey-ending')
                              ?.scrollIntoView({ behavior: 'instant' })
                          }
                        >
                          Make your claim ↓
                        </button>
                      )}
                      {stop.compare && (
                        <button onClick={() => patch({ compare: stop.compare! })}>
                          Compare with{' '}
                          {corpus.subjects.find((s) => s.id === stop.compare)?.name}
                        </button>
                      )}
                      {location.subject !== stop.subject && (
                        <button onClick={() => goStop(step)}>
                          Return to this stop
                        </button>
                      )}
                      <button
                        className="quiet"
                        onClick={() =>
                          save(journey.title, journey.returnPrompt, 'journey')
                        }
                      >
                        Save journey
                      </button>
                      <button className="quiet" onClick={exitJourney}>
                        Exit journey
                      </button>
                    </div>
                  </section>
                )}
                {location.legacy && (
                  <section className="notice" aria-label="Legacy link disposition">
                    <h2>This earlier link has been reviewed</h2>
                    <p>
                      {(
                        legacyTargets as Record<
                          string,
                          { name: string; reason: string }
                        >
                      )[location.legacy]?.name ?? location.legacy}
                      :{' '}
                      {(legacyTargets as Record<string, { reason: string }>)[
                        location.legacy
                      ]?.reason ??
                        'This inherited identifier has no researched replacement in this selective release. Its unverified record is preserved in the disposition ledger; use search or a chapter for released content.'}
                    </p>
                    <a href={asset('/atlas/legacy-disposition.json')}>
                      Read the complete legacy disposition ledger
                    </a>
                    <button onClick={() => patch({ legacy: null })}>
                      Dismiss this explanation
                    </button>
                  </section>
                )}
                {location.year < -3300 || location.year > 2000 ? (
                  <p className="notice">
                    This copied link is outside the atlas’s 3300 BCE–2000 CE coverage.
                    Use Full history or choose an included date.
                  </p>
                ) : null}
                {location.compare && location.subject ? (
                  <Suspense
                    fallback={
                      <p role="status" data-reading-title data-reading-ready="false">
                        Opening comparison…
                      </p>
                    }
                  >
                    <Compare
                      onReady={focusReading}
                      corpus={corpus}
                      left={location.subject}
                      right={location.compare}
                      setRight={(id) => patch({ compare: id })}
                      closeLabel={
                        location.pinnedComparison && location.returnTo
                          ? '← Return to exploration'
                          : undefined
                      }
                      close={() =>
                        location.pinnedComparison && location.returnTo
                          ? navigate(readLocation(location.returnTo))
                          : patch({ compare: null })
                      }
                      save={() =>
                        save(
                          `${selected?.name} / ${corpus.subjects.find((s) => s.id === location.compare)?.name}`,
                          'What comparison is supported, and where is evidence unequal?',
                          'comparison',
                        )
                      }
                    />
                  </Suspense>
                ) : (
                  <div
                    className={`atlas-layout ${location.subject ? 'has-dossier' : ''}`}
                    data-presentation={location.view}
                  >
                    {location.subject && (
                      <DossierLoader
                        key={location.subject}
                        corpus={corpus}
                        location={location}
                        close={() => {
                          if (!location.journey && location.returnTo)
                            navigate(readLocation(location.returnTo));
                          else
                            patch({
                              subject: null,
                              object: null,
                              compare: null,
                              evidence: false,
                              scale: 'era',
                            });
                        }}
                        navigate={patch}
                        openSubject={openSubject}
                        save={save}
                        onReady={focusReading}
                      />
                    )}
                    {location.subject ? (
                      <DossierContext key={`${location.subject}:${location.view}`}>
                        {worldPanel}
                      </DossierContext>
                    ) : (
                      <div className="atlas-context">
                        {location.view === 'stories' ? (
                          <StoryGallery
                            corpus={corpus}
                            location={location}
                            pack={pack}
                            openSubject={openSubject}
                            openPack={openPack}
                            changeScope={(moment) =>
                              patch({ storyMoment: moment ? true : undefined }, null)
                            }
                            openChristmas={(track) => openChristmas({ track })}
                          />
                        ) : location.view === 'world' ? (
                          worldPanel
                        ) : (
                          <Timeline
                            corpus={corpus}
                            location={location}
                            pack={pack}
                            openSubject={openSubject}
                            openPack={openPack}
                            goYear={goYear}
                            previewSubject={(id) => patch({ preview: id }, 'preview')}
                            pins={pins}
                            compareWorld={(year, preview) =>
                              switchExploration('world', year, preview)
                            }
                            startLesson={startLesson}
                            onTimePreview={rememberPreview}
                          />
                        )}
                        {!location.journey && (
                          <VisitEntry
                            moment={() => switchExploration('world')}
                            investigate={() => startJourney(pack.journey)}
                            clearResume={() => setResume(null)}
                          />
                        )}
                        {!journey &&
                          !(
                            location.view === 'stories' && location.scale === 'world'
                          ) &&
                          [
                            { journey: pack.journey },
                            ...(pack.investigations ?? []),
                          ].map(({ journey: id }) => {
                            const inquiry = corpus.journeys.find((j) => j.id === id);
                            return (
                              inquiry && (
                                <JourneyInvitation
                                  key={id}
                                  inquiry={inquiry}
                                  onStart={startJourney}
                                />
                              )
                            );
                          })}
                      </div>
                    )}
                    {journey && stop && step === journey.stops.length - 1 && (
                      <section
                        id="journey-ending"
                        className="journey-ending"
                        data-journey-status={journeyReading.status}
                      >
                        <h2>Return to the world</h2>
                        {resolvedJourney ? (
                          <p>{resolvedJourney.conclusion}</p>
                        ) : (
                          <p>
                            The closing reading and source question are unavailable
                            until journey reading loads. Use the recovery control beside
                            the stop heading if loading fails.
                          </p>
                        )}
                        {stop.compare && (
                          <button onClick={() => patch({ compare: stop.compare! })}>
                            Compare {selected?.name} with{' '}
                            {corpus.subjects.find((s) => s.id === stop.compare)?.name}
                          </button>
                        )}
                        {resolvedJourney && (
                          <EvidenceExercise
                            key={journey.id}
                            question={resolvedJourney.evidence}
                            sources={corpus.sources}
                            onSave={(answer) =>
                              save(
                                journey.title,
                                resolvedJourney.evidence.prompt,
                                'question',
                                answer,
                              )
                            }
                          />
                        )}
                        <p className="question">{journey.returnPrompt}</p>
                        <button
                          onClick={() =>
                            save(journey.title, journey.returnPrompt, 'question')
                          }
                        >
                          Save this question
                        </button>
                        <button onClick={exitJourney}>Return to my exploration</button>
                      </section>
                    )}
                  </div>
                )}
                {!location.compare && (
                  <ComparePinTray
                    names={pinnedSubjects.flatMap((id) => {
                      const subject = corpus.subjects.find((s) => s.id === id);
                      return subject ? [subject.name] : [];
                    })}
                    partners={
                      firstPin && pinnedSubjects.length === 1
                        ? corpus.subjects.filter(
                            (other) =>
                              other.id !== firstPin.id &&
                              comparisonScope(corpus, firstPin, other) ===
                                'Guided comparison',
                          )
                        : []
                    }
                    pin={pins.toggle}
                    remove={(index) =>
                      setPinnedSubjects((items) => items.filter((_, i) => i !== index))
                    }
                    clear={() => setPinnedSubjects([])}
                    compare={() => {
                      const [left, right] = pinnedSubjects;
                      if (!left || !right) return;
                      setPinnedSubjects([]);
                      const year = visibleYear();
                      patch({
                        legacy: null,
                        scale: 'local',
                        year,
                        subject: left,
                        preview: left,
                        compare: right,
                        pinnedComparison: true,
                        object: null,
                        section: undefined,
                        evidence: false,
                        journey: null,
                        step: 0,
                        returnTo: locationQuery({ ...location, year }),
                      });
                    }}
                  />
                )}
              </>
            )}
            {location.destination === 'lesson-200' && (
              <Suspense
                fallback={
                  <section
                    className="page-reading"
                    data-reading-ready="false"
                    aria-busy="true"
                  >
                    <h1>Opening the 200 CE lesson…</h1>
                  </section>
                }
              >
                <Lesson200
                  key={location.lessonRevisit ? 'revisit' : 'first-reading'}
                  corpus={corpus}
                  revisit={location.lessonRevisit}
                  showMap={() => navigate({ ...initialLocation, view: 'world' })}
                  draft={lessonDraft}
                  saved={book.notes.some((n) => n.id === lessonDraft.savedId)}
                  onClose={() =>
                    navigate(
                      location.returnTo
                        ? readLocation(location.returnTo)
                        : initialLocation,
                    )
                  }
                  onSave={(answer) =>
                    save(lesson200.title, lesson200.claimPrompt, 'comparison', answer)
                  }
                  openNotebook={() => {
                    navigate({ ...initialLocation, destination: 'notebook' });
                    if (
                      !location.lessonRevisit &&
                      lessonDraft.savedId &&
                      book.notes.some((n) => n.id === lessonDraft.savedId)
                    )
                      requestReadingTarget('savedClaim');
                  }}
                  onReady={focusReading}
                />
              </Suspense>
            )}
            {location.destination === 'christmas' && (
              <Suspense
                fallback={
                  <section
                    className="page-reading"
                    data-reading-ready="false"
                    aria-busy="true"
                  >
                    <h1>Opening A History of Christmas…</h1>
                  </section>
                }
              >
                <ChristmasExhibition
                  corpus={corpus}
                  track={location.christmasTrack ?? 'full'}
                  section={location.section}
                  onChangeTrack={(next) =>
                    patch(
                      {
                        christmasTrack: next === 'full' ? undefined : next,
                        section: undefined,
                      },
                      null,
                    )
                  }
                  onSelectSection={(section, next) =>
                    patch({
                      section,
                      christmasTrack: next === 'full' ? undefined : next,
                    })
                  }
                  onClose={() =>
                    navigate(
                      location.returnTo
                        ? readLocation(location.returnTo)
                        : initialLocation,
                    )
                  }
                  openSubject={(subject) => openSubject(subject)}
                  onSave={(title, question, answer) =>
                    save(title, question, 'question', answer ?? '')
                  }
                  onReady={focusReading}
                />
              </Suspense>
            )}
            {location.destination === 'ideas' && (
              <Suspense
                fallback={
                  <section
                    className="page-reading"
                    data-reading-ready="false"
                    aria-busy="true"
                  >
                    <h1>Opening A History of Ideas…</h1>
                  </section>
                }
              >
                <IdeasExhibition
                  pathway={location.ideasPathway ?? 'all'}
                  section={location.section}
                  onChangePathway={(next) =>
                    patch(
                      {
                        ideasPathway: next === 'all' ? undefined : next,
                        section: undefined,
                      },
                      null,
                    )
                  }
                  onSelectSection={(section, next) =>
                    patch({ section, ideasPathway: next === 'all' ? undefined : next })
                  }
                  onClose={() =>
                    navigate(
                      location.returnTo
                        ? readLocation(location.returnTo)
                        : initialLocation,
                    )
                  }
                  openSubject={(subjectId) => {
                    const match = corpus.subjects.find((s) => s.id === subjectId);
                    if (match) openSubject(match);
                  }}
                  onSave={(title, question, kind, answer) =>
                    save(title, question, kind, answer ?? '')
                  }
                  onReady={focusReading}
                />
              </Suspense>
            )}
            {location.destination === 'journeys' && (
              <JourneyLibraryLoader
                corpus={corpus}
                location={location}
                changeFilters={(journeyFilters, replace) => {
                  navigate({ ...location, journeyFilters }, replace);
                  requestReadingTarget(null);
                }}
                onReady={focusReading}
                start={startJourney}
                startLesson={startLesson}
                navigate={navigate}
                openActivity={(id) => {
                  const subject = corpus.subjects.find((s) => s.id === id);
                  if (subject) {
                    openSubject(subject);
                    requestReadingTarget('activity');
                  }
                }}
              />
            )}
            {location.destination === 'notebook' && (
              <NotebookLoader
                onReady={notebookReady}
                hasLessonDraft={!!lessonDraft.claim}
                savedClaimId={lessonDraft.savedId}
                openLesson={startLesson}
                book={book}
                onChange={updateBook}
                navigate={navigate}
                session={notebookSession}
                persisted={notebookPersisted}
                onRecovered={recoverBook}
                onSessionChange={setNotebookSession}
                onImport={(incoming) => {
                  const result = mergeNotebooks(getLatestBook(), incoming);
                  return updateBook(result.book);
                }}
              />
            )}
          </main>
          <AtlasFooter packId={pack.id} />
        </>
      )}
      {message && (
        <div className="app-messages">
          {message && (
            <div className="app-message" role="status">
              <span>{message}</span>
              <button onClick={() => setMessage('')}>Dismiss</button>
            </div>
          )}
        </div>
      )}
      {corpus && (
        <SearchLayer
          ref={search}
          corpus={corpus}
          close={() => {
            search.current?.close();
            requestAnimationFrame(() => searchButton.current?.focus());
          }}
          openSubject={openSubject}
          goYear={goYear}
          startJourney={startJourney}
          openLesson={startLesson}
          openChristmas={(section) => openChristmas({ section })}
          openIdeas={(pathway, section) => openIdeas({ pathway, section })}
        />
      )}
      <dialog
        ref={saveDialog}
        className="save-dialog"
        aria-labelledby="keep-question-title"
        onCancel={(event) => {
          if (reviewingClaim && saving) event.preventDefault();
          else closeSave();
        }}
        onClose={() => {
          if (!saveDialog.current?.open) closeSave();
        }}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!saveDraft || !corpus || saving) return;
            const f = new FormData(e.currentTarget);
            const token = ++saveToken.current;
            setSaving(true);
            setSaveError('');
            try {
              const context = await captureNoteContext(corpus, saveDraft.location);
              if (token !== saveToken.current) return;
              const note: Note = {
                id: crypto.randomUUID(),
                title: saveDraft.title,
                kind: saveDraft.kind,
                question: String(f.get('question')),
                answer: String(f.get('answer')),
                collection: String(f.get('collection') || 'Household'),
                saved: new Date().toISOString(),
                location: locationQuery({
                  ...saveDraft.location,
                  object: context.object,
                }),
                context,
              };
              const latest = getLatestBook();
              const persisted = await updateBook(
                {
                  ...latest,
                  notes: [note, ...latest.notes],
                },
                reviewingClaim,
              );
              // A cancelled save may finish after a different draft has opened.
              if (token !== saveToken.current) return;
              if (reviewingClaim && !persisted) {
                setSaving(false);
                setSaveError(
                  'Could not save on this device. Your answer is still here. Copy it or try again.',
                );
                return;
              }
              closeSave();
              if (reviewingClaim) lessonDraft.confirmed(note.id);
              else if (persisted)
                setMessage('Saved on this device. Revisit it from Notebook.');
            } catch {
              if (token !== saveToken.current) return;
              setSaving(false);
              setSaveError(
                'Could not prepare this entry. Check the source records and try again.',
              );
            }
          }}
        >
          <h2 id="keep-question-title">
            {reviewingClaim ? 'Review your claim' : 'Keep a question'}
          </h2>
          <p>{saveDraft?.title}</p>
          <p role="status">
            {draftPersisted
              ? reviewingClaim
                ? 'Draft kept in this tab. Cancel returns to your answer.'
                : 'Draft kept in this tab across reloads. Cancel discards it.'
              : 'Draft storage is unavailable. Keep this tab open until you save or copy your answer.'}
          </p>
          <label>
            Question
            <textarea
              name="question"
              disabled={saving}
              value={saveDraft?.question ?? ''}
              onChange={(e) =>
                setSaveDraft((d) => (d ? { ...d, question: e.target.value } : d))
              }
              maxLength={10000}
              required
            />
          </label>
          <label>
            Your thinking, if you want to record it
            <textarea
              name="answer"
              disabled={saving}
              maxLength={reviewingClaim ? answerLimit : 10000}
              required={reviewingClaim}
              value={saveDraft?.answer ?? ''}
              onChange={(e) => {
                const answer = e.target.value;
                if (reviewingClaim) lessonDraft.change(answer);
                setSaveDraft((d) => (d ? { ...d, answer } : d));
              }}
            />
          </label>
          <label>
            Collection
            <input
              name="collection"
              disabled={saving}
              value={saveDraft?.collection ?? 'Household'}
              maxLength={100}
              onChange={(e) =>
                setSaveDraft((d) => (d ? { ...d, collection: e.target.value } : d))
              }
            />
          </label>
          {saveError && <p role="alert">{saveError}</p>}
          <div className="actions">
            <button
              disabled={saving || (reviewingClaim && !saveDraft?.answer.trim())}
              aria-label="Save on this device"
              aria-busy={saving}
            >
              {saving ? 'Saving…' : 'Save on this device'}
            </button>
            <button
              type="button"
              disabled={reviewingClaim && saving}
              onClick={closeSave}
            >
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
