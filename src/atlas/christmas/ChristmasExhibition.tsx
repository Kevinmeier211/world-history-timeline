import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import type { RuntimeCorpus, Subject } from '../model';
import {
  loadChristmasExhibition,
  type ChristmasExhibitionData,
  type ChristmasPlate,
  type ChristmasTrack,
  type ExhibitionRoom,
} from '../christmas-model';
import { ChristmasCitations, EvidenceBadge, EvidenceKey } from './EvidenceBadge';
import { ExhibitionPlate } from './ExhibitionPlate';
import { StrataTimeline } from './StrataTimeline';
import { CalendarDriftPanel, TwoExplanationsPanel } from './CalendarInteractives';
import {
  GospelComparisonAndStrip,
  LaborComparisonPanel,
  PosadaBroadsideFlip,
  TreeEditAndLineagePanel,
  TruceAndParolPanel,
} from './VisualInteractives';
import { ChristmasWorldMap } from './ChristmasWorldMap';
import {
  ChristmasEpilogue,
  OpeningSortPanel,
  type GuessChoice,
} from './ChristmasEpilogue';
import './christmas.css';

const GUESS_STORAGE_KEY = 'chronos.christmas.guesses.v1';

function readStoredGuesses(): Record<string, GuessChoice> {
  try {
    const raw = sessionStorage.getItem(GUESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, GuessChoice> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'sure' || v === 'unsure' || v === 'doubt') clean[k] = v;
    }
    return clean;
  } catch {
    return {};
  }
}

function YuleAndGreccioPanel({ data }: { data: ChristmasExhibitionData }) {
  return (
    <div
      className="xmas-interactive-card"
      aria-label="Comparing Bede, Greccio, and the Trinity Carol Roll"
    >
      <p className="xmas-eyebrow">
        Reading what medieval sources record—and what they omit
      </p>
      <h4>Three medieval windows: 725 · 1223 · early 1400s</h4>
      <div className="xmas-distances-grid">
        <article className="xmas-distance-card">
          <div className="xmas-row-head">
            <p className="xmas-eyebrow">Northumbria · 725 CE</p>
            <EvidenceBadge grade="tradition" compact />
          </div>
          <h5>Bede on Giuli &amp; Northern Yule</h5>
          <p>
            Bede records the winter month name <em>Giuli</em> and <em>Modranecht</em>{' '}
            (Mothers’ Night), while Snorri writes 300 years after King Hákon about
            moving <em>Jól</em>. Beyond those brief lines, surviving texts do not tell
            us the details of pre-Christian Yule rituals—a key lesson in historical
            honesty.
          </p>
        </article>
        <article className="xmas-distance-card">
          <div className="xmas-row-head">
            <p className="xmas-eyebrow">Greccio, Italy · 1223 CE</p>
            <EvidenceBadge grade="documented" compact />
          </div>
          <h5>A manger, hay, and a Mass</h5>
          <p>
            Thomas of Celano’s <em>First Life</em> (written c. 1228–29) describes
            Francis asking villagers for a manger, hay, a live ox, and an ass so a
            priest could celebrate midnight Mass—with no actors and no carved figurines.
          </p>
        </article>
        <article className="xmas-distance-card">
          <div className="xmas-row-head">
            <p className="xmas-eyebrow">England · Early 1400s</p>
            <EvidenceBadge grade="documented" compact />
          </div>
          <h5>The Trinity Carol Roll (MS O.3.58)</h5>
          <p>
            Thirteen early English carols—ending with <em>Ther is no rose</em>—were
            copied onto a narrow parchment roll rather than a bound book so several
            singers could stand together and read polyphonic parts aloud.
          </p>
        </article>
      </div>
      <ChristmasCitations
        citations={[
          { source: 'xmas-celano-greccio', locator: 'First Life, ch. 30' },
          { source: 'xmas-trinity-carol', locator: 'Trinity MS O.3.58, item 13' },
          { source: 'xmas-wordorigins', locator: 'Cristesmæsse c. 1000' },
        ]}
        sources={data.sources}
      />
    </div>
  );
}

