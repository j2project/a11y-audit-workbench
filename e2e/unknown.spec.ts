import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { button, count, pile, save, title, toasts } from './helpers';
import { answer, auditCode, auditSample, audited, frameOf, openQuestion } from './views';

/** “Nobody knows” must never look like “fine”. Each test here failed before it was repaired. */
test.beforeEach(({ page }) => page.goto('/').then(() => undefined));

const wrap = (inside: string) =>
  `<!doctype html><html lang="en"><head><title>Opening hours</title></head><body><main><h1>Opening hours</h1>${inside}</main></body></html>`;
const PALE = '<p id="pale" style="color:#bbb">Pale</p>';
const OVER = '<p class="over" style="color:#bbb;background:linear-gradient(#fff,#fafafa)">Over</p>';
const PICTURE = '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="200" height="100">';
const notes = (page: Page) => page.getByRole('region', { name: 'Not checked on this page' });
const ends = (page: Page) => page.evaluate(() => document.body.innerText);

test('R3 a place that a check couldn’t decide stays visible beside a problem, in both reports too', async ({
  page,
}) => {
  await auditCode(page, wrap(PALE + OVER));
  await expect(count(page, 'found')).toHaveText('1');
  await expect(button(page, /1\.4\.3: the question for a person/)).toContainText(
    'Undecided at 1 place',
  );
  await button(page, /1\.4\.3: the question for a person/).click();
  await expect(page.locator('.question')).toContainText('couldn’t decide at 1 place');
  for (const kind of ['As plain text', 'As a web page'] as const) {
    const { text } = await save(page, kind);
    expect(text).toMatch(/places where software couldn’t decide: 1/i);
    expect(text).toMatch(/Element: (<|&lt;)p class=("|&quot;)over/);
  }
});

test('R3 a place that a check couldn’t decide stays visible after an answer', async ({ page }) => {
  await auditCode(page, wrap(OVER));
  await openQuestion(page, '1.4.3');
  await answer(page, 'Yes, no problem seen', 'Measured by hand', 'Ana Example');
  await pile(page, 'checked').click();
  await expect(button(page, /^1\.4\.3/)).toContainText('Undecided at 1 place');
  await openQuestion(page, '1.4.3');
  await expect(page.locator('.question')).toContainText('couldn’t decide at 1 place');
  expect((await save(page, 'As plain text')).text).toMatch(/Element: <p class="over"/);
});

test('R3 a long list of undecided places says how many it leaves out', async ({ page }) => {
  await auditCode(page, wrap(OVER.repeat(70)));
  await openQuestion(page, '1.4.3');
  await expect(page.locator('.question')).toContainText('couldn’t decide at 70 places');
  await expect(page.locator('.question')).toContainText('20 more');
  expect((await save(page, 'As plain text')).text).toMatch(/And 20 more places/);
});

test('R15 a problem that the check can’t judge anymore isn’t called repaired', async ({ page }) => {
  await auditCode(page, wrap('<p id="a" style="color:#bbb">Pale</p>'));
  await button(page, 'Audit another page').click();
  await auditCode(
    page,
    wrap('<p id="a" style="color:#bbb;background:linear-gradient(#fff,#fafafa)">Pale</p>'),
  );
  await page.getByRole('link', { name: 'Compare' }).click();
  await expect(title(page)).toHaveText('0 repaired, 0 new, 0 still there, 1 can’t be compared');
  await expect(page.locator('.compare__item')).toContainText('couldn’t decide this time');
});

test('R23 an empty page isn’t called a page without problems', async ({ page }) => {
  await auditCode(
    page,
    '<!doctype html><html lang="en"><head><title>App</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>',
  );
  await expect(title(page)).toContainText('The page is empty without its scripts.');
  await expect(notes(page)).toContainText('empty without its scripts');
  await expect(pile(page, 'found')).toContainText('Nothing known.');
  for (const kind of ['As plain text', 'As a web page'] as const) {
    const { text } = await save(page, kind);
    expect(text.indexOf('empty without its scripts')).toBeGreaterThan(0);
    expect(text.indexOf('So nothing that people see was checked')).toBeLessThan(
      text.search(/not checked by anybody/i),
    );
  }
});

test('R23 pages in frames, closed parts and scripts are named above the results', async ({
  page,
}) => {
  await auditCode(
    page,
    wrap(
      `<iframe title="Form" src="https://a.example/"></iframe><iframe title="In" srcdoc="<img src=x>"></iframe><div><template shadowrootmode="closed">${PICTURE}<button></button></template></div><script>1</script>`,
    ),
  );
  await expect(title(page)).toContainText('Software found nothing in the part it could check.');
  const said = [
    '2 frames with other pages inside. Nobody checked what is in them.',
    '1 closed part (a shadow root). Nobody checked what is in it.',
    'scripts, and they don’t run here',
  ];
  for (const words of said) await expect(notes(page)).toContainText(words);
  const { text } = await save(page, 'As plain text');
  for (const words of said) expect(text).toContain(words);
});

test('R7 unclosed formatting tags give the same elements here as in any browser', async ({
  page,
}) => {
  const names = 'a b big code em font i nobr s small strike strong tt u'.split(' ');
  const code = wrap(
    names.map((n) => `<div>${`<p><${n}>Some old page text`.repeat(20)}</div>`).join(''),
  );
  const tree = () => [...document.body.querySelectorAll('*')].map((el) => el.localName).join(' ');
  const plain = await page.context().newPage();
  await plain.setContent(code);
  const real = await plain.evaluate(tree);
  await plain.close();
  await auditCode(page, code);
  expect(await frameOf(page).evaluate(tree)).toBe(real);
});

test('R5 a finding on a formatting tag names the element around it, and says so', async ({
  page,
}) => {
  await auditCode(page, wrap('<p class="around">Press <b role="button" tabindex="0"></b></p>'));
  await expect(page.locator('.item[data-open] .item__head')).toContainText(
    '<b> inside <p class="around">',
  );
  await expect(page.locator('.code')).toContainText('the closest tag around it');
  await expect(page.locator('.code mark')).toHaveText('<p class="around">');
  expect((await save(page, 'As plain text')).text).toContain(
    'Element: <b> inside <p class="around">',
  );
});

for (const [name, code, words] of [
  ['tags that are taken out', '<base>'.repeat(32_000), /32,000 .* limit is 1,000/],
  ['tags', '<i>x</i>'.repeat(24_000), /24,001 tags, .* limit is 20,000/],
  ['nested tags', '<div>'.repeat(19_000), /never closed/],
  [
    'formatting tags that are never closed',
    Array.from({ length: 2_000 }, (_, i) => `<p><b id=${i}>x`).join(''),
    /never closed/,
  ],
] as const)
  test(`R13 a page with too many ${name} is refused at once`, async ({ page }) => {
    await page.getByLabel('HTML code of the page').fill(`<p>${code}`);
    const start = Date.now();
    await button(page, 'Audit the pasted page').click();
    await expect(page.getByRole('alert')).toContainText(words);
    expect(Date.now() - start).toBeLessThan(5_000);
  });

test('R11 a very tall page is checked to the end, and nobody is told that it took too long', async ({
  page,
}) => {
  await auditCode(page, wrap(`<div style="height:2000000px">x</div>${PICTURE}`));
  expect(await ends(page)).not.toContain('took too long');
  await expect(page.locator('iframe')).toBeVisible();
  await expect(page.getByText('further down than this picture goes')).toBeVisible();
});

test('R24 a half-written answer stays with its audit', async ({ page }) => {
  await auditSample(page, 'flawed');
  await pile(page, 'ask').click();
  await openQuestion(page, '2.4.2');
  await page.getByLabel('What did you look at?').fill('Half a sentence');
  await auditSample(page, 'repaired');
  await expect(toasts(page)).toContainText('half-written answer stays with');
  await page.getByRole('link', { name: 'Compare' }).click();
  await button(page, 'Go back to this audit').click();
  await audited(page);
  await pile(page, 'ask').click();
  await openQuestion(page, '2.4.2');
  await expect(page.getByLabel('What did you look at?')).toHaveValue('Half a sentence');
});

test('R24 an answer that is taken back leaves its note, and Undo brings it back', async ({
  page,
}) => {
  await auditSample(page, 'flawed');
  await pile(page, 'ask').click();
  await openQuestion(page, '2.4.2');
  await answer(page, 'Yes, no problem seen', 'The title in the tab', 'Ana Example');
  await auditSample(page, 'repaired');
  await toasts(page).getByRole('button', { name: 'Undo' }).click();
  await audited(page);
  await pile(page, 'checked').click();
  await openQuestion(page, '2.4.2');
  await button(page, 'Take this answer back').click();
  // No older message may still say “1 of 55”.
  await expect(toasts(page)).toContainText('0 of 55 answered.');
  await expect(toasts(page)).not.toContainText('1 of 55');
  await pile(page, 'ask').click();
  await openQuestion(page, '2.4.2');
  await expect(page.getByLabel('What did you look at?')).toHaveValue('The title in the tab');
  await expect(page.getByRole('radio', { name: 'Yes, no problem seen' })).toBeChecked();
  await toasts(page).getByRole('button', { name: 'Undo' }).click();
  await expect(count(page, 'checked')).toHaveText('1');
});

test('R24 an audit with an answer or a draft is never removed without a question', async ({
  page,
}) => {
  test.setTimeout(60_000);
  for (let n = 1; n <= 6; n++) {
    await page.getByLabel('Name for the report').fill(`Page ${n}`);
    await auditCode(page, wrap(`<p>Page ${n}</p>`));
    await pile(page, 'ask').click();
    await openQuestion(page, '2.4.2');
    if (n === 1) await page.getByLabel('What did you look at?').fill('Half a sentence');
    else await answer(page, 'Yes, no problem seen', `Note ${n}`, 'Ana Example');
    await button(page, 'Audit another page').click();
  }
  await page.getByLabel('Name for the report').fill('Page 7');
  await button(page, 'Audit the pasted page').click();
  const ask = page.getByRole('dialog');
  await expect(ask).toContainText('“Page 1”, audit 1, has 1 half-written answer.');
  // Six audits take too long for the list of views, so this dialog is looked at here, in every size and theme.
  for (const theme of ['light', 'dark'])
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      expect((await new AxeBuilder({ page }).include('dialog').analyze()).violations).toEqual([]);
      expect(await ask.evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
    }
  await button(page, 'Keep it').click();
  await expect(title(page)).toContainText('Nothing found');
  await button(page, 'Audit the pasted page').click();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    ask.getByRole('button', { name: 'Save its report' }).click(),
  ]);
  expect(file.suggestedFilename()).toBe('audit-page-1.html');
  await ask.getByRole('button', { name: 'Remove it and audit' }).click();
  await audited(page);
  await expect(page.getByText(/^Page 7\./)).toBeVisible();
  await page.getByRole('link', { name: 'Compare' }).click();
  await expect(page.locator('select option')).toHaveCount(5);
  const names = await page.locator('select option').allInnerTexts();
  expect(names[0]).toContain('Page 2');
  // Made within the same minute, and still told apart.
  expect(new Set(names.map((n) => n.replace(/Page \d/, ''))).size).toBe(5);
});

