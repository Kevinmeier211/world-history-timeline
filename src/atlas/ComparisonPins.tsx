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
        aria-label={(pinned ? 'Pinned · Remove ' : 'Pin to compare: ') + subject.name}
        aria-describedby={hint ? hintId : undefined}
        aria-pressed={pinned}
        disabled={pins.ids.length === 2 && !pinned}
        onClick={() => pins.toggle(subject.id)}
      >
        {pinned ? '✓ Pinned' : 'Pin to compare'}
      </button>
      {hint && <small id={hintId}>{hint}</small>}
    </div>
  );
}

export function ComparePinTray({
  names,
  remove,
  partners,
  pin,
  compare,
  clear,
}: {
  names: string[];
  remove: (index: number) => void;
  partners: Subject[];
  pin: (id: string) => void;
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
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {names.length > 0 && (
        <>
          <div className="pin-names">
            {names.map((name, index) => (
              <button
                key={name}
                aria-label={'Remove ' + name + ' from comparison'}
                onClick={() => remove(index)}
              >
                {name} ×
              </button>
            ))}
          </div>
          {partners.length > 0 && (
            <details className="guided-pins">
              <summary>Guided partners ({partners.length})</summary>
              {partners.map((s) => (
                <button key={s.id} onClick={() => pin(s.id)}>
                  Add {s.name}
                </button>
              ))}
            </details>
          )}
          <div className="compare-pin-actions">
            {names.length === 2 ? (
              <button className="active" onClick={compare}>
                Compare 2 →
              </button>
            ) : (
              <span>Pin one more</span>
            )}
            <button aria-label="Clear comparison pins" onClick={clear}>
              Clear
            </button>
          </div>
        </>
      )}
    </div>
  );
}
