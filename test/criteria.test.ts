import { describe, expect, it } from 'vitest';
import { CRITERIA, READ_ON, criteriaOf, criterion } from '../src/criteria';
import { fixFor } from '../src/fixes';
import { QUESTIONS } from '../src/questions';

describe('the 55 criteria', () => {
  it('R1 has 55 of them, 31 of level A and 24 of level AA, once each', () => {
    expect(new Set(CRITERIA.map((c) => c.id)).size).toBe(55);
    expect(CRITERIA.filter((c) => c.level === 'A')).toHaveLength(31);
    expect(CRITERIA.filter((c) => c.level === 'AA')).toHaveLength(24);
    expect(READ_ON).toMatch(/^\d{4}-\d\d-\d\d$/);
  });

  it('R1 leaves out 4.1.1, which WCAG 2.2 removed', () => {
    expect(criterion('4.1.1')).toBeUndefined();
    expect(criteriaOf(['wcag2a', 'wcag411'])).toEqual([]);
  });

  it('links each one to its own place in the recommendation', () => {
    expect(new Set(CRITERIA.map((c) => c.link)).size).toBe(55);
    expect(criterion('2.4.11')?.link).toBe(
      'https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum',
    );
  });

  it('reads the tags of axe-core, also with two digits at the end', () => {
    expect(criteriaOf(['wcag2aa', 'wcag1410', 'wcag143', 'cat.color'])).toEqual([
      '1.4.10',
      '1.4.3',
    ]);
    // 2.4.9 is level AAA, so it isn’t one of the 55.
    expect(criteriaOf(['wcag249', 'best-practice', 'constructor'])).toEqual([]);
  });

  it('R1 has a question for a person for each, and each ends as a question or explains itself', () => {
    expect(Object.keys(QUESTIONS).sort()).toEqual(CRITERIA.map((c) => c.id).sort());
    for (const q of Object.values(QUESTIONS)) {
      expect(q.ask).toContain('?');
      expect(q.who).toMatch(/\.$/);
      expect(q.ask.length).toBeLessThan(270);
      expect(q.except ?? '.').toMatch(/\.$/);
    }
    expect(new Set(Object.values(QUESTIONS).map((q) => q.ask)).size).toBe(55);
  });

  /** Each of these was too strict or too loose at first. The words come from the criteria and their Understanding pages. */
  it.each([
    ['1.3.1', 'which label belongs to which field'],
    ['1.4.2', 'The volume of the whole computer doesn’t count.'],
    ['1.4.11', 'The edge of a button that you already know by its words.'],
    ['1.4.12', '1.5 times'],
    ['1.4.12', '2 times'],
    ['1.4.12', '0.12 times'],
    ['1.4.12', '0.16 times'],
    ['2.2.2', 'however short it is'],
    ['2.4.1', 'Headings, or a main area that the code marks, are enough too.'],
    ['2.5.8', 'circle of 24 pixels'],
    ['2.5.8', 'Links inside a sentence'],
  ] as const)('the question for %s says: %s', (id, words) => {
    const { ask, except = '' } = QUESTIONS[id];
    expect(`${ask} ${except}`).toContain(words);
  });

  it('R22 shows the fields beside the question about what belongs together', () =>
    expect(QUESTIONS['1.3.1'].shows).toEqual(['heading', 'field']));

  it('R4 gives no advice that only helps on a light background', () => {
    expect(fixFor('color-contrast')).toContain('lighter text on a dark one');
    expect(fixFor('target-size')).toContain('circle of 24 pixels');
  });
});
