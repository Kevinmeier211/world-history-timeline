import type { Citation, MediaAnnotations, Region, Source } from './model';
import { asset } from './data';
import type { AtlasCrossLink, EvidenceGrade, TwoDateLabel } from './christmas-model';

export type IdeaPathwayId = 'democracy' | 'evidence' | 'mind';

export type IdeaLinkKind = 'documented' | 'debated' | 'parallel';

export type IdeaContentStatus = 'verified' | 'research-queued';

export interface IdeaPlate {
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

export interface IdeaPassage {
  speaker: string;
  work: string;
  dateLabel: string;
  text: string;
  locator: string;
  url?: string;
  translationNote?: string;
  citations: Citation[];
}

export interface IdeaObjectRecord {
  title: string;
  institution: string;
  identifier: string;
  dateLabel: string;
  rightsStatus: string;
  recordUrl?: string;
  secondaryNote?: string;
}

export interface IdeaNamedParticipant {
  name: string;
  role: string;
  note: string;
  citations: Citation[];
}

export interface IdeaObjection {
  toggleLabel?: string;
  heading: string;
  challenger: string;
  text: string;
  whoWasLeftOut?: string;
  citations: Citation[];
}

export interface IdeaFork {
  id: string;
  kind: IdeaLinkKind;
  label: string;
  targetStopId: string;
  targetPathwayId: IdeaPathwayId;
  evidenceNote: string;
  citations: Citation[];
}

export interface IdeaNotebookPrompt {
  title: string;
  question: string;
  starterStem: string;
  rubric: string[];
  citations: Citation[];
}

export interface IdeaStop {
  id: string;
  pathwayId: IdeaPathwayId;
  order: number;
  branchId: string;
  branchLabel: string;
  title: string;
  subtitle: string;
  year: number;
  dateLabel: string;
  place: string;
  region: Region;
  grade: EvidenceGrade;
  status: IdeaContentStatus;
  familyStop?: boolean;
  familyFramingNote?: string;
  leadPlateId?: string;
  secondaryPlateIds?: string[];
  objectRecord?: IdeaObjectRecord;
  namedParticipant?: IdeaNamedParticipant;
  lookFirstPrompt: string;
  summary: string;
  coreParagraphs: { text: string; citations: Citation[] }[];
  twoDates: TwoDateLabel[];
  passage?: IdeaPassage;
  objection?: IdeaObjection;
  whatEvidenceCannotShow?: string;
  forks: IdeaFork[];
  atlasLinks: AtlasCrossLink[];
  notebookPrompt: IdeaNotebookPrompt;
}

export interface IdeaPathwayBranch {
  id: string;
  label: string;
  question: string;
}

export interface IdeaPathway {
  id: IdeaPathwayId;
  title: string;
  shortTitle: string;
  question: string;
  subtitle: string;
  dateSpan: string;
  openingDilemma: {
    prompt: string;
    familyPrompt: string;
  };
  branches: IdeaPathwayBranch[];
  crossLinksNote: string;
}

export interface IdeaLedgerClaim {
  id: string;
  pathwayId: IdeaPathwayId;
  statement: string;
  grade: EvidenceGrade;
  corrected: string;
  explanation: string;
  stopId: string;
  citations: Citation[];
}

export interface IdeaStrataMark {
  id: string;
  year: number;
  yearLabel: string;
  pathwayId: IdeaPathwayId;
  title: string;
  summary: string;
  grade: EvidenceGrade;
  stopId: string;
  citations: Citation[];
}

export interface IdeasExhibitionData {
  schemaVersion: 1;
  id: 'history-of-ideas';
  title: string;
  subtitle: string;
  dateSpan: string;
  introNote: string;
  methodologyNote: string;
  pathways: IdeaPathway[];
  stops: IdeaStop[];
  media: IdeaPlate[];
  ledger: IdeaLedgerClaim[];
  strata: IdeaStrataMark[];
  sources: Source[];
}

export const IDEA_PATHWAY_IDS: readonly IdeaPathwayId[] = [
  'democracy',
  'evidence',
  'mind',
];

let cachedIdeas: Promise<IdeasExhibitionData> | null = null;

export function loadIdeasExhibition(): Promise<IdeasExhibitionData> {
  if (!cachedIdeas) {
    cachedIdeas = fetch(asset('/atlas/ideas/exhibition.json'))
      .then((res) => {
        if (!res.ok) {
          throw new Error(
            `Could not load History of Ideas exhibition (${res.status}).`,
          );
        }
        return res.json() as Promise<IdeasExhibitionData>;
      })
      .catch((error) => {
        cachedIdeas = null;
        throw error;
      });
  }
  return cachedIdeas;
}

export function resetIdeasCache() {
  cachedIdeas = null;
}
