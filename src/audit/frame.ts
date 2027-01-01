import { markPlaces } from './places';

/**
 * Builds the closed frame for a page that somebody pasted. The page isn’t trusted.
 * Cleaning is only the first of three layers. The sandbox and the content policy hold without it.
 */
export const LIMIT = 200_000;
/** The page is checked at one width, so two audits can be compared. */
export const WIDTH = 768;
export const HEIGHT = 900;

export type RemovedKind = 'link' | 'base' | 'http-equiv' | 'noscript' | 'inner page' | 'name';
export interface Removed {
  readonly what: RemovedKind;
  readonly detail: string;
}

/** A page that sends itself elsewhere, or loads itself again, after some seconds. */
export interface MovesOn {
  readonly seconds: number;
  /** Where its tag starts in the pasted code. */
  readonly at: number | null;
}

export interface Prepared {
  readonly html: string;
  readonly removed: readonly Removed[];
  readonly movesOn: MovesOn | null;
}

export type Refusal =
  | { readonly why: 'empty' }
  | { readonly why: 'noCode' }
  | { readonly why: 'tooLarge'; readonly size: number };

export const sizeOf = (source: string) => new TextEncoder().encode(source).length;
/** Rounded up, so a page just over the limit doesn’t look as if it fits. */
export const inKb = (bytes: number) => `${Math.ceil(bytes / 1000)} kB`;

export function refusal(source: string): Refusal | null {
  if (source.trim() === '') return { why: 'empty' };
  const size = sizeOf(source);
  if (size > LIMIT) return { why: 'tooLarge', size };
  return /<[a-z!]/i.test(source) ? null : { why: 'noCode' };
}

