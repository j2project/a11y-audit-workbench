import { describe, expect, it } from 'vitest';
import { CRITERIA } from '../src/criteria';
import {
  answered,
  didntRun,
  endAudit,
  findingsOf,
  goodPractice,
  headline,
  inOrder,
  inPile,
  looksDifferent,
  plain,
  problemsBySoftware,
  rowsOf,
  safeLink,
  sign,
  withAnswer,
  withoutAnswer,
} from '../src/domain';
import type { Answers, Audit } from '../src/domain';
import { audit, fine, place, problem, ran, rule } from './make';

const stateOf = (a: Audit, id: string, answers: Answers = {}) =>
  rowsOf(a, answers).find((r) => r.criterion.id === id)?.state;

describe('the state of each criterion', () => {
  it('R1 gives each of the 55 exactly one state, and the piles add up', () => {
    const rows = rowsOf(audit({}, [ran('image-alt', [place()])]), { '1.4.3': fine });
    const sizes = (['found', 'ask', 'checked', 'notChecked'] as const).map(
      (p) => inPile(rows, p).length,
    );
    expect(rows).toHaveLength(55);
    expect(sizes).toEqual([1, 2, 1, 51]);
  });

  it('R2 turns “software found nothing” into a question, never into “checked”', () => {
    const rows = rowsOf(audit(), {});
    expect(inPile(rows, 'found')).toEqual([]);
    expect(inPile(rows, 'checked')).toEqual([]);
    expect(inPile(rows, 'ask').map((r) => r.criterion.id)).toEqual([
      '1.1.1',
      '1.4.3',
      '2.4.4',
      '4.1.2',
    ]);
  });

  it('R1 says “not checked” where no software looks', () =>
    expect(stateOf(audit(), '2.4.7')).toEqual({ is: 'notChecked', why: 'noRule' }));

  it('R3 keeps what a check couldn’t decide, with its places', () => {
    const state = stateOf(audit({}, [ran('color-contrast', [], [place({ ref: 7 })])]), '1.4.3');
    expect(state?.is === 'ask' && state.unsure.map((f) => f.place.ref)).toEqual([7]);
  });

  it('R11 counts a check that crashed or was cut off as not checked', () => {
    const crashed = { ...ran('image-alt'), ran: false };
    expect(stateOf(audit({}, [crashed]), '1.1.1')).toEqual({
      is: 'notChecked',
      why: 'didntRun',
      rules: ['image-alt'],
    });
    expect(didntRun(audit({ ran: [] }))).toHaveLength(4);
    expect(inPile(rowsOf(audit({ ran: [] }), {}), 'ask')).toEqual([]);
  });

  it('R2 lets only a person move a criterion to “checked”, and nobody away from a problem', () => {
    const found = audit({}, [ran('image-alt', [place()])]);
    expect(stateOf(audit(), '1.1.1', { '1.1.1': fine })?.is).toBe('checked');
    expect(stateOf(audit(), '2.4.7', { '2.4.7': fine })?.is).toBe('checked');
    expect(stateOf(found, '1.1.1', { '1.1.1': fine })?.is).toBe('found');
    expect(stateOf(audit(), '1.1.1', { '1.1.1': problem })?.is).toBe('found');
  });
});

