import { useRef, useState } from 'react';
import { formatYear } from '../lib/years';
import {
  coverageGap,
  distanceFromInterval,
  includesYear,
  nearbyDateLabel,
  nearbyYearLimit,
} from './chronology';
import { ComparePinButton, type ComparePinControls } from './ComparisonPins';
import { explorationObject, regionalStartingPoints } from './exploration';
import { dateMeaningLabel, intervalKind } from './interval-kind';
import { ObjectImage } from './MediaFigure';
import {
  regions,
  type HistoricalContext,
  type RuntimeCorpus,
  type Region,
  type Subject,
} from './model';
import type { Location } from './navigation';
import { TimelineCaseMarks } from './TimelineCaseMarks';
import {
  FrameNotes,
  TimelineFrames,
  TimelineGrid,
  type TimelineAxis,
} from './TimelineFrames';

export function timelineRegionId(region: Region) {
  return `timeline-${region.toLowerCase().replace(/[^a-z]+/g, '-')}`;
}

export function LivingTimelineChart({
  corpus,
  available,
  axis,
  location,
  year,
  selected,
  openSubject,
  previewSubject,
  pins,
}: {
  corpus: RuntimeCorpus;
  available: Subject[];
  axis: TimelineAxis;
  location: Location;
  year: number;
  selected?: Subject;
  openSubject: (subject: Subject) => void;
  previewSubject: (id: string) => void;
  pins?: ComparePinControls;
}) {
  const [showAll, setShowAll] = useState(false);
  const [openRegions, setOpenRegions] = useState<Region[]>([]);
  const [frameNotes, setFrameNotes] = useState<HistoricalContext[] | null>(null);
  const frameTrigger = useRef<HTMLButtonElement>(null);
  const starting = regionalStartingPoints(available, year);
  const rows = regions
    .filter((region) => location.region === 'all' || location.region === region)
    .map((region) => {
      const all = available
        .filter((subject) => subject.region === region)
        .sort(
          (a, b) =>
            (a.interval.start ?? a.interval.end ?? Infinity) -
              (b.interval.start ?? b.interval.end ?? Infinity) ||
            a.name.localeCompare(b.name),
        );
      const active = all.filter((subject) => includesYear(subject.interval, year));
      const near =
        selected?.region === region &&
        distanceFromInterval(selected.interval, year) <= nearbyYearLimit
          ? selected
          : starting.find((subject) => subject.region === region);
      const cases =
        location.scale !== 'local' && active.length
          ? active.slice(0, 4)
          : near
            ? [near]
            : [];
      const frames = corpus.contexts?.filter((frame) => frame.region === region) ?? [];
      return {
        region,
        all,
        cases,
        frames,
        covered:
          cases.length > 0 ||
          frames.some((frame) => includesYear(frame.interval, year)),
      };
    });
  const caseCount = rows.reduce((count, row) => count + row.cases.length, 0);
  const availableCount = rows.reduce((count, row) => count + row.all.length, 0);
  const renderCase = (subject: Subject) => (
    <div key={subject.id} className="living-case">
      <LivingCaseTrack
        subject={subject}
        corpus={corpus}
        year={year}
        axis={axis}
        selected={subject.id === selected?.id}
        previewSubject={previewSubject}
      />
      {pins && <ComparePinButton subject={subject} pins={pins} />}
    </div>
  );
  return (
    <section
      className="living-chart"
      data-chart-scale={location.scale}
      aria-label="Case studies and wider frames on a proportional time axis"
    >
      <div className="living-legend">
        <p>
          The vertical line marks <strong>{formatYear(year)}</strong>.
        </p>
        <ul aria-label="Timeline legend">
          <li className="legend-frame">Wider frame</li>
          <li className="legend-case">Case study</li>
          <li className="legend-approximate">Approximate dates</li>
          <li className="legend-event-window">Possible date of one event</li>
          <li className="legend-rival-dates">Competing date estimates</li>
          <li className="legend-gap">Not yet covered</li>
        </ul>
      </div>
      {availableCount > caseCount && (
        <button
          className="living-show-all"
          aria-expanded={showAll}
          onClick={() => {
            if (showAll) setOpenRegions([]);
            setShowAll(!showAll);
          }}
        >
          {showAll
            ? 'Show regional starting points'
            : `Browse all ${availableCount} case studies in this view`}
        </button>
      )}
      <div className="living-axis">
        <span>Places &amp; people</span>
        <div>
          {axis.ticks.map((tick) => (
            <span key={tick} style={{ left: `${axis.position(tick)}%` }}>
              {formatYear(tick)}
            </span>
          ))}
        </div>
      </div>
      {rows.map(({ region, cases, all, frames, covered }) => {
        const expanded = showAll || openRegions.includes(region);
        const id = timelineRegionId(region);
        return (
          <section
            key={region}
            className="living-region"
            data-region={region}
            aria-labelledby={id}
          >
            <header className="living-region-heading">
              <h2 id={id} tabIndex={-1}>
                {region}
              </h2>
              {!showAll && all.length > cases.length && (
                <button
                  className="living-expand-region"
                  aria-controls={`${id}-cases`}
                  aria-expanded={expanded}
                  aria-label={
                    expanded
                      ? `Show fewer cases in ${region}`
                      : `Browse ${all.length} cases in ${region}`
                  }
                  onClick={() =>
                    setOpenRegions((current) =>
                      expanded
                        ? current.filter((item) => item !== region)
                        : [...current, region],
                    )
                  }
                >
                  {expanded ? 'Show fewer' : `${all.length} cases`}
                </button>
              )}
            </header>
            {(covered || expanded || location.scale === 'world') && (
              <TimelineFrames
                frames={frames}
                year={year}
                axis={axis}
                openNotes={(notes, trigger) => {
                  frameTrigger.current = trigger;
                  setFrameNotes(notes);
                }}
              />
            )}
            {!covered && (
              <p className="living-coverage coverage-gap" data-region={region}>
                {coverageGap}
              </p>
            )}
            <div id={`${id}-cases`}>{(expanded ? all : cases).map(renderCase)}</div>
          </section>
        );
      })}
      <FrameNotes
        corpus={corpus}
        frames={frameNotes}
        openSubject={(subject) => {
          frameTrigger.current = null;
          openSubject(subject);
        }}
        close={() => {
          frameTrigger.current?.focus({ preventScroll: true });
          frameTrigger.current = null;
          setFrameNotes(null);
        }}
      />
    </section>
  );
}

