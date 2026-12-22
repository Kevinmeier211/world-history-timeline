import { formatYear, toT } from '../lib/years';
import { dateMeaningLabel, intervalKind } from './interval-kind';
import type { RuntimeCorpus, HistoricalInterval, Subject } from './model';

export const nearbyYearLimit = 150;
export const coverageGap = 'Not yet covered in this atlas.';

export function includesYear(interval: HistoricalInterval, year: number): boolean {
  const { start, end } = interval;
  const kind = intervalKind(interval);
  if (kind === 'undated') return false;
  if (kind === 'rival-dates' || start === null) return start === year || end === year;
  if (end === null) return toT(start) <= toT(year);
  return toT(start) <= toT(year) && toT(year) <= toT(end);
}
export function distanceFromInterval(interval: HistoricalInterval, year: number) {
  if (includesYear(interval, year)) return 0;
  return Math.abs(nearestBoundaryOffset(interval, year));
}

function nearestBoundaryOffset({ start, end }: HistoricalInterval, year: number) {
  if (start === null && end === null) return Infinity;
  const time = toT(year);
  const a = start === null ? Infinity : toT(start) - time;
  const b = end === null ? Infinity : toT(end) - time;
  return Math.abs(a) <= Math.abs(b) ? a : b;
}

export function nearbyDateLabel(interval: HistoricalInterval, year: number) {
  if (includesYear(interval, year)) return null;
  const offset = nearestBoundaryOffset(interval, year);
  const years = Math.abs(offset);
  if (years > nearbyYearLimit) return null;
  const distance = `${years} ${years === 1 ? 'year' : 'years'} ${offset < 0 ? 'earlier' : 'later'}`;
  const kind = intervalKind(interval);
  if (kind === 'rival-dates') return `nearest estimate ${distance}`;
  if (kind === 'event-window') return `estimated window ${distance}`;
  return `${offset < 0 ? 'ended' : 'begins'} ${distance}`;
}

export function caseAtYearLabel(interval: HistoricalInterval, year: number) {
  const nearby = nearbyDateLabel(interval, year);
  if (nearby) return `Nearby reading · ${nearby}`;
  if (!includesYear(interval, year)) return dateMeaningLabel(interval) ?? 'Other date';
  switch (intervalKind(interval)) {
    case 'event-window':
      return `${formatYear(year)} is a possible year for one event`;
    case 'rival-dates':
      return `${formatYear(year)} matches one proposed estimate`;
    case 'open-ended':
      return 'Open-ended case · the evidence keeps its own dates';
    default:
      return `Case spans ${formatYear(year)}`;
  }
}

export function nearestSubject(subjects: Subject[], year: number, maxDistance: number) {
  let nearest: Subject | undefined;
  let shortest = Infinity;
  for (const subject of subjects) {
    const distance = distanceFromInterval(subject.interval, year);
    // Prefer a bounded case when both cover the same moment. Remaining ties keep
    // the authored order supplied by the caller.
    const moreSpecific =
      nearest &&
      distance === shortest &&
      intervalKind(nearest.interval) === 'open-ended' &&
      intervalKind(subject.interval) !== 'open-ended';
    if (distance <= maxDistance && (distance < shortest || moreSpecific)) {
      nearest = subject;
      shortest = distance;
    }
  }
  return nearest;
}

export function worldAtTime(
  corpus: RuntimeCorpus,
  year: number,
  region: string,
  maxDistance = nearbyYearLimit,
) {
  const available = corpus.subjects.filter(
    (s) => region === 'all' || s.region === region,
  );
  const current = available.filter((s) => includesYear(s.interval, year));
  const contexts = (corpus.contexts ?? []).filter(
    (c) => (region === 'all' || c.region === region) && includesYear(c.interval, year),
  );
  const nearby: Subject[] = [];
  for (const r of new Set(available.map((s) => s.region))) {
    if (current.some((s) => s.region === r)) continue;
    const candidates = available
      .filter((s) => s.region === r)
      .sort((a, b) => a.name.localeCompare(b.name));
    const nearest = nearestSubject(candidates, year, maxDistance);
    if (nearest) nearby.push(nearest);
  }
  return { current, nearby, contexts };
}
