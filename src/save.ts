import { answersFile, reportHtml, reportText } from './report';
import type { Held } from './useAudits';

/** Hands a file to the browser. Whether the person keeps it is up to them, so nobody is told “saved”. */
function offer(name: string, type: string, text: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  link.download = name;
  link.click();
  // The browser needs the address a moment longer than this click.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

const fileName = (name: string) =>
  `audit-${
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40) || 'page'
  }`;

const FILES = {
  html: {
    type: 'text/html',
    write: (h: Held) => reportHtml(h.audit, h.answers, h.drafts),
  },
  txt: {
    type: 'text/plain',
    write: (h: Held) => reportText(h.audit, h.answers, h.drafts),
  },
  'answers.json': {
    type: 'application/json',
    write: (h: Held) => answersFile(h.audit, h.answers),
  },
} as const;

/** Gives back what to tell the person. */
export function saveFile(held: Held, ending: keyof typeof FILES): string {
  const name = `${fileName(held.audit.name)}.${ending}`;
  offer(name, FILES[ending].type, FILES[ending].write(held));
  return `Your browser got the file ${name}.`;
}
