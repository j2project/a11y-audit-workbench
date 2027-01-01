import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';
import { button, count } from './helpers';
import { auditSample, audited } from './views';

const KINDS = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
};

test.beforeEach(({ page }) => page.goto('/').then(() => undefined));

test('Q3 the time for a page of almost 200 kB is written down, and it never takes much longer than the limit', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const block = (n: number) =>
    `<section><h2>Part ${n}</h2><p>Some words about part ${n}, with <a href="#p${n}">a link to part ${n}</a>.</p><ul><li>One</li><li>Two</li></ul><table><tr><th>Day</th><th>Hours</th></tr><tr><td>Monday</td><td>8 to 5</td></tr></table><label>Name ${n} <input></label></section>`;
  let body = '';
  for (let n = 0; body.length < 198_000; n++) body += block(n);
  await page
    .getByLabel('HTML code of the page')
    .fill(`<!doctype html><html lang="en"><title>Long</title><main><h1>Long</h1>${body}</main>`);
  const start = Date.now();
  await button(page, 'Audit the pasted page').click();
  await audited(page);
  const seconds = (Date.now() - start) / 1000;
  // How fast it is depends on the computer. That it ends doesn’t. The rest is room for a busy one.
  expect(seconds).toBeLessThan(35);
  console.log(`An audit of a page of 198 kB took ${seconds.toFixed(1)} seconds`);
  const missing = await page.getByText(/didn’t run, and what they would/).count();
  console.log(missing ? 'It was stopped at the limit' : 'It was checked to the end');
});

test('the checks carry the license notice of axe-core, and no source map is served', async ({
  request,
}) => {
  const file = await (await request.get('/runner.js')).text();
  expect(file.slice(0, 700)).toContain('Mozilla Public');
  expect(file).not.toContain('sourceMappingURL');
});

test('the checks start in any folder, as on GitHub Pages', async ({ page }) => {
  const server = createServer((request, response) => {
    const path = (request.url ?? '').split('?')[0] ?? '';
    const name = path.replace('/a11y-audit-workbench/', '') || 'index.html';
    const kind = Object.entries(KINDS).find(([end]) => name.endsWith(end))?.[1];
    if (!path.startsWith('/a11y-audit-workbench/') || !kind) {
      response.writeHead(404).end();
      return;
    }
    void readFile(`dist/${name}`).then(
      (file) => response.setHeader('content-type', kind).end(file),
      () => response.writeHead(404).end(),
    );
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  const where = server.address();
  if (where === null || typeof where === 'string') throw new Error('The server has no port');
  await page.goto(`http://127.0.0.1:${where.port}/a11y-audit-workbench/`);
  await auditSample(page, 'flawed');
  await expect(count(page, 'found')).toHaveText('11');
  server.close();
});
