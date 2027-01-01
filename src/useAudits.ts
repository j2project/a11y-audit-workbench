import { useCallback, useState } from 'react';
import { prepare } from './audit/frame';
import type { Answers, Audit } from './domain';
import { answered, newAudit } from './domain';
import { TOOL } from './report';

/** One audit with the answers that belong to it. A new audit of a changed page starts without answers. */
export interface Held {
  readonly audit: Audit;
  readonly answers: Answers;
  /** What the closed frame gets. */
  readonly html: string;
}

/** Enough to compare, and little enough to keep in one tab. */
const MOST = 6;

/** Over the limit, the oldest one without answers goes first. Somebody spent time on the others. */
export function trim(list: readonly Held[]): readonly Held[] {
  if (list.length <= MOST) return list;
  const empty = list.slice(0, -1).findIndex((h) => answered(h.answers) === 0);
  return list.filter((_, i) => i !== Math.max(0, empty));
}

const RUNNER = `runner.js?${TOOL.split(' ').at(-1) ?? ''}`;
const now = () =>
  new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short', hour12: false });

/** Everything lives in this tab. Closing or reloading it removes all of it. */
export function useAudits() {
  const [list, setList] = useState<readonly Held[]>([]);

  const start = useCallback((name: string, source: string) => {
    // The app can stand in any folder, so the address of the checks comes from the address of the page.
    const { html, removed, movesOn } = prepare(source, new URL(RUNNER, document.baseURI).href);
    const id = crypto.randomUUID();
    const audit = newAudit({ id, name, source, date: now(), removed, movesOn });
    setList((l) => trim([...l, { audit, answers: {}, html }]));
  }, []);

  /** Goes back to an earlier audit with its answers. Its frame is gone, so the same code is checked once more. */
  const again = useCallback((id: string) => {
    setList((l) => {
      const held = l.find((h) => h.audit.id === id);
      if (!held) return l;
      return [
        ...l.filter((h) => h !== held),
        { ...held, audit: newAudit({ ...held.audit, date: now() }) },
      ];
    });
  }, []);

  const change = useCallback((id: string, next: (held: Held) => Held) => {
    setList((l) => l.map((h) => (h.audit.id === id ? next(h) : h)));
  }, []);

  const changeAudit = useCallback(
    (id: string, next: (audit: Audit) => Audit) =>
      change(id, (h) => ({ ...h, audit: next(h.audit) })),
    [change],
  );

  const changeAnswers = useCallback(
    (id: string, next: (answers: Answers) => Answers) =>
      change(id, (h) => ({ ...h, answers: next(h.answers) })),
    [change],
  );

  return { list, start, again, changeAudit, changeAnswers };
}
