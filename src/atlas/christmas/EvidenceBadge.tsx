import type { Citation, Source } from '../model';
import type { EvidenceGrade } from '../christmas-model';

const GRADE_META: Record<
  EvidenceGrade,
  { symbol: string; label: string; description: string }
> = {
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
};

export function EvidenceBadge({
  grade,
  compact = false,
}: {
  grade: EvidenceGrade;
  compact?: boolean;
}) {
  const meta = GRADE_META[grade];
  return (
    <span
      className={`xmas-badge xmas-badge--${grade}${compact ? ' xmas-badge--compact' : ''}`}
      title={meta.description}
    >
      <span className="xmas-badge-shape" aria-hidden="true">
        {meta.symbol}
      </span>
      <span>{meta.label}</span>
    </span>
  );
}

export function EvidenceKey() {
  return (
    <dl className="xmas-grade-key" aria-label="Evidence grade key">
      {(Object.keys(GRADE_META) as EvidenceGrade[]).map((grade) => (
        <div key={grade} className="xmas-grade-key-item">
          <dt>
            <EvidenceBadge grade={grade} />
          </dt>
          <dd>{GRADE_META[grade].description}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ChristmasCitations({
  citations,
  sources,
}: {
  citations: Citation[];
  sources: Source[];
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
