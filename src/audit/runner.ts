import axe from 'axe-core';
import type { NodeResult } from 'axe-core';
import type { Blocked, FromFrame, Place, RanRule, Seen, ToFrame } from './messages';
import { MOST_BLOCKED, TALLEST } from './messages';
import { MOST, PLACE, UNMARKED, cut as shorten } from './places';
import { didntRun, ranRule } from './ran';

/**
 * Runs inside the closed frame, before the page is read. It becomes a file of its own, “runner.js”, and it is the only
 * script the frame may run. It keeps its own references, because an element can take the name of a browser function.
 */
const tool = window.parent;
const find = (root: Document | ShadowRoot) =>
  root instanceof Document
    ? Document.prototype.querySelectorAll.call(root, '*')
    : ShadowRoot.prototype.querySelectorAll.call(root, '*');

/** Rules for level A and AA, and good practice. Rules that axe-core itself calls an experiment stay out. */
const WANTED = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const UNWANTED = ['experimental', 'deprecated'];
/** These two take most of the time on a large page, so each runs alone, and last. */
const SLOW = ['target-size', 'color-contrast'];
/** Each start of axe-core reads the whole page again. Twelve rules at a time keep that small. */
const TOGETHER = 12;

const elements: Element[] = [];
const places: (number | null)[] = [];
const numbers = new WeakMap<Element, number>();
const blocked: Blocked[] = [];
const blockedKeys = new Set<string>();
let key: string | null = null;
let stopped = false;

const cut = (text: string, most: number) => shorten(text.replace(/\s+/g, ' ').trim(), most);

type Report = FromFrame extends infer M ? (M extends FromFrame ? Omit<M, 'key'> : never) : never;
const send = (report: Report) => {
  // The frame has no address of its own, and this only answers the window around it.
  if (key !== null) tool.postMessage({ ...report, key }, '*');
};

/** Gives each element a number, and takes out the places that the tool wrote into the tags. */
function collect(root: Document | ShadowRoot) {
  for (const el of find(root)) {
    const at = Number.parseInt(Element.prototype.getAttribute.call(el, PLACE) ?? '', 10);
    Element.prototype.removeAttribute.call(el, PLACE);
    numbers.set(el, elements.push(el) - 1);
    // The tool never numbers a formatting tag. A number on one was written by the page.
    places.push(Number.isNaN(at) || UNMARKED.has(el.localName) ? null : at);
    if (el.shadowRoot instanceof ShadowRoot) collect(el.shadowRoot);
  }
}

const placeOf = (el: Element) => places[numbers.get(el) ?? -1] ?? null;

