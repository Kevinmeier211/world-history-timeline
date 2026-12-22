import { useEffect, useState } from 'react';
import { saveSessionDraft } from './visit-state';

const key = 'chronos.lesson-200.claim.v1';
export const answerLimit = 2000;
export function readClaim() {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    return typeof value === 'string' && value.length <= answerLimit ? value : '';
  } catch {
    return '';
  }
}

export function useLessonDraft() {
  const [claim, setText] = useState(readClaim);
  const [stored, setStored] = useState(true);
  const [savedId, setSavedId] = useState<string>();
  function change(value: string) {
    setText(value);
    setSavedId(undefined);
    setStored(saveSessionDraft(key, value || null));
  }
  function confirmed(id: string) {
    change('');
    setSavedId(id);
  }
  // Atlas stays mounted during internal navigation. Only leaving the document
  // risks throwing away a memory-only answer.
  useEffect(() => {
    if (stored || !claim) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [stored, claim]);
  return { claim, change, stored, savedId, confirmed };
}
