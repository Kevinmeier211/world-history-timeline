import { type Ref, useLayoutEffect, useMemo, useRef } from 'react';
import { lesson200 } from './lesson-200';
import { answerLimit, type useLessonDraft } from './use-lesson-draft';
import { MediaFigure, ObjectImage, type InspectionHandle } from './MediaFigure';
import type { RuntimeCorpus } from './model';
import { initialLocation, locationQuery, worldContext } from './navigation';
import { useSubjectMedia } from './useMediaDetails';
import './lesson.css';

type LessonObject =
  typeof lesson200.watchtower | typeof lesson200.temple | typeof lesson200.transfer;

function LessonImage({
  inspectionRef,
  evidence,
  corpus,
}: {
  inspectionRef?: Ref<InspectionHandle>;
  evidence: LessonObject;
  corpus: RuntimeCorpus;
}) {
  const subject = corpus.subjects.find((entry) => entry.id === evidence.subjectId);
  const media = useMemo(
    () => corpus.media.filter((entry) => subject?.objectIds.includes(entry.id)),
    [corpus.media, subject],
  );
  const object = media.find((entry) => entry.id === evidence.objectId);
  const details = useSubjectMedia(corpus, evidence.subjectId, media);
  if (!object) return <p role="status">The object image is unavailable.</p>;
  const record =
    details.status === 'ready' && details.media.find((entry) => entry.id === object.id);
  return (
    <MediaFigure
      object={object}
      observationOnly
      inspectionRef={inspectionRef}
      details={
        details.status === 'ready'
          ? record
            ? { status: 'ready', object: record }
            : { status: 'loading', retry: details.retry }
          : details
      }
    />
  );
}

function MuseumReading({
  evidence,
  corpus,
}: {
  evidence: LessonObject;
  corpus: RuntimeCorpus;
}) {
  const object = corpus.media.find((entry) => entry.id === evidence.objectId);
  const subject = corpus.subjects.find((entry) => entry.id === evidence.subjectId);
  const source = corpus.sources.find((entry) => entry.id === evidence.citation.source);
  return (
    <div className="lesson-evidence">
      {object && (
        <dl className="lesson-dates">
          {subject && (
            <div>
              <dt>The period</dt>
              <dd>{subject.interval.label}</dd>
            </div>
          )}
          <div>
            <dt>This object</dt>
            <dd>{object.date.label}</dd>
          </div>
        </dl>
      )}
      <p>
        <strong>Museum interpretation · Atlas paraphrase</strong>
      </p>
      <p>{evidence.interpretation}</p>
      <p className="scope-note">
        {source?.url ? (
          <a href={source.url} target="_blank" rel="noreferrer">
            {source.title} at The Met ↗
          </a>
        ) : (
          <>The Metropolitan Museum of Art</>
        )}
        <br />
        {evidence.citation.locator}
      </p>
      {object && (
        <p className="scope-note">
          {object.credit} {object.rights}
        </p>
      )}
    </div>
  );
}

