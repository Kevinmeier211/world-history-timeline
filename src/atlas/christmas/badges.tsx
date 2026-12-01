const grades = {
  documented: {
    symbol: '●',
    label: 'Documented',
    description: 'Supported by a dated primary text, statute, ledger, or artifact.',
  },
  debated: {
    symbol: '◐',
    label: 'Debated',
    description: 'Historians disagree; competing views and evidence are shown.',
  },
  tradition: {
    symbol: '○',
    label: 'Tradition',
    description: 'Widely told in later centuries; no early contemporary record found.',
  },
  'not-supported': {
    symbol: '✕',
    label: 'Not supported',
    description: 'Contradicted by surviving primary evidence.',
  },
} as const;

export type ChristmasGrade = keyof typeof grades;

export function EvidenceGrade({
  grade,
  compact = false,
}: {
  grade: ChristmasGrade;
  compact?: boolean;
}) {
  const item = grades[grade];
  return (
    <span
      className={`xmas-badge xmas-badge--${grade}${compact ? ' xmas-badge--compact' : ''}`}
      title={item.description}
    >
      <span className="xmas-badge-shape" aria-hidden="true">
        {item.symbol}
      </span>
      <span>{item.label}</span>
    </span>
  );
}

export function GradeKey() {
  return (
    <dl className="xmas-grade-key" aria-label="Evidence grade key">
      {(Object.keys(grades) as ChristmasGrade[]).map((grade) => (
        <div className="xmas-grade-key-item" key={grade}>
          <dt>
            <EvidenceGrade grade={grade} />
          </dt>
          <dd>{grades[grade].description}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ChristmasCitations({
  citations,
  sources,
}: {
  citations: { source: string; locator: string }[];
  sources: { id: string; title: string; url: string; institution?: string }[];
}) {
  if (!citations.length) return null;
  return (
    <ul className="xmas-citations" aria-label="Sources">
      {citations.map((citation, index) => {
        const source = sources.find((entry) => entry.id === citation.source);
        return (
          <li key={`${citation.source}:${citation.locator}:${index}`}>
            {source ? (
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.title} ↗
              </a>
            ) : (
              <span>{citation.source}</span>
            )}
            <span className="xmas-citation-locator">
              {' '}
              · {citation.locator}
              {source ? ` (${source.institution})` : ''}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