function LawVsPaintingSpread({
  plateById,
  data,
}: {
  plateById: Map<string, ChristmasPlate>;
  data: ChristmasExhibitionData;
}) {
  const steen = plateById.get('jan-steen-sk-a-385');
  return (
    <div
      className="xmas-law-spread"
      aria-label="Comparing the 1659 Massachusetts statute with Jan Steen's Dutch painting"
    >
      <div className="xmas-statute-panel">
        <p className="xmas-eyebrow">Massachusetts Bay General Court · 11 May 1659</p>
        <div className="xmas-big-statute">Five shillings</div>
        <p>
          For preventing disorders arising in several places within this jurisdiction by
          reason of some still observing such festivals as were superstitiously kept in
          other communities, the General Court ordered that anyone found observing
          Christmas—by <strong>forbearing of labor, feasting, or any other way</strong>—
          shall pay <strong>five shillings</strong> as a fine to the county.
        </p>
        <p className="xmas-scope-note">
          Paraphrased from the{' '}
          <em>Records of the Governor and Company of the Massachusetts Bay</em>, Vol.
          IV, Part I, p. 366 (repealed 1681). Do not rely on the modern “1659 Boston
          Public Notice” novelty poster circulating online.
        </p>
        <div className="xmas-law-question">
          <strong>Question across the Atlantic:</strong> What can a court order tell us
          about colonial officials? What can Jan Steen’s 1665–68 Dutch painting show
          that a law could never reveal?
        </div>
        <ChristmasCitations
          citations={[
            { source: 'xmas-mass-1659', locator: 'Vol. IV, Pt. I, p. 366' },
            { source: 'xmas-parliament-1647', locator: 'June 1647 ordinance' },
          ]}
          sources={data.sources}
        />
      </div>
      {steen && (
        <div className="xmas-law-companion">
          <ExhibitionPlate
            plate={steen}
            sources={data.sources}
            compact
            showAnnotationsDefault
          />
        </div>
      )}
    </div>
  );
}

