import { useState } from 'react';
import { formatYear, toT } from '../lib/years';
import type { ComparePinControls } from './ComparisonPins';
import { explorationSelection, timeTicks } from './exploration';
import { LivingTimelineChart, timelineRegionId } from './LivingTimelineChart';
import type { RuntimePack as Pack, RuntimeCorpus, Subject } from './model';
import type { Location } from './navigation';
import { regionalCasePassages } from './regional-case-passages';
import { StoryPreview } from './StoryPreview';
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
  return (
    <section className="living-timeline" aria-label="Living timeline">
      <header className="exploration-heading">
        <div>
          <p className="eyebrow">
            {location.scale === 'world' ? '3300 BCE–2000 CE' : pack.title}
          </p>
          <h1 data-context-title tabIndex={-1}>
            Living timeline
          </h1>
        </div>
        <div className="exploration-heading-actions">
          <button
            className="comparison-invitation"
            onClick={() => compareWorld(year, selected?.id ?? null)}
          >
            Map this year ↗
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
              startLesson={year === 200 ? startLesson : undefined}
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
