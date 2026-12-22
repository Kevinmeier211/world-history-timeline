import { useMemo, useState } from 'react';
import type { Source } from '../model';
import type {
  EvidenceGrade,
  LedgerClaim,
  OpeningStatement,
  PersonalCustom,
} from '../christmas-model';
import { ChristmasCitations, EvidenceBadge } from './EvidenceBadge';

export type GuessChoice = 'sure' | 'unsure' | 'doubt';

export function OpeningSortPanel({
  statements,
  guesses,
  onChange,
  onSaveGuesses,
}: {
  statements: OpeningStatement[];
  guesses: Record<string, GuessChoice>;
  onChange: (id: string, choice: GuessChoice) => void;
  onSaveGuesses: () => void;
}) {
  const answered = statements.filter((s) => Boolean(guesses[s.id])).length;
  return (
    <section
      id="prologue-sort"
      className="xmas-prologue-sort"
      aria-labelledby="xmas-sort-heading"
    >
      <div className="xmas-row-head">
        <div>
          <p className="xmas-eyebrow">Before Room 1 · 60-second warm-up</p>
          <h2 id="xmas-sort-heading">Sort what you think you know</h2>
        </div>
        <span className="xmas-progress-pill" aria-live="polite">
          {answered} / {statements.length} sorted
        </span>
      </div>
      <p className="xmas-lead">
        Mark each familiar claim before walking the exhibition. After Room 10, your
        guesses reappear beside the graded primary evidence—and you can save them to
        your Notebook.
      </p>
      <ol className="xmas-sort-list">
        {statements.map((item) => {
          const current = guesses[item.id];
          return (
            <li key={item.id} className="xmas-sort-item">
              <p>{item.claim}</p>
              <div
                className="xmas-sort-choices"
                role="group"
                aria-label={`Your guess for: ${item.claim}`}
              >
                {(
                  [
                    ['sure', 'Sure it’s true'],
                    ['unsure', 'Not sure'],
                    ['doubt', 'Doubt it'],
                  ] as const
                ).map(([choice, label]) => (
                  <button
                    key={choice}
                    type="button"
                    aria-pressed={current === choice}
                    onClick={() => onChange(item.id, choice)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      {answered > 0 && (
        <div className="xmas-sort-actions">
          <button type="button" onClick={onSaveGuesses}>
            Save my opening guesses to Notebook
          </button>
          <a href="#epilogue-revisit">Skip ahead to check answers ↓</a>
        </div>
      )}
    </section>
  );
}

export function ChristmasEpilogue({
  openingSort,
  guesses,
  ledger,
  personalCustoms,
  sources,
  onJumpRoom,
  onSavePersonal,
}: {
  openingSort: OpeningStatement[];
  guesses: Record<string, GuessChoice>;
  ledger: LedgerClaim[];
  personalCustoms: PersonalCustom[];
  sources: Source[];
  onJumpRoom: (roomId: string) => void;
  onSavePersonal: (summaryText: string) => void;
}) {
  const [gradeFilter, setGradeFilter] = useState<EvidenceGrade | 'all'>('all');
  const [checkedIds, setCheckedIds] = useState<string[]>([
    'pc-dec25',
    'pc-tree',
    'pc-reindeer',
    'pc-cards',
    'pc-lights',
  ]);

  const filteredLedger = useMemo(
    () => ledger.filter((item) => gradeFilter === 'all' || item.grade === gradeFilter),
    [ledger, gradeFilter],
  );

  const selectedCustoms = useMemo(
    () =>
      personalCustoms
        .filter((custom) => checkedIds.includes(custom.id))
        .sort((a, b) => a.firstYear - b.firstYear),
    [personalCustoms, checkedIds],
  );

  const oldest = selectedCustoms[0];
  const newest = selectedCustoms[selectedCustoms.length - 1];
  const after1800 = selectedCustoms.filter((c) => c.firstYear >= 1800).length;
  const pctAfter1800 = selectedCustoms.length
    ? Math.round((after1800 / selectedCustoms.length) * 100)
    : 0;
  const spanYears =
    oldest && newest ? Math.max(0, newest.firstYear - oldest.firstYear) : 0;

  function toggleCustom(id: string) {
    setCheckedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  const answeredOpening = openingSort.filter((s) => Boolean(guesses[s.id]));

  return (
    <section className="xmas-epilogue" aria-labelledby="xmas-epilogue-heading">
      <section id="epilogue-revisit" className="xmas-revisit-box">
        <p className="xmas-eyebrow">Return to your opening sort</p>
        <h2 id="xmas-epilogue-heading">Check your guesses against the evidence</h2>
        {answeredOpening.length === 0 ? (
          <p className="xmas-lead">
            You haven’t sorted the six opening claims yet—you can{' '}
            <a href="#prologue-sort">try them in the Prologue</a> or browse all twenty
            graded claims below.
          </p>
        ) : (
          <div className="xmas-revisit-grid">
            {answeredOpening.map((item) => {
              const verdict = ledger.find((l) => l.id === item.ledgerId);
              if (!verdict) return null;
              const guessLabel =
                guesses[item.id] === 'sure'
                  ? 'You marked: Sure it’s true'
                  : guesses[item.id] === 'unsure'
                    ? 'You marked: Not sure'
                    : 'You marked: Doubt it';
              return (
                <article key={item.id} className="xmas-revisit-card">
                  <div className="xmas-row-head">
                    <span className="xmas-guess-tag">{guessLabel}</span>
                    <EvidenceBadge grade={verdict.grade} compact />
                  </div>
                  <p className="xmas-revisit-claim">“{item.claim}”</p>
                  <p>{verdict.corrected}</p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section
        id="ledger"
        className="xmas-ledger-section"
        aria-labelledby="xmas-ledger-title"
      >
        <header className="xmas-section-head">
          <p className="xmas-eyebrow">Myth &amp; evidence ledger · 20 graded claims</p>
          <h2 id="xmas-ledger-title">What does the evidence actually let us say?</h2>
        </header>

        <div
          className="xmas-map-filters"
          role="group"
          aria-label="Filter evidence ledger by grade"
        >
          {(
            [
              ['all', `All (${ledger.length})`],
              ['documented', '● Documented'],
              ['debated', '◐ Debated'],
              ['tradition', '○ Tradition'],
              ['not-supported', '✕ Not supported'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={gradeFilter === id}
              onClick={() => setGradeFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="xmas-ledger-grid">
          {filteredLedger.map((entry) => (
            <article key={entry.id} className="xmas-ledger-card">
              <div className="xmas-row-head">
                <EvidenceBadge grade={entry.grade} compact />
                <button
                  type="button"
                  className="xmas-link-btn"
                  onClick={() => onJumpRoom(entry.roomId)}
                >
                  {entry.roomId.replace('room-', 'Room ')} →
                </button>
              </div>
              <h3 className="xmas-ledger-statement">“{entry.statement}”</h3>
              <p className="xmas-ledger-corrected">{entry.corrected}</p>
              <p className="xmas-ledger-explain">{entry.explanation}</p>
              <ChristmasCitations citations={entry.citations} sources={sources} />
            </article>
          ))}
        </div>
      </section>

      <section
        id="personal-timeline"
        className="xmas-personal-section"
        aria-labelledby="xmas-personal-heading"
      >
        <header className="xmas-section-head">
          <p className="xmas-eyebrow">
            Closing interactive · Personal chronological assembly
          </p>
          <h2 id="xmas-personal-heading">How old is your Christmas?</h2>
          <p className="xmas-lead">
            Tick the customs your household keeps—or recognizes around you—to generate a
            personal timeline showing when each piece is first documented.
          </p>
        </header>

        <div className="xmas-personal-layout">
          <fieldset className="xmas-custom-checklist">
            <legend>Select customs to assemble your timeline</legend>
            <div className="xmas-custom-grid">
              {personalCustoms.map((custom) => {
                const checked = checkedIds.includes(custom.id);
                const inputId = `xmas-custom-${custom.id}`;
                return (
                  <label
                    key={custom.id}
                    htmlFor={inputId}
                    className="xmas-custom-option"
                  >
                    <input
                      id={inputId}
                      type="checkbox"
                      className="xmas-checkbox"
                      checked={checked}
                      onChange={() => toggleCustom(custom.id)}
                    />
                    <span className="xmas-custom-text">
                      {custom.label}
                      <small>{custom.firstYearLabel}</small>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="xmas-personal-receipt" aria-live="polite">
            <p className="xmas-eyebrow">Your assembled holiday</p>
            {selectedCustoms.length === 0 ? (
              <p>Select one or more customs to calculate your timeline.</p>
            ) : (
              <>
                <h3>
                  {selectedCustoms.length} customs spanning {spanYears.toLocaleString()}{' '}
                  years
                </h3>
                <dl className="xmas-receipt-stats">
                  <div>
                    <dt>Earliest documented</dt>
                    <dd>
                      {oldest!.firstYearLabel} ({oldest!.label})
                    </dd>
                  </div>
                  <div>
                    <dt>Most recent</dt>
                    <dd>
                      {newest!.firstYearLabel} ({newest!.label})
                    </dd>
                  </div>
                  <div>
                    <dt>First recorded after 1800</dt>
                    <dd>
                      {after1800} of {selectedCustoms.length} ({pctAfter1800}%)
                    </dd>
                  </div>
                </dl>

                <ol className="xmas-receipt-timeline">
                  {selectedCustoms.map((custom) => {
                    const pos = ((custom.firstYear - 1) / 1999) * 100;
                    return (
                      <li key={custom.id}>
                        <div className="xmas-receipt-bar-row">
                          <span className="xmas-receipt-year">
                            {custom.firstYearLabel}
                          </span>
                          <div className="xmas-receipt-track" aria-hidden="true">
                            <span
                              className="xmas-receipt-marker"
                              style={{ left: `${pos}%` }}
                            />
                          </div>
                          <EvidenceBadge grade={custom.grade} compact />
                        </div>
                        <p>
                          <strong>{custom.label}:</strong> {custom.originNote}
                        </p>
                      </li>
                    );
                  })}
                </ol>

                <div className="xmas-sort-actions">
                  <button
                    type="button"
                    className="xmas-btn-primary"
                    onClick={() =>
                      onSavePersonal(
                        `My selected Christmas customs (${selectedCustoms.length}) span ${oldest!.firstYearLabel} to ${newest!.firstYearLabel}, with ${pctAfter1800}% first recorded after 1800 CE: ${selectedCustoms.map((c) => `${c.label} (${c.firstYearLabel})`).join('; ')}.`,
                      )
                    }
                  >
                    Save my personal timeline to Notebook
                  </button>
                  <a href="?print=christmas-family" target="_blank" rel="noreferrer">
                    Print family worksheet ↗
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </section>
  );
}
