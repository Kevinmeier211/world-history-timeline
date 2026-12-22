import type { WorldBox } from '../camera/camera.ts';
import type { LabelPaint } from './ribbonInk.ts';

const SLACK = 0.5;

/** User-unit multiplier that keeps a design pixel at least its own size on screen. */
export function sheetBoost(scale: number): number {
  if (!(scale > 0) || scale >= 1) return 1;
  return 1 / scale;
}

/** Design px, grown when the sheet is smaller than 1 screen px per unit. */
export function counterScaledPx(designPx: number, scale: number): number {
  return designPx * sheetBoost(scale);
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function grown(label: LabelPaint, boost: number): Box {
  if (label.orientation === 'rotated') {
    const width = label.width * boost;
    const height = label.height * boost;
    const cx = label.x + label.width / 2;
    const cy = label.y + label.height / 2;
    return { x: cx - width / 2, y: cy - height / 2, width, height };
  }
  return {
    x: label.x,
    y: label.y,
    width: label.width * boost,
    height: label.height * boost,
  };
}

function overlaps(left: Box, right: Box): boolean {
  const ox =
    Math.min(left.x + left.width, right.x + right.width) - Math.max(left.x, right.x);
  const oy =
    Math.min(left.y + left.height, right.y + right.height) - Math.max(left.y, right.y);
  return ox > SLACK && oy > SLACK;
}

/**
 * Keep label type readable when the sheet is zoomed out.
 * Below scale 1 the font grows by `1 / scale`, and a name that would
 * cover a more important name is left off until the reader zooms in.
 */
export function labelsAtScale(
  labels: readonly LabelPaint[],
  scale: number,
  pinnedId?: string,
): LabelPaint[] {
  const boost = sheetBoost(scale);
  const sized = labels.map((label) =>
    boost === 1 ? label : { ...label, fontSize: label.fontSize * boost },
  );
  // A mild fit still needs the larger type. Culling starts once the type
  // has doubled, which is the overview, not the fit-width sheet.
  if (boost < 2) return sized;
  const ranked = [...labels].sort((left, right) => {
    if (left.polityId === pinnedId) return -1;
    if (right.polityId === pinnedId) return 1;
    const byImportance = (right.importance ?? 2) - (left.importance ?? 2);
    if (byImportance !== 0) return byImportance;
    if (right.height !== left.height) return right.height - left.height;
    return left.polityId.localeCompare(right.polityId);
  });
  const kept: { box: Box; label: LabelPaint }[] = [];
  for (const label of ranked) {
    const box = grown(label, boost);
    if (kept.some((item) => overlaps(item.box, box))) continue;
    kept.push({ box, label: { ...label, fontSize: label.fontSize * boost } });
  }
  return kept.map((item) => item.label);
}

// The fitted screen uses full-size, straight type. Curved glyph positions are
// authored at 1:1 and would otherwise pile up after counter-scaling the font.
export function screenLabels(
  labels: readonly LabelPaint[],
  scale: number,
  world: WorldBox,
  pinned?: string,
) {
  if (!(scale > 0)) scale = 1;
  const accepted: LabelPaint[] = [];
  const occupied: Box[] = [];
  const sorted = labels
    .filter((l) => l.fitted)
    .sort(
      (a, b) =>
        Number(b.polityId === pinned) - Number(a.polityId === pinned) ||
        (b.importance ?? 2) - (a.importance ?? 2) ||
        b.height - a.height,
    );
  for (const label of sorted) {
    if (scale < 0.5 && label.polityId !== pinned && (label.importance ?? 2) < 3)
      continue;
    const fontSize = Math.max(label.fontSize, 14 / scale);
    const vertical = label.orientation === 'rotated';
    const extent = Math.max(
      vertical ? label.height : label.width,
      label.text.length * fontSize * 0.68,
    );
    const width = vertical ? 1.5 * fontSize : extent;
    const height = vertical ? extent : 1.5 * fontSize;
    const box = {
      x: vertical ? label.x + (label.width - width) / 2 : label.x,
      y: vertical ? label.y + (label.height - height) / 2 : label.y,
      width,
      height,
    };
    if (
      scale < 0.7 &&
      label.polityId !== pinned &&
      ((box.x - world.x) * scale < 85 ||
        box.x + box.width > world.x + world.width - 80 / scale)
    )
      continue;
    if (
      scale < 0.5 &&
      label.polityId !== pinned &&
      (box.y < world.y || box.y + height > world.y + world.height)
    )
      continue;
    if (occupied.some((other) => overlaps(box, other))) continue;
    const gap = (scale < 0.7 ? 22 : 8) / scale;
    occupied.push({
      x: box.x - gap,
      y: box.y - gap,
      width: box.width + 2 * gap,
      height: box.height + 2 * gap,
    });
    accepted.push({
      ...label,
      fontSize,
      glyphs: scale < 1 || fontSize !== label.fontSize ? undefined : label.glyphs,
    });
  }
  return { accepted, occupied };
}
