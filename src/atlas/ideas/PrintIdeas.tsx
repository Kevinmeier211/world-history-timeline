import { useEffect, useState } from 'react';
import {
  IDEA_PATHWAY_IDS,
  loadIdeasExhibition,
  type IdeasExhibitionData,
} from '../ideas-model';
import { EvidenceBadge } from '../christmas/EvidenceBadge';

export function PrintIdeas({ pathway }: { pathway?: string }) {
  const [data, setData] = useState<IdeasExhibitionData | null>(null);
  const [error, setError] = useState('');

  const selectedPathway = IDEA_PATHWAY_IDS.find((id) => id === pathway) ?? null;

  useEffect(() => {
    let active = true;
    loadIdeasExhibition()
      .then((loaded) => {
        if (active) setData(loaded);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load reader.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <article className="print-page">
        <h1>A History of Ideas reader unavailable</h1>
        <p>{error}</p>
      </article>
    );
  }

  if (!data) {
    return (
      <article className="print-page">
        <h1>Preparing A History of Ideas reader…</h1>
      </article>
    );
  }

  const pathways = selectedPathway
    ? data.pathways.filter((p) => p.id === selectedPathway)
    : data.pathways;
  const stops = selectedPathway
    ? data.stops.filter((s) => s.pathwayId === selectedPathway)
    : data.stops;

  return (
    <div className="print-ideas">
      <article className="print-page">
        <header>
          <p>Chronos World History Atlas · Special Wing · {data.dateSpan}</p>
          <h1>
            {data.title}
            {selectedPathway ? ` · ${pathways[0]?.title ?? selectedPathway}` : ''}
          </h1>
          <p>{data.subtitle}</p>
        </header>
        <p>{data.introNote}</p>
        <p>{data.methodologyNote}</p>
      </article>

      {stops.map((stop) => (
        <article key={stop.id} className="print-page">
          <header>
            <p>
              {stop.branchLabel} · {stop.dateLabel} · {stop.place} ({stop.region})
            </p>
            <h2>{stop.title}</h2>
            <p>{stop.subtitle}</p>
            <EvidenceBadge grade={stop.grade} compact />
          </header>
          <p>{stop.summary}</p>
          {stop.coreParagraphs.map((para, idx) => (
            <p key={`${stop.id}-pp-${idx}`}>{para.text}</p>
          ))}
          {stop.passage && (
            <blockquote>
              <p>“{stop.passage.text}”</p>
              <footer>
                {stop.passage.speaker}, <em>{stop.passage.work}</em> (
                {stop.passage.locator})
              </footer>
            </blockquote>
          )}
          {stop.objection && (
            <p>
              <strong>Objection ({stop.objection.challenger}):</strong>{' '}
              {stop.objection.text}
            </p>
          )}
          <p>
            <strong>Notebook prompt:</strong> {stop.notebookPrompt.question}
          </p>
        </article>
      ))}
    </div>
  );
}
