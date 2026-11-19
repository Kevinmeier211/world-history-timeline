import { useId } from 'react';
import type { Subject } from './model';

export interface ComparePinControls {
  ids: string[];
  toggle: (id: string) => void;
  describePartner?: (subject: Subject) => string | undefined;
}

export function ComparePinButton({
  subject,
  pins,
}: {
  subject: Subject;
  pins: ComparePinControls;
}) {
  const pinned = pins.ids.includes(subject.id);
  const hintId = useId();
  const hint =
    pins.ids.length === 1 && !pinned ? pins.describePartner?.(subject) : undefined;
  return (
    <div className="case-pin-controls">
      <button
        className="case-pin"
        aria-label={`Pin to compare: ${subject.name}`}
        aria-describedby={hint ? hintId : undefined}
        aria-pressed={pinned}
        disabled={pins.ids.length === 2 && !pinned}
        onClick={() => pins.toggle(subject.id)}
      >
        Pin to compare
      </button>
      {hint && <small id={hintId}>{hint}</small>}
    </div>
  );
}

export function ComparePinTray({
  names,
  compare,
  clear,
}: {
  names: string[];
  compare: () => void;
  clear: () => void;
}) {
  const announcement =
    names.length === 1
      ? `Pinned: ${names[0]}. Pin one more to compare.`
      : names.length === 2
        ? `Pinned: ${names[0]} and ${names[1]}.`
        : '';
  return (
    <div className={names.length ? 'compare-pin-tray' : undefined}>
      <p role="status" className={names.length ? undefined : 'sr-only'}>
        {announcement}
      </p>
      {names.length > 0 && (
        <div className="compare-pin-actions">
          <button aria-label="Clear comparison pins" onClick={clear}>
            Clear
          </button>
          {names.length === 2 && <button onClick={compare}>Compare</button>}
        </div>
      )}
    </div>
  );
}
