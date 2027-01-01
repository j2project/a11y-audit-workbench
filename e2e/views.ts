import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/** Every screen and state a person can meet. The accessibility, layout and picture scripts all use this list. */
export interface View {
  name: string;
  path: string;
  go?: (page: Page) => Promise<void>;
}

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });

/** Waits until the three piles are there, because an audit takes a moment. */
export async function audited(page: Page) {
  await expect(page.locator('.piles')).toBeVisible({ timeout: 25_000 });
}

export async function auditSample(page: Page, name: 'that looks fine' | 'flawed' | 'repaired') {
  await button(
    page,
    name === 'that looks fine' ? 'Audit the page that looks fine' : `Audit the ${name} page`,
  ).click();
  await audited(page);
}

export async function auditCode(page: Page, code: string) {
  await page.getByLabel('HTML code of the page').fill(code);
  await button(page, 'Audit the pasted page').click();
  await audited(page);
}

/** The closed frame, reached from outside. A page inside it can’t do this. */
export function frameOf(page: Page) {
  const frame = page.frames().find((f) => f.parentFrame() === page.mainFrame());
  if (!frame) throw new Error('There is no frame');
  return frame;
}

export async function openQuestion(page: Page, id: string) {
  await button(page, new RegExp(`^${id.replaceAll('.', '\\.')} `))
    .first()
    .click();
}

export async function answer(page: Page, choice: string, note: string, name?: string) {
  await page.getByRole('radio', { name: choice }).check();
  await page.getByLabel('What did you look at?').fill(note);
  if (name) await page.getByLabel('Your name').fill(name);
  await button(page, 'Add this answer').click();
}

async function pictureQuestion(page: Page) {
  await auditSample(page, 'that looks fine');
  await openQuestion(page, '1.1.1');
  await button(page, /^Picture/).click();
  await expect(page.locator('.page__mark')).toBeVisible();
}

const WITHOUT_STYLES =
  '<!doctype html><html lang="en"><head><title>Opening hours</title><link rel="stylesheet" href="https://styles.example/site.css"></head><body><main><h1>Opening hours</h1><p style="color:#999">Monday to Friday</p></main></body></html>';

const EMPTY =
  '<!doctype html><html lang="en"><head><title>Opening hours</title></head><body><div id="root"></div><script src="app.js"></script></body></html>';

const IN_PARTS =
  '<!doctype html><html lang="en"><head><title>Opening hours</title></head><body><main><h1>Opening hours</h1><p style="color:#999">Monday to Friday</p><p style="color:#999;background:linear-gradient(#fff,#eee)">Closed on <strong>January 1</strong></p><iframe title="Map" src="https://map.example/"></iframe><div><template shadowrootmode="closed"><p>Call us</p></template></div></main><script>1</script></body></html>';

/**
 * The shared test writes the theme into the storage of every frame that opens, also of the closed one and of a blocked
 * page inside it. There the browser refuses, and it has to: that is R7. So this one message isn’t an error of the view. Every other one is handed on through
 * the console, where the shared test hears it.
 */
const REFUSED = [
  "Failed to read the 'localStorage' property from 'Window': The document is sandboxed",
  "Failed to read the 'localStorage' property from 'Window': Access is denied for this document",
];
function expectRefusal(page: Page) {
  page.removeAllListeners('pageerror');
  page.on('pageerror', (e) => {
    if (!REFUSED.some((r) => e.message.startsWith(r)))
      void page.evaluate((m) => console.error(m), e.message);
  });
}

/**
 * A pasted page with scripts or frames of its own. The browser writes into its console what it blocked there, and that is
 * what should happen: R8 and R9. Every other error still ends the test.
 */
function expectBlocked(page: Page) {
  page.removeAllListeners('console');
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('Content Security Policy'))
      throw new Error(`An error in the console: ${m.text()}`);
  });
}

