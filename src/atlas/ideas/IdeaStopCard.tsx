import { useState } from 'react';
import type { Source } from '../model';
import { asset } from '../data';
import type { IdeaLinkKind, IdeaPathwayId, IdeaPlate, IdeaStop } from '../ideas-model';
import { ChristmasCitations, EvidenceBadge } from '../christmas/EvidenceBadge';
import { StopInteractiveWidget } from './IdeasInteractives';

const LINK_META: Record<IdeaLinkKind, { badge: string; symbol: string; hint: string }> =
  {
    documented: {
      badge: 'Follow the reply',
      symbol: '━━▶',
      hint: 'Documented reading, citation, translation, or rebuttal',
    },
    debated: {
      badge: 'Test a disputed link',
      symbol: '┄┄▶',
      hint: 'Historians actively debate influence or transmission',
    },
    parallel: {
      badge: 'Compare another answer',
      symbol: '⇄',
      hint: 'Independent tradition addressing a shared question (no contact claimed)',
    },
  };

export function IdeaStopCard({
  stop,
  plate,
  sources,
  familyMode,
  onNavigateStop,
  onOpenSubject,
  onSaveNote,
}: {
  stop: IdeaStop;
  plate?: IdeaPlate;
  sources: Source[];
  familyMode: boolean;
  onNavigateStop: (stopId: string, pathwayId: IdeaPathwayId) => void;
  onOpenSubject: (subjectId: string) => void;
  onSaveNote: (title: string, question: string, starter: string) => void;
}) {
  const [showObjection, setShowObjection] = useState(false);

  return (
    <article
      id={stop.id}
      className={`ideas-stop ideas-stop--${stop.pathwayId}`}
      aria-labelledby={`${stop.id}-title`}
    >
      <header className="ideas-stop-head">
        <div className="ideas-stop-badges">
          <span className="ideas-stop-num" aria-hidden="true">
            {String(stop.order).padStart(2, '0')}
          </span>
          <span className={`ideas-pathway-tag ideas-pathway-tag--${stop.pathwayId}`}>
            {stop.branchLabel}
          </span>
          <EvidenceBadge grade={stop.grade} compact />
          {stop.status === 'research-queued' && (
            <span className="ideas-status-pill">Research packet queued</span>
          )}
          {stop.familyStop && (
            <span className="ideas-family-pill">Ages 10–14 stop</span>
          )}
        </div>
        <h3 id={`${stop.id}-title`} className="ideas-stop-title">
          {stop.title}
        </h3>
        <p className="ideas-stop-subtitle">{stop.subtitle}</p>
        <p className="ideas-stop-place">
          <span>{stop.dateLabel}</span> · <span>{stop.place}</span> ·{' '}
          <span>{stop.region}</span>
        </p>
      </header>

      <div className="ideas-stop-body">
        <div className="ideas-stop-media-col">
          {plate ? (
            <figure className="ideas-plate">
              <img
                src={asset(plate.image)}
                alt={plate.alt}
                width={plate.width}
                height={plate.height}
                loading="lazy"
              />
              <figcaption>
                <strong>{plate.title}</strong> · {plate.dateLabel}
                <p>{plate.caption}</p>
                <p className="ideas-plate-credit">
                  {plate.institution} ({plate.accession}) · {plate.rights}{' '}
                  <a href={plate.recordUrl} target="_blank" rel="noreferrer">
                    Museum record ↗
                  </a>
                </p>
              </figcaption>
            </figure>
          ) : stop.objectRecord ? (
            <aside
              className="ideas-specimen-card"
              aria-label="Surviving physical object"
            >
              <p className="ideas-kicker">Surviving Object Record</p>
              <h4 className="ideas-specimen-title">{stop.objectRecord.title}</h4>
              <dl className="ideas-specimen-meta">
                <div>
                  <dt>Holding</dt>
                  <dd>{stop.objectRecord.institution}</dd>
                </div>
                <div>
                  <dt>Identifier</dt>
                  <dd>{stop.objectRecord.identifier}</dd>
                </div>
                <div>
                  <dt>Object date</dt>
                  <dd>{stop.objectRecord.dateLabel}</dd>
                </div>
                <div>
                  <dt>Rights &amp; reuse</dt>
                  <dd>{stop.objectRecord.rightsStatus}</dd>
                </div>
              </dl>
              {stop.objectRecord.secondaryNote && (
                <p className="ideas-specimen-caution">
                  {stop.objectRecord.secondaryNote}
                </p>
              )}
              {stop.objectRecord.recordUrl && (
                <a
                  className="ideas-specimen-link"
                  href={stop.objectRecord.recordUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open institutional record ↗
                </a>
              )}
              <div className="ideas-look-first">
                <p className="ideas-kicker">Look First</p>
                <p>{stop.lookFirstPrompt}</p>
              </div>
            </aside>
          ) : (
            <div className="ideas-plate-queued" role="note">
              <p className="ideas-kicker">Surviving Object Plate</p>
              <p>{stop.lookFirstPrompt}</p>
            </div>
          )}

          {stop.twoDates.length > 0 && (
            <div className="ideas-two-dates">
              <p className="ideas-kicker">Two-Date Provenance</p>
              {stop.twoDates.map((td, idx) => (
                <div key={`${stop.id}-td-${idx}`} className="ideas-two-date-row">
                  <div className="ideas-two-date-span">
                    <div className="ideas-date-node">
                      <span className="ideas-date-node-label">{td.primaryLabel}</span>
                      <strong>{td.primaryDate}</strong>
                    </div>
                    <span className="ideas-date-bridge" aria-hidden="true">
                      ━━▶
                    </span>
                    <div className="ideas-date-node">
                      <span className="ideas-date-node-label">{td.secondLabel}</span>
                      <strong>{td.secondDate}</strong>
                    </div>
                  </div>
                  <p>{td.note}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ideas-stop-text-col">
          {familyMode && stop.familyFramingNote && (
            <aside className="ideas-family-note">
              <strong>Reading together (ages 10–14):</strong> {stop.familyFramingNote}
            </aside>
          )}

          <p className="ideas-stop-summary">{stop.summary}</p>

          {stop.coreParagraphs.map((para, idx) => (
            <div key={`${stop.id}-p-${idx}`} className="ideas-core-para">
              <p>{para.text}</p>
              <ChristmasCitations citations={para.citations} sources={sources} />
            </div>
          ))}

          {stop.passage && (
            <blockquote className="ideas-passage">
              <p className="ideas-kicker">Primary Passage</p>
              <p className="ideas-passage-text">“{stop.passage.text}”</p>
              <footer>
                <strong>{stop.passage.speaker}</strong>, <em>{stop.passage.work}</em> (
                {stop.passage.dateLabel}) · {stop.passage.locator}
                {stop.passage.url && (
                  <>
                    {' '}
                    <a href={stop.passage.url} target="_blank" rel="noreferrer">
                      Source text ↗
                    </a>
                  </>
                )}
                {stop.passage.translationNote && (
                  <p className="ideas-translation-note">
                    Translation note: {stop.passage.translationNote}
                  </p>
                )}
              </footer>
              <ChristmasCitations
                citations={stop.passage.citations}
                sources={sources}
              />
            </blockquote>
          )}

          {stop.namedParticipant && (
            <aside
              className="ideas-participant-card"
              aria-label="Named historical participant"
            >
              <p className="ideas-kicker">Named Participant · Beyond Officeholders</p>
              <p className="ideas-participant-name">
                <strong>{stop.namedParticipant.name}</strong> —{' '}
                <span>{stop.namedParticipant.role}</span>
              </p>
              <p>{stop.namedParticipant.note}</p>
              <ChristmasCitations
                citations={stop.namedParticipant.citations}
                sources={sources}
              />
            </aside>
          )}

          {stop.objection && (
            <div className="ideas-objection-box">
              <button
                type="button"
                className="ideas-objection-toggle"
                aria-expanded={showObjection}
                onClick={() => setShowObjection((v) => !v)}
              >
                {showObjection
                  ? 'Hide'
                  : (stop.objection.toggleLabel ??
                    'Test the objection / Who was left out?')}
                : <span>{stop.objection.heading}</span>
              </button>
              {showObjection && (
                <div className="ideas-objection-body">
                  <p>
                    <strong>{stop.objection.challenger}:</strong> {stop.objection.text}
                  </p>
                  {stop.objection.whoWasLeftOut && (
                    <p className="ideas-excluded-note">
                      <strong>Who was left out:</strong> {stop.objection.whoWasLeftOut}
                    </p>
                  )}
                  <ChristmasCitations
                    citations={stop.objection.citations}
                    sources={sources}
                  />
                </div>
              )}
            </div>
          )}

          {stop.whatEvidenceCannotShow && (
            <p className="ideas-limits-note">
              <strong>What the evidence cannot establish:</strong>{' '}
              {stop.whatEvidenceCannotShow}
            </p>
          )}
        </div>
      </div>

      <StopInteractiveWidget stopId={stop.id} />

      <footer className="ideas-stop-foot">
        {stop.forks.length > 0 && (
          <div className="ideas-forks">
            <p className="ideas-kicker">Choose Your Next Move</p>
            <div className="ideas-fork-grid">
              {stop.forks.map((fork) => {
                const meta = LINK_META[fork.kind];
                return (
                  <button
                    key={fork.id}
                    type="button"
                    className={`ideas-fork-btn ideas-fork-btn--${fork.kind}`}
                    onClick={() =>
                      onNavigateStop(fork.targetStopId, fork.targetPathwayId)
                    }
                  >
                    <span className="ideas-fork-head">
                      <span className="ideas-fork-symbol" aria-hidden="true">
                        {meta.symbol}
                      </span>
                      <span className="ideas-fork-kind">{meta.badge}</span>
                    </span>
                    <strong className="ideas-fork-label">{fork.label}</strong>
                    <span className="ideas-fork-note">{fork.evidenceNote}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="ideas-stop-actions">
          {stop.atlasLinks.length > 0 && (
            <div className="ideas-atlas-links">
              <p className="ideas-kicker">Connected Chronos Dossiers</p>
              {stop.atlasLinks.map((link) => (
                <button
                  key={link.subjectId}
                  type="button"
                  className="ideas-atlas-link-btn"
                  onClick={() => onOpenSubject(link.subjectId)}
                >
                  <strong>{link.label} →</strong>
                  <span>{link.note}</span>
                </button>
              ))}
            </div>
          )}

          <div className="ideas-notebook-card">
            <p className="ideas-kicker">Notebook Prompt</p>
            <h4>{stop.notebookPrompt.title}</h4>
            <p>{stop.notebookPrompt.question}</p>
            <button
              type="button"
              className="ideas-save-btn"
              onClick={() =>
                onSaveNote(
                  `${stop.title} · ${stop.notebookPrompt.title}`,
                  stop.notebookPrompt.question,
                  stop.notebookPrompt.starterStem,
                )
              }
            >
              Record a claim in Notebook
            </button>
          </div>
        </div>
      </footer>
    </article>
  );
}
