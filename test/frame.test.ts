import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LIMIT,
  MOST_DEPTH,
  MOST_TAGS,
  MOST_UNWANTED,
  policy,
  prepare,
  refusal,
} from '../src/audit/frame';

const RUNNER = 'https://example.test/app/runner.js?0.1.0';
const page = (inside: string, head = '') =>
  `<!doctype html><html lang="en"><head><title>T</title>${head}</head><body>${inside}</body></html>`;
const read = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const taken = (html: string) => prepare(html, RUNNER).removed.map((r) => r.what);

describe('what is refused', () => {
  it('R13 refuses more than 200 kB and says how large it is', () => {
    expect(refusal(`<p>${'x'.repeat(LIMIT)}`)).toEqual({ why: 'tooLarge', size: LIMIT + 3 });
    // Two bytes for each letter, so half as many letters fit.
    expect(refusal(`<p>${'é'.repeat(LIMIT / 2)}`)?.why).toBe('tooLarge');
    expect(refusal(`<p>${'x'.repeat(LIMIT - 3)}`)).toBeNull();
  });

  it('R13 refuses nothing at all, and text without a tag', () => {
    expect(refusal(' \n ')).toEqual({ why: 'empty' });
    expect(refusal('5 < 6, says the page')).toEqual({ why: 'noCode' });
  });
});

describe('what would make the tab stand still', () => {
  afterEach(() => vi.restoreAllMocks());

  it('R13 refuses too many tags, and too many of those that are taken out, with their number', () => {
    expect(refusal('<i>x</i>'.repeat(MOST_TAGS + 1))).toEqual({
      why: 'tooManyTags',
      tags: MOST_TAGS + 1,
    });
    expect(refusal('<base>'.repeat(MOST_UNWANTED + 1))).toEqual({
      why: 'tooManyUnwanted',
      tags: MOST_UNWANTED + 1,
    });
  });

  it('R13 refuses a small page that would grow into far too many elements', () =>
    expect(refusal(Array.from({ length: 300 }, (_, i) => `<p><b id=${i}>x`).join(''))).toEqual({
      why: 'tangled',
    }));

  it('R13 takes an old page with a formatting tag around everything', () => {
    // The clock stands still. Here the page is read much slower than in a browser, and this is about its elements.
    vi.spyOn(performance, 'now').mockReturnValue(0);
    expect(refusal(`<font face=Arial>${'<p>One <b>two</b></p>'.repeat(4_000)}</font>`)).toBeNull();
  });

  it('R13 refuses tags too deep inside each other, however fast the computer is', () => {
    vi.spyOn(performance, 'now').mockReturnValue(0);
    // The page and its body are the first two.
    const deep = (n: number) =>
      page('<p>x</p>' + '<div>'.repeat(n) + '</div>'.repeat(n) + '<p>x</p>');
    expect(refusal(deep(MOST_DEPTH - 2))).toBeNull();
    expect(refusal(deep(MOST_DEPTH - 1))).toEqual({ why: 'tangled' });
  });

  it('R13 refuses a page whose first reading takes longer than a second', () => {
    let time = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (time += 600));
    expect(refusal(page('x'.repeat(1_000)))).toBeNull();
    expect(refusal(page('x'.repeat(5_000)))).toEqual({ why: 'tangled' });
  });
});

describe('the content policy', () => {
  it('R8 R9 turns everything off and names one script by its address', () =>
    expect(policy(RUNNER)).toBe(
      "default-src 'none'; script-src https://example.test/app/runner.js; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'",
    ));

  it('R8 can’t be cut short by the address of the tool', () =>
    expect(policy('https://example.test/a;b,c/runner.js')).toContain('/a%3Bb%2Cc/runner.js;'));

  it('R8 stands first in the page, and the checks right after it', () => {
    const first = [...read(prepare(page('<p>Hi</p>'), RUNNER).html).head.children].slice(0, 2);
    expect(first.map((e) => e.outerHTML)).toEqual([
      `<meta http-equiv="Content-Security-Policy" content="${policy(RUNNER)}">`,
      `<script src="${RUNNER}"></script>`,
    ]);
  });
});

