import { expect, test } from '@playwright/test';
import { button, title, pile, count, toasts, save } from './helpers';
import { SAMPLE_IDS, plantedIn } from './planted';
import { answer, auditCode, auditSample, audited, frameOf, openQuestion } from './views';

test.beforeEach(({ page }) => page.goto('/').then(() => undefined));

test('R2 the page that looks fine has 0 found, and is never called fine', async ({ page }) => {
  await auditSample(page, 'that looks fine');
  await expect(title(page)).toHaveText('Software found nothing. 55 questions are still open.');
  await expect(count(page, 'found')).toHaveText('0');
  await expect(count(page, 'ask')).toHaveText('21');
  await expect(count(page, 'notChecked')).toHaveText('34');
  await expect(count(page, 'checked')).toHaveText('0');
  await expect(pile(page, 'found')).toContainText('That isn’t the same as fine.');
});

test('R3 the three piles have the same size and stand side by side', async ({ page }) => {
  await auditSample(page, 'flawed');
  const boxes = await page
    .locator('.piles .pile')
    .evaluateAll((all) =>
      all
        .map((el) => el.getBoundingClientRect())
        .map((r) => [r.y, r.width, r.height].map(Math.round)),
    );
  expect(boxes).toHaveLength(3);
  expect(boxes[1]).toEqual(boxes[0]);
  expect(boxes[2]).toEqual(boxes[0]);
  await pile(page, 'ask').click();
  await expect(page.locator('#list-title')).toHaveText('Ask a person');
});

test('R3 a place that a check couldn’t decide can be seen on the page', async ({ page }) => {
  await auditSample(page, 'repaired');
  await openQuestion(page, '1.4.3');
  await button(page, /background gradient/)
    .first()
    .click();
  await expect(page.locator('.page__mark')).toBeVisible();
});

for (const id of SAMPLE_IDS)
  test(`R4 the ${id} sample has the mistakes that are listed for it, and no others`, async ({
    page,
  }) => {
    await auditSample(page, id === 'looks-fine' ? 'that looks fine' : id);
    const file = await save(page, 'As plain text');
    const planted = plantedIn(id);
    for (const p of planted) if (p.rule) expect(file.text).toContain(p.found);
    await expect(count(page, 'found')).toHaveText(
      String(new Set(planted.flatMap((p) => (p.rule && p.criterion ? [p.criterion] : []))).size),
    );
  });

test('R5 choosing a finding marks the element on the page and in the code', async ({ page }) => {
  await auditSample(page, 'flawed');
  const mark = page.locator('.page__mark');
  const code = page.locator('.code mark');
  // The first finding opens by itself, so the page and the finding are there at once.
  await expect(mark).toBeVisible();
  await expect(code).toContainText('<img src=');
  await button(page, /color contrast/).click();
  await expect(code).toHaveText('<p class="hint">');
  const hint = await frameOf(page)
    .locator('.hint')
    .first()
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height];
    });
  // The page is drawn smaller than it is, and the mark with it.
  const [scale, drawn] = await page.locator('.page__sheet').evaluate((sheet) => {
    const m = sheet.querySelector<HTMLElement>('.page__mark');
    return [
      sheet.clientWidth / 768,
      m ? [m.offsetLeft, m.offsetTop, m.offsetWidth, m.offsetHeight] : [],
    ];
  });
  hint.forEach((n, i) => expect(Math.abs(n * scale - (drawn[i] ?? -99))).toBeLessThan(2));
});

test('R5 says so when an element can’t be seen, and still shows its code', async ({ page }) => {
  await auditSample(page, 'flawed');
  await button(page, /The page moves on by itself/).click();
  await expect(page.getByText('This element can’t be seen on the page.')).toBeVisible();
  await expect(page.locator('.code mark')).toHaveText('<meta http-equiv="refresh" content="300">');
});

