import type { EvidencePassage as Passage, EvidenceVoice, Source } from './model';

const evidenceVoiceLabels: Record<EvidenceVoice, string> = {
  paraphrase: 'Atlas paraphrase',
  'catalogue-paraphrase': 'Catalogue interpretation, paraphrased by the atlas',
  observation: 'Atlas observation',
  'observation-and-paraphrase': 'Atlas observation and source paraphrase',
  quotation: 'Quoted source transcript',
};

export function EvidencePassage({
  item,
  sources,
}: {
  item: Passage;
  sources: Source[];
}) {
  const voice = item.voice ?? 'paraphrase';
  const label = <strong>{evidenceVoiceLabels[voice]}.</strong>;
  const source = sources.find((entry) => entry.id === item.citations[0]?.source);
  return voice === 'quotation' ? (
    <div className="evidence-passage" data-evidence-voice={voice}>
      <p>{label}</p>
      <blockquote cite={source?.url} data-evidence-text>
        {item.text}
      </blockquote>
    </div>
  ) : (
    <p className="evidence-passage" data-evidence-voice={voice}>
      {label} <span data-evidence-text>{item.text}</span>
    </p>
  );
}