describe('cleaning', () => {
  it.each([
    [
      'link',
      '<link rel="stylesheet" href="https://a.example/s.css">',
      'stylesheet: https://a.example/s.css',
    ],
    ['base', '<base href="https://a.example/">', 'https://a.example/'],
    ['http-equiv', '<meta http-equiv="Refresh" content="0;url=/x">', 'refresh: 0;url=/x'],
    ['noscript', '<noscript><p>No scripts</p></noscript>', 'text for browsers without scripts'],
    ['inner page', '<iframe title="Map" srcdoc="<p>x</p>"></iframe>', 'Map'],
    ['name', '<img alt="" name="querySelectorAll">', 'name="querySelectorAll"'],
  ])('R21 takes out and lists: %s', (what, code, detail) => {
    const { html, removed } = prepare(page(code), RUNNER);
    expect(removed).toEqual([{ what, detail }]);
    // The title of a frame stays. What was inside doesn’t.
    expect(html).not.toContain(what === 'inner page' ? 'srcdoc' : detail);
  });

  it('R21 keeps the rest of the page as it was', () => {
    const { html, removed } = prepare(
      page('<main><h1>Hi</h1><img alt="A cat" name="cat"></main>'),
      RUNNER,
    );
    expect(removed).toEqual([]);
    expect(html).toMatch(/^<!doctype html><html/);
    expect(read(html).querySelector('img')?.getAttribute('name')).toBe('cat');
  });

  it('keeps a page without a doctype in the old layout rules', () =>
    expect(prepare('<p>old</p>', RUNNER).html).toMatch(/^<html/));

  it.each([
    ['5; url=/next', 5],
    ['300', 300],
    ['0; url=/next', null],
    ['72001', null],
    ['soon', null],
  ])('R21 reads the time in “%s”', (content, seconds) => {
    const { movesOn } = prepare(
      page('', `<meta http-equiv="refresh" content="${content}">`),
      RUNNER,
    );
    expect(movesOn?.seconds ?? null).toBe(seconds);
  });

  it('R21 reports no moving on for a tag that waits in a template, because there it does nothing', () => {
    const { movesOn, removed } = prepare(
      page('<template><meta http-equiv="refresh" content="9"></template>'),
      RUNNER,
    );
    expect(movesOn).toBeNull();
    expect(removed.map((r) => r.what)).toEqual(['http-equiv']);
  });

  it('R23 counts the closed parts that are really on the page', () => {
    const closed = (code: string) => prepare(page(code), RUNNER).closed;
    expect(closed('<div><template shadowrootmode="CLOSED"><p>x</template></div>')).toBe(1);
    expect(
      closed(
        '<div><template shadowrootmode="open"><div><template shadowrootmode="closed"></template></div></template></div>',
      ),
    ).toBe(1);
    expect(
      closed(
        '<template><div><template shadowrootmode="closed"></template></div></template><p><template></template>',
      ),
    ).toBe(0);
  });

  it('R7 takes away names that hide a form from outside of it', () => {
    const { html, removed } = prepare(
      page('<form id="f"></form><input form="f" name="attributes"><input name="attributes">'),
      RUNNER,
    );
    expect(removed).toEqual([{ what: 'name', detail: 'name="attributes"' }]);
    // The second one belongs to no form, so it hides nothing.
    expect(html.match(/name="attributes"/g)).toHaveLength(1);
  });

  it('R7 keeps the elements of a page whose formatting tags are never closed', () => {
    for (const name of ['a', 'b', 'font', 'nobr', 'u']) {
      const code = page(`<p><${name}>Some old page text`.repeat(20));
      const names = (html: string) =>
        [...read(html).body.querySelectorAll('*')].map((el) => el.localName);
      expect(names(prepare(code, RUNNER).html), name).toEqual(names(code));
    }
  });

  it('R21 finds what hides in a template', () =>
    expect(
      taken(
        page(
          '<template><template><base href="/x"></template></template><template><link></template>',
        ),
      ),
    ).toEqual(['base', 'link']));

  it('R21 finds a tag that hides in the text of a noscript', () => {
    const trick =
      '<noscript><p title="</noscript><meta http-equiv=refresh content=1>"></p></noscript>';
    expect(prepare(page(trick), RUNNER).html).not.toMatch(/refresh/);
  });

  it('R21 keeps what stands after a noscript, also when a paragraph in it was never closed', () => {
    const { html, removed } = prepare(
      page('<noscript><p>Please turn on scripts.</noscript><img src="data:,"><h1>Hours</h1>'),
      RUNNER,
    );
    expect(read(html).querySelectorAll('img, h1')).toHaveLength(2);
    expect(html).not.toContain('Please');
    expect(removed).toEqual([{ what: 'noscript', detail: 'text for browsers without scripts' }]);
  });

  it('R21 finds a tag that is only text at the first reading', () => {
    // The second reading drops the inner form. That puts the style into a formula, and its text turns into tags.
    const trick =
      '<form><math><mtext></form><form><mglyph><style></math><base href="https://a.example/">';
    const { html, removed } = prepare(page(trick), RUNNER);
    expect(removed.map((r) => r.what)).toContain('base');
    expect(read(html).querySelector('base')).toBeNull();
  });

  it('R21 finds a noscript in the title of a drawing, where the text isn’t skipped', () => {
    const { html, removed } = prepare(
      page('<svg><title><noscript>x</noscript></title></svg><p>y</p>'),
      RUNNER,
    );
    expect(removed.map((r) => r.what)).toEqual(['noscript']);
    expect(read(html).querySelector('p')?.textContent).toBe('y');
  });

  it('R9 lists long addresses only in part', () =>
    expect(prepare(page(`<base href="${'a'.repeat(5000)}">`), RUNNER).removed[0]?.detail).toMatch(
      /^a{199}…$/,
    ));

  it('R7 isn’t confused by elements that are named like functions of the browser', () => {
    const names = [
      'createElement',
      'documentElement',
      'head',
      'compatMode',
      'childNodes',
      'getElementsByTagName',
    ];
    const inside = names.map((n) => `<img alt="" name="${n}">`).join('');
    const { html, removed } = prepare(
      page(
        `${inside}<form><input name="removeAttribute"><input id="parentNode"></form><base href="/x">`,
      ),
      RUNNER,
    );
    expect(removed.map((r) => r.what)).toEqual(['base', ...Array<string>(8).fill('name')]);
    expect(html).toContain(policy(RUNNER));
    // An element named “compatMode” would hide which layout rules the page asks for.
    expect(html).toMatch(/^<!doctype html>/);
  });
});