/** Everything is off, and then only this is allowed. The runner is named by its full address. */
export function policy(runner: string): string {
  // These two characters would end the rule early.
  const address = runner.split(/[?#]/)[0]?.replaceAll(';', '%3B').replaceAll(',', '%2C') ?? '';
  return [
    "default-src 'none'",
    `script-src ${address}`,
    "style-src 'unsafe-inline'",
    'img-src data:',
    'font-src data:',
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');
}

/*
 * An element with the name “querySelector” hides the browser’s function of that name, also from this file.
 * So nothing here is called on the document or on an element of the page. It’s borrowed from the browser each time.
 */
const all = (root: Document | DocumentFragment, selector: string): Element[] => [
  ...(root instanceof Document
    ? Document.prototype.querySelectorAll.call(root, selector)
    : DocumentFragment.prototype.querySelectorAll.call(root, selector)),
];
const read = (el: Element, name: string) => Element.prototype.getAttribute.call(el, name);
const drop = (el: Element) => Element.prototype.remove.call(el);

/** The page itself and what is inside its templates, which a normal search doesn’t reach. */
function rootsOf(root: Document | DocumentFragment): (Document | DocumentFragment)[] {
  const inside = all(root, 'template').filter((t) => t instanceof HTMLTemplateElement);
  return [root, ...inside.flatMap((t) => rootsOf(t.content))];
}

/** Names that would hide a part of a form from the checks. A form shows its fields under their names. */
const FORM_PARTS = new Set(
  'attributes childNodes children classList className closest contains firstChild firstElementChild getAttribute getBoundingClientRect getClientRects getRootNode hasAttribute hasAttributes hasChildNodes id isConnected lastChild localName matches namespaceURI nextSibling nodeName nodeType nodeValue offsetHeight offsetParent offsetWidth ownerDocument parentElement parentNode previousSibling querySelector querySelectorAll removeAttribute setAttribute shadowRoot style tagName textContent'.split(
    ' ',
  ),
);
const NAMED = 'img[name], form[name], embed[name], object, iframe[name]';
const FIELDS = 'form :is(input, button, select, textarea, fieldset, output, img)';

function freeNames(root: Document | DocumentFragment, removed: Removed[]) {
  const free = (el: Element, hides: (name: string) => boolean) => {
    for (const kind of ['name', 'id']) {
      const name = read(el, kind);
      if (!name || !hides(name)) continue;
      Element.prototype.removeAttribute.call(el, kind);
      removed.push({ what: 'name', detail: `${kind}="${name}"` });
    }
  };
  for (const el of all(root, NAMED)) free(el, (name) => name in Document.prototype);
  for (const el of all(root, FIELDS)) free(el, (name) => FORM_PARTS.has(name));
}

const placeOf = (el: Element) => {
  const at = Number.parseInt(read(el, 'data-workbench-at') ?? '', 10);
  return Number.isNaN(at) ? null : at;
};

/** WCAG allows moving on at once. More than 20 hours is long enough for everybody. */
const TWENTY_HOURS = 72_000;

function readRefresh(el: Element): MovesOn | null {
  const seconds = Number.parseFloat(read(el, 'content') ?? '');
  return seconds > 0 && seconds <= TWENTY_HOURS ? { seconds, at: placeOf(el) } : null;
}

const NOSCRIPT: Removed = { what: 'noscript', detail: 'text for browsers without scripts' };

function clean(doc: Document) {
  const removed: Removed[] = [];
  let movesOn: MovesOn | null = null;
  for (const root of rootsOf(doc)) {
    // Most are gone already. In a drawing or a template one can be left, and its text could hide a tag.
    for (const el of all(root, 'noscript')) {
      drop(el);
      removed.push(NOSCRIPT);
    }
    for (const el of all(root, 'link')) {
      drop(el);
      removed.push({
        what: 'link',
        detail: `${read(el, 'rel') ?? 'link'}: ${read(el, 'href') ?? ''}`,
      });
    }
    for (const el of all(root, 'base')) {
      drop(el);
      removed.push({ what: 'base', detail: read(el, 'href') ?? '' });
    }
    for (const el of all(root, 'meta[http-equiv]')) {
      drop(el);
      const kind = (read(el, 'http-equiv') ?? '').trim().toLowerCase();
      if (kind === 'refresh') movesOn ??= readRefresh(el);
      removed.push({ what: 'http-equiv', detail: `${kind}: ${read(el, 'content') ?? ''}` });
    }
    for (const el of all(root, 'iframe[srcdoc]')) {
      Element.prototype.removeAttribute.call(el, 'srcdoc');
      removed.push({ what: 'inner page', detail: read(el, 'title') ?? 'a frame without a title' });
    }
    freeNames(root, removed);
  }
  return { removed, movesOn };
}

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const rootOf = (doc: Document) => {
  const [html] = all(doc, 'html');
  // The browser makes one for every text, also for an empty one.
  if (!html) throw new Error('A page without an html element');
  return html;
};

export function prepare(source: string, runner: string): Prepared {
  const marked = markPlaces(source);
  const removed: Removed[] = Array.from({ length: marked.noscripts }, () => NOSCRIPT);
  let movesOn: MovesOn | null = null;
  let doc = parse(marked.html);
  let doctype: string | undefined;
  // Writing a page down and reading it again can turn text into a tag. So this goes on until nothing changes anymore.
  let before = '';
  for (let round = 0; round < 5; round++) {
    const took = clean(doc);
    removed.push(...took.removed);
    movesOn ??= took.movesOn;
    // Without a doctype the browser lays a page out by old rules, and that has to stay so.
    doctype ??= doc.compatMode === 'CSS1Compat' ? '<!doctype html>' : '';
    const written = doctype + rootOf(doc).outerHTML;
    if (written === before) break;
    before = written;
    doc = parse(written);
  }
  const [head] = all(doc, 'head');
  const rule = doc.createElement('meta');
  rule.httpEquiv = 'Content-Security-Policy';
  rule.content = policy(runner);
  const script = doc.createElement('script');
  script.src = runner;
  head?.prepend(rule, script);
  return {
    html: (doctype ?? '') + rootOf(doc).outerHTML,
    removed: removed.map((r) => ({ ...r, detail: r.detail.slice(0, 200) })),
    movesOn,
  };
}
