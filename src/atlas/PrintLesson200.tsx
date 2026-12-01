import { useEffect } from 'react';
import type { Corpus, Media, Source, Subject } from './model';
import { lesson200 } from './lesson-200';
import { printMedia } from './print-media';

type LessonObject = typeof lesson200.watchtower | typeof lesson200.temple;

function ObjectCard({
  evidence,
  object,
  subject,
  source,
}: {
  evidence: LessonObject;
  object: Media;
  subject: Subject | undefined;
  source: Source | undefined;
}) {
  return (
    <figure className="lesson-print-object">
      <img src={printMedia(object.image)} alt={object.alt} />
      <figcaption>
        <h2>{object.title}</h2>
        <p>
          <strong>Object date</strong> {object.date.label}
          {subject && (
            <>
              <br />
              <strong>{subject.name}</strong> {subject.interval.label}
            </>
          )}
        </p>
        <p className="lesson-print-reference">
          {source && <a href={source.url}>{source.institution}</a>}
          {' · '}
          {evidence.citation.locator}
        </p>
      </figcaption>
    </figure>
  );
}

function ResponseSpace({ title, prompt }: { title: string; prompt: string }) {
  return (
    <section className="lesson-print-response">
      <h2>{title}</h2>
      <p>{prompt}</p>
      <div className="lesson-print-lines" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </section>
  );
}

export function PrintLesson200({ corpus }: { corpus: Corpus }) {
  useEffect(() => {
    document.title = `${lesson200.title} · Chronos Atlas worksheet`;
  }, []);
  const evidence = [lesson200.watchtower, lesson200.temple];
  const records = evidence.map((claim) => ({
    evidence: claim,
    object: corpus.media.find((object) => object.id === claim.objectId),
    subject: corpus.subjects.find((subject) => subject.id === claim.subjectId),
    source: corpus.sources.find((source) => source.id === claim.citation.source),
  }));
  const revisitObject = corpus.media.find(
    (object) => object.id === lesson200.transfer.objectId,
  );
  const revisitSource = corpus.sources.find(
    (source) => source.id === lesson200.transfer.citation.source,
  );

  return (
    <>
      <article className="print-page lesson-print" aria-labelledby="lesson-print-title">
        <header>
          <p>
            Chronos Atlas · Student worksheet · About {lesson200.durationMinutes}{' '}
            minutes
          </p>
          <h1 id="lesson-print-title">{lesson200.title}</h1>
          <p>{lesson200.intro}</p>
        </header>
        <p>
          Look at the photographs first. Describe one part of the tower and one detail
          beneath the Colima model's roof before reading the catalogue notes. The next
          page is the adult page. Finish this page first.
        </p>
        <div className="lesson-print-objects">
          {records.map(({ evidence, object, subject, source }) =>
            object ? (
              <ObjectCard
                key={object.id}
                evidence={evidence}
                object={object}
                subject={subject}
                source={source}
              />
            ) : (
              <p key={evidence.objectId} role="status">
                The photograph for this record is unavailable.
              </p>
            ),
          )}
        </div>
        <ResponseSpace
          title="Observe"
          prompt="What visible feature did you find on each model?"
        />
        <ResponseSpace title="Interpret" prompt={lesson200.interpretationPrompt} />
        <ResponseSpace title="Name a limit" prompt={lesson200.limitPrompt} />
        <footer className="lesson-print-footer">
          Student worksheet <span>1 / 2</span>
        </footer>
      </article>
      <article className="print-page lesson-print" aria-labelledby="lesson-print-guide">
        <header>
          <p>Chronos Atlas · Facilitator notes</p>
          <h2 id="lesson-print-guide">Guide the comparison</h2>
          <p>Keep this page aside until the learner has made a first attempt.</p>
        </header>
        <section>
          <h3>Catalogue notes</h3>
          {records.map(({ evidence, object }) => (
            <p key={evidence.objectId}>
              <strong>{object?.title ?? evidence.objectId}.</strong>{' '}
              {evidence.interpretation}
            </p>
          ))}
        </section>
        <section>
          <h3>What to look for</h3>
          <ul className="lesson-print-rubric">
            {lesson200.rubric.map((criterion) => (
              <li key={criterion}>{criterion}</li>
            ))}
          </ul>
        </section>
        <section>
          <h3>Example response</h3>
          <p>{lesson200.sample}</p>
        </section>
        <section>
          <h3>Return to the evidence later</h3>
          {revisitObject && (
            <figure className="lesson-print-transfer">
              <img src={printMedia(revisitObject.image)} alt={revisitObject.alt} />
              <figcaption>
                <p>
                  <strong>{revisitObject.title}</strong> · {revisitObject.date.label}
                </p>
                <p>{lesson200.revisitPrompt}</p>
                <p className="lesson-print-reference">
                  {revisitSource && (
                    <a href={revisitSource.url}>{revisitSource.institution}</a>
                  )}
                  {' · '}
                  {lesson200.transfer.citation.locator}
                </p>
                <p className="lesson-print-reference">
                  {revisitObject.credit} {revisitObject.rights}
                </p>
              </figcaption>
            </figure>
          )}
          <div className="lesson-print-lines" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </section>
        <section className="lesson-print-sources">
          <h3>Source records and photograph credits</h3>
          {records.map(({ evidence, object, source }) => (
            <div key={evidence.objectId}>
              <p>
                <strong>{source?.title ?? object?.title}</strong> ·{' '}
                {evidence.citation.locator}
              </p>
              {source && (
                <p>
                  <a href={source.url}>{source.url}</a>
                </p>
              )}
              {object && (
                <p>
                  {object.credit} {object.rights}
                </p>
              )}
            </div>
          ))}
        </section>
        <footer className="lesson-print-footer">
          Facilitator notes <span>2 / 2</span>
        </footer>
      </article>
    </>
  );
}