/**
 * The accessibility test also looks into frames, and the flawed page has mistakes on purpose. It leaves the closed frame
 * out for the same reason a screen reader does: the frame is “inert”, so nobody can get into it. Nothing is switched off
 * for the test. The test “R18 the frame is left out because nobody can reach it” in promises.spec.ts proves that this is the
 * reason, and that the same page is reported when it can be reached.
 */
const LIST: readonly View[] = [
  { name: 'Choose a page', path: '/' },
  {
    name: 'Nothing pasted',
    path: '/',
    go: (p) => button(p, 'Audit the pasted page').click(),
  },
  { name: 'Audit of the flawed page', path: '/', go: (p) => auditSample(p, 'flawed') },
  {
    name: 'Audit of the page that looks fine',
    path: '/',
    go: (p) => auditSample(p, 'that looks fine'),
  },
  { name: 'A question for a person', path: '/', go: pictureQuestion },
  {
    name: 'An answer without a name',
    path: '/',
    go: async (p) => {
      await pictureQuestion(p);
      await button(p, 'Add this answer').click();
    },
  },
  {
    name: 'Checked by a person',
    path: '/',
    go: async (p) => {
      await auditSample(p, 'repaired');
      await openQuestion(p, '1.1.1');
      await answer(p, 'Yes, no problem seen', 'The only picture and its text.', 'Ana Example');
      await button(p, /Checked by a person/).click();
      await openQuestion(p, '1.1.1');
    },
  },
  {
    name: 'Not checked',
    path: '/',
    go: async (p) => {
      await auditSample(p, 'repaired');
      await button(p, /Not checked/).click();
      await openQuestion(p, '2.4.7');
    },
  },
  { name: 'A page without its styles', path: '/', go: (p) => auditCode(p, WITHOUT_STYLES) },
  {
    name: 'A page that is empty without its scripts',
    path: '/',
    go: (p) => {
      expectBlocked(p);
      return auditCode(p, EMPTY);
    },
  },
  {
    name: 'Parts that nobody checked, and an undecided place beside a problem',
    path: '/',
    go: async (p) => {
      expectBlocked(p);
      await auditCode(p, IN_PARTS);
      await button(p, /^1\.4\.3: the question/).click();
      await button(p, /^Place 1 of 2/).click();
      await expect(p.locator('.page__mark')).toBeVisible();
    },
  },
  {
    name: 'A page that loaded twice',
    path: '/',
    go: async (p) => {
      await auditSample(p, 'repaired');
      await frameOf(p).evaluate(() => window.location.reload());
      await expect(p.getByRole('heading', { level: 1 })).toHaveText('This audit can’t be used');
    },
  },
  {
    name: 'Save the report',
    path: '/',
    go: async (p) => {
      await auditSample(p, 'repaired');
      await button(p, 'Save the report').click();
    },
  },
  {
    name: 'Compare',
    path: '/',
    go: async (p) => {
      await auditSample(p, 'flawed');
      await auditSample(p, 'repaired');
      await button(p, 'Compare with the audit before').click();
      await expect(p.getByRole('heading', { level: 1 })).toContainText('repaired');
    },
  },
  {
    name: 'Compare with a page that says less',
    path: '/',
    go: async (p) => {
      await auditSample(p, 'flawed');
      await button(p, 'Audit another page').click();
      expectBlocked(p);
      await auditCode(p, EMPTY);
      await p.getByRole('link', { name: 'Compare' }).click();
      await expect(p.getByRole('heading', { level: 1 })).toContainText('can’t be compared');
    },
  },
  { name: 'No results yet', path: '/#/results' },
  { name: 'Nothing to compare yet', path: '/#/compare' },
];

export const VIEWS: readonly View[] = LIST.map(({ go, ...view }) => ({
  ...view,
  go: async (page) => {
    expectRefusal(page);
    await go?.(page);
    // Each view starts at its top. On a phone, the bar at the bottom covers part of a list, wherever one stops in it.
    await page.evaluate(() => window.scrollTo(0, 0));
  },
}));
