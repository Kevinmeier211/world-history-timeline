import { useMemo, useState } from 'react';
import { asset } from '../data';
import { worldXY } from '../map-view';
import type { Source } from '../model';
import type { WorldFestivalPlace } from '../christmas-model';
import { ChristmasCitations, EvidenceBadge } from './EvidenceBadge';

const THEMES = [
  { id: 'all', label: 'All places' },
  { id: 'liturgy', label: 'Liturgy & calendars' },
  { id: 'bans', label: 'Bans & debates' },
  { id: 'oceans', label: 'Oceans & local makers' },
  { id: 'print', label: 'Trees & print' },
  { id: 'modern', label: '20th c. & living craft' },
] as const;

export function ChristmasWorldMap({
  places,
  sources,
  onJumpRoom,
}: {
  places: WorldFestivalPlace[];
  sources: Source[];
  onJumpRoom: (roomId: string) => void;
}) {
  const [theme, setTheme] = useState<(typeof THEMES)[number]['id']>('all');
  const [selectedId, setSelectedId] = useState<string>(places[0]?.id ?? '');

  const visible = useMemo(
    () => places.filter((p) => theme === 'all' || p.theme === theme),
    [places, theme],
  );
  const selected = visible.find((p) => p.id === selectedId) ?? visible[0] ?? null;

  return (
    <section
      id="world-map"
      className="xmas-map-section"
      aria-labelledby="xmas-map-heading"
    >
      <header className="xmas-section-head">
        <p className="xmas-eyebrow">
          Where the records come from · All 7 Chronos world regions
        </p>
        <h2 id="xmas-map-heading">A global geography of dated evidence</h2>
        <p className="xmas-lead">
          Each numbered pin marks a documented place, the date kept there, and its first
          local record in this exhibition. Dots locate places without claiming borders
          or undocumented diffusion arrows.
        </p>
      </header>

      <div
        className="xmas-map-filters"
        role="group"
        aria-label="Filter map places by theme"
      >
        {THEMES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={theme === item.id}
            onClick={() => setTheme(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="xmas-map-layout">
        <div className="xmas-map-stage">
          <div className="xmas-map-canvas">
            <img
              src={asset('/atlas/land.svg')}
              alt="World map showing numbered exhibition locations across all seven regions"
              className="xmas-map-land"
              loading="lazy"
              decoding="async"
            />
            {visible.map((place, index) => {
              const [x, y] = worldXY(place.coordinates);
              const leftPct = (x / 720) * 100;
              const topPct = (y / 360) * 100;
              const isSelected = selected?.id === place.id;
              return (
                <button
                  key={place.id}
                  type="button"
                  className={`xmas-map-pin${isSelected ? ' is-selected' : ''}`}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  aria-pressed={isSelected}
                  aria-label={`${index + 1}. ${place.place} (${place.dateKept})`}
                  onClick={() => setSelectedId(place.id)}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
          <p className="xmas-plate-meta">
            Natural Earth coastline · Chronos Atlas projection. Note: Harriet Jacobs
            published her book in Boston (1861) recalling Christmas in Edenton, North
            Carolina—both places appear on this map.
          </p>
        </div>

        <div className="xmas-map-sidebar">
          {selected && (
            <article className="xmas-map-detail" aria-live="polite">
              <div className="xmas-row-head">
                <p className="xmas-eyebrow">{selected.region}</p>
                <EvidenceBadge grade={selected.grade} compact />
              </div>
              <h3>{selected.place}</h3>
              <dl className="xmas-map-facts">
                <div>
                  <dt>Date kept</dt>
                  <dd>{selected.dateKept}</dd>
                </div>
                <div>
                  <dt>First local record here</dt>
                  <dd>{selected.firstRecord}</dd>
                </div>
              </dl>
              <p>{selected.summary}</p>
              <ChristmasCitations citations={selected.citations} sources={sources} />
              <button
                type="button"
                className="xmas-btn-primary"
                onClick={() => onJumpRoom(selected.roomId)}
              >
                Jump to {selected.roomId.replace('room-', 'Room ')} →
              </button>
            </article>
          )}

          <ol className="xmas-map-list" aria-label="Navigable place list">
            {visible.map((place, index) => (
              <li key={place.id}>
                <button
                  type="button"
                  aria-pressed={selected?.id === place.id}
                  onClick={() => setSelectedId(place.id)}
                >
                  <span className="xmas-map-index">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>
                    <strong>{place.place}</strong>
                    <small>{place.firstRecord}</small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
