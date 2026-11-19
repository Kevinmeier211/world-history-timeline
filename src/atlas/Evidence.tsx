import { useId, useState } from 'react';
import type {
  Citation,
  EvidenceQuestion,
  Journey,
  RuntimeCorpus,
  Source,
} from './model';
import { loadSourceScopes } from './data';
import { ObjectImage } from './MediaFigure';
export function Citations({
  citations,
  sources,
}: {
  citations: Citation[];
  sources: Source[];
}) {
  const [scopes, setScopes] = useState<Record<string, string> | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');
  function openScopes() {
    if (
      scopes ||
      status === 'loading' ||
      !citations.some((c) => sources.some((s) => s.id === c.source && !s.scope))
    )
      return;
    setStatus('loading');
    loadSourceScopes()
      .then((details) => {
        setScopes(details);
        setStatus('idle');
      })
      .catch(() => setStatus('failed'));
  }
  return (
    <details
      className="citations"
      onToggle={(event) => {
        if (event.currentTarget.open) openScopes();
      }}
    >
      <summary>Evidence and source notes</summary>
      {status === 'loading' && (
        <p role="status">Opening source consultation details…</p>
      )}
      {status === 'failed' && (
        <p role="status">
          Source consultation details could not load.
          {citations.every((citation) =>
            sources.some((source) => source.id === citation.source && source.url),
          )
            ? ' Original records remain linked.'
            : null}{' '}
          <button onClick={openScopes}>Retry source details</button>
        </p>
      )}
      {citations.map((c, i) => {
        const s = sources.find((x) => x.id === c.source);
        const scope = scopes?.[c.source] ?? s?.scope;
        const label = s?.title || c.source;
        return (
          <p key={`${c.source}-${i}`}>
            {s?.url ? (
              <a href={s.url} target="_blank" rel="noreferrer">
                {label} ↗
              </a>
            ) : (
              <span>{label}</span>
            )}
            <br />
            <span>
              {[s?.author ?? s?.institution, c.locator].filter(Boolean).join(' · ')}
            </span>
            {s?.accessed && s.type ? (
              <small>
                Consulted {s.accessed}; {s.type}.
              </small>
            ) : null}
            {scope && <span className="source-scope">Scope and access: {scope}</span>}
          </p>
        );
      })}
    </details>
  );
}
export function EvidenceExercise({
  question,
  sources,
  onSave,
}: {
  question: EvidenceQuestion;
  sources: Source[];
  onSave?: (answer: string) => void;
}) {
  const [choice, setChoice] = useState<number | null>(null);
  const [checkedChoice, setCheckedChoice] = useState<number | null>(null);
  const [reasoning, setReasoning] = useState('');
  const answerId = useId();
  const ready = reasoning.trim().length > 0;
  const selected = checkedChoice === null ? undefined : question.options[checkedChoice];
  return (
    <section className="evidence-exercise">
      <p className="eyebrow">Make a supported claim</p>
      <h2>{question.prompt}</h2>
      <label htmlFor={answerId}>Your reasoning</label>
      <textarea
        className="reasoning-response"
        id={answerId}
        aria-describedby={`${answerId}-hint`}
        rows={3}
        maxLength={2000}
        value={reasoning}
        onChange={(event) => {
          setReasoning(event.target.value);
          setCheckedChoice(null);
        }}
      />
      <p id={`${answerId}-hint`} className="scope-note">
        Write what you noticed in a source and what it leaves uncertain. Then choose the
        claim that fits the evidence.
      </p>
      <div className="answer-options">
        {question.options.map((o, i) => (
          <button
            key={i}
            className={choice === i ? 'chosen' : ''}
            aria-pressed={choice === i}
            onClick={() => {
              setChoice(i);
              setCheckedChoice(null);
            }}
          >
            {o.text}
          </button>
        ))}
      </div>
      <div className="actions">
        <button
          disabled={!ready || choice === null}
          onClick={() => setCheckedChoice(choice)}
        >
          Check my choice
        </button>
        {onSave && (
          <button disabled={!ready} onClick={() => onSave(reasoning.trim())}>
            Save my reasoning
          </button>
        )}
      </div>
      {selected && (
        <div role="status" className="feedback">
          <strong>
            {selected.supported ? 'A defensible claim' : 'Look again at the evidence'}
          </strong>
          <p>{selected.feedback}</p>
        </div>
      )}
      <Citations citations={question.citations} sources={sources} />
    </section>
  );
}

export function JourneyFamilyTask({
  evidence,
  corpus,
  initiallyOpen = false,
  onSave,
}: {
  evidence: NonNullable<Journey['familyEvidence']>;
  corpus: RuntimeCorpus;
  initiallyOpen?: boolean;
  onSave?: () => void;
}) {
  const object = corpus.media.find((entry) => entry.id === evidence.object);
  return (
    <details className="journey-family-task" open={initiallyOpen || undefined}>
      <summary>Activity to do together</summary>
      <h3>{evidence.title}</h3>
      {object && (
        <figure>
          <ObjectImage object={object} thumb />
          <figcaption>
            {object.title} · {object.date.label}
          </figcaption>
        </figure>
      )}
      <ol>
        {evidence.notice.map((prompt) => (
          <li key={prompt}>{prompt}</li>
        ))}
      </ol>
      <p>
        <strong>From the atlas.</strong> {evidence.text}
      </p>
      <p>{evidence.claimPrompt}</p>
      <Citations citations={evidence.citations} sources={corpus.sources} />
      {onSave && <button onClick={onSave}>Save the family question</button>}
      {evidence.feedback && (
        <details>
          <summary>Facilitator notes</summary>
          <p>{evidence.feedback}</p>
          {evidence.returnPrompt && <p>{evidence.returnPrompt}</p>}
        </details>
      )}
    </details>
  );
}