function RoomSection({
  familyWalk,
  room,
  data,
  plateById,
  corpus,
  openSubject,
  onSave,
}: {
  familyWalk?: { stop: number; total: number; next?: () => void };
  room: ExhibitionRoom;
  data: ChristmasExhibitionData;
  plateById: Map<string, ChristmasPlate>;
  corpus: RuntimeCorpus;
  openSubject: (subject: Subject) => void;
  onSave: (title: string, question: string, answer?: string) => void;
}) {
  const [draftClaim, setDraftClaim] = useState('');
  const leadPlate = plateById.get(room.leadMediaId);
  const secondaryPlates = room.secondaryMediaIds
    .map((id) => plateById.get(id))
    .filter((p): p is ChristmasPlate => Boolean(p));

  const renderInteractive = () => {
    switch (room.interactive) {
      case 'gospels-strip':
        return (
          <GospelComparisonAndStrip
            strip={data.pictureStrip}
            plateById={plateById}
            sources={data.sources}
          />
        );
      case 'two-explanations':
        return <TwoExplanationsPanel sources={data.sources} />;
      case 'calendar-drift':
        return (
          <CalendarDriftPanel
            communities={data.calendarCommunities}
            seasonWalk={data.seasonWalk}
            sources={data.sources}
          />
        );
      case 'yule-greccio':
        return <YuleAndGreccioPanel data={data} />;
      case 'steen-pins': {
        const bicci = plateById.get('bicci-st-nicholas-dowries');
        return bicci ? (
          <div className="xmas-interactive-card">
            <p className="xmas-eyebrow">
              Compare medieval Italy with the 1660s Dutch hearth
            </p>
            <h4>From a window dowry (1433–35) to a hearth chimney (1665–68)</h4>
            <ExhibitionPlate
              plate={bicci}
              sources={data.sources}
              showAnnotationsDefault
            />
          </div>
        ) : null;
      }
      case 'law-vs-painting':
        return <LawVsPaintingSpread plateById={plateById} data={data} />;
      case 'posada-flip':
        return <PosadaBroadsideFlip plateById={plateById} sources={data.sources} />;
      case 'labor-triptych':
        return <LaborComparisonPanel sources={data.sources} />;
      case 'tree-edit-and-lineage':
        return (
          <TreeEditAndLineagePanel
            lineages={data.giftLineages}
            plateById={plateById}
            sources={data.sources}
          />
        );
      case 'truce-and-rotor':
        return <TruceAndParolPanel sources={data.sources} />;
      default:
        return null;
    }
  };

  return (
    <article
      id={room.id}
      className="xmas-room"
      aria-labelledby={`${room.id}-title`}
      data-room-id={room.id}
    >
      <header className="xmas-room-header">
        <div className="xmas-room-kicker">
          <span className="xmas-room-num">
            Room {String(room.number).padStart(2, '0')}
          </span>
          <span>{room.gallery}</span>
          <span>· {room.dateSpan}</span>
          {familyWalk ? (
            <span className="xmas-family-tag">
              Family walk · Stop {familyWalk.stop} of {familyWalk.total}
            </span>
          ) : (
            room.familyStop && (
              <span className="xmas-family-tag">
                Family Stop {room.familyOrder} of 4
              </span>
            )
          )}
        </div>
        <div className="xmas-row-head">
          <h2 id={`${room.id}-title`}>{room.title}</h2>
          <EvidenceBadge grade={room.grade} />
        </div>
        {familyWalk?.next && (
          <button className="xmas-btn-primary" onClick={familyWalk.next}>
            Next family stop →
          </button>
        )}
        <p className="xmas-room-subtitle">{room.subtitle}</p>
      </header>

      <div className="xmas-room-opening">
        {leadPlate && (
          <div className="xmas-room-lead-plate">
            <ExhibitionPlate
              plate={leadPlate}
              sources={data.sources}
              showAnnotationsDefault={room.id === 'room-5'}
            />
          </div>
        )}
        <div className="xmas-room-reading">
          <aside className="xmas-look-first" aria-label="Look first prompt">
            <p className="xmas-eyebrow">
              Look first · Before reading the interpretation
            </p>
            <p>{room.lookFirstPrompt}</p>
          </aside>

          {room.coreParagraphs.map((paragraph, idx) => (
            <div key={idx} className="xmas-core-paragraph">
              <p>{paragraph.text}</p>
              <ChristmasCitations
                citations={paragraph.citations}
                sources={data.sources}
              />
            </div>
          ))}

          {room.twoDates.length > 0 && (
            <section className="xmas-two-dates" aria-label="Dates that need two labels">
              <p className="xmas-eyebrow">Dates that need two labels</p>
              <div className="xmas-two-dates-grid">
                {room.twoDates.map((pair) => (
                  <dl key={pair.subject} className="xmas-date-pair">
                    <dt className="xmas-date-subject">{pair.subject}</dt>
                    <dd>
                      <strong>{pair.primaryLabel}:</strong> {pair.primaryDate}
                    </dd>
                    <dd>
                      <strong>{pair.secondLabel}:</strong> {pair.secondDate}
                    </dd>
                    <dd className="xmas-date-note">{pair.note}</dd>
                  </dl>
                ))}
              </div>
            </section>
          )}

          <details className="xmas-historical-drawer">
            <summary>{room.drawerTitle}</summary>
            <div className="xmas-drawer-body">
              {room.drawerSections.map((section) => (
                <section key={section.heading} className="xmas-drawer-section">
                  <div className="xmas-row-head">
                    <h4>{section.heading}</h4>
                    {section.grade && <EvidenceBadge grade={section.grade} compact />}
                  </div>
                  <p>{section.text}</p>
                  <ChristmasCitations
                    citations={section.citations}
                    sources={data.sources}
                  />
                </section>
              ))}
            </div>
          </details>
        </div>
      </div>

      <div className="xmas-room-interactive">{renderInteractive()}</div>

      {secondaryPlates.length > 0 && (
        <details
          className="xmas-secondary-gallery"
          open={room.id === 'room-7' || room.id === 'room-9'}
        >
          <summary>
            Additional museum plates in Room {room.number} ({secondaryPlates.length})
          </summary>
          <div className="xmas-secondary-grid">
            {secondaryPlates.map((plate) => (
              <ExhibitionPlate
                key={plate.id}
                plate={plate}
                sources={data.sources}
                compact
                showAnnotationsDefault={plate.id === 'nast-santa-camp-1863'}
              />
            ))}
          </div>
        </details>
      )}

      {room.atlasLinks.length > 0 && (
        <aside className="xmas-atlas-bridges" aria-label="Elsewhere in Chronos Atlas">
          <p className="xmas-eyebrow">
            Elsewhere in Chronos Atlas (contextual background)
          </p>
          <div className="xmas-bridge-list">
            {room.atlasLinks.map((bridge) => {
              const target = corpus.subjects.find((s) => s.id === bridge.subjectId);
              if (!target) return null;
              return (
                <button
                  key={bridge.subjectId}
                  type="button"
                  className="xmas-bridge-btn"
                  onClick={() => openSubject(target)}
                >
                  <strong>{bridge.label} →</strong>
                  <span>{bridge.note}</span>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      <section
        className="xmas-room-notebook"
        aria-label={`Record a claim for Room ${room.number}`}
      >
        <div className="xmas-row-head">
          <p className="xmas-eyebrow">Keep a claim in your Notebook</p>
        </div>
        <p className="xmas-notebook-question">{room.notebookPrompt.question}</p>
        <form
          className="xmas-claim-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSave(
              room.notebookPrompt.title,
              room.notebookPrompt.question,
              draftClaim.trim(),
            );
          }}
        >
          <label htmlFor={`${room.id}-claim`}>
            Your evidence-based note (optional)
          </label>
          <textarea
            id={`${room.id}-claim`}
            rows={2}
            maxLength={2000}
            value={draftClaim}
            onChange={(event) => setDraftClaim(event.target.value)}
            placeholder="Name one visible detail or source clue…"
          />
          <div className="xmas-claim-actions">
            <button type="submit" className="xmas-btn-primary">
              Save to Notebook
            </button>
            <details className="xmas-rubric-details">
              <summary>Check your reasoning</summary>
              <ul>
                {room.notebookPrompt.rubric.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p>
                <strong>Example claim:</strong> {room.notebookPrompt.sampleClaim}
              </p>
            </details>
          </div>
        </form>
      </section>
      {familyWalk?.next && (
        <button className="xmas-btn-primary" onClick={familyWalk.next}>
          Next family stop →
        </button>
      )}
    </article>
  );
}

export function ChristmasExhibition({
  corpus,
  track,
  section,
  onChangeTrack,
  onSelectSection,
  onClose,
  openSubject,
  onSave,
  onReady,
}: {
  corpus: RuntimeCorpus;
  track: ChristmasTrack;
  section?: string;
  onChangeTrack: (next: ChristmasTrack) => void;
  onSelectSection: (sectionId: string, track?: ChristmasTrack) => void;
  onClose: () => void;
  openSubject: (subject: Subject) => void;
  onSave: (title: string, question: string, answer?: string) => void;
  onReady: () => void;
}) {
  const [data, setData] = useState<ChristmasExhibitionData | null>(null);
  const [error, setError] = useState('');
  const [guesses, setGuesses] =
    useState<Record<string, GuessChoice>>(readStoredGuesses);

  useEffect(() => {
    let active = true;
    loadChristmasExhibition()
      .then((loaded) => {
        if (active) setData(loaded);
      })
      .catch((err: unknown) => {
        if (active)
          setError(
            err instanceof Error ? err.message : 'The exhibition data could not load.',
          );
      });
    return () => {
      active = false;
    };
  }, []);

  useLayoutEffect(() => {
    if (data || error) onReady();
  }, [data, error, onReady]);

  const plateById = useMemo(() => {
    const map = new Map<string, ChristmasPlate>();
    for (const plate of data?.media ?? []) map.set(plate.id, plate);
    return map;
  }, [data]);

  const visibleRooms = useMemo(() => {
    if (!data) return [];
    if (track === 'full') return data.rooms;
    if (track === 'family')
      return data.rooms
        .filter((r) => r.familyStop)
        .sort((a, b) => (a.familyOrder ?? 99) - (b.familyOrder ?? 99));
    return data.rooms.filter((r) => r.trails.includes(track));
  }, [data, track]);

  function updateGuess(id: string, choice: GuessChoice) {
    setGuesses((prev) => {
      const next = { ...prev, [id]: choice };
      try {
        sessionStorage.setItem(GUESS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* Session persistence is optional. */
      }
      return next;
    });
  }

  function jumpToSection(targetId: string) {
    const hidden =
      targetId.startsWith('room-') &&
      !visibleRooms.some((room) => room.id === targetId);
    onSelectSection(targetId, hidden ? 'full' : track);
  }

  if (error) {
    return (
      <section className="page-reading" role="alert">
        <h1 data-reading-title tabIndex={-1}>
          A History of Christmas could not open
        </h1>
        <p>{error}</p>
        <div className="actions">
          <button type="button" onClick={() => window.location.reload()}>
            Reload exhibition
          </button>
          <button type="button" onClick={onClose}>
            ← Back to the atlas
          </button>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="page-reading" data-reading-ready="false" aria-busy="true">
        <h1 data-reading-title tabIndex={-1}>
          Opening A History of Christmas…
        </h1>
        <p>Loading museum plates, primary sources, and interactive visual layers.</p>
      </section>
    );
  }

  const heroPlate = plateById.get(data.heroMediaId);

  return (
    <div className="xmas-exhibition" data-track={track}>
      {/* Entrance split-folio on deep solstice indigo */}
      <header className="xmas-hero xmas-indigo-stage">
        <div className="xmas-hero-copy">
          <div className="xmas-hero-top-links">
            <button type="button" className="xmas-btn-indigo-quiet" onClick={onClose}>
              ← Return to Chronos Atlas
            </button>
            <a
              href="?print=christmas"
              target="_blank"
              rel="noreferrer"
              className="xmas-indigo-link"
            >
              Print exhibition reader ↗
            </a>
            <a
              href="?print=christmas-family"
              target="_blank"
              rel="noreferrer"
              className="xmas-indigo-link"
            >
              Print family worksheet ↗
            </a>
          </div>
          <p className="xmas-eyebrow xmas-eyebrow--indigo">
            Chronos Special Exhibition · {data.dateScope}
          </p>
          <h1 data-reading-title tabIndex={-1}>
            {data.title}
          </h1>
          <p className="xmas-hero-question">{data.guidingQuestion}</p>
          <p className="xmas-indigo-copy">{data.subtitle}</p>
          <div className="xmas-hero-actions">
            <button
              type="button"
              className="xmas-btn-gilt"
              onClick={() => jumpToSection('room-1')}
            >
              Enter Room 1 →
            </button>
            <button
              type="button"
              className="xmas-btn-indigo"
              onClick={() => {
                onSelectSection('room-1', 'family');
              }}
            >
              Start 12-minute family walk (4 stops)
            </button>
            <button
              type="button"
              className="xmas-btn-indigo-quiet"
              onClick={() => jumpToSection('strata')}
            >
              Jump to 1–2000 CE timeline
            </button>
          </div>
        </div>
        {heroPlate && (
          <div className="xmas-hero-artwork">
            <ExhibitionPlate
              plate={heroPlate}
              sources={data.sources}
              priority
              variant="indigo"
            />
          </div>
        )}
      </header>

      <div className="xmas-body">
        {section?.startsWith('room-') &&
          !visibleRooms.some((room) => room.id === section) && (
            <p role="status">
              This room is unavailable on this route.{' '}
              <button onClick={() => onChangeTrack('full')}>Show all rooms</button>
            </p>
          )}
        {/* Track switcher & visitor itinerary */}
        <section
          className="xmas-itinerary"
          aria-label="Visitor tracks and room itinerary"
        >
          <div
            className="xmas-track-bar"
            role="group"
            aria-label="Choose a visitor route"
          >
            {data.tracks.map((item) => (
              <button
                key={item.id}
                type="button"
                className="xmas-track-btn"
                aria-pressed={track === item.id}
                onClick={() => onChangeTrack(item.id)}
              >
                <strong>{item.label}</strong>
                <span>{item.duration}</span>
              </button>
            ))}
          </div>
          <p className="xmas-track-desc">
            {data.tracks.find((item) => item.id === track)?.description}
          </p>

          <nav className="xmas-room-toc" aria-label="Exhibition rooms">
            {visibleRooms.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => jumpToSection(room.id)}
              >
                <span className="xmas-toc-num">
                  {String(room.number).padStart(2, '0')}
                </span>
                <span>{room.title}</span>
              </button>
            ))}
            <button type="button" onClick={() => jumpToSection('world-map')}>
              <span className="xmas-toc-num">Map</span>
              <span>19 Global Places</span>
            </button>
            <button type="button" onClick={() => jumpToSection('ledger')}>
              <span className="xmas-toc-num">20</span>
              <span>Myth &amp; Evidence Ledger</span>
            </button>
            <button type="button" onClick={() => jumpToSection('personal-timeline')}>
              <span className="xmas-toc-num">★</span>
              <span>How Old Is Your Christmas?</span>
            </button>
          </nav>

          <EvidenceKey />
        </section>

        {/* Opening 6-claim warm-up + 1-2000 CE Strata Timeline */}
        <OpeningSortPanel
          statements={data.openingSort}
          guesses={guesses}
          onChange={updateGuess}
          onSaveGuesses={() => {
            const summary = data.openingSort
              .filter((s) => guesses[s.id])
              .map((s) => `${s.claim} [${guesses[s.id]}]`)
              .join(' | ');
            onSave(
              'A History of Christmas · Opening guesses',
              'Before exploring the rooms, which claims did I feel sure about or doubt?',
              summary,
            );
          }}
        />

        <StrataTimeline
          marks={data.strata}
          sources={data.sources}
          onJumpRoom={jumpToSection}
        />

        {/* Active Room Sequence */}
        <section className="xmas-rooms" aria-label="Exhibition rooms">
          {track !== 'full' && (
            <div className="xmas-filter-banner" role="status">
              <span>
                Showing <strong>{visibleRooms.length}</strong> rooms for{' '}
                <strong>{data.tracks.find((t) => t.id === track)?.label}</strong>.
              </span>
              <button type="button" onClick={() => onChangeTrack('full')}>
                Show all 10 rooms
              </button>
            </div>
          )}

          {visibleRooms.map((room, index) => (
            <RoomSection
              familyWalk={
                track === 'family'
                  ? {
                      stop: index + 1,
                      total: visibleRooms.length,
                      next: visibleRooms[index + 1]
                        ? () => jumpToSection(visibleRooms[index + 1]!.id)
                        : undefined,
                    }
                  : undefined
              }
              key={room.id}
              room={room}
              data={data}
              plateById={plateById}
              corpus={corpus}
              openSubject={openSubject}
              onSave={onSave}
            />
          ))}
        </section>

        {/* Dated post-2000 Living Traditions coda */}
        <section
          id="living-traditions"
          className="xmas-living-section"
          aria-labelledby="xmas-living-heading"
        >
          <header className="xmas-section-head">
            <p className="xmas-eyebrow">
              Living traditions · Dated post-2000 community reporting (separate from the
              1–2000 CE historical axis)
            </p>
            <h2 id="xmas-living-heading">The makers keeping winter traditions alive</h2>
          </header>
          <div className="xmas-living-grid">
            {data.livingTraditions.map((entry) => (
              <article key={entry.id} className="xmas-living-card">
                <p className="xmas-eyebrow">
                  {entry.place} · {entry.recordedYear}
                </p>
                <h3>{entry.title}</h3>
                <p>{entry.summary}</p>
                <ChristmasCitations
                  citations={entry.citations}
                  sources={data.sources}
                />
              </article>
            ))}
          </div>
        </section>

        {/* Global Geography */}
        <ChristmasWorldMap
          places={data.worldPlaces}
          sources={data.sources}
          onJumpRoom={jumpToSection}
        />

        {/* Epilogue: Guess revisit, 20-claim ledger, personal timeline */}
        <ChristmasEpilogue
          openingSort={data.openingSort}
          guesses={guesses}
          ledger={data.ledger}
          personalCustoms={data.personalCustoms}
          sources={data.sources}
          onJumpRoom={jumpToSection}
          onSavePersonal={(summary) =>
            onSave(
              'How old is my Christmas?',
              'When was each custom my household keeps or recognizes first documented?',
              summary,
            )
          }
        />
      </div>
    </div>
  );
}
