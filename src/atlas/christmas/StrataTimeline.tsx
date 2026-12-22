import { useMemo, useRef, useState } from 'react';
import type { Source } from '../model';
import type { EvidenceGrade, StrataMark, StrataStrand } from '../christmas-model';
import { ChristmasCitations, EvidenceBadge } from './EvidenceBadge';

const STRANDS: { id: StrataStrand; label: string; tone: string }[] = [
  { id: 'calendar', label: 'Date & calendar', tone: 'sky' },
  { id: 'images', label: 'Picturing the birth', tone: 'gilt' },
  { id: 'feast', label: 'Feast & misrule', tone: 'evergreen' },
  { id: 'gifts', label: 'Gift-bringers', tone: 'madder' },
  { id: 'tree', label: 'Greenery & tree', tone: 'evergreen' },
  { id: 'music', label: 'Music & broadcast', tone: 'sky' },
  { id: 'law', label: 'Law & conflict', tone: 'madder' },
];

const AXIS_TICKS = [1, 400, 800, 1200, 1600, 1800, 2000];

function percentForYear(year: number) {
  return 2 + ((Math.max(1, Math.min(2000, year)) - 1) / 1999) * 95;
}

export function StrataTimeline({
  marks,
  sources,
  onJumpRoom,
}: {
  marks: StrataMark[];
  sources: Source[];
  onJumpRoom: (roomId: string) => void;
}) {
  const board = useRef<HTMLDivElement>(null);
  const [strandFilter, setStrandFilter] = useState<StrataStrand | 'all'>('all');
  const [gradeFilter, setGradeFilter] = useState<EvidenceGrade | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(marks[0]?.id ?? '');

  const visibleMarks = useMemo(
    () =>
      marks.filter(
        (mark) =>
          (strandFilter === 'all' || mark.strand === strandFilter) &&
          (gradeFilter === 'all' || mark.grade === gradeFilter),
      ),
    [marks, strandFilter, gradeFilter],
  );

  const selected =
    visibleMarks.find((mark) => mark.id === selectedId) ?? visibleMarks[0] ?? null;

  const after1800Count = marks.filter((m) => m.year >= 1800).length;
  const after1800Pct = Math.round((after1800Count / Math.max(1, marks.length)) * 100);

  return (
    <section id="strata" className="xmas-strata" aria-labelledby="xmas-strata-heading">
      <header className="xmas-section-head">
        <p className="xmas-eyebrow">Visual spine · Linear scale · 1–2000 CE</p>
        <h2 id="xmas-strata-heading">When each custom is first recorded</h2>
        <p className="xmas-lead">
          Read the horizontal ruler left to right on an undistorted 2,000-year scale.
          Notice the surprise on the right edge: <strong>{after1800Count}</strong> of
          these <strong>{marks.length}</strong> milestones ({after1800Pct}%) first are
          recorded from <strong>1800 CE</strong>. Select any mark to inspect its source
          and jump to its room.
        </p>
      </header>

      <div className="xmas-strata-filters" aria-label="Filter timeline">
        <label>
          Strand
          <select
            value={strandFilter}
            onChange={(event) =>
              setStrandFilter(event.target.value as StrataStrand | 'all')
            }
          >
            <option value="all">All 7 strands ({marks.length})</option>
            {STRANDS.map((strand) => (
              <option key={strand.id} value={strand.id}>
                {strand.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Evidence grade
          <select
            value={gradeFilter}
            onChange={(event) =>
              setGradeFilter(event.target.value as EvidenceGrade | 'all')
            }
          >
            <option value="all">All grades</option>
            <option value="documented">● Documented</option>
            <option value="debated">◐ Debated</option>
            <option value="tradition">○ Tradition</option>
            <option value="not-supported">✕ Not supported</option>
          </select>
        </label>
        <label>
          Milestone
          <select
            value={selected?.id ?? ''}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={!selected}
          >
            {[...visibleMarks]
              .sort((a, b) => a.year - b.year)
              .map((mark) => (
                <option key={mark.id} value={mark.id}>
                  {mark.yearLabel} · {mark.title}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="actions">
        <button onClick={() => board.current?.scrollTo({ left: 0 })}>
          Start at 1 CE
        </button>
        <button
          onClick={() => {
            if (board.current) board.current.scrollLeft = board.current.scrollWidth;
          }}
        >
          Jump to 1800–2000 CE →
        </button>
      </div>
      {!selected && (
        <p role="status">No milestones match. Choose another grade or strand.</p>
      )}
      <div
        ref={board}
        className="xmas-strata-board"
        role="region"
        aria-label="Linear timeline across seven strands from 1 to 2000 CE"
      >
        <div className="xmas-strata-axis" aria-hidden="true">
          <div className="xmas-strata-label-col">Strand</div>
          <div className="xmas-strata-track-col">
            <div
              className="xmas-strata-cluster-band"
              style={{
                left: `${percentForYear(1800)}%`,
                width: `${percentForYear(2000) - percentForYear(1800) + 2}%`,
              }}
            >
              <span>1800–2000 surge</span>
            </div>
            {AXIS_TICKS.map((tick) => (
              <span
                key={tick}
                className="xmas-strata-tick"
                style={{ left: `${percentForYear(tick)}%` }}
              >
                {tick === 1 ? '1 CE' : tick}
              </span>
            ))}
          </div>
        </div>

        {STRANDS.filter(
          (strand) => strandFilter === 'all' || strand.id === strandFilter,
        ).map((strand) => {
          const rowMarks = visibleMarks.filter((mark) => mark.strand === strand.id);
          return (
            <div key={strand.id} className="xmas-strata-row">
              <div className="xmas-strata-label-col">{strand.label}</div>
              <div className="xmas-strata-track-col">
                <span className="xmas-strata-baseline" aria-hidden="true" />
                {rowMarks.map((mark) => {
                  const isActive = selected?.id === mark.id;
                  return (
                    <button
                      key={mark.id}
                      type="button"
                      className={`xmas-strata-dot xmas-strata-dot--${mark.grade} xmas-tone--${strand.tone}${isActive ? ' is-selected' : ''}`}
                      style={{ left: `${percentForYear(mark.year)}%` }}
                      aria-pressed={isActive}
                      aria-label={`${mark.yearLabel}: ${mark.title} (${mark.grade})`}
                      onClick={() => setSelectedId(mark.id)}
                    >
                      <span aria-hidden="true">
                        {mark.grade === 'documented'
                          ? '●'
                          : mark.grade === 'debated'
                            ? '◐'
                            : mark.grade === 'tradition'
                              ? '○'
                              : '✕'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {selected && (
        <article className="xmas-strata-detail" aria-live="polite">
          <div className="xmas-strata-detail-head">
            <div>
              <p className="xmas-eyebrow">
                {selected.yearLabel} ·{' '}
                {STRANDS.find((s) => s.id === selected.strand)?.label}
              </p>
              <h3>{selected.title}</h3>
            </div>
            <EvidenceBadge grade={selected.grade} />
          </div>
          <p>{selected.summary}</p>
          <ChristmasCitations citations={selected.citations} sources={sources} />
          <div className="xmas-strata-detail-actions">
            <button
              type="button"
              className="xmas-btn-primary"
              onClick={() => onJumpRoom(selected.roomId)}
            >
              Read in {selected.roomId.replace('room-', 'Room ')} →
            </button>
          </div>
        </article>
      )}
    </section>
  );
}