function LivingCaseTrack({
  subject,
  corpus,
  axis,
  year,
  selected,
  previewSubject,
}: {
  subject: Subject;
  corpus: RuntimeCorpus;
  axis: TimelineAxis;
  year: number;
  selected: boolean;
  previewSubject: (id: string) => void;
}) {
  const object = explorationObject(subject, corpus.media);
  const kind = intervalKind(subject.interval);
  const { precision } = subject.interval;
  const nearby = nearbyDateLabel(subject.interval, year);
  return (
    <button
      className="living-track"
      data-subject={subject.id}
      data-region={subject.region}
      aria-pressed={selected}
      onClick={() => previewSubject(subject.id)}
    >
      <span className="living-label">
        {object && (
          <span className="living-thumb">
            <ObjectImage
              object={object}
              thumb
              fallbackControls={false}
              description=""
            />
          </span>
        )}
        <span>
          <small>{subject.region}</small>
          <strong>{subject.name}</strong>
          <small>
            {subject.interval.label}
            {precision === 'disputed' && <span aria-hidden="true"> ?</span>}
            <span className="sr-only">. Date precision: {precision}.</span>
            {kind === 'open-ended' && (
              <span className="sr-only"> No end date assigned.</span>
            )}
          </small>
          {kind === 'undated' && (
            <small className="undated-chip">Undated: chronology under revision</small>
          )}
          {(kind === 'event-window' || kind === 'rival-dates') && (
            <small>{dateMeaningLabel(subject.interval)}</small>
          )}
          {nearby && <small>Nearby reading · {nearby}</small>}
        </span>
      </span>
      <span className="living-duration" aria-hidden="true">
        <TimelineGrid axis={axis} />
        <TimelineCaseMarks interval={subject.interval} axis={axis} year={year} />
      </span>
    </button>
  );
}
