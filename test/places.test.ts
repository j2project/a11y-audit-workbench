import { describe, expect, it } from 'vitest';
import { PLACE, excerpt, markPlaces, tagAt, visible } from '../src/audit/places';

const placesIn = (source: string) =>
  [
    ...new DOMParser()
      .parseFromString(markPlaces(source).html, 'text/html')
      .querySelectorAll(`[${PLACE}]`),
  ].map((el) => [el.localName, source.slice(Number(el.getAttribute(PLACE))).slice(0, 4)]);

describe('from an element to its place in the code', () => {
  it('R5 gives each tag the place where it starts', () =>
    expect(placesIn('<p>One<br/><q class=x>two</q>\n<img alt="a > b">')).toEqual([
      ['p', '<p>O'],
      ['br', '<br/'],
      ['q', '<q c'],
      ['img', '<img'],
    ]));

  it('R5 doesn’t take text for a tag', () => {
    const source =
      '<!-- <p> --><title><b></title><script>"<i>"</script><textarea><u></textarea><a title="<s>">x</a> 3 < 4';
    expect(placesIn(source).map(([name]) => name)).toEqual(['title', 'script', 'textarea', 'a']);
  });

  it('R5 lets no attribute of the page pretend to be a place', () => {
    const doc = new DOMParser().parseFromString(markPlaces(`<p ${PLACE}=999>x`).html, 'text/html');
    expect(doc.querySelector('p')?.getAttribute(PLACE)).toBe('0');
  });

  it('R5 leaves out the formatting tags that the browser opens again, and keeps links', () =>
    expect(placesIn('<p><B>x<em>y<a href=#>z<span>').map(([name]) => name)).toEqual([
      'p',
      'a',
      'span',
    ]));

  it('R13 counts the tags that open something, and those that are taken out', () => {
    const { tags, unwanted } = markPlaces('<!-- <base> --><base><LINK><p>x</p><b>y</b><meta>');
    expect([tags, unwanted]).toEqual([5, 3]);
  });

  it.each([
    '<a title="never closed',
    '<!-- never closed',
    '<script>never closed',
    '<',
    '<a b=',
    '',
  ])('comes to an end with broken code: %s', (source) =>
    expect(markPlaces(source).html.replace(/ data-workbench-at=\d+ /g, '')).toBe(source),
  );

  it('R5 isn’t confused by letters that get longer in small print', () => {
    // The Turkish İ turns into two characters. Counting in the small text would miss the tag behind the title.
    const source = `<title>${'İ'.repeat(30)}</TITLE><p>x</p>`;
    expect(markPlaces(source).html).toContain(`<p ${PLACE}=${source.indexOf('<p')} >`);
  });

  it('R5 shows the tag with its line and what stands around it', () =>
    expect(excerpt('<ul>\n  <li>One</li>\n  <li class="b">Two</li>\n</ul>', 22)).toEqual({
      line: 3,
      before: '<ul>\n  <li>One</li>\n  ',
      tag: '<li class="b">',
      after: 'Two</li>\n</ul>',
    }));

  it('R12 shows hidden characters by their number, and cuts long tags', () => {
    expect(visible('a\u202Eb')).toBe('a[U+202E]b');
    expect(tagAt(`<p title="${'x'.repeat(100_000)}">`, 0)).toHaveLength(300);
  });
});
