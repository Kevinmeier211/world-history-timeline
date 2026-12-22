import { useState } from 'react';

function ParisDiffInteractive() {
  const [highlightDiff, setHighlightDiff] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  return (
    <section
      className="ideas-widget"
      aria-label="Interactive comparison of 1789 Article 6 and 1791 Article VI"
    >
      <div className="ideas-widget-head">
        <div>
          <p className="ideas-kicker">
            Interactive Close Reading · Call &amp; Response
          </p>
          <h4>1789 Article 6 vs. Olympe de Gouges’s 1791 Article VI</h4>
        </div>
        <div className="ideas-widget-controls">
          <button
            type="button"
            className="ideas-pill-btn"
            aria-pressed={highlightDiff}
            onClick={() => setHighlightDiff((v) => !v)}
          >
            {highlightDiff ? 'Highlighting edits' : 'Highlight what changed'}
          </button>
          <button
            type="button"
            className="ideas-pill-btn"
            aria-pressed={showFilters}
            onClick={() => setShowFilters((v) => !v)}
          >
            {showFilters
              ? 'Hide 1791 voting rules'
              : 'Who could actually vote in 1791?'}
          </button>
        </div>
      </div>

      <div className="ideas-diff-grid">
        <article className="ideas-diff-pane">
          <p className="ideas-diff-label">August 1789 · Article 6</p>
          <p className="ideas-diff-quote">
            “Law is the expression of the general will.{' '}
            <mark className={highlightDiff ? 'ideas-mark-old' : 'ideas-mark-off'}>
              All citizens
            </mark>{' '}
            have the right to concur personally, or through their representatives, in
            its formation.{' '}
            <mark className={highlightDiff ? 'ideas-mark-old' : 'ideas-mark-off'}>
              All citizens, being equal in its eyes
            </mark>
            , are equally eligible to all public dignities, places, and employments,
            according to their capacity.”
          </p>
        </article>
        <article className="ideas-diff-pane ideas-diff-pane--reply">
          <p className="ideas-diff-label">
            September 1791 · Olympe de Gouges, Article VI
          </p>
          <p className="ideas-diff-quote">
            “Law must be the expression of the general will;{' '}
            <mark className={highlightDiff ? 'ideas-mark-new' : 'ideas-mark-off'}>
              all female and male citizens
            </mark>{' '}
            must concur personally, or through their representatives, in its formation;{' '}
            <mark className={highlightDiff ? 'ideas-mark-new' : 'ideas-mark-off'}>
              all female and male citizens, being equal in its eyes
            </mark>
            , must be equally admissible to all public dignities, offices, and
            employments, according to their abilities.”
          </p>
        </article>
      </div>

      {showFilters && (
        <div className="ideas-widget-drawer">
          <p className="ideas-kicker">
            1791 Constitution · Active vs. Passive Citizens
          </p>
          <ul className="ideas-filter-chips">
            <li>Sex: Male only (women excluded altogether)</li>
            <li>Age: At least 25 years old</li>
            <li>Status: Domiciled &amp; not a domestic servant</li>
            <li>Tax: Met direct-tax threshold (higher property rule for electors)</li>
          </ul>
        </div>
      )}
    </section>
  );
}

const LIND_ARMS = [
  {
    id: 'cider',
    name: 'Arm 1 · Cider',
    regimen: '1 quart of cider daily',
    outcome: 'Some improvement — Lind ranked cider second best.',
    highlight: 'partial' as const,
  },
  {
    id: 'vitriol',
    name: 'Arm 2 · Elixir of Vitriol',
    regimen: '25 drops 3× daily + gargle',
    outcome: 'No meaningful recovery.',
    highlight: 'none' as const,
  },
  {
    id: 'vinegar',
    name: 'Arm 3 · Vinegar',
    regimen: '2 spoonfuls 3× daily + gargle',
    outcome: 'No meaningful recovery.',
    highlight: 'none' as const,
  },
  {
    id: 'seawater',
    name: 'Arm 4 · Sea-Water',
    regimen: 'Half-pint of sea-water daily',
    outcome: 'No recovery.',
    biasNote:
      'Baseline allocation bias: Lind deliberately placed two of the worst patients (with rigid leg tendons) in this pair.',
    highlight: 'bias' as const,
  },
  {
    id: 'citrus',
    name: 'Arm 5 · Oranges & Lemons',
    regimen: '2 oranges + 1 lemon daily (6 days)',
    outcome: 'Sudden visible recovery — one sailor fit for duty after 6 days.',
    highlight: 'winner' as const,
  },
  {
    id: 'electuary',
    name: 'Arm 6 · Garlic Electuary',
    regimen: 'Nutmeg-sized garlic/spice paste + purge',
    outcome: 'No meaningful recovery.',
    highlight: 'none' as const,
  },
];

