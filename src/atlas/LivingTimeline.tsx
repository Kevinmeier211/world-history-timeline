import { useState } from 'react';
import { formatYear, toT } from '../lib/years';
import type { ComparePinControls } from './ComparisonPins';
import { explorationSelection, timeTicks } from './exploration';
import { LivingTimelineChart, timelineRegionId } from './LivingTimelineChart';
import type { RuntimePack as Pack, RuntimeCorpus, Subject } from './model';
import type { Location } from './navigation';
import { regionalCasePassages } from './regional-case-passages';
import { StoryPreview } from './StoryPreview';
import { ObjectImage } from './MediaFigure';
import { lesson200 } from './lesson-200';
import { TimeNavigator } from './TimeExplorer';

export function LivingTimeline({
  corpus,
  location,
  pack,
  openSubject,
  openPack,
  goYear,
  previewSubject,
  compareWorld,
  pins,
  startLesson,
  onTimePreview,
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
  goYear: (year: number) => void;
  previewSubject: (id: string) => void;
  compareWorld: (year: number, subject: string | null) => void;
  pins?: ComparePinControls;
  startLesson?: () => void;
  onTimePreview?: (year: number) => void;
}) {
  const [year, setYear] = useState(location.year);
  const available = corpus.subjects.filter(
    (subject) =>
      (location.scale === 'world' || subject.packs.includes(pack.id)) &&
      (location.region === 'all' || subject.region === location.region),
  );
  const selected = explorationSelection(corpus, available, year, location.preview);
  const passages = regionalCasePassages(
    corpus,
    location.scale === 'world' ? null : pack.id,
    location.region,
  );
  const window =
    location.scale === 'world'
      ? { start: -3300, end: 2000 }
      : (pack.displayWindow ?? { start: pack.start, end: pack.end });
  const ticks = timeTicks(window);
  const position = (value: number) =>
    (100 * (toT(value) - toT(window.start))) / (toT(window.end) - toT(window.start));
  const line = position(year);
  const opening =
    startLesson &&
    year === lesson200.year &&
    location.year === year &&
    !location.preview &&
    location.scale === 'era' &&
    location.region === 'all' &&
    !location.journey;
  const han = opening && available.find((s) => s.id === lesson200.watchtower.subjectId);

  return (
    <section className="living-timeline" aria-label="Living timeline">
      {opening && han && (
        <section className="model-opening" aria-label="Start with two objects">
          <div>
            <p className="eyebrow">Around 200 CE · Two building models</p>
            <h1 data-reading-title tabIndex={-1}>
              Does a small building have to be a toy?
            </h1>
          </div>
          <div className="opening-pair">
            {[lesson200.watchtower, lesson200.temple].map((example, index) => {
              const object = corpus.media.find((item) => item.id === example.objectId);
              const subject = available.find((item) => item.id === example.subjectId);
              if (!object || !subject) return null;
              return (
                <button
                  key={object.id}
                  onClick={() => openSubject(subject, object.id, year)}
                >
                  <ObjectImage
                    object={object}
                    thumb
                    priority
                    fallbackControls={false}
                  />
                  <strong>{index === 0 ? 'Han watchtower' : 'Colima model'}</strong>
                  <span>{object.date.label}</span>
                </button>
              );
            })}
          </div>
          <div>
            <div className="actions">
              <button className="active" onClick={startLesson}>
                Start the 8-minute lesson →
              </button>
              <button onClick={() => openSubject(han, undefined, year)}>
                Read Eastern Han
              </button>
            </div>
            <p className="scope-note">
              Object dates from The Met. A shared year does not establish contact.
            </p>
          </div>
        </section>
      )}
      <header className="exploration-heading">
        <div>
          <p className="eyebrow">
            {location.scale === 'world' ? '3300 BCE–2000 CE' : pack.title}
          </p>
          {opening && han ? (
            <h2>Living timeline</h2>
          ) : (
            <h1 data-context-title tabIndex={-1}>
              Living timeline
            </h1>
          )}
        </div>
        <div className="exploration-heading-actions">
          <button
            className="comparison-invitation"
            onClick={() => compareWorld(year, selected?.id ?? null)}
          >
            Map this year →
          </button>
        </div>
      </header>
      <TimeNavigator
        key={`${location.year}:${location.scale}:${pack.id}:${location.region}`}
        corpus={corpus}
        year={location.year}
        region={location.region}
        goYear={goYear}
        range={window}
        onPreview={(nextYear) => {
          setYear(nextYear);
          onTimePreview?.(nextYear);
        }}
      />
      <div className="living-workbench">
        {selected && (
          <aside className="living-preview" aria-label="Selected timeline story">
            <StoryPreview
              key={selected.id}
              corpus={corpus}
              subject={selected}
              year={year}
              openSubject={(subject, object) => openSubject(subject, object, year)}
              priority
              startLesson={year === 200 && !opening ? startLesson : undefined}
              locateRegion={timelineRegionId(selected.region)}
            />
          </aside>
        )}
        <LivingTimelineChart
          corpus={corpus}
          available={available}
          axis={{ window, ticks, position, line }}
          location={location}
          year={year}
          selected={selected}
          openSubject={(subject) => openSubject(subject, undefined, year)}
          previewSubject={previewSubject}
          pins={pins}
        />
      </div>
      {passages.size > 0 && (
        <section
          className="regional-case-passages"
          aria-label="Related regional readings"
        >
          <h2>Related regional readings</h2>
          {[...passages.values()].map((passage) => {
            const subject = corpus.subjects.find((s) => s.id === passage.subject);
            return (
              subject && (
                <div key={subject.id}>
                  <button
                    onClick={() =>
                      openSubject(subject, undefined, year, {
                        section: passage.section,
                      })
                    }
                  >
                    Read {passage.label}
                  </button>
                  <p>
                    {subject.name} · {subject.place}
                  </p>
                </div>
              )
            );
          })}
        </section>
      )}
      <nav className="living-chapters" aria-label="Explore chapters">
        {corpus.packs.map((chapter) => (
          <button
            key={chapter.id}
            aria-current={
              location.scale !== 'world' && chapter.id === pack.id ? 'true' : undefined
            }
            onClick={() => openPack(chapter)}
          >
            <small>
              {formatYear(chapter.start)}–{formatYear(chapter.end)}
            </small>
            <span>{chapter.title}</span>
          </button>
        ))}
      </nav>
    </section>
  );
}
