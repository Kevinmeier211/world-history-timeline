import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { initialLocation, locationQuery, readLocation } from './navigation';
import { resetChristmasCache, type ChristmasExhibitionData } from './christmas-model';
import { ChristmasExhibition } from './christmas/ChristmasExhibition';
import { PrintChristmas } from './christmas/PrintChristmas';
import type { RuntimeCorpus } from './model';

const exhibitionPath = path.resolve(
  process.cwd(),
  'public/atlas/christmas/exhibition.json',
);
const exhibitionData = JSON.parse(
  fs.readFileSync(exhibitionPath, 'utf8'),
) as ChristmasExhibitionData;

const minimalCorpus: RuntimeCorpus = {
  subjects: [],
  sources: [],
  media: [],
  relations: [],
  packs: [],
  journeys: [],
  glossary: [],
};

afterEach(() => {
  cleanup();
  resetChristmasCache();
  vi.restoreAllMocks();
});

describe('History of Christmas canonical exhibition packet', () => {
  it('contains 10 rooms, 34 verified plates, 20 graded claims, and 1–2000 CE strata bounds', () => {
    expect(exhibitionData.rooms).toHaveLength(10);
    expect(exhibitionData.media).toHaveLength(34);
    expect(exhibitionData.ledger).toHaveLength(20);
    expect(exhibitionData.openingSort).toHaveLength(6);
    expect(exhibitionData.strata.length).toBeGreaterThanOrEqual(35);
    for (const mark of exhibitionData.strata) {
      expect(mark.year).toBeGreaterThanOrEqual(1);
      expect(mark.year).toBeLessThanOrEqual(2000);
    }
    for (const plate of exhibitionData.media) {
      expect(plate.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
      expect(plate.rights.length).toBeGreaterThan(5);
      expect(plate.alt.length).toBeGreaterThanOrEqual(20);
    }
    const regionsCovered = new Set(exhibitionData.worldPlaces.map((p) => p.region));
    expect(regionsCovered.size).toBe(7);
  });

  it('round-trips ?page=christmas URLs with track and room section', () => {
    const query = locationQuery({
      ...initialLocation,
      destination: 'christmas',
      christmasTrack: 'family',
      section: 'room-5',
    });
    expect(query).toContain('page=christmas');
    expect(query).toContain('ctrack=family');
    expect(query).toContain('section=room-5');
    const parsed = readLocation(query);
    expect(parsed.destination).toBe('christmas');
    expect(parsed.christmasTrack).toBe('family');
    expect(parsed.section).toBe('room-5');
  });
});

describe('History of Christmas exhibition UI & print views', () => {
  function mockFetch() {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => exhibitionData,
      }),
    );
  }

  it('renders rooms, filters tracks, steps the Parol rotor, and calculates personal timeline', async () => {
    mockFetch();
    const onSave = vi.fn();
    const onChangeTrack = vi.fn();
    render(
      createElement(ChristmasExhibition, {
        corpus: minimalCorpus,
        track: 'full',
        onChangeTrack,
        onSelectSection: vi.fn(),
        onClose: vi.fn(),
        openSubject: vi.fn(),
        onSave,
        onReady: vi.fn(),
      }),
    );

    expect(
      await screen.findByRole('heading', { level: 2, name: /Who came to Bethlehem/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: /^A History of Christmas$/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Five shillings/i).length).toBeGreaterThan(0);

    // Flip Posada 1903 broadside
    const versoTab = screen.getByRole('tab', { name: /Back \(Street procession\)/i });
    fireEvent.click(versoTab);
    expect(versoTab).toHaveAttribute('aria-selected', 'true');

    // Step Pampanga Parol rotor manually
    const rotorBtn = screen.getByRole('button', { name: /Turn rotor one step/i });
    expect(screen.getByText(/Step 1 · Center Star Ignition/i)).toBeInTheDocument();
    fireEvent.click(rotorBtn);
    expect(screen.getByText(/Step 2 · Inner Petal Ring/i)).toBeInTheDocument();

    // Save personal timeline to Notebook
    const savePersonal = screen.getByRole('button', {
      name: /Save my personal timeline to Notebook/i,
    });
    fireEvent.click(savePersonal);
    expect(onSave).toHaveBeenCalledWith(
      'How old is my Christmas?',
      expect.any(String),
      expect.stringContaining('customs'),
    );
  }, 15000);

  it('renders both full reader and 4-stop family worksheet print views', async () => {
    mockFetch();
    render(createElement(PrintChristmas, { family: true }));
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Four Objects to Look At Together/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /Notes for reading together/i }),
    ).toBeInTheDocument();
  });
});
