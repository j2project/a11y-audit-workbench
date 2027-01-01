import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { plantedIn } from '../e2e/planted';
import { CRITERIA } from '../src/criteria';
import { SAMPLES } from '../src/samples';

describe('the samples', () => {
  it('names the same planted mistakes as the browser test that looks for them', () => {
    const pick = (p: { rule: string | null; criterion: string | null }) => [p.rule, p.criterion];
    expect(SAMPLES.flawed.planted.map(pick)).toEqual(plantedIn('flawed').map(pick));
    expect(SAMPLES.repaired.planted).toEqual([]);
  });

  it('has three mistakes that no check can see', () => {
    const planted = SAMPLES['looks-fine'].planted;
    // W3C files swapped labels under 1.3.1: “labels-or-instructions” is only about whether there are any, and clear ones.
    expect(planted.map((p) => p.criterion)).toEqual(['1.1.1', '2.4.4', '1.3.1']);
    expect(planted.every((p) => p.rule === null)).toBe(true);
  });

  it('holds no script and loads nothing from elsewhere', () => {
    for (const s of Object.values(SAMPLES)) {
      expect(s.source).not.toMatch(/<script|<link|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
    }
  });
});

describe('the answers about the tool itself', () => {
  const file: unknown = JSON.parse(readFileSync('docs/own-audit/answers.json', 'utf8'));
  const answers = Object.entries(
    typeof file === 'object' && file !== null && 'answers' in file ? (file.answers ?? {}) : {},
  );
  const done = answers.filter(([, a]) => a !== null);

  it('R18 has a place for each of the 55, open or signed with a name, a date and a note', () => {
    expect(answers.map(([id]) => id)).toEqual(CRITERIA.map((c) => c.id));
    for (const [, a] of done)
      expect(a).toEqual({
        is: expect.stringMatching(/^(noProblem|problem|doesntApply)$/) as string,
        by: expect.stringMatching(/\S/) as string,
        on: expect.stringMatching(/\d{4}/) as string,
        note: expect.stringMatching(/\S/) as string,
      });
  });

  it('R18 says the same number in the papers as in the file', () => {
    for (const paper of [
      'README.md',
      'docs/own-audit/README.md',
      'docs/architecture.md',
      'docs/technical-specification.md',
    ])
      expect(readFileSync(paper, 'utf8'), paper).toContain(
        `${done.length} of 55 answered by a person`,
      );
    expect(readFileSync('src/App.tsx', 'utf8')).toContain(
      `The ${55 - done.length} questions about this tool itself are still open.`,
    );
  });
});
