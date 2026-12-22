import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { formatYear } from '../lib/years';
import { locationQuery, readBrowserLocation, type Location } from './navigation';

export type ReadingTarget =
  | 'title'
  | 'savedClaim'
  | 'exhibition'
  | 'evidence'
  | 'context'
  | 'object'
  | 'journey'
  | 'preview'
  | 'activity'
  | 'passage';

const selectors: Record<ReadingTarget, string> = {
  title: '[data-reading-title]',
  savedClaim: '[data-saved-claim]',
  exhibition: '[data-reading-title]',
  evidence: '[data-evidence-title]',
  context: '[data-context-title]',
  object: '.dossier .image-open',
  journey: '[data-journey-title]',
  preview: '.story-preview h2',
  activity: '.family-start > summary',
  passage: '[data-reading-passage]',
};
const browserLocation = () =>
  readBrowserLocation(window.location.search, window.location.hash);

function readingTargetFor(location: Location): ReadingTarget {
  if (
    location.section &&
    (location.destination === 'christmas' || location.destination === 'ideas')
  )
    return 'exhibition';
  if (location.destination !== 'explore' || location.compare) return 'title';
  if (location.evidence) return 'evidence';
  if (location.section) return 'passage';
  return location.journey ? 'journey' : 'title';
}

// A shared #inspect link brings the first action into view. It never opens a
// dialog or substitutes a different object when a saved link becomes stale.
function inspectionEntry(location: Location): HTMLElement | null {
  if (location.destination === 'christmas' && location.section) {
    const room = document.getElementById(location.section);
    if (room?.dataset.roomId !== location.section || !room.closest('main')) return null;
    return room.querySelector('.xmas-room-lead-plate [data-inspect-plate]');
  }
  if (location.destination === 'lesson-200' && location.lessonRevisit) {
    return document.querySelector('.lesson-200 .lesson-panel .image-open');
  }
  if (
    location.destination !== 'explore' ||
    !location.subject ||
    !location.object ||
    location.compare ||
    location.section ||
    location.journey ||
    location.evidence
  )
    return null;
  const figure = document.querySelector<HTMLElement>(
    '.dossier-opening [data-media-id]',
  );
  return figure?.dataset.mediaId === location.object
    ? figure.querySelector('.image-open')
    : null;
}

interface ReadingPosition {
  x: number;
  y: number;
  selector: string | null;
  label: string | null;
}

// Scope the selector to the current DOM. A saved selector is used only when its
// accessible text still matches after the destination has finished loading.
function focusSelector(element: Element | null): string | null {
  if (!(element instanceof HTMLElement) || element === document.body) return null;
  if (element.dataset.returnId)
    return '[data-return-id="' + CSS.escape(element.dataset.returnId) + '"]';
  if (element.id) return '#' + CSS.escape(element.id);
  const parts: string[] = [];
  let current: Element | null = element;
  while (current && current !== document.body) {
    const tag = current.tagName.toLowerCase();
    const siblings: Element[] = current.parentElement
      ? [...current.parentElement.children].filter(
          (sibling) => sibling.tagName === current!.tagName,
        )
      : [];
    parts.unshift(tag + ':nth-of-type(' + (siblings.indexOf(current) + 1) + ')');
    current = current.parentElement;
  }
  return 'body > ' + parts.join(' > ');
}

function focusLabel(element: Element | null) {
  return element?.getAttribute('aria-label') ?? element?.textContent?.trim() ?? null;
}

