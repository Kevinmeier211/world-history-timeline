import type { Citation, MediaAnnotations, Region, Source } from './model';
import { asset } from './data';

export type EvidenceGrade = 'documented' | 'debated' | 'tradition' | 'not-supported';

export type ChristmasTrack =
  'full' | 'family' | 'magi' | 'gifts' | 'calendar' | 'sound';

export type StrataStrand =
  'calendar' | 'images' | 'feast' | 'gifts' | 'tree' | 'music' | 'law';

export type RoomInteractiveKind =
  | 'gospels-strip'
  | 'two-explanations'
  | 'calendar-drift'
  | 'yule-greccio'
  | 'steen-pins'
  | 'law-vs-painting'
  | 'posada-flip'
  | 'labor-triptych'
  | 'tree-edit-and-lineage'
  | 'truce-and-rotor';

export interface ChristmasPlate {
  id: string;
  title: string;
  creator: string;
  dateLabel: string;
  representedDate?: string;
  place: string;
  material: string;
  institution: string;
  accession: string;
  rights: string;
  licenseUrl: string;
  recordUrl: string;
  source: string;
  sourceImage: string;
  image: string;
  thumbnail: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  credit: string;
  depiction:
    | 'object photograph'
    | 'contemporary document'
    | 'later depiction'
    | 'explanatory diagram';
  sourceSha256: string;
  annotations?: MediaAnnotations;
}

export interface TwoDateLabel {
  subject: string;
  primaryLabel: string;
  primaryDate: string;
  secondLabel: string;
  secondDate: string;
  note: string;
}

export interface AtlasCrossLink {
  subjectId: string;
  label: string;
  note: string;
}

export interface RoomNotebookPrompt {
  title: string;
  question: string;
  sampleClaim: string;
  rubric: string[];
  citations: Citation[];
}

export interface ExhibitionRoom {
  id: string;
  number: number;
  gallery:
    | 'I · Texts, Calendars & Images'
    | 'II · Saints, Bans & Ocean Crossings'
    | 'III · Trees, Presses & Living Stars';
  title: string;
  subtitle: string;
  dateSpan: string;
  familyStop?: boolean;
  familyOrder?: number;
  trails: Exclude<ChristmasTrack, 'full' | 'family'>[];
  leadMediaId: string;
  lookFirstPrompt: string;
  grade: EvidenceGrade;
  coreParagraphs: { text: string; citations: Citation[] }[];
  twoDates: TwoDateLabel[];
  drawerTitle: string;
  drawerSections: {
    heading: string;
    text: string;
    grade?: EvidenceGrade;
    citations: Citation[];
  }[];
  secondaryMediaIds: string[];
  interactive: RoomInteractiveKind;
  atlasLinks: AtlasCrossLink[];
  notebookPrompt: RoomNotebookPrompt;
}

export interface StrataMark {
  id: string;
  year: number;
  yearLabel: string;
  strand: StrataStrand;
  title: string;
  summary: string;
  grade: EvidenceGrade;
  roomId: string;
  citations: Citation[];
}

export interface OpeningStatement {
  id: string;
  claim: string;
  ledgerId: string;
}

export interface LedgerClaim {
  id: string;
  statement: string;
  grade: EvidenceGrade;
  corrected: string;
  explanation: string;
  roomId: string;
  citations: Citation[];
}

export interface PictureStripItem {
  id: string;
  eraLabel: string;
  title: string;
  mediaId?: string;
  pictogram?: 'catacomb' | 'ravenna';
  whatChanged: string;
  detail: string;
  grade: EvidenceGrade;
  citations: Citation[];
}

export interface CalendarCommunity {
  id: string;
  community: string;
  observance: string;
  civilDate: string;
  calendarBasis: string;
  note: string;
  citations: Citation[];
}

export interface GiftLineageNode {
  id: string;
  branch: 'nicholas' | 'christkind' | 'father-christmas' | 'parallel';
  yearLabel: string;
  title: string;
  place: string;
  summary: string;
  grade: EvidenceGrade;
  connectionNote?: string;
  dashedFrom?: string;
  mediaId?: string;
  citations: Citation[];
}

