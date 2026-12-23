import { useRef, useState } from 'react';
import { asset } from '../data';
import type { Source } from '../model';
import type { ChristmasPlate } from '../christmas-model';
import { AnnotatedImage, AnnotationNotes } from '../AnnotatedImage';

// Page and inspection load independently. A changed source starts a fresh attempt.
function PlateImage({
  plate,
  src,
  pins,
  onRetry,
  loading = 'lazy',
  fetchPriority,
}: {
  plate: ChristmasPlate;
  src: string;
  pins: boolean;
  onRetry: () => void;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low';
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="xmas-plate-fallback">
        <p role="status">This image could not load.</p>
        <button
          className="xmas-plate-action"
          type="button"
          onClick={() => {
            onRetry();
            setFailed(false);
          }}
        >
          Retry image
        </button>
        <a href={plate.recordUrl} target="_blank" rel="noreferrer">
          Open original record at {plate.institution} ↗
        </a>
      </div>
    );
  }

  const image = (
    <img
      src={src}
      width={plate.width}
      height={plate.height}
      alt={plate.alt}
      decoding="async"
      loading={loading}
      fetchPriority={fetchPriority}
      onError={() => setFailed(true)}
    />
  );
  if (!plate.annotations?.items.length) return image;
  return (
    <AnnotatedImage
      object={{ width: plate.width, height: plate.height, hasAnnotations: true }}
      annotations={plate.annotations}
      active={pins}
      mode="web"
    >
      {image}
    </AnnotatedImage>
  );
}

export function ExhibitionPlate({
  plate,
  sources,
  priority = false,
  deprioritized = false,
  compact = false,
  showAnnotationsDefault = false,
  cropNotice,
  variant = 'parchment',
}: {
  plate: ChristmasPlate;
  sources: Source[];
  /** True ONLY for the single entrance LCP image; never combined with loading="lazy". */
  priority?: boolean;
  /** True ONLY for initially hidden swap images above the fold. */
  deprioritized?: boolean;
  compact?: boolean;
  showAnnotationsDefault?: boolean;
  cropNotice?: string;
  variant?: 'parchment' | 'indigo';
}) {
  const inspect = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [showPins, setShowPins] = useState(showAnnotationsDefault);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const hasAnnotations = Boolean(plate.annotations?.items.length);
  const imgSrc = asset(compact && !hasAnnotations ? plate.thumbnail : plate.image);
  const fullSrc = asset(plate.image);
  const source = sources.find((entry) => entry.id === plate.source);

  const imgProps = priority
    ? { fetchPriority: 'high' as const, loading: 'eager' as const }
    : deprioritized
      ? { fetchPriority: 'low' as const, loading: 'lazy' as const }
      : { loading: 'lazy' as const };

  return (
    <figure
      className={`xmas-plate xmas-plate--${variant}${compact ? ' xmas-plate--compact' : ''}`}
    >
      <div
        className="xmas-plate-stage"
        data-annotated={hasAnnotations}
        style={{ '--plate-ratio': plate.width / plate.height } as React.CSSProperties}
      >
        <PlateImage
          key={imgSrc}
          plate={plate}
          src={imgSrc}
          pins={showPins}
          onRetry={() => inspect.current?.focus({ preventScroll: true })}
          {...imgProps}
        />
      </div>

      <div className="xmas-plate-bar">
        <button
          ref={inspect}
          data-inspect-plate=""
          type="button"
          className="xmas-plate-action"
          onClick={(event) => {
            // Safari needs a focused opener for the native dialog to return to.
            event.currentTarget.focus({ preventScroll: true });
            dialogRef.current?.showModal();
          }}
        >
          Inspect full plate ↗
        </button>
        {hasAnnotations && (
          <button
            type="button"
            className="xmas-plate-action"
            aria-pressed={showPins}
            onClick={() => setShowPins((value) => !value)}
          >
            {showPins
              ? `Hide ${plate.annotations!.items.length} detail pins`
              : `Show ${plate.annotations!.items.length} detail pins`}
          </button>
        )}
      </div>

      <figcaption className="xmas-plate-caption">
        <p className="xmas-plate-title">
          <strong>{plate.title}</strong>
        </p>
        <p className="xmas-plate-meta">
          {plate.creator} · {plate.place} · <span>{plate.dateLabel}</span>
          {plate.representedDate ? ` (depicts ${plate.representedDate})` : ''}
        </p>
        {!compact && <p className="xmas-plate-desc">{plate.caption}</p>}
        {cropNotice && <p className="xmas-plate-crop">{cropNotice}</p>}

        {hasAnnotations && showPins && plate.annotations && (
          <AnnotationNotes annotations={plate.annotations} sources={sources} />
        )}

        <details className="xmas-plate-provenance">
          <summary>Object record, rights &amp; credit</summary>
          <p>
            <strong>Holding collection:</strong> {plate.institution} ({plate.accession})
          </p>
          <p>
            <strong>Medium:</strong> {plate.material} · <strong>Type:</strong>{' '}
            {plate.depiction}
          </p>
          <p>
            <strong>Credit &amp; rights:</strong> {plate.credit} {plate.rights}
          </p>
          <div className="xmas-plate-links">
            <a href={plate.recordUrl} target="_blank" rel="noreferrer">
              Institutional catalogue record ↗
            </a>
            <a href={plate.licenseUrl} target="_blank" rel="noreferrer">
              Rights statement ↗
            </a>
            {source && source.url !== plate.recordUrl && (
              <a href={source.url} target="_blank" rel="noreferrer">
                Source reference ↗
              </a>
            )}
          </div>
        </details>
      </figcaption>

      <dialog
        ref={dialogRef}
        className="xmas-plate-dialog"
        aria-label={`Full inspection: ${plate.title}`}
      >
        <div className="xmas-plate-dialog-head">
          <div>
            <p className="xmas-eyebrow">{plate.institution}</p>
            <h3>{plate.title}</h3>
          </div>
          <button
            type="button"
            ref={close}
            onClick={() => dialogRef.current?.close()}
            aria-label="Close full plate inspection"
          >
            Close
          </button>
        </div>
        <div className="xmas-plate-dialog-body">
          <PlateImage
            key={fullSrc}
            plate={plate}
            src={fullSrc}
            pins={showPins}
            onRetry={() => close.current?.focus({ preventScroll: true })}
          />
          <p>{plate.caption}</p>
          <p className="xmas-plate-meta">
            {plate.credit} {plate.rights} · SHA-256:{' '}
            <code>{plate.sourceSha256.slice(0, 12)}</code>
          </p>
        </div>
      </dialog>
    </figure>
  );
}
