import { asset } from '../data';

export interface ChristmasSource {
  id: string;
  title: string;
  url: string;
  institution?: string;
  accessed?: string;
}

export interface ChristmasRoom {
  id: string;
  number: number;
  title: string;
  leadMediaId?: string;
  notebookPrompt: {
    citations: { source: string; locator: string }[];
  };
}

export interface ChristmasExhibitionData {
  title: string;
  heroMediaId: string;
  rooms: ChristmasRoom[];
  media: { id: string }[];
  sources: ChristmasSource[];
}

let pending: Promise<ChristmasExhibitionData> | undefined;

export function loadChristmasExhibition(): Promise<ChristmasExhibitionData> {
  if (!pending) {
    const current = fetch(asset('/atlas/christmas/exhibition.json')).then(
      async (response) => {
        if (!response.ok) {
          throw new Error('The History of Christmas exhibition data could not load.');
        }
        const data = (await response.json()) as ChristmasExhibitionData;
        if (
          !data ||
          !Array.isArray(data.rooms) ||
          data.rooms.length !== 10 ||
          !Array.isArray(data.media) ||
          !Array.isArray(data.sources)
        ) {
          throw new Error('The History of Christmas exhibition data is incomplete.');
        }
        return data;
      },
    );
    pending = current;
    void current.catch(() => {
      if (pending === current) pending = undefined;
    });
  }
  return pending;
}

export async function captureChristmasNoteContext(section?: string) {
  try {
    const exhibition = await loadChristmasExhibition();
    const room = exhibition.rooms.find((entry) => entry.id === section);
    const citations = room
      ? room.notebookPrompt.citations
      : [
          { source: 'xmas-walters-w850', locator: 'Walters W.850, fol. 2v' },
          {
            source: 'xmas-chronograph-354',
            locator: 'Depositio Martyrum (354 CE)',
          },
        ];
    return {
      label: room
        ? `${exhibition.title} · Room ${room.number}: ${room.title}`
        : exhibition.title,
      subject: null,
      compare: null,
      object: room?.leadMediaId ?? exhibition.heroMediaId,
      year: 354,
      journey: null,
      step: 0,
      sources: citations
        .map((citation) => {
          const source = exhibition.sources.find(
            (entry) => entry.id === citation.source,
          );
          return source
            ? {
                id: source.id,
                locator: citation.locator,
                title: source.title,
                url: source.url,
                consulted: source.accessed ?? '',
              }
            : null;
        })
        .filter((entry) => entry !== null),
    };
  } catch {
    return {
      label: 'A History of Christmas',
      subject: null,
      compare: null,
      object: null,
      year: 354,
      journey: null,
      step: 0,
      sources: [],
    };
  }
}