function LindSixArmsInteractive() {
  const [showAudit, setShowAudit] = useState(false);

  return (
    <section
      className="ideas-widget"
      aria-label="Interactive HMS Salisbury 1747 six-arm scurvy trial"
    >
      <div className="ideas-widget-head">
        <div>
          <p className="ideas-kicker">
            Interactive Trial Board · HMS Salisbury (20 May 1747)
          </p>
          <h4>12 Sailors · 1 Identical Diet · 6 Competing Remedies</h4>
        </div>
        <button
          type="button"
          className="ideas-pill-btn"
          aria-pressed={showAudit}
          onClick={() => setShowAudit((v) => !v)}
        >
          {showAudit
            ? 'Hide methodological flaws'
            : 'Inspect 1747 bias & 1753 “rob” flaw'}
        </button>
      </div>

      <div className="ideas-lind-grid">
        {LIND_ARMS.map((arm) => (
          <article
            key={arm.id}
            className={`ideas-lind-arm ideas-lind-arm--${arm.highlight}`}
          >
            <strong>{arm.name}</strong>
            <span className="ideas-lind-regimen">{arm.regimen}</span>
            <p className="ideas-lind-outcome">{arm.outcome}</p>
            {showAudit && arm.biasNote && (
              <p className="ideas-lind-bias">{arm.biasNote}</p>
            )}
          </article>
        ))}
      </div>

      {showAudit && (
        <div className="ideas-widget-drawer">
          <p>
            <strong>Why the Royal Navy waited until 1795:</strong> Only 2 sailors per
            arm, fruit ran out in 6 days, two worst cases were put on sea-water, and
            Lind’s 1753 treatise advised boiling citrus into a syrup (“rob”) that
            destroyed heat-sensitive vitamin C.
          </p>
        </div>
      )}
    </section>
  );
}

const SNOW_COHORTS = [
  {
    id: 'sv',
    label: 'Southwark & Vauxhall',
    supply: 'Sewage-polluted central Thames',
    rate: 315,
    houses: 40046,
    deaths: '1,263 recorded deaths',
    tone: 'madder' as const,
  },
  {
    id: 'rest',
    label: 'Rest of London',
    supply: 'Mixed water supplies',
    rate: 59,
    houses: 256423,
    deaths: 'Benchmark rate (59 / 10,000)',
    tone: 'muted' as const,
  },
  {
    id: 'lambeth',
    label: 'Lambeth Company',
    supply: 'Clean upriver intake (Seething Wells)',
    rate: 37,
    houses: 26107,
    deaths: '98 recorded deaths',
    tone: 'sky' as const,
  },
];

