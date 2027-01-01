import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { button, title, pile, count, save } from './helpers';
import { VIEWS, answer, auditCode, auditSample, audited, openQuestion } from './views';

/** What the specification promises about every audit, apart from the single tasks in flow.spec.ts. */
test.beforeEach(({ page }) => page.goto('/').then(() => undefined));

test('R12 R16 the saved web page says what is open, holds no script, and has no problems itself', async ({
  page,
  context,
}) => {
  await auditCode(
    page,
    '<title>x</title><img src=x alt="</li><script>window.bad=1</script>"><img src=y>',
  );
  const file = await save(page, 'As a web page');
  expect(file.name).toBe('audit-pasted-page.html');
  const report = await context.newPage();
  await report.setContent(file.text);
  await expect(report.getByText('0 of 55 answered by a person.')).toBeVisible();
  await expect(report.getByRole('heading', { level: 2 }).first()).toContainText(
    'Not checked by anybody',
  );
  expect(await report.evaluate(() => Object.hasOwn(window, 'bad'))).toBe(false);
  expect((await new AxeBuilder({ page: report }).analyze()).violations).toEqual([]);
});

test('R13 a page that is too large is refused with its size', async ({ page }) => {
  await page.getByLabel('HTML code of the page').fill(`<p>${'x'.repeat(230_000)}`);
  await button(page, 'Audit the pasted page').click();
  await expect(page.getByRole('alert')).toContainText('This is 231 kB, and the limit is 200 kB.');
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('R14 nothing is sent, and only the theme is stored', async ({ page, baseURL }) => {
  const elsewhere: string[] = [];
  const sent: string[] = [];
  page.on('request', (r) => {
    if (baseURL && !r.url().startsWith(baseURL) && !r.url().startsWith('blob:'))
      elsewhere.push(r.url());
    if (r.method() !== 'GET') sent.push(r.url());
  });
  await auditSample(page, 'flawed');
  await pile(page, 'ask').click();
  await openQuestion(page, '2.4.2');
  await answer(page, 'Yes, no problem seen', 'The title in the tab', 'Ana Example');
  await save(page, 'Only the answers');
  expect([elsewhere, sent]).toEqual([[], []]);
  const kept = await page.evaluate(async () => ({
    local: Object.keys(localStorage),
    session: sessionStorage.length,
    cookies: document.cookie,
    databases: (await indexedDB.databases()).length,
  }));
  expect(kept).toEqual({ local: ['j2pro-theme'], session: 0, cookies: '', databases: 0 });
  await page.reload();
  await expect(title(page)).toHaveText('No results yet');
  await expect(page.getByText(/^Only the light or dark theme is kept\./)).toBeVisible();
  await page.goto('/#/compare');
  await expect(page.getByText('There is no audit yet')).toBeVisible();
});

test('R17 no screen has a number for “how accessible”, or a word that sounds like one', async ({
  page,
}) => {
  // Every screen, one after the other, each with an audit of its own.
  test.setTimeout(120_000);
  // The only sentences that may use these words say that there is no such thing.
  const allowed = ['There is no score, and a result isn’t a certificate or a legal opinion.'];
  for (const view of VIEWS) {
    await page.goto('about:blank');
    await page.goto(view.path);
    await title(page).waitFor();
    await view.go?.(page);
    const open = page.getByRole('dialog');
    if (await open.count()) await open.getByRole('button', { name: 'Close' }).click();
    await button(page, 'About this prototype').click();
    // The words in somebody’s code aren’t the tool’s words.
    await page.addStyleTag({ content: 'code, .code { display: none !important }' });
    const words = allowed.reduce(
      (t, a) => t.replaceAll(a, ''),
      await page.locator('body').innerText(),
    );
    expect(words, view.name).not.toMatch(/\bscore|%|\bpassed\b|\bcompliant|\bcertified/i);
  }
});

test('R18 the tool audits its own screen and finds nothing', async ({ page }) => {
  await auditSample(page, 'repaired');
  await button(page, 'Audit this screen itself').click();
  await expect(page.getByText('This tool’s own screen.')).toBeVisible();
  await audited(page);
  // The picture of the page is a frame, and its own audit came before. So the tool says that it isn’t in this one.
  await expect(title(page)).toHaveText(
    'Software found nothing in the part it could check. 55 questions are still open.',
  );
  const file = await save(page, 'As plain text');
  expect(file.text).toContain('1 frame with another page inside. Nobody checked what is in it.');
  expect(file.text).toContain('0 of 55 answered by a person.');
  expect(file.text).not.toContain('These checks didn’t run');
});

test('R18 the frame is left out because nobody can reach it', async ({ page }) => {
  await auditSample(page, 'flawed');
  const rules = async () =>
    (
      await new AxeBuilder({ page })
        .include('iframe')
        .analyze()
        .catch(() => ({ violations: [] }))
    ).violations;
  expect(await rules()).toEqual([]);
  await page.locator('iframe').evaluate((el) => el.removeAttribute('inert'));
  expect((await rules()).map((v) => v.id)).toContain('image-alt');
});

test('R19 a whole audit works from the keyboard, and Tab never lands in the frame', async ({
  page,
}) => {
  const tabTo = async (name: RegExp) => {
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press('Tab');
      const [label, tag] = await page.evaluate(() => [
        document.activeElement?.textContent ?? '',
        document.activeElement?.tagName,
      ]);
      expect(tag).not.toBe('IFRAME');
      if (name.test(label)) return;
    }
    throw new Error(`Tab never reached ${name}`);
  };
  await tabTo(/^Audit the flawed page/);
  await page.keyboard.press('Enter');
  await audited(page);
  await tabTo(/Not checked/);
  await page.keyboard.press('Enter');
  await tabTo(/^2\.4\.7/);
  await page.keyboard.press('Enter');
  await tabTo(/^Add this answer/);
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.type('Ana Example');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.type('Every stop with Tab');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Space');
  await tabTo(/^Add this answer/);
  await page.keyboard.press('Enter');
  await expect(count(page, 'checked')).toHaveText('1');
  // Past the list and the page, down to the foot, with the frame in between.
  await tabTo(/^Code on GitHub/);
});

for (const width of [320, 390])
  test(`R20 text at twice the size still fits at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await auditSample(page, 'flawed');
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
    // The name in the header belongs to the shared page frame, so this looks at the page below it.
    const wide = () =>
      page
        .locator('main')
        .evaluate((main) => main.getBoundingClientRect().left + main.scrollWidth - innerWidth);
    expect(await wide()).toBeLessThanOrEqual(0);
    await pile(page, 'ask').click();
    await openQuestion(page, '2.4.2');
    expect(await wide()).toBeLessThanOrEqual(0);
    await expect(button(page, 'Add this answer')).toBeVisible();
  });

test('R19 what has the focus is never hidden behind the bar at the bottom of a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await auditSample(page, 'repaired');
  await pile(page, 'notChecked').click();
  await page.locator('#list-title').focus();
  // A phone has no mouse that rests over a neighbor and shows its tip.
  await page.mouse.move(0, 0);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const hidden = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return 'nothing has the focus';
      const r = el.getBoundingClientRect();
      const on = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return el.contains(on) ? '' : `${el.textContent} is behind ${on?.textContent}`;
    });
    expect(hidden).toBe('');
  }
});
