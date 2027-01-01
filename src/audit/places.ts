/**
 * Connects an element on the page with its place in the pasted code.
 * Before the browser reads the code, each tag gets a number: where it starts. The runner takes the numbers out again.
 */
export const PLACE = 'data-workbench-at';

/** The frame names this many places of one kind. How many there are in all is counted apart. */
export const MOST = 50;

/** Inside these, a “<” is text and never a tag. */
const RAW = new Set([
  'script',
  'style',
  'textarea',
  'title',
  'xmp',
  'iframe',
  'noembed',
  'noframes',
]);
/**
 * Formatting tags that are never closed. At the next paragraph the browser opens them again, at most three with the same
 * attributes. A number in each tag would make them all different, and the page would get far more elements than it has.
 * “a” belongs to this group in the HTML standard too, but the browser never keeps two of them open, so it can be numbered.
 */
export const UNMARKED = new Set('b big code em font i nobr s small strike strong tt u'.split(' '));
const isSpace = (c: string | undefined) => c !== undefined && /\s/.test(c);

/** The position after the “>” of a tag. A “>” inside quotes doesn’t end it. */
export function tagEnd(source: string, from: number): number {
  let i = from;
  while (i < source.length && source[i] !== '>') {
    if (source[i] !== '=') {
      i++;
      continue;
    }
    i++;
    while (isSpace(source[i])) i++;
    const quote = source[i];
    if (quote === '"' || quote === "'") {
      const close = source.indexOf(quote, i + 1);
      if (close === -1) return source.length;
      i = close + 1;
    } else while (i < source.length && source[i] !== '>' && !isSpace(source[i])) i++;
  }
  return Math.min(i + 1, source.length);
}

/** Where the text of a raw element ends. The name comes from the list above, never from the page. */
function rawEnd(source: string, name: string, from: number): number {
  const close = new RegExp(`</${name}`, 'gi');
  close.lastIndex = from;
  return close.exec(source)?.index ?? source.length;
}

export interface Marked {
  readonly html: string;
  /** How many pieces of text for browsers without scripts were left out. */
  readonly noscripts: number;
  /** How many tags open something, and how many of them are of a kind that is taken out. */
  readonly tags: number;
  readonly unwanted: number;
}

const UNWANTED = new Set(['link', 'base', 'meta', 'noscript']);

export function markPlaces(source: string): Marked {
  let noscripts = 0;
  let tags = 0;
  let unwanted = 0;
  const parts: string[] = [];
  let from = 0;
  let i = source.indexOf('<');
  while (i !== -1) {
    let next = i + 1;
    if (source.startsWith('<!--', i)) {
      const close = source.indexOf('-->', i + 4);
      next = close === -1 ? source.length : close + 3;
    } else {
      const name = /^[a-z][^\s/>]*/i.exec(source.slice(next, next + 200))?.[0];
      const lower = name?.toLowerCase() ?? '';
      if (name) tags++;
      if (UNWANTED.has(lower)) unwanted++;
      if (lower === 'noscript') {
        // A browser with scripts skips to the first end tag. A parser without them doesn’t, and one open <p> in there
        // would take the rest of the page along.
        parts.push(source.slice(from, i));
        const close = rawEnd(source, 'noscript', next);
        from = close === source.length ? close : tagEnd(source, close);
        next = from;
        noscripts++;
      } else if (name) {
        const after = next + name.length;
        if (!UNMARKED.has(lower)) {
          // No quotes around the number, so it can’t end a quote that the page left open.
          parts.push(source.slice(from, after), ` ${PLACE}=${i} `);
          from = after;
        }
        next = tagEnd(source, after);
        if (RAW.has(lower)) next = rawEnd(source, lower, next);
      }
    }
    i = source.indexOf('<', next);
  }
  parts.push(source.slice(from));
  return { html: parts.join(''), noscripts, tags, unwanted };
}

export interface Excerpt {
  readonly line: number;
  readonly before: string;
  readonly tag: string;
  readonly after: string;
}

/** Characters that turn the direction of text or can’t be seen. Shown by their number, so code can’t hide in them. */
const HIDDEN = /[\p{Bidi_Control}\u200B\u2060\uFEFF]/gu;
export const visible = (text: string) =>
  text.replace(
    HIDDEN,
    (c) => `[U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}]`,
  );

/** Somebody has to see that a text goes on. */
export const cut = (text: string, most: number) =>
  text.length > most ? `${text.slice(0, most - 1)}…` : text;

/** The tag at this place, for a list or a report. */
export const tagAt = (source: string, at: number, most = 300) =>
  visible(cut(source.slice(at, tagEnd(source, at)), most));

/** The tag with a few lines around it. */
export function excerpt(source: string, at: number): Excerpt {
  const end = tagEnd(source, at);
  const before = source
    .slice(Math.max(0, at - 240), at)
    .split('\n')
    .slice(-3)
    .join('\n');
  const after = source
    .slice(end, end + 320)
    .split('\n')
    .slice(0, 4)
    .join('\n');
  return {
    line: source.slice(0, at).split('\n').length,
    before: visible(before),
    tag: tagAt(source, at, 1200),
    after: visible(after),
  };
}
