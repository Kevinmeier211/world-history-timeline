/** Reuse the generated land in plot coordinates. The chart supplies color and opacity. */
export function Watermark() {
  return (
    <g className="watermark" aria-hidden="true">
      <use href={`${import.meta.env.BASE_URL}watermark.svg?v=2#chronos-land`} />
    </g>
  );
}