export interface WorldFestivalPlace {
  id: string;
  place: string;
  region: Region;
  coordinates: [number, number];
  dateKept: string;
  firstRecord: string;
  theme: 'liturgy' | 'bans' | 'oceans' | 'print' | 'modern';
  roomId: string;
  summary: string;
  grade: EvidenceGrade;
  citations: Citation[];
}

export interface PersonalCustom {
  id: string;
  label: string;
  category: StrataStrand;
  firstYear: number;
  firstYearLabel: string;
  grade: EvidenceGrade;
  roomId: string;
  originNote: string;
  citations: Citation[];
}

export interface LivingTraditionNote {
  id: string;
  place: string;
  recordedYear: string;
  title: string;
  summary: string;
  citations: Citation[];
}

export interface ChristmasExhibitionData {
  version: string;
  generatedOn: string;
  title: string;
  subtitle: string;
  guidingQuestion: string;
  heroMediaId: string;
  prologueMediaId: string;
  dateScope: string;
  tracks: {
    id: ChristmasTrack;
    label: string;
    duration: string;
    description: string;
  }[];
  openingSort: OpeningStatement[];
  strata: StrataMark[];
  rooms: ExhibitionRoom[];
  pictureStrip: PictureStripItem[];
  calendarCommunities: CalendarCommunity[];
  seasonWalk: { label: string; timing: string; note: string }[];
  giftLineages: GiftLineageNode[];
  worldPlaces: WorldFestivalPlace[];
  livingTraditions: LivingTraditionNote[];
  ledger: LedgerClaim[];
  personalCustoms: PersonalCustom[];
  media: ChristmasPlate[];
  sources: Source[];
}

export const CHRISTMAS_ROOM_IDS = [
  'room-1',
  'room-2',
  'room-3',
  'room-4',
  'room-5',
  'room-6',
  'room-7',
  'room-8',
  'room-9',
  'room-10',
] as const;

export const CHRISTMAS_TRACKS: readonly ChristmasTrack[] = [
  'full',
  'family',
  'magi',
  'gifts',
  'calendar',
  'sound',
];

let cachedExhibition: Promise<ChristmasExhibitionData> | undefined;

export function loadChristmasExhibition(): Promise<ChristmasExhibitionData> {
  if (!cachedExhibition) {
    cachedExhibition = fetch(asset('/atlas/christmas/exhibition.json')).then(
      async (response) => {
        if (!response.ok) {
          throw Error('The History of Christmas exhibition data could not load.');
        }
        const data = (await response.json()) as ChristmasExhibitionData;
        if (
          !data ||
          !Array.isArray(data.rooms) ||
          data.rooms.length !== 10 ||
          !Array.isArray(data.media) ||
          !Array.isArray(data.sources)
        ) {
          throw Error('The History of Christmas exhibition data is incomplete.');
        }
        return data;
      },
    );
  }
  const request = cachedExhibition;
  return request.catch((error) => {
    if (cachedExhibition === request) cachedExhibition = undefined;
    throw error;
  });
}

export function resetChristmasCache() {
  cachedExhibition = undefined;
}

export async function captureChristmasNoteContext(section?: string) {
  try {
    const exhibition = await loadChristmasExhibition();
    const room = exhibition.rooms.find((r) => r.id === section);
    const refs = room
      ? room.notebookPrompt.citations
      : [
          { source: 'xmas-walters-w850', locator: 'Walters W.850, fol. 2v' },
          { source: 'xmas-chronograph-354', locator: 'Depositio Martyrum (354 CE)' },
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
      sources: refs
        .map((ref) => {
          const s = exhibition.sources.find((entry) => entry.id === ref.source);
          return s
            ? {
                id: s.id,
                locator: ref.locator,
                title: s.title,
                url: s.url,
                consulted: s.accessed,
              }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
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
