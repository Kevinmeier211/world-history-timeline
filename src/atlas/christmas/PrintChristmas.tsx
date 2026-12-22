import { useEffect, useState } from 'react';
import { asset } from '../data';
import {
  loadChristmasExhibition,
  type ChristmasExhibitionData,
} from '../christmas-model';
import { EvidenceBadge } from './EvidenceBadge';

export function PrintChristmas({ family = false }: { family?: boolean }) {
  const [data, setData] = useState<ChristmasExhibitionData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = family
      ? 'A History of Christmas · Family worksheet · Chronos Atlas'
      : 'A History of Christmas · Exhibition reader · Chronos Atlas';
    loadChristmasExhibition()
      .then(setData)
      .catch((err: unknown) =>
        setError(
          err instanceof Error ? err.message : 'Exhibition data could not load.',
        ),
      );
  }, [family]);

  if (error) {
    return (
      <article className="print-page">
        <h1>Print view unavailable</h1>
        <p>{error}</p>
      </article>
    );
  }
  if (!data) {
    return (
      <article className="print-page">
        <h1>Preparing the History of Christmas print edition…</h1>
      </article>
    );
  }

  const plateById = new Map(data.media.map((p) => [p.id, p]));

  if (family) {
    const stops = data.rooms
      .filter((r) => r.familyStop)
      .sort((a, b) => (a.familyOrder ?? 99) - (b.familyOrder ?? 99));

    return (
      <>
        <article className="print-page lesson-print" aria-labelledby="xmas-print-fam">
          <header>
            <p>Chronos Atlas · Family exploration worksheet · About 10–12 minutes</p>
            <h1 id="xmas-print-fam">{data.title}: Four Objects to Look At Together</h1>
            <p>{data.guidingQuestion}</p>
          </header>
          <div className="lesson-print-objects">
            {stops.map((room) => {
              const plate = plateById.get(room.leadMediaId);
              return (
                <figure key={room.id} className="lesson-print-object">
                  {plate && <img src={asset(plate.thumbnail)} alt={plate.alt} />}
                  <figcaption>
                    <h2>
                      Stop {room.familyOrder} · {room.title}
                    </h2>
                    {plate && (
                      <p>
                        <strong>{plate.title}</strong> ({plate.dateLabel}) ·{' '}
                        {plate.institution} ({plate.accession})
                      </p>
                    )}
                    <p>
                      <strong>Look first:</strong> {room.lookFirstPrompt}
                    </p>
                    <p>
                      <strong>Question:</strong> {room.notebookPrompt.question}
                    </p>
                  </figcaption>
                </figure>
              );
            })}
          </div>
          <section className="lesson-print-response">
            <h2>Record one claim from the evidence</h2>
            <p>
              Name one visible clue you noticed, who made or recorded the object, and
              one detail the evidence leaves uncertain.
            </p>
            <div className="lesson-print-lines" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
          </section>
          <footer className="lesson-print-footer">
            A History of Christmas · Family worksheet <span>1 / 2</span>
          </footer>
        </article>

        <article className="print-page lesson-print" aria-labelledby="xmas-print-guide">
          <header>
            <p>Chronos Atlas · Facilitator guide &amp; source credits</p>
            <h2 id="xmas-print-guide">
              Notes for reading together (ages 10–14 &amp; adults)
            </h2>
            <p>
              Keep this page aside until readers have looked closely at the plates
              first.
            </p>
          </header>
          {stops.map((room) => (
            <section key={room.id}>
              <h3>
                Stop {room.familyOrder} · {room.title}
              </h3>
              <p>
                <strong>Example supported claim:</strong>{' '}
                {room.notebookPrompt.sampleClaim}
              </p>
              <ul className="lesson-print-rubric">
                {room.notebookPrompt.rubric.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <footer className="lesson-print-footer">
            A History of Christmas · Facilitator guide <span>2 / 2</span>
          </footer>
        </article>
      </>
    );
  }

  return (
    <>
      <article className="print-page" aria-labelledby="xmas-print-title">
        <header>
          <p>
            Chronos World History Atlas · Special Exhibition Reader · {data.dateScope}
          </p>
          <h1 id="xmas-print-title">{data.title}</h1>
          <p>
            <strong>{data.guidingQuestion}</strong>
          </p>
          <p>{data.subtitle}</p>
        </header>
        {data.rooms.map((room) => {
          const plate = plateById.get(room.leadMediaId);
          return (
            <section key={room.id} className="xmas-print-room">
              <h2>
                Room {room.number} · {room.title} ({room.dateSpan})
              </h2>
              <p>
                <EvidenceBadge grade={room.grade} compact /> — {room.subtitle}
              </p>
              {plate && (
                <figure className="print-object">
                  <img src={asset(plate.thumbnail)} alt={plate.alt} />
                  <figcaption>
                    <strong>{plate.title}</strong> · {plate.dateLabel} · {plate.credit}{' '}
                    {plate.rights}
                  </figcaption>
                </figure>
              )}
              {room.coreParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph.text}</p>
              ))}
              {room.twoDates.map((pair) => (
                <p key={pair.subject}>
                  <strong>{pair.subject}:</strong> {pair.primaryLabel} (
                  {pair.primaryDate}) vs. {pair.secondLabel} ({pair.secondDate}).{' '}
                  {pair.note}
                </p>
              ))}
            </section>
          );
        })}
      </article>

      <article className="print-page" aria-labelledby="xmas-print-ledger">
        <header>
          <p>Chronos World History Atlas · Myth &amp; Evidence Ledger</p>
          <h2 id="xmas-print-ledger">
            Twenty common claims graded against primary sources
          </h2>
        </header>
        {data.ledger.map((item) => (
          <p key={item.id}>
            <EvidenceBadge grade={item.grade} compact />{' '}
            <strong>“{item.statement}”</strong> — {item.corrected}
          </p>
        ))}
        <section className="print-sources">
          <h3>Selected institutional &amp; primary sources</h3>
          {data.sources.slice(0, 24).map((source) => (
            <p key={source.id}>
              <strong>{source.title}</strong> · {source.institution}.{' '}
              <a href={source.url}>{source.url}</a> (consulted {source.accessed}).
            </p>
          ))}
        </section>
      </article>
    </>
  );
}