test('R1 an answer moves the criterion, carries a name, and can be taken back', async ({
  page,
}) => {
  await auditSample(page, 'that looks fine');
  await openQuestion(page, '1.1.1');
  await expect(button(page, 'Picture “Our friendly team at the front desk”')).toBeVisible();
  await button(page, 'Add this answer').click();
  await expect(page.getByText('Choose an answer first.')).toBeVisible();
  await expect(page.getByText('Add your name, so others know who looked.')).toBeVisible();
  await expect(count(page, 'ask')).toHaveText('21');
  await answer(
    page,
    'No, I found a problem',
    'The text is about people. The picture shows a ramp.',
    'Ana Example',
  );
  await expect(toasts(page)).toContainText('Answer added to 1.1.1. 1 of 55 answered.');
  await expect(count(page, 'found')).toHaveText('1');
  await expect(title(page)).toHaveText(
    'Software found nothing, and a person found 1. 54 questions are still open.',
  );
  await toasts(page).getByRole('button', { name: 'Undo' }).dblclick();
  await expect(count(page, 'found')).toHaveText('0');
  await expect(title(page)).toHaveText('Software found nothing. 55 questions are still open.');
});

test('a double-click adds one answer and opens nothing else', async ({ page }) => {
  await auditSample(page, 'repaired');
  await openQuestion(page, '1.1.1');
  await page.getByRole('radio', { name: 'Yes, no problem seen' }).check();
  await page.getByLabel('What did you look at?').fill('The picture');
  await page.getByLabel('Your name').fill('Ana Example');
  await button(page, 'Add this answer').dblclick();
  await expect(count(page, 'checked')).toHaveText('1');
  await expect(page.locator('.item[data-open]')).toHaveCount(0);
});

test('pressing Enter twice adds one answer too', async ({ page }) => {
  await auditSample(page, 'repaired');
  await openQuestion(page, '1.1.1');
  await page.getByRole('radio', { name: 'Yes, no problem seen' }).check();
  await page.getByLabel('What did you look at?').fill('The picture');
  await page.getByLabel('Your name').fill('Ana Example');
  await button(page, 'Add this answer').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(count(page, 'checked')).toHaveText('1');
  await expect(page.locator('.item[data-open]')).toHaveCount(0);
});

test('a double-click on a way to a question opens that question', async ({ page }) => {
  await auditSample(page, 'that looks fine');
  await button(page, '1.1.1 Non-text Content').first().dblclick();
  await expect(page.locator('.item[data-open]')).toContainText('Compare each picture');
  await button(page, /^2\.4\.4/).dblclick();
  await expect(page.locator('.item[data-open]')).toContainText('Read each link');
  // What is wrong stays closed until somebody asks for it.
  await expect(page.getByText(/leads to canceling/)).toBeHidden();
  await page.getByText('Tell me what is wrong here').click();
  await expect(page.getByText(/leads to canceling/)).toBeVisible();
});

test('on a phone, a question leads to its place on the page and back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await auditSample(page, 'that looks fine');
  await openQuestion(page, '1.1.1');
  await button(page, /^Picture/).click();
  await button(page, 'Show it on the page').click();
  await expect(page.locator('.page__mark')).toBeInViewport();
  await button(page, 'Back to the list').click();
  await expect(button(page, /^1\.1\.1/)).toBeFocused();
});

test('after an answer, focus goes to the title of the list', async ({ page }) => {
  await auditSample(page, 'repaired');
  await openQuestion(page, '1.1.1');
  await answer(page, 'Yes, no problem seen', 'The picture', 'Ana Example');
  await expect(page.locator('#list-title')).toBeFocused();
});

test('typed words stay when another question is opened, the screen turns, or a report is saved', async ({
  page,
}) => {
  await auditSample(page, 'repaired');
  await openQuestion(page, '1.1.1');
  await page.getByLabel('What did you look at?').fill('Half a sentence');
  await openQuestion(page, '1.2.2');
  await page.setViewportSize({ width: 390, height: 844 });
  await openQuestion(page, '1.1.1');
  await expect(page.getByLabel('What did you look at?')).toHaveValue('Half a sentence');
  await page.getByRole('link', { name: 'Compare' }).click();
  await page.getByRole('link', { name: 'Results' }).click();
  await expect(page.getByLabel('What did you look at?')).toHaveValue('Half a sentence');
});

