import { describe, expect, it } from 'vitest';
import { CRITERIA, READ_ON, criteriaOf, criterion } from '../src/criteria';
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
      expect(q.ask.length).toBeLessThan(220);
    }
    expect(new Set(Object.values(QUESTIONS).map((q) => q.ask)).size).toBe(55);
  });
});
