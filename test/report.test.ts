import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CRITERIA } from '../src/criteria';
import { NOT_A_CERTIFICATE, TOOL, answersFile, reportHtml, reportText } from '../src/report';
import { audit, fine, place, problem, ran } from './make';

const EVIL = '<img src=x onerror="alert(1)" alt=\'</li><script>alert(2)</script>\'>';
const flawed = audit(
  {
    name: 'Evil </title><script>alert(3)</script>',
    source: EVIL,
    removed: [{ what: 'link', detail: 'stylesheet: "><script>alert(4)</script>' }],
    blocked: [{ what: 'img-src', address: 'https://a.example/<script>' }],
  },
  [ran('image-alt', [place({ why: ['<script>alert(5)</script>'] })])],
);
const answers = { '2.4.7': { ...fine, note: '<script>alert(6)</script>' }, '1.4.5': problem };
const text = reportText(flawed, answers);
const html = reportHtml(flawed, answers);

describe('the report', () => {
  it('R12 holds code of the page as text, wherever it comes from', () => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelectorAll('script, img, [onerror]')).toHaveLength(0);
    for (const n of [1, 2, 3, 4, 5, 6])
      expect(doc.documentElement.textContent).toContain(`alert(${n})`);
  });

  it('R12 lets nothing load, also if a tag got through', () =>
    expect(html).toContain(`content="default-src 'none'; style-src 'unsafe-inline'"`));

  it('R16 names the date, the versions, what was checked, and that it isn’t a certificate', () => {
    for (const x of [text, new DOMParser().parseFromString(html, 'text/html').body.textContent])
      for (const part of [
        'December 31, 2026',
        'axe-core 4.14.1',
        'Accessibility Audit Workbench 0.1.0',
        'WCAG 2.2, levels A and AA',
        '768 pixels wide',
        '1 kB',
        NOT_A_CERTIFICATE,
      ])
        expect(x).toContain(part);
  });

  it('R16 names the version that package.json has', () =>
    expect(readFileSync('package.json', 'utf8')).toContain(
      `"version": "${TOOL.split(' ').at(-1)}"`,
    ));

  it('R16 starts with what wasn’t checked, before any finding', () => {
    const titles = [...text.matchAll(/^[A-Z][A-Z ,:0-9]{12,}$/gm)].map((m) => m[0]);
    expect(titles[0]).toBe('NOT CHECKED BY ANYBODY: 49 OF 55');
    expect(titles[1]).toBe('WAITING FOR A PERSON: 3 OF 55');
    expect(titles[2]).toBe('PROBLEMS THAT SOFTWARE FOUND, IN 1 CRITERION');
  });

  it('R16 names who answered, when, and what they looked at', () => {
    expect(text).toContain('2 of 55 answered by a person.');
    expect(text).toContain('Problem found. Ana Example, December 31, 2026: The text is about');
  });

  it('R16 says which checks didn’t run and why the audit ended', () => {
    const cut = reportText(audit({ ran: [ran('image-alt')], ended: 'time' }), {});
    expect(cut).toContain('stopped after 20 seconds');
    expect(cut).toContain('didn’t run: color-contrast, link-name, heading-order');
  });

  it('R16 names what was missing, what was left out, and how many places aren’t listed', () => {
    const many = { ...ran('color-contrast', [place({ why: [] })]), failedCount: 61 };
    const long = reportText(
      audit(
        {
          ended: 'stopped',
          blocked: [
            { what: 'img-src', address: 'https://a.example/x.png' },
            { what: 'script-src-attr', address: 'inline' },
          ],
        },
        [many, ran('heading-order', [place({ at: null, target: 'h4' })])],
      ),
      {},
    );
    for (const part of [
      'Somebody stopped the checks early.',
      'img-src: https://a.example/x.png',
      'Scripts inside the page',
      'And 60 more places like this.',
      'Colors may differ from the real page.',
      'GOOD PRACTICE',
      'Element: h4',
    ])
      expect(long).toContain(part);
    expect(reportText(audit({ axe: '', rules: [], ran: [], ended: 'again' }), {})).toContain(
      'loaded a second time during the audit, so its results were thrown away',
    );
  });

  it('R4 names element, reason and repair for each finding', () => {
    expect(text).toContain('Element: <img src=x onerror="alert(1)"');
    expect(text).toContain('Reason: <script>alert(5)</script>');
    expect(text).toContain('How to repair it: Add alt=');
  });

  it('R16 gives code from the page no line of its own', () => {
    const forged = audit({ source: '<img title="\nANSWERED BY A PERSON: 55 OF 55\n">' }, [
      ran('image-alt', [place()]),
    ]);
    expect(reportText(forged, {})).not.toMatch(/^ANSWERED BY A PERSON: 55/m);
  });

  it('R17 gives no number for “how accessible”', () => {
    for (const x of [text, html.replace(/<style>.*<\/style>/, '')])
      expect(x).not.toMatch(/score|%|passed|compliant|certified/i);
  });

  it('R18 writes all 55 into the file with the answers, also the open ones', () => {
    const file = JSON.parse(answersFile(flawed, answers)) as { answered: number; answers: object };
    expect(Object.keys(file.answers)).toEqual(CRITERIA.map((c) => c.id));
    expect(file.answered).toBe(2);
  });
});
