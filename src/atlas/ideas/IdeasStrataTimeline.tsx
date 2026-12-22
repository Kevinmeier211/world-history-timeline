import { useState } from 'react';
import {
  IDEA_PATHWAY_IDS,
  type IdeaPathway,
  type IdeaPathwayId,
  type IdeaStrataMark,
} from '../ideas-model';
import { EvidenceBadge } from '../christmas/EvidenceBadge';

const PATHWAY_LABELS: Record<IdeaPathwayId, string> = {
  democracy: 'Democracy & Self-Rule',
  evidence: 'History of Evidence',
  mind: 'Mind & Brain',
};

export function IdeasStrataTimeline({
  strata,
  pathways,
  activePathway,
  onSelectStop,
}: {
  strata: IdeaStrataMark[];
  pathways: IdeaPathway[];
  activePathway: IdeaPathwayId | 'all';
  onSelectStop: (stopId: string, pathwayId: IdeaPathwayId) => void;
}) {
  const [enabled, setEnabled] = useState<Record<IdeaPathwayId, boolean>>({
    democracy: true,
    evidence: true,
    mind: true,
  });

  function togglePathway(id: IdeaPathwayId) {
    setEnabled((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  }

  const visibleMarks = strata.filter((mark) =>
    activePathway === 'all' ? enabled[mark.pathwayId] : enabled[mark.pathwayId],
  );

  return (
    <section className="ideas-strata" aria-labelledby="ideas-strata-heading">
      <div className="ideas-strata-head">
        <div>
          <p className="ideas-kicker">Braided Chronology · c. 1600 BCE – 1997 CE</p>
          <h2 id="ideas-strata-heading">Strata of Ideas</h2>
          <p className="ideas-strata-lead">
            Toggle pathways to see political arguments, standards of evidence, and
            theories of the mind unfolding side by side. Select any stop to jump to its
            object and primary argument.
          </p>
        </div>
        <div
          className="ideas-strata-toggles"
          role="group"
          aria-label="Filter timeline pathways"
        >
          {IDEA_PATHWAY_IDS.map((id) => {
            const meta = pathways.find((p) => p.id === id);
            return (
              <button
                key={id}
                type="button"
                className={`ideas-strand-pill ideas-strand-pill--${id}`}
                aria-pressed={enabled[id]}
                onClick={() => togglePathway(id)}
              >
                <span className="ideas-strand-dot" aria-hidden="true" />
                {meta?.shortTitle ?? PATHWAY_LABELS[id]}
              </button>
            );
          })}
        </div>
      </div>

      <ol className="ideas-strata-rail">
        {visibleMarks.map((mark) => (
          <li
            key={mark.id}
            className={`ideas-strata-item ideas-strata-item--${mark.pathwayId}`}
          >
            <button
              type="button"
              className="ideas-strata-button"
              onClick={() => onSelectStop(mark.stopId, mark.pathwayId)}
            >
              <span className="ideas-strata-meta">
                <span
                  className={`ideas-pathway-tag ideas-pathway-tag--${mark.pathwayId}`}
                >
                  {PATHWAY_LABELS[mark.pathwayId]}
                </span>
                <span className="ideas-strata-year">{mark.yearLabel}</span>
              </span>
              <strong className="ideas-strata-title">{mark.title}</strong>
              <span className="ideas-strata-summary">{mark.summary}</span>
              <span className="ideas-strata-footer">
                <EvidenceBadge grade={mark.grade} compact />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