describe('findings', () => {
  it('R4 names the criterion, the element, the reason and a repair', () => {
    const [f] = findingsOf(audit({}, [ran('link-name', [place({ ref: 3, at: 5, target: 'a' })])]));
    expect(f?.criteria).toEqual(['2.4.4', '4.1.2']);
    expect(f?.place).toEqual({ ref: 3, at: 5, target: 'a' });
    expect(f?.why).toEqual(['Element does not have an alt attribute']);
    expect(f?.fix).toContain('Write words inside the link');
  });

  it('R4 has a repair for a check that this tool has no words for', () =>
    expect(
      findingsOf(
        audit({ rules: [rule('new-check', ['wcag111'])], ran: [ran('new-check', [place()])] }),
      )[0]?.fix,
    ).toContain('examples'));

  it('R6 keeps good practice apart, and out of the number of problems', () => {
    const a = audit({}, [ran('heading-order', [place()]), ran('image-alt', [place()])]);
    expect(goodPractice(a).map((f) => f.rule)).toEqual(['heading-order']);
    expect(problemsBySoftware(a)).toBe(1);
    expect(inPile(rowsOf(a, {}), 'found')).toHaveLength(1);
  });

  it('counts the places that the list leaves out', () => {
    const many = { ...ran('image-alt', [place(), place()]), failedCount: 90 };
    expect(problemsBySoftware(audit({}, [many]))).toBe(90);
  });

  it('R21 reports a page that moves on by itself under 2.2.1', () => {
    const a = audit({ movesOn: { seconds: 300, at: 12 } });
    expect(stateOf(a, '2.2.1')?.is).toBe('found');
    expect(findingsOf(a)[0]?.why[0]).toContain('300 seconds');
  });

  it('R9 warns beside color findings when styles are missing, and only there', () => {
    const results = [ran('color-contrast', [place()]), ran('image-alt', [place()])];
    const a = audit({ removed: [{ what: 'link', detail: 'stylesheet: /site.css' }] }, results);
    expect(
      findingsOf(a)
        .filter((f) => f.colorsMayDiffer)
        .map((f) => f.rule),
    ).toEqual(['color-contrast']);
    expect(
      looksDifferent(audit({ blocked: [{ what: 'img-src', address: 'https://a.example/x' }] })),
    ).toBe(true);
    expect(
      looksDifferent(audit({ blocked: [{ what: 'script-src-elem', address: 'inline' }] })),
    ).toBe(false);
  });

  it('follows only links to the two places they can lead to', () => {
    expect(safeLink('https://dequeuniversity.com/rules/axe')).not.toBeNull();
    for (const bad of [
      'javascript:alert(1)',
      'https://dequeuniversity.com.bad.example/',
      'nothing',
    ])
      expect(safeLink(bad)).toBeNull();
  });
});

describe('the sentence that stands where others have a score', () => {
  it('R17 says what was found and what is open, and gives no number for “how accessible”', () => {
    expect(headline(audit(), {})).toBe('Software found nothing. 55 questions are still open.');
    expect(headline(audit({}, [ran('link-name', [place()])]), { '1.4.5': problem })).toBe(
      'Software found 1 problem in 2 criteria, and a person found 1. 52 questions are still open.',
    );
  });

  it('R11 says that not every check ran, when nothing was found', () =>
    expect(headline(audit({ ran: [ran('image-alt')], ended: 'time' }), {})).toBe(
      'Software found nothing, but not every check ran. 55 questions are still open.',
    ));

  it('R15 puts findings in the order of the criteria, and good practice last', () => {
    const all = audit({}, [
      ran('heading-order', [place()]),
      ran('link-name', [place()]),
      ran('image-alt', [place()]),
    ]);
    expect(inOrder(findingsOf(all)).map((f) => f.rule)).toEqual([
      'image-alt',
      'link-name',
      'heading-order',
    ]);
  });

  it('never says “nothing” about an audit that didn’t start or can’t be trusted', () => {
    expect(headline(audit({ rules: [], ran: [] }), {})).toBe('The checks didn’t start');
    const again = endAudit(audit({}, [ran('image-alt', [place()])]), 'again');
    expect(headline(again, {})).toBe('This audit can’t be used');
    expect(inPile(rowsOf(again, {}), 'notChecked')).toHaveLength(55);
  });

  it('has an end, when a person answered everything', () => {
    const all = CRITERIA.reduce<Answers>((x, c) => withAnswer(x, c.id, fine), {});
    expect(headline(audit(), all)).toBe('Software found nothing. A person has answered the rest.');
    expect(answered(all)).toBe(55);
    expect(answered(withoutAnswer(all, '1.1.1'))).toBe(54);
  });
});

describe('an answer', () => {
  const draft = { is: 'noProblem', by: ' Ana ', note: ' Every picture ' } as const;

  it('R1 is signed with a name, a date and a note', () =>
    expect(sign(draft, 'today')).toEqual({
      answer: { is: 'noProblem', by: 'Ana', on: 'today', note: 'Every picture' },
    }));

  it('R1 is refused without a choice, a name or a note, and says which', () => {
    for (const part of ['is', 'by', 'note'] as const) {
      const result = sign({ ...draft, [part]: part === 'is' ? null : ' \u200b ' }, 'today');
      expect('missing' in result && Object.keys(result.missing)).toEqual([part]);
    }
  });

  it('holds no hidden characters and no endless text', () => {
    expect(plain('A\u202Eb\u0007c', 80)).toBe('Abc');
    expect(plain('two\nlines', 80)).toBe('two\nlines');
    expect(plain('x'.repeat(100_000), 80)).toHaveLength(80);
  });
});