/** Own URL transitions and deferred focus without capturing notebook or UI drafts. */
export function useAtlasNavigation(ready: boolean) {
  const [location, setLocation] = useState(browserLocation);
  const [yearText, setYearText] = useState(() => formatYear(browserLocation().year));
  const locationKey = useRef(locationQuery(location));
  const locationHash = useRef(window.location.hash);
  const positions = useRef(new Map<string, ReadingPosition>());
  const routes = useRef(new Map<string, ReadingPosition>());
  const entryKey = useRef<string | null>(null);
  const pointerOrigin = useRef<HTMLElement | null>(null);
  const restoration = useRef<ReadingPosition | null>(null);
  const focusGeneration = useRef(0);
  const frame = useRef<number | null>(null);
  const refineControls = useRef<HTMLDetailsElement>(null);
  const readingTarget = useRef<ReadingTarget | null>(
    location.journey ||
      location.subject ||
      location.section ||
      (location.lessonRevisit && window.location.hash === '#inspect')
      ? readingTargetFor(location)
      : null,
  );

  const cancelPendingFocus = useCallback(() => {
    focusGeneration.current++;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);

  const rememberPosition = useCallback(() => {
    if (restoration.current || document.querySelector('dialog[open]')) return;
    const active = pointerOrigin.current?.isConnected
      ? pointerOrigin.current
      : document.activeElement;
    const snapshot = {
      x: window.scrollX,
      y: window.scrollY,
      selector: focusSelector(active),
      label: focusLabel(active),
    };
    if (entryKey.current) positions.current.set(entryKey.current, snapshot);
    routes.current.set(locationKey.current, snapshot);
  }, []);

  const focusReading = useCallback(() => {
    const generation = focusGeneration.current;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(async () => {
      frame.current = null;
      await document.fonts.ready;
      if (generation !== focusGeneration.current) return;
      if (document.querySelector('dialog[open]')) {
        readingTarget.current = null;
        restoration.current = null;
        return;
      }
      const requested = readingTarget.current;
      if (!requested) return;
      const section =
        requested === 'exhibition'
          ? document.getElementById(browserLocation().section ?? '')
          : null;
      const heading =
        section?.closest('main') &&
        (section.matches('h2,h3')
          ? section
          : section.querySelector<HTMLElement>('h2,h3'));
      const inspection =
        !restoration.current &&
        window.location.hash === '#inspect' &&
        (requested === 'exhibition' || requested === 'title')
          ? inspectionEntry(browserLocation())
          : null;
      const requestedTarget =
        inspection ??
        heading ??
        document.querySelector<HTMLElement>(selectors[requested]);
      const contextDisclosure =
        requested === 'context'
          ? requestedTarget?.closest<HTMLDetailsElement>('.dossier-context')
          : null;
      // Journey headings come from the retained summary, before dossier prose loads.
      const readyJourney =
        requested === 'journey' && requestedTarget && !restoration.current;
      if (
        !readyJourney &&
        !contextDisclosure &&
        document.querySelector('[data-reading-ready="false"]')
      )
        return;
      if (contextDisclosure) contextDisclosure.open = true;
      if (requested === 'activity') {
        const details = document.querySelector<HTMLDetailsElement>('.family-start');
        if (details) details.open = true;
      }
      const saved = restoration.current;
      const previousTarget = saved?.selector
        ? document.querySelector<HTMLElement>(saved.selector)
        : null;
      const target =
        (previousTarget &&
        (previousTarget.dataset.returnId ||
          focusLabel(previousTarget) === saved?.label) &&
        (!previousTarget.closest('nav[data-expanded]') ||
          previousTarget.getClientRects().length)
          ? previousTarget
          : null) ??
        (saved && browserLocation().preview
          ? document.querySelector<HTMLElement>('.story-preview h2')
          : null) ??
        requestedTarget ??
        document.querySelector<HTMLElement>('main h1') ??
        document.querySelector<HTMLElement>('main');
      if (!target) return;
      if (saved) {
        let disclosure = target.closest('details');
        while (disclosure) {
          disclosure.open = true;
          disclosure = disclosure.parentElement?.closest('details') ?? null;
        }
      }
      if (
        !target.hasAttribute('tabindex') &&
        !target.matches('button, input, select, textarea, a[href], summary')
      )
        target.tabIndex = -1;
      target.focus({ preventScroll: true });
      if (saved) {
        window.scrollTo({ left: saved.x, top: saved.y, behavior: 'instant' });
        // A transient picker, changed line wrapping or a collapsed disclosure
        // can make the old pixel position unrelated to the original control.
        const reveal = () => {
          if (
            generation !== focusGeneration.current ||
            target !== document.activeElement
          )
            return;
          const rect = target.getBoundingClientRect();
          if (rect.top < 0 || rect.bottom > window.innerHeight) {
            target.scrollIntoView({ block: 'center', behavior: 'instant' });
          }
        };
        reveal();
        frame.current = requestAnimationFrame(reveal);
      } else if (inspection) {
        const plate = inspection.closest('.xmas-plate');
        (plate ?? inspection).scrollIntoView({
          block: plate ? 'start' : 'center',
          behavior: 'instant',
        });
      } else {
        const surface =
          requested === 'exhibition'
            ? (target.closest('header') ?? target)
            : requested === 'title' ||
                requested === 'context' ||
                requested === 'journey'
              ? (target.closest(
                  '.lesson-heading, .dossier, .comparison, .chapter-intro, .timeline-intro, .page-reading, .journey-context',
                ) ?? target)
              : target;
        surface.scrollIntoView({
          block: requested === 'preview' ? 'nearest' : 'start',
          behavior: 'instant',
        });
      }
      readingTarget.current = null;
      restoration.current = null;
    });
  }, []);

  useLayoutEffect(() => {
    if (ready) focusReading();
  }, [ready, location, focusReading]);

  useEffect(() => {
    const ensureEntry = () => {
      const state = window.history.state;
      if (typeof state?.chronosEntry === 'string') return state.chronosEntry as string;
      const id = crypto.randomUUID();
      window.history.replaceState({ ...state, chronosEntry: id }, '');
      return id;
    };
    entryKey.current = ensureEntry();
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const pop = () => {
      const restored = browserLocation();
      const key = locationQuery(restored);
      const entry = ensureEntry();
      const hash = window.location.hash;
      const anchorChanged = hash !== locationHash.current;
      locationHash.current = hash;
      // Native fragments can create their own history entry on the same route.
      if (key === locationKey.current && anchorChanged) {
        entryKey.current = entry;
        pointerOrigin.current = null;
        cancelPendingFocus();
        readingTarget.current = null;
        restoration.current = null;
        return;
      }
      if (key === locationKey.current && entry === entryKey.current) return;
      entryKey.current = entry;
      pointerOrigin.current = null;
      cancelPendingFocus();
      locationKey.current = key;
      restoration.current = positions.current.get(entry) ?? null;
      readingTarget.current = readingTargetFor(restored);
      setLocation(restored);
      setYearText(formatYear(restored.year));
    };
    const takeOver = () => {
      cancelPendingFocus();
      readingTarget.current = null;
      restoration.current = null;
    };
    const pointer = (event: PointerEvent) => {
      takeOver();
      // WebKit mouse activation can blur a focused button before its click handler.
      // Retain the activated control as the origin for the subsequent return.
      pointerOrigin.current =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(
              'button, a[href], input, select, textarea, summary',
            )
          : null;
    };
    const keyboard = () => {
      takeOver();
      pointerOrigin.current = null;
    };
    const focusChanged = (event: FocusEvent) => {
      // WebKit may focus a tabindex-bearing ancestor during mouse activation.
      // That native focus move still belongs to the pointed-to control; a later
      // move elsewhere supersedes it (for example, keyboard or scripted focus).
      if (
        event.target instanceof Element &&
        !event.target.contains(pointerOrigin.current)
      )
        pointerOrigin.current = null;
      rememberPosition();
    };
    document.addEventListener('wheel', takeOver, { passive: true });
    document.addEventListener('pointerdown', pointer);
    document.addEventListener('keydown', keyboard);
    window.addEventListener('popstate', pop);
    window.addEventListener('scroll', rememberPosition, { passive: true });
    document.addEventListener('focusin', focusChanged);
    return () => {
      cancelPendingFocus();
      window.history.scrollRestoration = previousRestoration;
      window.removeEventListener('popstate', pop);
      window.removeEventListener('scroll', rememberPosition);
      document.removeEventListener('focusin', focusChanged);
      document.removeEventListener('wheel', takeOver);
      document.removeEventListener('pointerdown', pointer);
      document.removeEventListener('keydown', keyboard);
    };
  }, [rememberPosition, cancelPendingFocus]);

  const navigate = useCallback(
    (next: Location, replace = false) => {
      rememberPosition();
      pointerOrigin.current = null;
      cancelPendingFocus();
      if (refineControls.current) refineControls.current.open = false;
      const previous = browserLocation();
      const query = locationQuery(next);
      const changingStop =
        next.journey &&
        (next.journey !== previous.journey || next.step !== previous.step);
      // Returning from a comparison, notebook or another route restores the
      // previously visited reading surface, including its keyboard origin.
      const returning =
        !changingStop &&
        (previous.destination !== next.destination ||
          (!!previous.compare && !next.compare) ||
          (previous.subject !== next.subject && !!next.subject));
      restoration.current = returning ? (routes.current.get(query) ?? null) : null;
      if (readingTargetFor(next) === 'exhibition') restoration.current = null;
      readingTarget.current =
        readingTargetFor(next) === 'exhibition'
          ? 'exhibition'
          : changingStop
            ? 'journey'
            : next.subject &&
                next.subject === previous.subject &&
                next.destination === previous.destination &&
                !next.compare &&
                !previous.compare
              ? next.evidence !== previous.evidence
                ? 'evidence'
                : next.object !== previous.object
                  ? 'object'
                  : next.view !== previous.view && next.view === 'world'
                    ? 'context'
                    : next.section
                      ? 'passage'
                      : 'title'
              : next.destination === 'explore' && next.section && !next.compare
                ? 'passage'
                : 'title';
      if (replace || query === locationKey.current)
        window.history.replaceState(window.history.state, '', query);
      else {
        const id = crypto.randomUUID();
        window.history.pushState({ chronosEntry: id }, '', query);
        entryKey.current = id;
      }
      locationKey.current = query;
      locationHash.current = window.location.hash;
      setLocation({ ...next });
      setYearText(formatYear(next.year));
    },
    [rememberPosition, cancelPendingFocus],
  );

  useEffect(() => {
    if (window.location.hash && location.legacy) {
      window.history.replaceState(window.history.state, '', locationQuery(location));
      locationHash.current = window.location.hash;
    }
  }, [location]);

  const requestReadingTarget = useCallback(
    (target: ReadingTarget | null) => {
      if (target === null) cancelPendingFocus();
      restoration.current = null;
      readingTarget.current = target;
    },
    [cancelPendingFocus],
  );

  return {
    location,
    yearText,
    setYearText,
    navigate,
    requestReadingTarget,
    focusReading,
    refineControls,
  };
}
