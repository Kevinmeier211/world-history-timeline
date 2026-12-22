import { splitDateLine } from './geometry';
import { asset } from './data';
import { formatYear } from '../lib/years';
import type { Subject, Relation } from './model';
import { useState } from 'react';
import { fitMapView, worldMapView, worldXY as xy, type MapView } from './map-view';
export function AtlasMap({
  subjects,
  selected,
  year,
  onSelect,
  relation,
  nearbyIds = [],
  compact = false,
  onOpen = onSelect,
}: {
  subjects: Subject[];
  selected: string | null;
  year: number;
  onSelect: (s: Subject) => void;
  relation?: Relation;
  nearbyIds?: string[];
  compact?: boolean;
  onOpen?: (s: Subject) => void;
}) {
  const [box, setBox] = useState<MapView>(worldMapView);
  const [focusedId, setFocusedId] = useState(selected);
  const focused = subjects.find((s) => s.id === (compact ? selected : focusedId));
  const points = subjects.map((item) => {
    const [x, y] = xy(item.coordinates);
    return {
      left: ((x - box[0]) / box[2]) * 100,
      top: ((y - box[1]) / box[3]) * 100,
      item,
    };
  });
  function select(subject: Subject) {
    setFocusedId(subject.id);
    const point = points.find((p) => p.item === subject);
    if (
      point &&
      (point.left < 0 || point.left > 100 || point.top < 0 || point.top > 100)
    )
      setBox(worldMapView);
    onSelect(subject);
  }
  const zoom = (factor: number) => {
    const width = Math.min(720, Math.max(90, box[2] * factor));
    const center = focused;
    const [cx, cy] = center
      ? xy(center.coordinates)
      : [box[0] + box[2] / 2, box[1] + box[3] / 2];
    setBox([
      Math.max(0, Math.min(720 - width, cx - width / 2)),
      Math.max(0, Math.min(360 - width / 2, cy - width / 4)),
      width,
      width / 2,
    ]);
  };
  const pan = (dx: number, dy: number) =>
    setBox([
      Math.max(0, Math.min(720 - box[2], box[0] + (dx * box[2]) / 4)),
      Math.max(0, Math.min(360 - box[3], box[1] + (dy * box[3]) / 4)),
      box[2],
      box[3],
    ]);
  return (
    <section
      className={`map-panel ${compact ? 'compact-map' : ''}`}
      aria-label={`Geographic overview around ${formatYear(year)}`}
    >
      <div className="map-caption">
        <h2>Places across the world</h2>
        <strong>{formatYear(year)}</strong>
      </div>
      <details className="map-navigation" open={compact ? undefined : true}>
        <summary>Map controls &amp; place finder</summary>
        <div className="map-controls" aria-label="Map navigation">
          <button onClick={() => zoom(0.5)} disabled={box[2] <= 90}>
            Zoom in
          </button>
          <button onClick={() => zoom(2)} disabled={box[2] >= 720}>
            Zoom out
          </button>
          <button
            onClick={() => {
              setBox(
                fitMapView([
                  ...subjects.map((s) => s.coordinates),
                  ...(relation?.route ?? []),
                ]),
              );
            }}
          >
            Fit shown places
          </button>
          <button
            onClick={() => {
              setBox(worldMapView);
            }}
          >
            Whole world
          </button>
          <button
            aria-label="Move map west"
            onClick={() => pan(-1, 0)}
            disabled={box[0] === 0}
          >
            ←
          </button>
          <button
            aria-label="Move map east"
            onClick={() => pan(1, 0)}
            disabled={box[0] + box[2] >= 720}
          >
            →
          </button>
          <button
            aria-label="Move map north"
            onClick={() => pan(0, -1)}
            disabled={box[1] === 0}
          >
            ↑
          </button>
          <button
            aria-label="Move map south"
            onClick={() => pan(0, 1)}
            disabled={box[1] + box[3] >= 360}
          >
            ↓
          </button>
        </div>
        <div className="map-place-picker">
          <label htmlFor="map-place-picker">Locate a place</label>
          <select
            id="map-place-picker"
            value={focused?.id ?? ''}
            onChange={(event) => {
              const subject = subjects.find((s) => s.id === event.target.value);
              if (subject) {
                setFocusedId(subject.id);
                if (compact) onSelect(subject);
                setBox(fitMapView([subject.coordinates]));
              }
            }}
          >
            <option value="" disabled>
              Choose a named place
            </option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.place} · {s.interval.label}
              </option>
            ))}
          </select>
        </div>
      </details>
      <div className="map-and-list">
        <div>
          <div className="map-canvas">
            <svg
              role="img"
              aria-label="Approximate places on a modern coastline. Use the named buttons to select a case."
              viewBox={box.join(' ')}
            >
              <rect width="720" height="360" fill="var(--map-water)" />
              <image href={asset('/atlas/land.svg')} width="720" height="360" />
              {[60, 120, 180, 240, 300].map((y) => (
                <line key={y} x1="0" x2="720" y1={y} y2={y} className="graticule" />
              ))}
              {relation?.route &&
                splitDateLine(relation.route).map((segment, i) => (
                  <polyline
                    key={i}
                    points={segment.map((p) => xy(p).join(',')).join(' ')}
                    className="route-line"
                  />
                ))}
            </svg>
            {points.map(({ left, top, item }) => {
              if (left < 0 || left > 100 || top < 0 || top > 100) return null;
              const active = item.id === focused?.id;
              const nearby = nearbyIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  className="map-anchor"
                  aria-label={item.name}
                  tabIndex={-1}
                  title={item.name}
                  aria-pressed={active}
                  data-nearby={nearby}
                  style={{ left: left + '%', top: top + '%' }}
                  onClick={() => select(item)}
                />
              );
            })}
          </div>
          {focused && (
            <div className="map-selection">
              <strong>{focused.name}</strong> · {focused.interval.label}
              {nearbyIds.includes(focused.id) && <strong> · Different date</strong>}
              <p>
                {focused.place}. {focused.geographicPrecision}
              </p>
            </div>
          )}
          <p className="map-key">
            Approximate locations · ● Includes {formatYear(year)} · ○ Different date
          </p>
        </div>
        <div className="named-places" role="group" aria-label="Choose a place">
          {subjects.map((s) => (
            <button
              key={s.id}
              aria-pressed={s.id === focused?.id}
              onClick={() => select(s)}
            >
              <span aria-hidden="true">{nearbyIds.includes(s.id) ? '○' : '●'} </span>
              {s.name}
              {nearbyIds.includes(s.id) && <small> · {s.interval.label}</small>}
            </button>
          ))}
          {!subjects.length && (
            <p>No places in this selection. Try a different year or region.</p>
          )}
        </div>
      </div>
      {focused && !compact && (
        <section className="map-focus" aria-live="polite">
          <h3>{focused.place}</h3>
          <p>{focused.geographicPrecision}</p>
          <p>
            {focused.interval.label}
            {nearbyIds.includes(focused.id) ? ' · Reading from a different date' : ''}
          </p>
          <button onClick={() => onOpen(focused)}>Read {focused.name} →</button>
        </section>
      )}
      <details className="map-conventions" open={compact ? undefined : true}>
        <summary>How to read this map</summary>
        <p className="map-note">
          The coastline is for orientation. Points mark cities or broad regional
          anchors. They do not trace borders or exact object findspots. Use the named
          list when points overlap.
          {relation &&
            ` Dashed line: schematic network with intermediaries. Connection context: ${relation.date}.`}
        </p>
      </details>
    </section>
  );
}