/** A formatting tag has no number, so the closest element around it that has one stands for its place. */
const where = (el: Element | undefined) => {
  const ref = (el && numbers.get(el)) ?? 0;
  if (!el || !UNMARKED.has(el.localName)) return { ref, at: places[ref] ?? null, inside: null };
  let around: Element | null = el;
  while (around && placeOf(around) === null) {
    const root: Node = around.getRootNode();
    around = around.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  const at = around && placeOf(around);
  return { ref, at, inside: el.localName };
};

const toPlace = (node: NodeResult): Place => ({
  ...where(node.element),
  target: cut(node.target.flat().join(' '), 300),
  why: [...node.none, ...node.all, ...node.any].slice(0, 8).map((check) => cut(check.message, 400)),
});

const SHOWS =
  'img, svg, canvas, video, audio, input, button, select, textarea, progress, meter, hr';
const FRAMES = 'iframe, frame, object, embed';
const isShown = (el: Element) => el.getClientRects().length > 0;

/** Something a person would see: a picture, a control, or words of its own. */
const showsSomething = (el: Element) =>
  isShown(el) &&
  (el.matches(SHOWS) || [...el.childNodes].some((n) => n instanceof Text && n.data.trim() !== ''));

/** What a check can’t say by itself: whether there was anything to check, and what it couldn’t get into. */
const around = () => ({
  empty: !elements.some(showsSomething),
  frames: elements.filter((el) => el.matches(FRAMES)).length,
});

/** Text and place of what a person has to look at. Hidden things are left out. */
function look(): { seen: Seen[]; counts: { kind: Seen['kind']; count: number }[] } {
  const kinds: [Seen['kind'], string][] = [
    ['title', 'title'],
    ['language', 'html'],
    ['picture', 'img, [role="img"], input[type="image"]'],
    ['heading', 'h1, h2, h3, h4, h5, h6, [role="heading"]'],
    ['link', 'a[href], [role="link"]'],
    [
      'button',
      'button, [role="button"], input:is([type="submit"], [type="button"], [type="reset"])',
    ],
    [
      'field',
      'input:not([type="hidden"], [type="submit"], [type="button"], [type="reset"], [type="image"]), select, textarea',
    ],
  ];
  const text = (kind: Seen['kind'], el: Element) => {
    if (kind === 'language') return el.getAttribute('lang') ?? '';
    if (kind === 'title') return el.textContent;
    const name = axe.commons.text.accessibleText(el);
    return kind === 'heading' ? `${el.tagName}: ${name}` : name;
  };
  try {
    axe.setup(document);
    const found = kinds.map(([kind, selector]) => ({
      kind,
      list: [...Document.prototype.querySelectorAll.call(document, selector)].filter(
        (el) => kind === 'title' || kind === 'language' || isShown(el),
      ),
    }));
    const seen = found.flatMap(({ kind, list }) =>
      list.slice(0, MOST).map((el) => ({
        kind,
        ...where(el),
        text: cut(text(kind, el), 200),
        goes: kind === 'link' ? cut(el.getAttribute('href') ?? '', 200) : '',
      })),
    );
    return { seen, counts: found.map(({ kind, list }) => ({ kind, count: list.length })) };
  } catch {
    // The page got in the way. The questions are asked without this help.
    return { seen: [], counts: [] };
  } finally {
    axe.teardown();
  }
}

async function check(ids: readonly string[]): Promise<RanRule[]> {
  try {
    const found = await axe.run(document, {
      runOnly: { type: 'rule', values: [...ids] },
      // Frames inside the page are empty here, and nothing can be loaded.
      iframes: false,
      preload: false,
      elementRef: true,
      resultTypes: ['violations', 'incomplete'],
    });
    const nodes = (list: typeof found.violations, id: string) =>
      list.find((r) => r.id === id)?.nodes ?? [];
    return ids.map((id) =>
      ranRule(id, nodes(found.violations, id), nodes(found.incomplete, id), toPlace),
    );
  } catch {
    return ids.map(didntRun);
  }
}

/** Lets the browser do something else. A timer would be slowed down in a tab that nobody looks at. */
const breathe = () =>
  new Promise<void>((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => done();
    port2.postMessage(null);
  });

function groupsOf(ids: readonly string[]) {
  const quick = ids.filter((id) => !SLOW.includes(id));
  const groups: string[][] = [];
  for (let i = 0; i < quick.length; i += TOGETHER) groups.push(quick.slice(i, i + TOGETHER));
  return [...groups, ...SLOW.filter((id) => ids.includes(id)).map((id) => [id])];
}

async function audit() {
  collect(document);
  const rules = axe
    .getRules()
    .filter(
      (r) => r.tags.some((t) => WANTED.includes(t)) && !r.tags.some((t) => UNWANTED.includes(t)),
    )
    // It only says that a frame inside the page couldn’t be checked. The tool says that itself, above the results.
    .filter((r) => r.ruleId !== 'frame-tested');
  send({
    is: 'begun',
    axe: axe.version,
    rules: rules.map((r) => ({
      id: r.ruleId,
      help: cut(r.help, 300),
      link: cut(r.helpUrl, 300),
      tags: r.tags.slice(0, 30),
    })),
    ...look(),
    ...around(),
  });
  sendBlocked();
  for (const group of groupsOf(rules.map((r) => r.ruleId))) {
    await breathe();
    if (stopped) break;
    send({ is: 'results', rules: await check(group) });
  }
  send({ is: 'ended', height: Math.min(TALLEST, document.documentElement.scrollHeight) });
}

function show(ref: number) {
  const box = elements[ref]?.getBoundingClientRect();
  if (!box) return;
  const { width, height } = box;
  send({ is: 'place', ref, x: box.x + window.scrollX, y: box.y + window.scrollY, width, height });
}

const isOrder = (x: unknown): x is ToFrame =>
  typeof x === 'object' && x !== null && 'is' in x && 'key' in x && typeof x.key === 'string';

const sendBlocked = () => send({ is: 'blocked', list: blocked, count: blockedKeys.size });

function start() {
  document.currentScript?.remove();
  document.addEventListener('securitypolicyviolation', (e) => {
    const what = cut(e.effectiveDirective, 60);
    const address = cut(e.blockedURI, 300);
    // Two policies are in force, the frame’s and the tool’s, and both report the same thing.
    const both = `${what} ${e.blockedURI}`;
    if (blockedKeys.has(both)) return;
    blockedKeys.add(both);
    if (blocked.length < MOST_BLOCKED) blocked.push({ what, address });
    sendBlocked();
  });
  window.addEventListener('message', (e) => {
    if (e.source !== tool || !isOrder(e.data)) return;
    const order = e.data;
    if (order.is === 'start' && key === null) {
      key = order.key;
      void audit();
    } else if (order.key !== key) return;
    else if (order.is === 'show') show(order.ref);
    else if (order.is === 'stop') stopped = true;
  });
}

// The page can ask for this same file once more, because it’s the one that is allowed. The second copy does nothing.
const MARK = 'workbenchRunner';
if (!Object.hasOwn(window, MARK)) {
  Object.defineProperty(window, MARK, { value: true });
  start();
}