function SnowGrandExperimentChart() {
  const [metric, setMetric] = useState<'rate' | 'houses'>('rate');
  const maxVal = metric === 'rate' ? 315 : 256423;

  return (
    <section
      className="ideas-widget"
      aria-label="Interactive John Snow Table IX Grand Experiment chart"
    >
      <div className="ideas-widget-head">
        <div>
          <p className="ideas-kicker">Interactive Data · John Snow’s Table IX (1855)</p>
          <h4>
            South London “Grand Experiment”: 8.5× Higher Mortality on Polluted Water
          </h4>
        </div>
        <div className="ideas-widget-controls" role="group" aria-label="Chart metric">
          <button
            type="button"
            className="ideas-pill-btn"
            aria-pressed={metric === 'rate'}
            onClick={() => setMetric('rate')}
          >
            Deaths per 10,000 houses
          </button>
          <button
            type="button"
            className="ideas-pill-btn"
            aria-pressed={metric === 'houses'}
            onClick={() => setMetric('houses')}
          >
            Houses supplied
          </button>
        </div>
      </div>

      <div className="ideas-bar-list">
        {SNOW_COHORTS.map((c) => {
          const val = metric === 'rate' ? c.rate : c.houses;
          const pct = Math.max(8, Math.round((val / maxVal) * 100));
          return (
            <div key={c.id} className="ideas-bar-row">
              <div className="ideas-bar-meta">
                <strong>{c.label}</strong>
                <span>{c.supply}</span>
              </div>
              <div className="ideas-bar-track" aria-hidden="true">
                <div
                  className={`ideas-bar-fill ideas-bar-fill--${c.tone}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="ideas-bar-value">
                <strong>
                  {metric === 'rate'
                    ? `${c.rate} / 10,000`
                    : `${c.houses.toLocaleString()} houses`}
                </strong>
                <span>{c.deaths}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const DEATH_STANDARDS = {
  '1968': {
    label: '1968 · Harvard Ad Hoc Committee',
    scope: 'Clinical criterion: “irreversible coma” (JAMA, 5 Aug 1968)',
    points: [
      'Unreceptivity and unresponsivity; no spontaneous movement or breathing (3-minute apnea test).',
      'Absent brainstem reflexes AND absent deep tendon (spinal) reflexes.',
      'Flat EEG described as “of great confirmatory value.”',
      'Mandatory repeat examination unchanged at least 24 hours later; hypothermia & depressants excluded.',
    ],
  },
  '1981': {
    label: '1981 · President’s Commission (UDDA)',
    scope: 'Legal whole-brain standard (Defining Death, US GPO, July 1981)',
    points: [
      'Endorsed the Uniform Determination of Death Act (UDDA): death is either (1) irreversible cessation of circulatory & respiratory functions, or (2) irreversible cessation of all functions of the entire brain, including the brainstem.',
      'Separated the statutory legal standard from bedside medical criteria (left to accepted medical practice).',
      'Public-domain U.S. federal report (17 U.S.C. § 105) displayed in Chronos in place of copyrighted 1968 JAMA pages.',
    ],
  },
  '1995': {
    label: '1995 · AAN Practice Parameter',
    scope: 'Bedside clinical guideline for adults (Neurology, May 1995)',
    points: [
      'Clinical diagnosis resting on coma/unresponsiveness, absent brainstem reflexes, and apnea with a formal PaCO2 threshold.',
      'Spinal (tendon) reflexes recognized as compatible with brain death—correcting 1968’s requirement.',
      'Ancillary tests such as EEG became optional rather than required; repeat interval shortened.',
    ],
  },
} as const;

type StandardKey = keyof typeof DEATH_STANDARDS;

function BrainDeathStandardsCompare() {
  const [selected, setSelected] = useState<StandardKey>('1968');
  const current = DEATH_STANDARDS[selected];

  return (
    <section
      className="ideas-widget"
      aria-label="Comparing 1968 Harvard, 1981 UDDA, and 1995 AAN standards"
    >
      <div className="ideas-widget-head">
        <div>
          <p className="ideas-kicker">
            Interactive Clinical &amp; Legal Comparison (1968–1995)
          </p>
          <h4>Three Standards — Not the Same Test</h4>
        </div>
        <div
          className="ideas-widget-controls"
          role="tablist"
          aria-label="Standards by year"
        >
          {(['1968', '1981', '1995'] as StandardKey[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              className="ideas-pill-btn"
              aria-selected={selected === key}
              onClick={() => setSelected(key)}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="ideas-standard-panel" role="tabpanel">
        <p className="ideas-standard-title">
          <strong>{current.label}</strong> — <span>{current.scope}</span>
        </p>
        <ul className="ideas-standard-list">
          {current.points.map((pt, idx) => (
            <li key={`${selected}-${idx}`}>{pt}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function StopInteractiveWidget({ stopId }: { stopId: string }) {
  if (stopId === 'dem-paris-1789-1791') return <ParisDiffInteractive />;
  if (stopId === 'ev-lind-1747') return <LindSixArmsInteractive />;
  if (stopId === 'ev-snow-1854') return <SnowGrandExperimentChart />;
  if (stopId === 'mind-harvard-1968') return <BrainDeathStandardsCompare />;
  return null;
}