test('R15 audits the flawed page, then the repaired one, and compares them', async ({ page }) => {
  await auditSample(page, 'flawed');
  await auditSample(page, 'repaired');
  await expect(title(page)).toHaveText('Software found nothing. 55 questions are still open.');
  await button(page, 'Compare with the audit before').click();
  await expect(title(page)).toHaveText('19 repaired, 0 new, 0 still there');
  await expect(page.locator('.compare__item').first()).toContainText('1.1.1');
  await expect(page.locator('.compare__item').last()).toContainText('Good practice');
  await expect(page.getByText('An element that moved counts as new.')).toBeVisible();
  // Going back doesn’t start the audit again.
  await page.getByRole('link', { name: 'Results' }).click();
  await expect(title(page)).toHaveText('Software found nothing. 55 questions are still open.');
  await expect(page.locator('main')).toBeFocused();
});

test('answers stay with their audit, and Undo or Compare leads back to them', async ({ page }) => {
  await auditSample(page, 'flawed');
  await pile(page, 'ask').click();
  await openQuestion(page, '2.4.2');
  await answer(page, 'Yes, no problem seen', 'The title in the tab', 'Ana Example');
  await button(page, 'Audit the repaired page').click();
  await expect(toasts(page)).toContainText('Your 1 answer stays with “Clinic page with mistakes”.');
  await audited(page);
  await expect(count(page, 'checked')).toHaveText('0');
  await toasts(page).getByRole('button', { name: 'Undo' }).click();
  await audited(page);
  await expect(page.getByText(/^Clinic page with mistakes/).first()).toBeVisible();
  await expect(count(page, 'checked')).toHaveText('1');
  await expect(count(page, 'found')).toHaveText('11');
  // The same way back later, when the message is gone.
  await page.getByRole('link', { name: 'Compare' }).click();
  await button(page, 'Go back to this audit').click();
  await audited(page);
  await expect(title(page)).toHaveText('Software found nothing. 55 questions are still open.');
});

test('the pasted code is still there for somebody who comes back to repair it', async ({
  page,
}) => {
  await auditCode(page, '<title>Hours</title><img src="data:,">');
  await button(page, 'Audit another page').click();
  await expect(page.getByLabel('HTML code of the page')).toHaveValue(
    '<title>Hours</title><img src="data:,">',
  );
});

for (const width of [1440, 390])
  test(`a double-click starts an audit and doesn’t stop it, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    for (const name of ['that looks fine', 'repaired', 'flawed']) {
      await page.goto('/');
      await button(
        page,
        name === 'that looks fine' ? 'Audit the page that looks fine' : `Audit the ${name} page`,
      ).dblclick();
      await audited(page);
      await expect(page.getByText(/^Stopped by you/)).toHaveCount(0);
    }
    await button(page, 'Audit the repaired page').dblclick();
    await expect(title(page)).toHaveText('Software found nothing. 55 questions are still open.');
    await expect(page.getByText(/^Stopped by you/)).toHaveCount(0);
    await button(page, 'Compare with the audit before').dblclick();
    await expect(title(page)).toHaveText('19 repaired, 0 new, 0 still there');
  });

test('R22 a question about links shows each link with its address', async ({ page }) => {
  await auditSample(page, 'that looks fine');
  await openQuestion(page, '2.4.4');
  const look = page.locator('.question');
  await expect(look).toContainText('“Book a visit”, goes to #cancel');
  await expect(look).not.toContainText('the list shows');
  await button(page, 'Audit another page').click();
  await auditCode(page, '<title>T</title>' + '<a href="#a">One</a> '.repeat(51));
  await pile(page, 'ask').click();
  await openQuestion(page, '2.4.4');
  await expect(look).toContainText('Link: the list shows the first 50 of 51.');
});

test('R22 the question about what belongs together shows each field with its label', async ({
  page,
}) => {
  await auditSample(page, 'that looks fine');
  await button(page, /^1\.3\.1/)
    .first()
    .click();
  const open = page.locator('.item[data-open]');
  await expect(open).toContainText('Email address');
  await button(page, /^Field.*“Phone number”/).click();
  // The label says phone number, and it’s connected to the field for the email address.
  await expect(page.locator('.code mark')).toContainText('<input id="email"');
  await page.getByText('Tell me what is wrong here').click();
  await expect(open).toContainText('connected to each other’s field');
});

test('an address that leads nowhere has a way back', async ({ page }) => {
  await page.goto('/#/constructor');
  await expect(title(page)).toHaveText('There is no such page');
  await button(page, 'Choose a page').click();
  await expect(title(page)).toContainText('Nothing found');
});
