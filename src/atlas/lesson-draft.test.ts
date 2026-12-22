import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { answerLimit, readClaim, useLessonDraft } from './use-lesson-draft';

const key = 'chronos.lesson-200.claim.v1';
const answer = 'A café.\nA second sentence.';
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
});

it('only restores a bounded string for this version of the activity', () => {
  sessionStorage.setItem('chronos.question-draft', JSON.stringify(answer));
  sessionStorage.setItem('chronos.lesson-200.claim.v0', JSON.stringify(answer));
  expect(readClaim()).toBe('');
  for (const value of [
    '{',
    '[]',
    'null',
    JSON.stringify('x'.repeat(answerLimit + 1)),
  ]) {
    sessionStorage.setItem(key, value);
    expect(readClaim()).toBe('');
  }
  sessionStorage.setItem(key, JSON.stringify(answer));
  expect(readClaim()).toBe(answer);
});

it('restores a draft on remount and clears only its own key after confirmation', () => {
  sessionStorage.setItem('chronos.edit-draft', 'other work');
  const first = renderHook(useLessonDraft);
  act(() => first.result.current.change(answer));
  first.unmount();
  const next = renderHook(useLessonDraft);
  expect(next.result.current.claim).toBe(answer);
  act(() => next.result.current.confirmed('saved'));
  expect(next.result.current.savedId).toBe('saved');
  expect(sessionStorage.getItem(key)).toBeNull();
  expect(sessionStorage.getItem('chronos.edit-draft')).toBe('other work');
  act(() => next.result.current.change('new answer'));
  expect(next.result.current.savedId).toBeUndefined();
});

it('warns on leaving with a memory-only answer until storage works', () => {
  const { result } = renderHook(useLessonDraft);
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Denied', 'SecurityError');
  });
  act(() => result.current.change(answer));
  expect(result.current.stored).toBe(false);
  expect(result.current.claim).toBe(answer);
  const leave = () =>
    window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
  expect(leave()).toBe(false);
  write.mockRestore();
  act(() => result.current.change(answer + '!'));
  expect(result.current.stored).toBe(true);
  expect(leave()).toBe(true);
});
