import { useCallback, useState } from 'react';
import { hasWork } from './answers';
import type { Work } from './answers';
import { prepare } from './audit/frame';
import { newAudit } from './domain';
import type { Audit } from './domain';
import { TOOL } from './report';

/** One audit with the answers and drafts that belong to it. A new audit of a changed page starts without them. */
export interface Held extends Work {
  readonly audit: Audit;
  /** Counted in this tab. Two audits of the same page can have the same name and the same minute. */
  readonly number: number;
  /** What the closed frame gets. */
  readonly html: string;
}

/** Enough to compare, and little enough to keep in one tab. */
export const MOST_AUDITS = 6;

export const labelOf = ({ number, audit }: Held) => `Audit ${number}: ${audit.name}, ${audit.date}`;

/**
 * Which one has to go before a new audit fits in. The oldest one without an answer or a draft goes first. Somebody spent
 * time on the others, so the screen asks before one of those goes.
 */
export const nextToGo = (list: readonly Held[]): Held | undefined =>
  list.length < MOST_AUDITS ? undefined : (list.find((h) => !hasWork(h)) ?? list[0]);

const RUNNER = `runner.js?${TOOL.split(' ').at(-1) ?? ''}`;
const now = () =>
  new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short', hour12: false });

/** Everything lives in this tab. Closing or reloading it removes all of it. */
export function useAudits() {
  const [list, setList] = useState<readonly Held[]>([]);

  const start = useCallback((name: string, source: string) => {
    // The app can stand in any folder, so the address of the checks comes from the address of the page.
    const { html, ...found } = prepare(source, new URL(RUNNER, document.baseURI).href);
    const id = crypto.randomUUID();
    const audit = newAudit({ id, name, source, date: now(), ...found });
    setList((l) => {
      const gone = nextToGo(l);
      const number = Math.max(0, ...l.map((h) => h.number)) + 1;
      return [...l.filter((h) => h !== gone), { audit, number, answers: {}, drafts: {}, html }];
    });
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

  return { list, start, again, change, changeAudit };
}
