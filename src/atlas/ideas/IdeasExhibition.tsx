import { useEffect, useMemo, useState } from 'react';
import type { Note } from '../notebook-data';
import {
  loadIdeasExhibition,
  type IdeaPathwayId,
  type IdeasExhibitionData,
} from '../ideas-model';
import {
  ChristmasCitations,
  EvidenceBadge,
  EvidenceKey,
} from '../christmas/EvidenceBadge';
import { IdeasStrataTimeline } from './IdeasStrataTimeline';
import { IdeaStopCard } from './IdeaStopCard';
import './ideas.css';

export function IdeasExhibition({
  pathway,
  onChangePathway,
  onSelectSection,
  onClose,
  openSubject,
  onSave,
  onReady,
}: {
  pathway: IdeaPathwayId | 'all';
  section?: string;
  onChangePathway: (pathway: IdeaPathwayId | 'all') => void;
  onSelectSection: (section: string, pathway?: IdeaPathwayId | 'all') => void;
  onClose: () => void;
  openSubject: (subjectId: string) => void;
  onSave: (
    title: string,
    question: string,
    kind: Note['kind'],
    answer?: string,
  ) => void;
  onReady?: () => void;
}) {
  const [data, setData] = useState<IdeasExhibitionData | null>(null);
  const [error, setError] = useState('');
  const [familyMode, setFamilyMode] = useState(false);
  const [revealedLedger, setRevealedLedger] = useState<Record<string, boolean>>({});
  const [ledgerGuesses, setLedgerGuesses] = useState<Record<string, 'true' | 'doubt'>>(
    {},
  );

  useEffect(() => {
    let active = true;
    loadIdeasExhibition()
      .then((loaded) => {
        if (!active) return;
        setData(loaded);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load exhibition.');
      });
    return () => {
      active = false;
    };
  }, [onReady]);

  useEffect(() => {
    if (data || error) onReady?.();
  }, [data, error, onReady]);

  const plateMap = useMemo(() => {
    const map = new Map<string, IdeasExhibitionData['media'][number]>();
    for (const p of data?.media ?? []) map.set(p.id, p);
    return map;
  }, [data]);

  if (error) {
    return (
      <section className="page-reading ideas-shell" role="alert">
        <h1>A History of Ideas could not open</h1>
        <p>{error}</p>
        <button type="button" onClick={onClose}>
          Return to Atlas
        </button>
      </section>
    );
  }

  if (!data) {
    return (
      <section
        className="page-reading ideas-shell"
        data-reading-ready="false"
        aria-busy="true"
      >
        <h1>Opening A History of Ideas…</h1>
      </section>
    );
  }

  const activePathwayObj =
    pathway === 'all' ? null : (data.pathways.find((p) => p.id === pathway) ?? null);

  const visibleStops = data.stops
    .filter((stop) => (pathway === 'all' ? true : stop.pathwayId === pathway))
    .filter((stop) => (familyMode ? Boolean(stop.familyStop) : true))
    .sort((a, b) =>
      pathway === 'all' ? a.year - b.year || a.order - b.order : a.order - b.order,
    );

  const visibleLedger = data.ledger.filter((item) =>
    pathway === 'all' ? true : item.pathwayId === pathway,
  );

  const verifiedCount = data.stops.filter((s) => s.status === 'verified').length;

  function jumpToStop(stopId: string, targetPathway: IdeaPathwayId) {
    if (!visibleStops.some((stop) => stop.id === stopId)) setFamilyMode(false);
    onSelectSection(stopId, pathway === 'all' ? 'all' : targetPathway);
  }

  function jumpToAnchor(id: string) {
    onSelectSection(id, pathway);
  }

  // Group stops by branch when viewing a single pathway
  const groupedBranches = activePathwayObj
    ? activePathwayObj.branches
        .map((branch) => ({
          branch,
          stops: visibleStops.filter((s) => s.branchId === branch.id),
        }))
        .filter((group) => group.stops.length > 0)
    : null;

  return (
    <div className="ideas-exhibition" data-reading-ready="true">
      <header className="ideas-hero">
        <div className="ideas-hero-inner">
          <div className="ideas-hero-top">
            <button type="button" className="ideas-back-btn" onClick={onClose}>
              ← Back to Atlas
            </button>
            <div className="ideas-hero-controls">
              <button
                type="button"
                className="ideas-track-btn"
                aria-pressed={familyMode}
                onClick={() => setFamilyMode((v) => !v)}
              >
                {familyMode ? 'Ages 10–14 track active' : 'Ages 10–14 with an adult'}
              </button>
              <a
                className="ideas-print-link"
                href={
                  pathway === 'all' ? '?print=ideas' : `?print=ideas&pathway=${pathway}`
                }
                target="_blank"
                rel="noreferrer"
              >
                Print reader ↗
              </a>
            </div>
          </div>

          <p className="ideas-kicker">
            Special Exhibition Wing · {data.dateSpan} · {verifiedCount} source-checked
            stops
          </p>
          <h1 tabIndex={-1} data-reading-title>
            {data.title}
          </h1>
          <p className="ideas-hero-subtitle">{data.subtitle}</p>
          <p className="ideas-hero-intro">{data.introNote}</p>

          <nav className="ideas-pathway-tabs" aria-label="History of Ideas pathways">
            <button
              type="button"
              className="ideas-pathway-tab"
              aria-current={pathway === 'all' ? 'page' : undefined}
              onClick={() => onChangePathway('all')}
            >
              <span className="ideas-tab-eyebrow">Braided View</span>
              <strong>All Pathways Together</strong>
              <span>{data.stops.length} stops · c. 1600 BCE – 1997 CE</span>
            </button>
            {data.pathways.map((p) => {
              const count = data.stops.filter((s) => s.pathwayId === p.id).length;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`ideas-pathway-tab ideas-pathway-tab--${p.id}`}
                  aria-current={pathway === p.id ? 'page' : undefined}
                  onClick={() => onChangePathway(p.id)}
                >
                  <span className="ideas-tab-eyebrow">{p.shortTitle}</span>
                  <strong>{p.title}</strong>
                  <span>
                    {count} stops · {p.dateSpan}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <nav className="ideas-subnav" aria-label="Section navigation">
        <div className="ideas-subnav-inner">
          <span className="ideas-subnav-label">
            {activePathwayObj ? activePathwayObj.shortTitle : 'All Pathways'} ·{' '}
            {visibleStops.length} stops
          </span>
          <div className="ideas-subnav-links">
            <button
              type="button"
              className="ideas-subnav-pill"
              onClick={() => jumpToAnchor('ideas-strata-heading')}
            >
              Strata Timeline
            </button>
            {groupedBranches?.map(({ branch }) => (
              <button
                key={branch.id}
                type="button"
                className="ideas-subnav-pill"
                onClick={() => jumpToAnchor(`branch-${branch.id}`)}
              >
                {branch.label}
              </button>
            ))}
            <button
              type="button"
              className="ideas-subnav-pill"
              onClick={() => jumpToAnchor('ideas-ledger-heading')}
            >
              Misconception Ledger ({visibleLedger.length})
            </button>
          </div>
        </div>
      </nav>

      <div className="ideas-shell">
        <details className="ideas-epistemology-drawer">
          <summary>
            <span className="ideas-drawer-summary-title">
              How links &amp; evidence are graded in this wing
            </span>
            <span className="ideas-drawer-summary-pills" aria-hidden="true">
              <span>━━▶ Documented reply</span>
              <span>┄┄▶ Disputed link</span>
              <span>⇄ Parallel answer</span>
            </span>
          </summary>
          <div className="ideas-epistemology">
            <div className="ideas-link-key">
              <p className="ideas-kicker">How Ideas Connect Here</p>
              <dl className="ideas-link-key-list">
                <div>
                  <dt>━━▶ Follow the reply</dt>
                  <dd>Documented reading, citation, translation, or rebuttal.</dd>
                </div>
                <div>
                  <dt>┄┄▶ Test a disputed link</dt>
                  <dd>Historians actively debate influence or transmission.</dd>
                </div>
                <div>
                  <dt>⇄ Compare another answer</dt>
                  <dd>
                    Independent tradition addressing the same question (no contact
                    claimed).
                  </dd>
                </div>
              </dl>
            </div>
            <div className="ideas-grade-wrap">
              <p className="ideas-kicker">Evidence Grading</p>
              <EvidenceKey />
            </div>
          </div>
        </details>

        <IdeasStrataTimeline
          strata={data.strata}
          pathways={data.pathways}
          activePathway={pathway}
          onSelectStop={jumpToStop}
        />

        {activePathwayObj && (
          <section
            className={`ideas-dilemma ideas-dilemma--${activePathwayObj.id}`}
            aria-labelledby="ideas-dilemma-heading"
          >
            <p className="ideas-kicker">
              Opening Question · {activePathwayObj.shortTitle} ·{' '}
              {activePathwayObj.dateSpan}
            </p>
            <h2 id="ideas-dilemma-heading">{activePathwayObj.question}</h2>
            <p className="ideas-dilemma-prompt">
              {familyMode
                ? activePathwayObj.openingDilemma.familyPrompt
                : activePathwayObj.openingDilemma.prompt}
            </p>
            <p className="ideas-dilemma-cross">{activePathwayObj.crossLinksNote}</p>
          </section>
        )}

        <section className="ideas-stops-list" aria-label="Exhibition stops">
          {groupedBranches
            ? groupedBranches.map(({ branch, stops }) => (
                <div
                  key={branch.id}
                  id={`branch-${branch.id}`}
                  className="ideas-branch-group"
                >
                  <header className="ideas-branch-header">
                    <p className="ideas-kicker">{branch.label}</p>
                    <h2 className="ideas-branch-question">{branch.question}</h2>
                  </header>
                  <div className="ideas-branch-stops">
                    {stops.map((stop) => (
                      <IdeaStopCard
                        key={stop.id}
                        stop={stop}
                        plate={
                          stop.leadPlateId ? plateMap.get(stop.leadPlateId) : undefined
                        }
                        sources={data.sources}
                        familyMode={familyMode}
                        onNavigateStop={jumpToStop}
                        onOpenSubject={openSubject}
                        onSaveNote={(title, question, starter) =>
                          onSave(title, question, 'question', starter)
                        }
                      />
                    ))}
                  </div>
                </div>
              ))
            : visibleStops.map((stop) => (
                <IdeaStopCard
                  key={stop.id}
                  stop={stop}
                  plate={stop.leadPlateId ? plateMap.get(stop.leadPlateId) : undefined}
                  sources={data.sources}
                  familyMode={familyMode}
                  onNavigateStop={jumpToStop}
                  onOpenSubject={openSubject}
                  onSaveNote={(title, question, starter) =>
                    onSave(title, question, 'question', starter)
                  }
                />
              ))}
        </section>

        <section className="ideas-ledger" aria-labelledby="ideas-ledger-heading">
          <p className="ideas-kicker">Misconception vs. Evidence Ledger</p>
          <h2 id="ideas-ledger-heading">
            Test Common Claims Before Checking the Record
          </h2>
          <p className="ideas-ledger-intro">
            Record your hunch first—then open the evidence check to see what primary
            sources and modern scholarship actually support.
          </p>
          <div className="ideas-ledger-grid">
            {visibleLedger.map((item) => {
              const open = Boolean(revealedLedger[item.id]);
              const guess = ledgerGuesses[item.id];
              return (
                <article key={item.id} className="ideas-ledger-card">
                  <span
                    className={`ideas-pathway-tag ideas-pathway-tag--${item.pathwayId}`}
                  >
                    {item.pathwayId}
                  </span>
                  <p className="ideas-ledger-statement">{item.statement}</p>
                  <div className="ideas-ledger-actions">
                    <button
                      type="button"
                      className="ideas-guess-btn"
                      aria-pressed={guess === 'true'}
                      onClick={() => {
                        setLedgerGuesses((prev) => ({ ...prev, [item.id]: 'true' }));
                        setRevealedLedger((prev) => ({ ...prev, [item.id]: true }));
                      }}
                    >
                      Sounds true
                    </button>
                    <button
                      type="button"
                      className="ideas-guess-btn"
                      aria-pressed={guess === 'doubt'}
                      onClick={() => {
                        setLedgerGuesses((prev) => ({ ...prev, [item.id]: 'doubt' }));
                        setRevealedLedger((prev) => ({ ...prev, [item.id]: true }));
                      }}
                    >
                      Looks doubtful
                    </button>
                    <button
                      type="button"
                      className="ideas-ledger-btn"
                      aria-expanded={open}
                      onClick={() =>
                        setRevealedLedger((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                    >
                      {open ? 'Hide evidence check' : 'Check the evidence'}
                    </button>
                  </div>
                  {open && (
                    <div className="ideas-ledger-answer">
                      <div className="ideas-ledger-answer-head">
                        <EvidenceBadge grade={item.grade} />
                        {guess && (
                          <span className="ideas-guess-echo">
                            Your hunch:{' '}
                            {guess === 'true' ? 'Sounds true' : 'Looks doubtful'}
                          </span>
                        )}
                      </div>
                      <p>
                        <strong>What the evidence supports:</strong> {item.corrected}
                      </p>
                      <p className="ideas-ledger-explain">{item.explanation}</p>
                      <ChristmasCitations
                        citations={item.citations}
                        sources={data.sources}
                      />
                      <button
                        type="button"
                        className="ideas-ledger-jump"
                        onClick={() => jumpToStop(item.stopId, item.pathwayId)}
                      >
                        Inspect this stop →
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <footer className="ideas-method-footer">
          <p>
            <strong>Method &amp; transparency:</strong> {data.methodologyNote}
          </p>
        </footer>
      </div>
    </div>
  );
}