export function Lesson200({
  corpus,
  revisit,
  draft,
  saved,
  showMap,
  onClose,
  onSave,
  openNotebook,
  onReady,
}: {
  corpus: RuntimeCorpus;
  revisit?: boolean;
  draft: ReturnType<typeof useLessonDraft>;
  saved: boolean;
  showMap: () => void;
  onClose: () => void;
  onSave: (claim: string) => void;
  openNotebook: () => void;
  onReady: () => void;
}) {
  const { claim, stored, change } = draft;
  const field = useRef<HTMLTextAreaElement>(null);
  const tower = useRef<InspectionHandle>(null);
  const model = useRef<InspectionHandle>(null);
  const pair = [
    {
      evidence: lesson200.watchtower,
      name: 'Han watchtower',
      place: 'China',
    },
    {
      evidence: lesson200.temple,
      name: 'Colima model',
      place: 'Western Mexico',
    },
  ];
  const notebookAction = saved ? 'View saved claim' : 'View Notebook';
  const mapHref = locationQuery(worldContext(initialLocation));
  useLayoutEffect(onReady, [onReady]);

  return (
    <article className="lesson-200">
      <header className="lesson-heading">
        <div className="lesson-links">
          <button onClick={onClose}>← Atlas</button>
          <a href="?print=lesson-200" target="_blank" rel="noreferrer">
            Print activity ↗
          </a>
        </div>
        <p className="eyebrow">
          {revisit
            ? 'Revisit your reasoning'
            : `Guided activity · About ${lesson200.durationMinutes} minutes`}
        </p>
        <h1 data-reading-title tabIndex={-1}>
          {revisit ? 'Try the same method on a new object' : lesson200.title}
        </h1>
        <p>
          {revisit
            ? lesson200.revisitPrompt
            : 'Look at the tower and under the Colima roof. What shapes do you see?'}
        </p>
      </header>

      {revisit ? (
        <section className="lesson-panel" aria-label="Well-head model">
          <LessonImage evidence={lesson200.transfer} corpus={corpus} />
          <div>
            <h2>Look at the well-head model</h2>
            <p>{lesson200.transfer.observationPrompt}</p>
            <details>
              <summary>Read the museum’s interpretation</summary>
              <MuseumReading evidence={lesson200.transfer} corpus={corpus} />
            </details>
            <button onClick={openNotebook}>Open Notebook to revise</button>
          </div>
        </section>
      ) : (
        <>
          <section className="lesson-objects" aria-label="Compare the two models">
            <div className="lesson-pair">
              {pair.map(({ evidence, name, place }) => (
                <div key={evidence.objectId}>
                  <LessonImage
                    evidence={evidence}
                    corpus={corpus}
                    inspectionRef={evidence === lesson200.watchtower ? tower : model}
                  />
                  <h2>{name}</h2>
                  <p>
                    {place}
                    <br />
                    {corpus.media.find((m) => m.id === evidence.objectId)?.date.label}
                  </p>
                </div>
              ))}
            </div>
            <p className="scope-note">
              Both catalogue ranges include 200 CE. Neither object can be dated to that
              exact year here.
            </p>
            <details>
              <summary>Places, periods and the map</summary>
              {lesson200.places.map((place) => (
                <p key={place}>{place}</p>
              ))}
              <p>{lesson200.intro}</p>
              <a
                href={mapHref}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                    return;
                  event.preventDefault();
                  showMap();
                }}
              >
                Show these on the map
              </a>
            </details>
            <details>
              <summary>Read the museum’s interpretations and credits</summary>
              <h3>Han watchtower</h3>
              <MuseumReading evidence={lesson200.watchtower} corpus={corpus} />
              <h3>Colima model</h3>
              <MuseumReading evidence={lesson200.temple} corpus={corpus} />
            </details>
          </section>
          <section className="lesson-response" aria-labelledby="lesson-claim">
            <h2 id="lesson-claim">Make a claim from the evidence</h2>
            <ol className="lesson-prompts">
              <li>
                <strong>Observe.</strong> Use one visible detail from each model.
              </li>
              <li>
                <strong>Interpret.</strong> {lesson200.interpretationPrompt}
              </li>
              <li>
                <strong>Name a limit.</strong> {lesson200.limitPrompt}
              </li>
            </ol>
            <div className="lesson-recheck">
              {pair.map(({ evidence, name }) => {
                const object = corpus.media.find((m) => m.id === evidence.objectId);
                return (
                  object && (
                    <button
                      key={object.id}
                      type="button"
                      aria-label={`Inspect again: ${name}`}
                      onClick={(event) => {
                        event.currentTarget.focus({ preventScroll: true });
                        const inspector =
                          evidence === lesson200.watchtower ? tower : model;
                        inspector.current?.open();
                      }}
                    >
                      <ObjectImage object={object} thumb fallbackControls={false} />
                      <span>{name}</span>
                    </button>
                  )
                );
              })}
            </div>
            <p className="sr-only" id="lesson-claim-prompt">
              {lesson200.claimPrompt}
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (claim.trim()) onSave(claim);
              }}
            >
              <label htmlFor="lesson-answer">Your two sentences</label>
              <textarea
                id="lesson-answer"
                aria-describedby="lesson-claim-prompt"
                rows={4}
                maxLength={answerLimit}
                ref={field}
                required
                value={claim}
                onChange={(event) => change(event.target.value)}
              />
              <p className="draft-status" role="status">
                {saved
                  ? 'Saved on this device'
                  : !stored
                    ? 'This tab can’t keep a draft after reload. Copy your answer before leaving.'
                    : claim
                      ? 'Draft kept in this tab'
                      : 'Save when you’re ready to keep this in your Notebook.'}
              </p>
              <div className="actions">
                {!stored && (
                  <button
                    type="button"
                    onClick={() => {
                      field.current?.focus();
                      field.current?.select();
                    }}
                  >
                    Select text
                  </button>
                )}
                {!saved && (
                  <button className="active" disabled={!claim.trim()}>
                    Save to Notebook
                  </button>
                )}
                <button
                  type="button"
                  aria-label={notebookAction}
                  onClick={openNotebook}
                >
                  {notebookAction}
                </button>
              </div>
            </form>
            <details>
              <summary>Check your reasoning</summary>
              <ul>
                {lesson200.checkPrompts.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {claim.trim() ? (
                <p>{lesson200.sample}</p>
              ) : (
                <p>Try your own claim to reveal an example.</p>
              )}
            </details>
          </section>
        </>
      )}
    </article>
  );
}
