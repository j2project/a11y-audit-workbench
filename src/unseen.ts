import type { Audit } from './domain';

/**
 * What people would see and no check looked at. “Nothing found” says nothing about it, so these sentences stand above
 * the results and at the start of the report.
 */
const many = (n: number, one: string, more: string) => (n === 1 ? `1 ${one}` : `${n} ${more}`);
const inside = (n: number) => `Nobody checked what is in ${n === 1 ? 'it' : 'them'}.`;

/** The page wanted to run something. Here nothing of it runs, so what it would add is missing. */
export const hasScripts = (a: Audit) => a.blocked.some((b) => b.what.startsWith('script-src'));

/** Nobody could see anything of it here, and there is no part that would explain that. */
const isEmpty = (a: Audit) => a.empty && a.frames === 0 && a.closed === 0;

export function unseen(a: Audit): readonly string[] {
  const scripts = hasScripts(a);
  const empty = isEmpty(a);
  return [
    ...(empty && scripts
      ? [
          'The page is empty without its scripts, and they don’t run here. So nothing that people see was checked. Open the real page, copy its finished code from the developer tools of your browser, and paste that.',
        ]
      : []),
    ...(empty && !scripts
      ? [
          'The page is empty. There is nothing on it that somebody could see, so nothing was checked.',
        ]
      : []),
    ...(a.frames > 0
      ? [
          `The page has ${many(a.frames, 'frame with another page', 'frames with other pages')} inside. ${inside(a.frames)}`,
        ]
      : []),
    ...(a.closed > 0
      ? [
          `The page has ${many(a.closed, 'closed part (a shadow root)', 'closed parts (shadow roots)')}. ${inside(a.closed)}`,
        ]
      : []),
    ...(scripts && !empty
      ? [
          'The page has scripts, and they don’t run here. What they would add or change wasn’t checked.',
        ]
      : []),
  ];
}

/** The start of the headline, when a number of problems alone would be misleading. */
export function unseenFirst(a: Audit): string {
  if (!a.empty) return '';
  if (!isEmpty(a)) return 'Nothing that people see here was checked. ';
  return `The page is empty${hasScripts(a) ? ' without its scripts' : ''}. `;
}

/** Parts that no check got into, as numbers. When one grows between two audits, a problem can have moved there. */
export const outOfReach = (a: Audit): readonly number[] => [
  Number(a.empty),
  a.frames,
  a.closed,
  Number(hasScripts(a)),
];
