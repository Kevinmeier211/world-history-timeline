import type {
  MediaSummary,
  RuntimePack as Pack,
  RuntimeCorpus,
  Subject,
} from './model';
import { caseLocation, type Location } from './navigation';
import { includesYear } from './chronology';
import { formatYear } from '../lib/years';
import { ObjectImage } from './MediaFigure';
import { storySelection } from './story-selection';
import './story-gallery.css';

function ImageProvenance({
  object,
  corpus,
}: {
  object: MediaSummary;
  corpus: RuntimeCorpus;
}) {
  const source = corpus.sources.find((source) => source.id === object.source);
  return (
    <details className="story-image-credit">
      <summary>Image &amp; source</summary>
      <p>{object.title}</p>
      <p>{object.credit}</p>
      <p>{object.rights}</p>
      {object.licenseUrl && (
        <a href={object.licenseUrl} target="_blank" rel="noreferrer">
          Image licence ↗
        </a>
      )}
      {source?.url && (
        <a href={source.url} target="_blank" rel="noreferrer">
          {source.institution} · original record ↗
        </a>
      )}
    </details>
  );
}
export function StoryGallery({
  corpus,
  location,
  pack,
  openSubject,
  openPack,
  openChristmas,
  changeScope,
}: {
  corpus: RuntimeCorpus;
  location: Location;
  pack: Pack;
  openSubject: (
    subject: Subject,
    object?: string,
    year?: number,
    options?: { section?: string },
  ) => void;
  openPack: (pack: Pack) => void;
  changeScope: (moment: boolean) => void;
  openChristmas?: (track?: 'full' | 'family') => void;
}) {
  const allHistory = location.scale === 'world';
  const selection = storySelection(
    corpus,
    allHistory ? null : pack.id,
    location.region,
  );
  const moment = location.storyMoment === true;
  const entries = moment
    ? selection.entries.filter(({ subject }) =>
        includesYear(subject.interval, location.year),
      )
    : selection.entries;
  const featured = moment
    ? entries
        .filter((entry) => entry.object)
        .sort(
          (a, b) =>
            Number(b.subject.id === location.preview) -
            Number(a.subject.id === location.preview),
        )
    : selection.featured;
  const [first, ...rest] = featured;
  const opensAt = (subject: Subject) => {
    const chapter = subject.packs.includes(location.pack)
      ? pack
      : corpus.packs.find((entry) => entry.id === subject.packs[0]);
    return formatYear(caseLocation(location, subject, chapter).year);
  };
  return (
    <section className="story-gallery" aria-label="Stories and objects">
      <header className="story-gallery-intro">
        <p className="eyebrow">
          {allHistory ? '3300 BCE — 2000 CE' : pack.title}
          {location.region !== 'all' && ` · ${location.region}`}
        </p>
        <h1 data-context-title tabIndex={-1}>
          {allHistory ? 'A world made by people.' : 'Find a story. Look closer.'}
        </h1>
        <p>
          {moment
            ? 'Cases whose dates include ' +
              formatYear(location.year) +
              '. Object dates may differ.'
            : 'Browsing ' +
              (allHistory ? 'all chapters' : 'the whole chapter') +
              ' across dates. Your timeline is at ' +
              formatYear(location.year) +
              '.'}
          {first && (
            <>
              {' '}
              The featured case opens at <strong>{opensAt(first.subject)}</strong>.
            </>
          )}
        </p>
        <div className="actions" role="group" aria-label="Story dates">
          <button aria-pressed={moment} onClick={() => changeScope(true)}>
            Around {formatYear(location.year)}
          </button>
          <button aria-pressed={!moment} onClick={() => changeScope(false)}>
            {allHistory
              ? 'All chapters'
              : 'Entire chapter · ' +
                formatYear(pack.start) +
                '–' +
                formatYear(pack.end)}
          </button>
        </div>
      </header>
      {first?.object && (
        <article className="story-feature" data-subject={first.subject.id}>
          <div className="story-feature-image">
            <button
              className="story-image-button"
              aria-label={`Look closer: ${first.subject.name}`}
              onClick={() => openSubject(first.subject, first.object!.id)}
            >
              <ObjectImage
                object={first.object}
                thumb
                priority
                fallbackControls={false}
              />
              <span>Look closer →</span>
            </button>
            <ImageProvenance object={first.object} corpus={corpus} />
          </div>
          <div className="story-feature-reading">
            <p className="eyebrow">Start here · {first.subject.region}</p>
            <h2>{first.subject.question}</h2>
            <p className="story-feature-name">
              {first.subject.name} · {first.subject.interval.label}
            </p>
            <p>{first.subject.summary}</p>
            <p className="story-object-date">
              <strong>Pictured:</strong> {first.object.date.label}
            </p>
            <button
              className="story-read-button"
              onClick={() => openSubject(first.subject, first.object!.id)}
            >
              Read this case at {opensAt(first.subject)} →
            </button>
          </div>
        </article>
      )}
      {rest.length > 0 && (
        <section className="story-shelf" aria-labelledby="story-shelf-title">
          <div className="story-shelf-intro">
            <h2 id="story-shelf-title">Where will you look next?</h2>
            <p>Different places and dates. Open a case to read its sources.</p>
          </div>
          <div className="story-card-grid">
            {rest.map(({ subject, object }) => (
              <article
                className="story-card"
                key={subject.id}
                data-subject={subject.id}
              >
                <button
                  className="story-image-button"
                  aria-label={`Explore ${subject.name}`}
                  onClick={() => openSubject(subject, object!.id)}
                >
                  <ObjectImage object={object!} thumb fallbackControls={false} />
                </button>
                <div className="story-card-reading">
                  <p className="eyebrow">{subject.region}</p>
                  <h3>
                    <button onClick={() => openSubject(subject, object!.id)}>
                      {subject.question} <span aria-hidden="true">→</span>
                    </button>
                  </h3>
                  <p>
                    {subject.name} · Opens at {opensAt(subject)}
                  </p>
                  <p className="story-object-date">Pictured: {object!.date.label}</p>
                  <ImageProvenance object={object!} corpus={corpus} />
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {allHistory && (
        <section className="story-chapters" aria-labelledby="story-chapters-title">
          <h2 id="story-chapters-title">Choose a chapter</h2>
          <div>
            {corpus.packs.map((chapter, index) => (
              <button key={chapter.id} onClick={() => openPack(chapter)}>
                <span className="eyebrow">Chapter {index + 1}</span>
                <strong>{chapter.title}</strong>
                <span>
                  {formatYear(chapter.start)} — {formatYear(chapter.end)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      <details className="story-directory">
        <summary>Browse all {entries.length} cases in this selection</summary>
        <div>
          {entries.map(({ subject, passage }) => (
            <button
              key={subject.id}
              onClick={() =>
                openSubject(
                  subject,
                  undefined,
                  undefined,
                  passage ? { section: passage.section } : undefined,
                )
              }
            >
              <strong>{subject.name}</strong>
              <span>
                {subject.interval.label} · {subject.region}
              </span>
              {passage && (
                <>
                  <span>Related reading · {passage.label}</span>
                  <span>{subject.place}</span>
                  <span>Map · {subject.geographicPrecision}</span>
                </>
              )}
            </button>
          ))}
        </div>
      </details>
      {!entries.length && (
        <p>
          {moment
            ? 'No matching cases at this date. Try the broader selection.'
            : 'No cases match this chapter and region. Choose another selection.'}
        </p>
      )}
      {openChristmas && (
        <aside className="story-exhibition-banner" aria-label="Special exhibition">
          <div>
            <p className="eyebrow">Special exhibition · 1–2000 CE · 34 museum plates</p>
            <h2>A History of Christmas: how a festival was assembled</h2>
            <p>
              Follow ten rooms of primary objects—from an Ethiopian Gospel folio and the
              354 CE Roman calendar to Jan Steen, Harriet Jacobs, and giant star
              lanterns in Pampanga.
            </p>
          </div>
          <div className="actions">
            <button className="story-read-button" onClick={() => openChristmas('full')}>
              Enter the exhibition →
            </button>
            <button onClick={() => openChristmas('family')}>
              12-minute family walk
            </button>
          </div>
        </aside>
      )}
    </section>
  );
}
