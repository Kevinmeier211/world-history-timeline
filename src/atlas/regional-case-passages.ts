import { regions, type RegionalCasePassage, type RuntimeCorpus } from './model';

/** A reading can cover a second region while its map point keeps its own location. */
export function regionalCasePassages(
  corpus: RuntimeCorpus,
  chapter: string | null,
  region: string,
) {
  const selectedRegion = regions.find((candidate) => candidate === region);
  const passages = new Map<string, RegionalCasePassage>();
  if (!selectedRegion) return passages;
  for (const pack of corpus.packs) {
    if (chapter && pack.id !== chapter) continue;
    for (const passage of pack.coverage[selectedRegion]?.passages ?? []) {
      if (!passages.has(passage.subject)) passages.set(passage.subject, passage);
    }
  }
  return passages;
}
