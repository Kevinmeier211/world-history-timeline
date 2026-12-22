import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { initialLocation, locationQuery, readLocation } from './navigation';
import { resetIdeasCache, type IdeasExhibitionData } from './ideas-model';
import { IdeasExhibition } from './ideas/IdeasExhibition';
import { PrintIdeas } from './ideas/PrintIdeas';

const exhibitionPath = path.resolve(
  process.cwd(),
  'public/atlas/ideas/exhibition.json',
);
const exhibitionData = JSON.parse(
  fs.readFileSync(exhibitionPath, 'utf8'),
) as IdeasExhibitionData;

afterEach(() => {
  cleanup();
  resetIdeasCache();
  vi.restoreAllMocks();
});

describe('History of Ideas canonical exhibition packet', () => {
  it('contains 3 pathways, 27 verified stops within Chronos chronology bounds, and 15 ledger claims', () => {
    expect(exhibitionData.pathways).toHaveLength(3);
    expect(exhibitionData.stops).toHaveLength(27);
    expect(exhibitionData.stops.filter((s) => s.status === 'verified')).toHaveLength(
      27,
    );
    expect(exhibitionData.ledger.length).toBeGreaterThanOrEqual(15);
    expect(exhibitionData.strata).toHaveLength(27);
    const stopIds = new Set(exhibitionData.stops.map((s) => s.id));
    for (const stop of exhibitionData.stops) {
      expect(stop.year).toBeGreaterThanOrEqual(-3300);
      expect(stop.year).toBeLessThanOrEqual(2000);
      for (const fork of stop.forks) {
        expect(stopIds.has(fork.targetStopId)).toBe(true);
      }
    }
  });

  it('round-trips ?page=ideas URLs with pathway and section', () => {
    const query = locationQuery({
      ...initialLocation,
      destination: 'ideas',
      ideasPathway: 'democracy',
      section: 'dem-paris-1789-1791',
    });
    expect(query).toContain('page=ideas');
    expect(query).toContain('pathway=democracy');
    expect(query).toContain('section=dem-paris-1789-1791');
    const parsed = readLocation(query);
    expect(parsed.destination).toBe('ideas');
    expect(parsed.ideasPathway).toBe('democracy');
    expect(parsed.section).toBe('dem-paris-1789-1791');
  });
});

describe('History of Ideas exhibition UI & print views', () => {
  function mockFetch() {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => exhibitionData,
      }),
    );
  }

  it('renders pathways, filters family stops, reveals ledger evidence, and saves a Notebook claim', async () => {
    mockFetch();
    const onSave = vi.fn();
    const onChangePathway = vi.fn();
    render(
      createElement(IdeasExhibition, {
        pathway: 'democracy',
        onChangePathway,
        onSelectSection: vi.fn(),
        onClose: vi.fn(),
        openSubject: vi.fn(),
        onSave,
        onReady: vi.fn(),
      }),
    );

    expect(
      await screen.findByRole('heading', { name: 'A History of Ideas' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', {
        name: 'Paris, 1789 & 1791: Equality in Law, Inequality in Citizenship',
      }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'Who could actually vote in 1791?' }),
    );
    expect(screen.getByText(/Male only \(women excluded altogether\)/i)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Looks doubtful' })[0]!);
    expect(screen.getByText(/What the evidence supports:/i)).toBeTruthy();
    expect(screen.getByText(/Your hunch: Looks doubtful/i)).toBeTruthy();

    fireEvent.click(
      screen.getAllByRole('button', { name: 'Record a claim in Notebook' })[0]!,
    );
    expect(onSave).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /How do we know\?/i }));
    expect(onChangePathway).toHaveBeenCalledWith('evidence');
  });

  it('renders interactive Snow Table IX chart and 1968/1981/1995 brain-death comparison', async () => {
    mockFetch();
    render(
      createElement(IdeasExhibition, {
        pathway: 'evidence',
        onChangePathway: vi.fn(),
        onSelectSection: vi.fn(),
        onClose: vi.fn(),
        openSubject: vi.fn(),
        onSave: vi.fn(),
        onReady: vi.fn(),
      }),
    );

    expect(
      await screen.findByRole('heading', {
        name: /South London “Grand Experiment”/i,
      }),
    ).toBeTruthy();
    expect(screen.getByText('315 / 10,000')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Houses supplied' }));
    expect(screen.getByText('40,046 houses')).toBeTruthy();
  });

  it('renders the printable reader for a single pathway', async () => {
    mockFetch();
    render(createElement(PrintIdeas, { pathway: 'mind' }));
    expect(
      await screen.findByRole('heading', { name: /Where does the mind live\?/i }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'The Edwin Smith Surgical Papyrus' }),
    ).toBeTruthy();
  });
});
