import { useState } from 'react';
import type { Source } from '../model';
import type { CalendarCommunity } from '../christmas-model';
import { ChristmasCitations, EvidenceBadge } from './EvidenceBadge';

const DRIFT_EPOCHS = [
  {
    label: '325 CE (Nicaea)',
    offset: 0,
    note: 'Julian calendar used across the Roman world; 0-day offset.',
  },
  {
    label: '1582 (Gregorian reform)',
    offset: 10,
    note: 'Pope Gregory XIII dropped 10 days in October 1582 to realign the spring equinox.',
  },
  {
    label: '1700–1799',
    offset: 11,
    note: 'Britain and its American colonies adopted the Gregorian calendar in 1752 (11-day shift).',
  },
  {
    label: '1800–1899',
    offset: 12,
    note: 'Gregorian skipped 1800 as a leap year; the gap widened to 12 days.',
  },
  {
    label: '1900–2099 (Today)',
    offset: 13,
    note: 'December 25 Julian = January 7 Gregorian; January 6 Julian (Jerusalem Armenians) = January 19 Gregorian.',
  },
  {
    label: '2100–2199',
    offset: 14,
    note: 'Gregorian skips 2100 as a leap year, pushing Julian December 25 to January 8 Gregorian.',
  },
];

function polarPoint(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

export function TwoExplanationsPanel({ sources }: { sources: Source[] }) {
  const [lens, setLens] = useState<'calculation' | 'solar' | 'both'>('both');
  const [showDecode, setShowDecode] = useState(false);

  // Calendar wheel angles (0 deg = Jan 1 at top, clockwise ~0.986 deg/day)
  const mar25 = polarPoint(130, 130, 88, 83);
  const apr6 = polarPoint(130, 130, 88, 95);
  const dec17 = polarPoint(130, 130, 88, 345);
  const dec25 = polarPoint(130, 130, 88, 353);
  const jan6 = polarPoint(130, 130, 88, 5);

  return (
    <div
      className="xmas-interactive-card"
      aria-label="Choosing December 25 interactive"
    >
      <div className="xmas-two-col-stage">
        <div className="xmas-indigo-plaque">
          <p className="xmas-eyebrow xmas-eyebrow--indigo">
            Rome · Compilation of 354 CE (underlying list c. 336)
          </p>
          <blockquote className="xmas-latin-quote">
            <span className="xmas-latin-date">VIII kal. Ian.</span>
            <em>natus Christus in Betleem Iudeae.</em>
          </blockquote>
          <p className="xmas-indigo-copy">
            “Eighth day before the Kalends of January: Christ was born in Bethlehem of
            Judea.”
          </p>
          <button
            type="button"
            className="xmas-btn-indigo"
            aria-expanded={showDecode}
            onClick={() => setShowDecode((v) => !v)}
          >
            {showDecode ? 'Hide Roman inclusive count' : 'Decode VIII kal. Ian. →'}
          </button>
          {showDecode && (
            <ol
              className="xmas-roman-count"
              aria-label="Roman backward inclusive count"
            >
              <li>Jan 1 (Kalends)</li>
              <li>Dec 31</li>
              <li>Dec 30</li>
              <li>Dec 29</li>
              <li>Dec 28</li>
              <li>Dec 27</li>
              <li>Dec 26</li>
              <li>
                <strong>Dec 25 (VIII kal. Ian.)</strong>
              </li>
            </ol>
          )}
        </div>

        <div className="xmas-wheel-box">
          <div
            className="xmas-tab-row"
            role="tablist"
            aria-label="Year wheel hypothesis lens"
          >
            {(
              [
                ['both', 'Show both'],
                ['calculation', 'Calculation chord'],
                ['solar', 'Roman midwinter'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={lens === id}
                onClick={() => setLens(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <svg
            viewBox="-36 0 332 260"
            className="xmas-calendar-wheel"
            role="img"
            aria-label="Circular solar year showing the nine-month chords from March 25 to December 25 and April 6 to January 6 alongside December Roman festivals"
          >
            <circle cx="130" cy="130" r="88" className="xmas-wheel-ring" />
            <circle cx="130" cy="130" r="58" className="xmas-wheel-inner" />
            <line x1="130" y1="36" x2="130" y2="224" className="xmas-wheel-axis" />
            <line x1="36" y1="130" x2="224" y2="130" className="xmas-wheel-axis" />

            <text x="130" y="24" textAnchor="middle" className="xmas-wheel-label">
              Winter Solstice / Jan 1
            </text>
            <text x="234" y="134" textAnchor="start" className="xmas-wheel-label">
              Spring
            </text>
            <text x="130" y="246" textAnchor="middle" className="xmas-wheel-label">
              Summer Solstice
            </text>
            <text x="26" y="134" textAnchor="end" className="xmas-wheel-label">
              Autumn
            </text>

            {(lens === 'calculation' || lens === 'both') && (
              <>
                <line
                  x1={mar25.x}
                  y1={mar25.y}
                  x2={dec25.x}
                  y2={dec25.y}
                  className="xmas-chord-west"
                />
                <line
                  x1={apr6.x}
                  y1={apr6.y}
                  x2={jan6.x}
                  y2={jan6.y}
                  className="xmas-chord-east"
                />
                <circle cx={mar25.x} cy={mar25.y} r="5" className="xmas-dot-gilt" />
                <text x={mar25.x + 8} y={mar25.y - 4} className="xmas-wheel-note">
                  Mar 25
                </text>
                <circle cx={apr6.x} cy={apr6.y} r="4.5" className="xmas-dot-sky" />
                <text x={apr6.x + 8} y={apr6.y + 12} className="xmas-wheel-note">
                  Apr 6
                </text>
              </>
            )}

            {(lens === 'solar' || lens === 'both') && (
              <>
                <circle cx={dec17.x} cy={dec17.y} r="5" className="xmas-dot-madder" />
                <text
                  x={dec17.x - 10}
                  y={dec17.y + 4}
                  textAnchor="end"
                  className="xmas-wheel-note"
                >
                  Dec 17 Saturnalia
                </text>
              </>
            )}

            <circle cx={dec25.x} cy={dec25.y} r="6" className="xmas-dot-evergreen" />
            <text
              x={dec25.x - 10}
              y={dec25.y - 10}
              textAnchor="end"
              className="xmas-wheel-note-strong"
            >
              Dec 25
            </text>
            <circle cx={jan6.x} cy={jan6.y} r="5" className="xmas-dot-sky" />
            <text x={jan6.x + 10} y={jan6.y - 8} className="xmas-wheel-note-strong">
              Jan 6
            </text>
          </svg>
          <p className="xmas-wheel-caption">
            {lens === 'calculation'
              ? 'Nine-month gestation chords: March 25 (Western Passion / Annunciation) → December 25; April 6 (Eastern) → January 6.'
              : lens === 'solar'
                ? 'Midwinter cluster: Saturnalia (Dec 17–23), Kalends (Jan 1), and the 354 CE civil entry N·INVICTI·CM·XXX on Dec 25.'
                : 'Both patterns converge on December 25—and both December 25 feasts first survive in the exact same 354 CE calendar.'}
          </p>
        </div>
      </div>

      <div className="xmas-two-explanations">
        <article className="xmas-explanation-col">
          <div className="xmas-row-head">
            <h4>Explanation A · Calendar calculation</h4>
            <EvidenceBadge grade="debated" compact />
          </div>
          <p>
            Early Christians placed Jesus’s death at Passover around{' '}
            <strong>March 25</strong> (West) or <strong>April 6</strong> (East).
            Applying an ancient symbolic belief that prophets were conceived on the same
            calendar date they died, adding nine months produces{' '}
            <strong>December 25</strong> and <strong>January 6</strong>.
          </p>
        </article>

        <div className="xmas-explanation-divider" role="note">
          <strong>Shared witness · 354 CE</strong>
          <span>
            Both Christ’s birth and a Sol Invictus festival on Dec 25 first survive in
            the same Chronography of 354.
          </span>
        </div>

        <article className="xmas-explanation-col">
          <div className="xmas-row-head">
            <h4>Explanation B · Roman solar context</h4>
            <EvidenceBadge grade="debated" compact />
          </div>
          <p>
            December 25 sat beside the winter solstice and appears in the 354 CE civil
            calendar as <em>N·INVICTI·CM·XXX</em> (chariot races for the Unconquered
            Sun). Because no pre-354 source dates Aurelian’s 274 CE festival to Dec 25,
            direct one-way copying remains unproven.
          </p>
        </article>
      </div>

      <ChristmasCitations
        citations={[
          { source: 'xmas-chronograph-354', locator: 'Part XII: Depositio Martyrum' },
          { source: 'xmas-nothaft-2012', locator: 'Church History 81:4, pp. 903–911' },
          { source: 'xmas-hijmans-sol', locator: 'Hijmans 2003 / 2019' },
        ]}
        sources={sources}
      />
    </div>
  );
}

export function CalendarDriftPanel({
  communities,
  seasonWalk,
  sources,
}: {
  communities: CalendarCommunity[];
  seasonWalk: { label: string; timing: string; note: string }[];
  sources: Source[];
}) {
  const [epochIndex, setEpochIndex] = useState(4); // 1900–2099 default
  const epoch = DRIFT_EPOCHS[epochIndex]!;
  const julianDec25InGregorian =
    epoch.offset === 0
      ? 'December 25'
      : epoch.offset <= 6
        ? `December ${25 + epoch.offset}`
        : `January ${epoch.offset - 6}`;

  return (
    <div
      className="xmas-interactive-card"
      aria-label="Calendar drift and community dates"
    >
      <div className="xmas-drift-header">
        <div>
          <p className="xmas-eyebrow">Three named community examples</p>
          <h4>Feast and civil date</h4>
        </div>
        <EvidenceBadge grade="documented" compact />
      </div>

      <div className="xmas-community-rows">
        {communities.map((row) => (
          <div key={row.id} className="xmas-community-row">
            <div>
              <strong>{row.community}</strong>
              <p className="xmas-community-obs">
                {row.observance} · <em>{row.calendarBasis}</em>
              </p>
              <p className="xmas-community-note">{row.note}</p>
            </div>
            <div className="xmas-community-date">{row.civilDate}</div>
          </div>
        ))}
      </div>

      <div className="xmas-drift-simulator">
        <div className="xmas-drift-controls">
          <label htmlFor="xmas-drift-range">
            <strong>Watch Julian &amp; Gregorian calendars slide apart:</strong>{' '}
            {epoch.label}
          </label>
          <input
            id="xmas-drift-range"
            type="range"
            min={0}
            max={DRIFT_EPOCHS.length - 1}
            step={1}
            value={epochIndex}
            onChange={(event) => setEpochIndex(Number(event.target.value))}
          />
          <div className="xmas-drift-buttons">
            {DRIFT_EPOCHS.map((item, idx) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={idx === epochIndex}
                onClick={() => setEpochIndex(idx)}
              >
                {item.label.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="xmas-drift-rulers" aria-live="polite">
          <div className="xmas-ruler-row">
            <span className="xmas-ruler-tag">Gregorian civil</span>
            <div className="xmas-ruler-bar">
              <span>Dec 25</span>
              <span>Jan 6 (Armenia)</span>
              <strong>{julianDec25InGregorian}</strong>
            </div>
          </div>
          <div className="xmas-ruler-row">
            <span className="xmas-ruler-tag">Julian (+{epoch.offset}d)</span>
            <div
              className="xmas-ruler-bar xmas-ruler-bar--shifted"
              style={{ marginInlineStart: `${Math.min(36, epoch.offset * 2.4)}%` }}
            >
              <strong>Dec 25 Julian</strong>
              <span>(29 Tahsas / Genna)</span>
            </div>
          </div>
          <p className="xmas-drift-explain">{epoch.note}</p>
        </div>
      </div>

      <div className="xmas-season-walk">
        <p className="xmas-eyebrow">Walk through the winter season</p>
        <ol className="xmas-season-grid">
          {seasonWalk.map((step) => (
            <li key={step.label}>
              <strong>{step.label}</strong>
              <span className="xmas-season-time">{step.timing}</span>
              <p>{step.note}</p>
            </li>
          ))}
        </ol>
      </div>

      <ChristmasCitations
        citations={communities.flatMap((c) => c.citations)}
        sources={sources}
      />
    </div>
  );
}
