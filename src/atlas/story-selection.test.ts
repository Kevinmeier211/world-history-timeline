import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { RuntimeCorpus } from './model';
import { sharedDimensions } from './comparisons';
import { storyObject, storySelection } from './story-selection';
import {
  fullHistory,
  initialLocation,
  locationQuery,
  readLocation,
} from './navigation';

const corpus: RuntimeCorpus = JSON.parse(
  readFileSync('public/atlas/index.json', 'utf8'),
);
describe('visual exploration', () => {
  it('opens fresh visits on the living timeline and preserves explicit view links', () => {
    expect(readLocation('')).toMatchObject({ view: 'timeline', scale: 'era' });
    expect(readLocation('?view=stories').view).toBe('stories');
    expect(readLocation('?view=timeline').view).toBe('timeline');
    expect(readLocation('?view=world').view).toBe('world');
    expect(readLocation('?pack=C2&subject=uluburun').view).toBe('timeline');
    expect(fullHistory(initialLocation).view).toBe('timeline');
    const saved = {
      ...initialLocation,
      subject: 'colima',
      object: 'met-317600',
      scale: 'local' as const,
    };
    expect(readLocation(locationQuery(saved))).toEqual(saved);
  });
  it('offers historical media from every region without changing their own dates', () => {
    const selection = storySelection(corpus, null, 'all');
    expect(selection.entries).toHaveLength(78);
    expect(new Set(selection.featured.map(({ subject }) => subject.region)).size).toBe(
      7,
    );
    for (const { subject, object } of selection.featured) {
      expect(subject.objectIds).toContain(object!.id);
      expect(object!.depiction).not.toBe('explanatory diagram');
      expect(object!.date).toEqual(
        corpus.media.find((item) => item.id === object!.id)!.date,
      );
    }
  });
  it('keeps imageless and diagram-only cases in the chapter directory', () => {
    const selection = storySelection(corpus, 'C2', 'all');
    expect(selection.entries.map(({ subject }) => subject.id)).toContain('uluburun');
    expect(selection.featured.map(({ subject }) => subject.id)).not.toContain(
      'uluburun',
    );
    expect(selection.entries.map(({ subject }) => subject.id)).toEqual(
      corpus.subjects.filter((s) => s.packs.includes('C2')).map((s) => s.id),
    );
    for (const region of ['Africa', 'Europe', 'Americas']) {
      const regional = storySelection(corpus, 'C2', region);
      expect(regional.entries.every(({ subject }) => subject.region === region)).toBe(
        true,
      );
    }
  });
  it('prefers the photographed object while retaining explicit diagram navigation', () => {
    const lapita = corpus.subjects.find((s) => s.id === 'lapita')!;
    expect(lapita.objectIds[0]).toBe('lapita-stamp-guide');
    expect(storyObject(lapita, corpus.media)?.id).toBe('met-314215-cast');
    expect(
      storyObject(
        corpus.subjects.find((s) => s.id === 'uluburun')!,
        corpus.media,
      ),
    ).toBeUndefined();
  });
  it('finds authored regional passages without replacing the actual map locator', () => {
    const eastAsia = storySelection(corpus, 'C8', 'East Asia');
    expect(
      eastAsia.entries.find((entry) => entry.subject.id === 'world-war-two'),
    ).toMatchObject({
      subject: { region: 'Europe', coordinates: [13.4, 52.52] },
      passage: {
        section: 'Ginling’s workers prepared rooms and disagreed about safety',
      },
    });
    const southEastAsia = storySelection(corpus, 'C7', 'Southeast Asia/Oceania');
    expect(
      southEastAsia.entries.find((entry) => entry.subject.id === 'manila-network'),
    ).toMatchObject({
      subject: { region: 'Americas', coordinates: [-99.88, 16.85] },
      passage: { label: 'The Manila–Acapulco galleon trade' },
    });
    expect(southEastAsia.featured.map((entry) => entry.subject.id)).not.toContain(
      'manila-network',
    );
    expect(
      storySelection(corpus, 'C2', 'Europe').entries.map((entry) => entry.subject.id),
    ).not.toContain('uluburun');
  });
  it('discovers the Kuk dossier even without a photograph', () => {
    const kuk = storySelection(corpus, 'C1', 'Southeast Asia/Oceania');
    expect(kuk.entries.map((entry) => entry.subject.id)).toContain(
      'kuk-wetland-cultivation',
    );
    expect(kuk.featured).toEqual([]);
  });
  it('retains both authored Kuk comparison topics before rich reading loads', () => {
    const kuk = corpus.subjects.find((s) => s.id === 'kuk-wetland-cultivation')!;
    const dholavira = corpus.subjects.find((s) => s.id === 'dholavira')!;
    expect(kuk.dimensions).toEqual({});
    expect(sharedDimensions(kuk, dholavira)).toEqual(['coordination', 'evidence']);
  });
});
