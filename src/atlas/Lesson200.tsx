import { useLayoutEffect, useMemo, useState } from 'react';
import { lesson200 } from './lesson-200';
import { MediaFigure, ObjectImage } from './MediaFigure';
import type { RuntimeCorpus } from './model';
import { initialLocation, locationQuery, worldContext } from './navigation';
import { useSubjectMedia } from './useMediaDetails';
import './lesson.css';

type LessonObject =
  typeof lesson200.watchtower | typeof lesson200.temple | typeof lesson200.transfer;

function LessonImage({
  evidence,
  corpus,
}: {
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

function PairImages({ corpus }: { corpus: RuntimeCorpus }) {
  return (
    <div className="lesson-pair" aria-label="Objects side by side">
      {[lesson200.watchtower, lesson200.temple].map(({ objectId }) => {
        const object = corpus.media.find((entry) => entry.id === objectId);
        return object ? (
          <figure key={object.id}>
            <ObjectImage object={object} thumb description="" />
            <figcaption>{object.title}</figcaption>
          </figure>
        ) : null;
      })}
    </div>
  );
}

export function Lesson200({
  corpus,
  revisit,
  onClose,
  onSave,
  openNotebook,
  onReady,
}: {
  corpus: RuntimeCorpus;
  revisit?: boolean;
  onClose: () => void;
  onSave: (claim: string) => void;
  openNotebook: () => void;
  onReady: () => void;
}) {
  const [claim, setClaim] = useState('');
  const mapHref = locationQuery(worldContext(initialLocation));
  useLayoutEffect(onReady, [onReady]);

  return (
    <article className="lesson-200">
      <header className="lesson-heading">
        <div className="lesson-links">
          <button onClick={onClose}>← Back to the atlas</button>
          <a href="?print=lesson-200" target="_blank" rel="noreferrer">
            Print the activity ↗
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
        {!revisit && (
          <>
            <p className="lesson-places">
              {lesson200.places.map((place) => (
                <span key={place}>{place}</span>
              ))}
            </p>
            <ul className="lesson-questions">
              {lesson200.questions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
            <p>{lesson200.sitting}</p>
          </>
        )}
        <p>{revisit ? lesson200.revisitPrompt : lesson200.intro}</p>
        {!revisit && (
          <p>
            <a href={mapHref}>Show these on the map</a>
          </p>
        )}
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
          <section className="lesson-panel" aria-labelledby="lesson-watchtower">
            <LessonImage evidence={lesson200.watchtower} corpus={corpus} />
            <div>
              <h2 id="lesson-watchtower">Look at the watchtower</h2>
              <p>{lesson200.watchtower.observationPrompt}</p>
              <details>
                <summary>Read the museum’s interpretation</summary>
                <MuseumReading evidence={lesson200.watchtower} corpus={corpus} />
              </details>
            </div>
          </section>
          <section className="lesson-panel" aria-labelledby="lesson-temple">
            <LessonImage evidence={lesson200.temple} corpus={corpus} />
            <div>
              <h2 id="lesson-temple">Look at the Colima model</h2>
              <p>{lesson200.temple.observationPrompt}</p>
              <details>
                <summary>Read the museum’s interpretation</summary>
                <MuseumReading evidence={lesson200.temple} corpus={corpus} />
              </details>
            </div>
          </section>
          <section className="lesson-response" aria-labelledby="lesson-claim">
            <h2 id="lesson-claim">Make a claim from the evidence</h2>
            <PairImages corpus={corpus} />
            <ol className="lesson-prompts">
              <li>
                <strong>Observe.</strong> {lesson200.watchtower.observationPrompt}{' '}
                {lesson200.temple.observationPrompt}
              </li>
              <li>
                <strong>Interpret.</strong> {lesson200.interpretationPrompt}
              </li>
              <li>
                <strong>Name a limit.</strong> {lesson200.limitPrompt}
              </li>
            </ol>
            <p id="lesson-claim-prompt">{lesson200.claimPrompt}</p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (claim.trim()) onSave(claim.trim());
              }}
            >
              <label htmlFor="lesson-answer">Your two sentences</label>
              <textarea
                id="lesson-answer"
                aria-describedby="lesson-claim-prompt"
                rows={4}
                maxLength={2000}
                required
                value={claim}
                onChange={(event) => setClaim(event.target.value)}
              />
              <div className="actions">
                <button className="active" disabled={!claim.trim()}>
                  Save my claim
                </button>
                <button type="button" onClick={openNotebook}>
                  Open Notebook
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