test('R1 the row says so when a person sees no problem where software found one', async ({
  page,
}) => {
  await auditSample(page, 'flawed');
  await button(page, /1\.1\.1: the question for a person/).click();
  await answer(page, 'Yes, no problem seen', 'Looks fine to me', 'Ana Example');
  await expect(button(page, /^1\.1\.1: a person saw no problem/)).toBeVisible();
  await expect(count(page, 'found')).toHaveText('11');
});

test('R19 the end of an audit is announced with its result', async ({ page }) => {
  await auditSample(page, 'flawed');
  await expect(page.locator('p[role="status"]')).toHaveText(await title(page).innerText());
  await expect(page.locator('p[role="status"]')).toContainText('Software found');
});

test('R19 every button has a name of its own', async ({ page }) => {
  const same = async () => {
    const names = await page
      .locator('main button')
      .evaluateAll((all) => all.map((el) => el.textContent.trim()));
    return names.filter((name, i) => names.indexOf(name) !== i);
  };
  await auditSample(page, 'flawed');
  expect(await same()).toEqual([]);
  await expect(button(page, /^All touch targets.*2\.5\.8.*Place 2 of 5/s)).toBeVisible();
  await button(page, 'Audit another page').click();
  await auditSample(page, 'that looks fine');
  expect(await same()).toEqual([]);
  await button(page, 'Audit another page').click();
  await auditCode(page, wrap(OVER.repeat(3) + '<a href="#a">Read</a> '.repeat(3)));
  for (const id of ['1.4.3', '2.4.4']) {
    await openQuestion(page, id);
    expect(await same()).toEqual([]);
  }
});

test('R20 a badge keeps its words whole at 320 px with text at twice the size', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 860 });
  await auditSample(page, 'that looks fine');
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  const broken = await page.locator('main .j-badge').evaluateAll((all) =>
    all.flatMap((el) => {
      const text = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE);
      const words = [...(text?.textContent ?? '').matchAll(/\S+/g)];
      return words.flatMap((w) => {
        const range = document.createRange();
        if (!text) return [];
        range.setStart(text, w.index);
        range.setEnd(text, w.index + w[0].length);
        return range.getClientRects().length > 1 ? [w[0]] : [];
      });
    }),
  );
  expect(broken).toEqual([]);
});
