import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { EvidenceExercise } from './Evidence';
import { EvidencePassage } from './EvidencePassage';
import { evidenceVoices, type Corpus } from './model';

const corpus = JSON.parse(readFileSync('public/atlas/corpus.json', 'utf8')) as Corpus;

it('keeps the source voice explicit for every canonical evidence passage', () => {
  const items = corpus.subjects.flatMap(
    (subject) => subject.evidenceReading?.items ?? [],
  );
  expect(items.length).toBeGreaterThan(0);
  expect(items.every((item) => item.voice && evidenceVoices.includes(item.voice))).toBe(
    true,
  );
  expect(
    items.filter(
      (item) => item.voice === 'quotation' && item.citations[0]?.source === 'partition',
    ),
  ).toHaveLength(2);
});

it('reserves semantic block quotation for the quoted transcript', () => {
  const paraphrase = corpus.subjects.find(({ id }) => id === 'colima')!.evidenceReading!
    .items[0]!;
  const quotation = corpus.subjects.find(({ id }) => id === 'partition-1947')!
    .evidenceReading!.items[0]!;
  const { container, rerender } = render(
    createElement(EvidencePassage, { item: paraphrase, sources: corpus.sources }),
  );
  expect(container.querySelector('blockquote')).toBeNull();
  expect(container).toHaveTextContent(
    'Catalogue interpretation, paraphrased by the atlas',
  );
  expect(container).toHaveTextContent('may once have been an incense-burner lid');
  rerender(
    createElement(EvidencePassage, { item: quotation, sources: corpus.sources }),
  );
  expect(container).toHaveTextContent('Quoted source transcript');
  expect(container.querySelector('blockquote')).toHaveTextContent(
    'Communal disturbances',
  );
  expect(container.querySelector('blockquote')).toHaveAttribute(
    'cite',
    corpus.sources.find(({ id }) => id === 'partition')!.url,
  );
});

it('keeps the journey answer bank free of a dominant position or length cue', () => {
  const positions = new Map<number, number>();
  let longest = 0;
  let shortest = 0;
  for (const journey of corpus.journeys) {
    const { options } = journey.evidence;
    expect(options.length, journey.id).toBeGreaterThanOrEqual(3);
    expect(new Set(options.map((option) => option.text)).size, journey.id).toBe(
      options.length,
    );
    expect(
      options.filter((option) => option.supported),
      journey.id,
    ).toHaveLength(1);
    const correct = options.findIndex((option) => option.supported);
    positions.set(correct, (positions.get(correct) ?? 0) + 1);
    const lengths = options.map((option) => option.text.length);
    expect(Math.max(...lengths) - Math.min(...lengths), journey.id).toBeLessThanOrEqual(
      20,
    );
    if (lengths.every((length, i) => i === correct || length < lengths[correct]!))
      longest++;
    if (lengths.every((length, i) => i === correct || length > lengths[correct]!))
      shortest++;
  }
  for (const cue of [longest, shortest, ...positions.values()])
    expect(cue / corpus.journeys.length).toBeLessThanOrEqual(0.37);
});

it('asks for reasoning before feedback and hands the learner’s own response to the Notebook', () => {
  const { evidence: question } = corpus.journeys.find(({ id }) => id === 'world-200')!;
  const correct = question.options.find((option) => option.supported)!;
  const wrong = question.options.find((option) => !option.supported)!;
  const save = vi.fn();
  render(
    createElement(EvidenceExercise, {
      question,
      sources: corpus.sources,
      onSave: save,
    }),
  );
  const check = screen.getByRole('button', { name: 'Check my choice' });
  const saveReasoning = screen.getByRole('button', { name: 'Save my reasoning' });
  fireEvent.click(screen.getByRole('button', { name: wrong.text }));
  expect(check).toBeDisabled();
  expect(saveReasoning).toBeDisabled();
  expect(screen.queryByText(wrong.feedback)).toBeNull();
  const answer = 'Both have roofs. Shape alone leaves the use uncertain.';
  fireEvent.change(screen.getByLabelText('Your reasoning'), {
    target: { value: answer },
  });
  expect(screen.queryByText(wrong.feedback)).toBeNull();
  fireEvent.click(check);
  expect(screen.getByText(wrong.feedback)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: correct.text }));
  expect(screen.queryByText(wrong.feedback)).toBeNull();
  fireEvent.click(check);
  expect(screen.getByText(correct.feedback)).toBeVisible();
  fireEvent.click(saveReasoning);
  expect(save).toHaveBeenCalledWith(answer);
});
