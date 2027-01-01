import type { Place, RanRule, RuleInfo } from '../src/audit/messages';
import type { Answer } from '../src/answers';
import { endAudit, newAudit } from '../src/domain';
import type { Audit } from '../src/domain';

export const place = (over: Partial<Place> = {}): Place => ({
  ref: 1,
  at: 0,
  inside: null,
  target: 'img',
  why: ['Element does not have an alt attribute'],
  ...over,
});

export const rule = (id: string, tags: string[]): RuleInfo => ({
  id,
  help: `Help for ${id}`,
  link: `https://dequeuniversity.com/rules/axe/4.14/${id}`,
  tags,
});

export const ran = (id: string, failed: Place[] = [], unsure: Place[] = []): RanRule => ({
  id,
  ran: true,
  failed,
  failedCount: failed.length,
  unsure,
  unsureCount: unsure.length,
});

export const RULES = [
  rule('image-alt', ['wcag2a', 'wcag111']),
  rule('color-contrast', ['wcag2aa', 'wcag143']),
  rule('link-name', ['wcag2a', 'wcag244', 'wcag412']),
  rule('heading-order', ['best-practice']),
];

/** A finished audit in which every check ran and found nothing, unless told otherwise. */
export const audit = (over: Partial<Audit> = {}, results: RanRule[] = []): Audit => ({
  ...endAudit(
    newAudit({
      id: 'a',
      name: 'Test page',
      source: '<img src=x>',
      date: 'December 31, 2026 at 10:00',
      removed: [],
      movesOn: null,
      closed: 0,
    }),
    'done',
  ),
  axe: '4.14.1',
  rules: RULES,
  ran: RULES.map((r) => results.find((x) => x.id === r.id) ?? ran(r.id)),
  ...over,
});

export const fine: Answer = {
  is: 'noProblem',
  by: 'Ana Example',
  on: 'December 31, 2026',
  note: 'Looked at every picture.',
};
export const problem: Answer = {
  ...fine,
  is: 'problem',
  note: 'The text is about something else.',
};
