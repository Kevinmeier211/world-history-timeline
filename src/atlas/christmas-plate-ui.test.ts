import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { ChristmasExhibitionData } from './christmas-model';
import { ExhibitionPlate } from './christmas/ExhibitionPlate';

const { media } = JSON.parse(
  readFileSync('public/atlas/christmas/exhibition.json', 'utf8'),
) as ChristmasExhibitionData;
const plate = (id: string) =>
  createElement(ExhibitionPlate, {
    plate: media.find((p) => p.id === id)!,
    sources: [],
    showAnnotationsDefault: true,
  });
afterEach(cleanup);

it('gives the native dialog its plate button when a tap skips focus', () => {
  const { container } = render(plate('apollo-8-earthrise'));
  const inspect = within(container).getByRole('button', { name: /Inspect full plate/ });
  const dialog = container.querySelector('dialog')!;
  let opener: Element | null = null;
  Object.defineProperty(dialog, 'showModal', {
    value: () => {
      opener = document.activeElement;
    },
  });
  fireEvent.click(inspect);
  expect(opener).toBe(inspect);
});

it.each(['ethiopian-gospels-w850', 'apollo-8-earthrise', 'jan-steen-sk-a-385'])(
  'recovers %s on the page and in the open viewer without losing keyboard focus',
  (id) => {
    const { container } = render(plate(id));
    const dialog = container.querySelector('dialog')!;
    const page = container.querySelector<HTMLElement>('.xmas-plate-stage')!;
    const inspect = within(container).getByRole('button', {
      name: /Inspect full plate/,
    });
    const image = (el: HTMLElement) => el.querySelector('img')!;
    for (let i = 0; i < 2; i++) {
      const previous = image(page);
      fireEvent.error(previous);
      const retry = within(page).getByRole('button', { name: 'Retry image' });
      expect(within(page).getByRole('link')).toHaveAttribute(
        'href',
        media.find((p) => p.id === id)!.recordUrl,
      );
      retry.focus();
      fireEvent.click(retry);
      expect(inspect).toHaveFocus();
      expect(image(page)).not.toBe(previous);
      expect(image(page).src).toBe(previous.src);
      expect(image(dialog)).toBeTruthy();
    }
    dialog.setAttribute('open', '');
    const close = within(dialog).getByRole('button', {
      name: 'Close full plate inspection',
    });
    const previous = image(page);
    for (let i = 0; i < 2; i++) {
      fireEvent.error(image(dialog));
      const retry = within(dialog).getByRole('button', { name: 'Retry image' });
      retry.focus();
      fireEvent.click(retry);
      expect(close).toHaveFocus();
      expect(dialog.open).toBe(true);
      expect(image(dialog).src).toBe(previous.src);
      expect(image(page)).toBe(previous);
    }
    if (id === 'jan-steen-sk-a-385') {
      expect(page.querySelectorAll('.annotation-pin')).toHaveLength(5);
      expect(dialog.querySelectorAll('.annotation-pin')).toHaveLength(5);
    }
  },
);

it('forgets both failures on a new plate', () => {
  const { container, rerender } = render(plate('ethiopian-gospels-w850'));
  for (const img of container.querySelectorAll('img')) fireEvent.error(img);
  expect(container.querySelectorAll('.xmas-plate-fallback')).toHaveLength(2);
  rerender(plate('apollo-8-earthrise'));
  const images = container.querySelectorAll('img');
  expect(images).toHaveLength(2);
  for (const img of images) expect(img.src).toContain('apollo-8-earthrise');
});
