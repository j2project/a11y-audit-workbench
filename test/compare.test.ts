import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare';
import type { Audit } from '../src/domain';
import { audit, place, ran } from './make';

const at = (target: string) => place({ target });
const img = (...targets: string[]) => audit({}, [ran('image-alt', targets.map(at))]);
const targets = (list: readonly { place: { target: string } }[]) => list.map((f) => f.place.target);

describe('comparing two audits', () => {
  it('R15 sorts into repaired, new and still there, by check and place', () => {
    const c = compare(img('#a', '#b'), img('#b', '#c'));
    expect([targets(c.repaired), targets(c.fresh), targets(c.still)]).toEqual([
      ['#a'],
      ['#c'],
      ['#b'],
    ]);
  });

  it('R15 counts an element that moved as new, and its old place as repaired', () => {
    const c = compare(img('main > img'), img('aside > img'));
    expect([c.repaired.length, c.fresh.length, c.still.length]).toEqual([1, 1, 0]);
  });

  it('R15 doesn’t mix up two checks at the same place', () => {
    const c = compare(img('#a'), audit({}, [ran('link-name', [at('#a')])]));
    expect([c.repaired.length, c.fresh.length]).toEqual([1, 1]);
  });

  it('R15 never says “repaired” when the check didn’t run this time', () => {
    const crashed = audit({}, [{ ...ran('image-alt'), ran: false }]);
    for (const after of [crashed, audit({ ran: [] }), audit({ rules: [], ran: [] })]) {
      const c = compare(img('#a'), after);
      expect([c.repaired.length, c.unknown.length]).toEqual([0, 1]);
    }
  });

  it('R15 says when a list was cut off, and calls nothing in it repaired', () => {
    const cut = audit({}, [{ ...ran('image-alt', [at('#b')]), failedCount: 70 }]);
    const c = compare(img('#a'), cut);
    expect([c.unknown.map((u) => [u.finding.place.target, u.why]), c.partly]).toEqual([
      [['#a', 'cutOff']],
      ['image-alt'],
    ]);
  });

  const why = (before: Audit, after: Audit) => {
    const c = compare(before, after);
    return [targets(c.repaired), c.unknown.map((u) => u.why)];
  };
  const unsure = (...names: string[]) => audit({}, [ran('image-alt', [], names.map(at))]);

  it('R15 never says “repaired” when the check couldn’t decide at that place this time', () =>
    expect(why(img('#a'), unsure('#a'))).toEqual([[], ['undecided']]));

  it('R15 never says “repaired” when the element could be at an undecided place', () => {
    expect(why(img('#a'), unsure('#moved'))).toEqual([[], ['undecided']]);
    const long = audit({}, [{ ...ran('image-alt', [], [at('#x')]), unsureCount: 70 }]);
    const before = audit({}, [ran('image-alt', [at('#a')], [at('#x')])]);
    expect(why(before, long)).toEqual([[], ['undecided']]);
  });

  it('R15 says “repaired” when the undecided places are the same other elements as before', () => {
    const before = audit({}, [ran('image-alt', [at('#a')], [at('#x')])]);
    expect(why(before, unsure('#x'))).toEqual([['#a'], []]);
    // Another element stands at that place now, so it could be the one from before.
    expect(why(before, { ...unsure('#x'), source: '<img src=other>' })).toEqual([
      [],
      ['undecided'],
    ]);
  });

  it('R15 R23 never says “repaired” when more of the page is out of reach', () => {
    const script = { what: 'script-src-elem', address: 'inline' };
    for (const more of [{ empty: true }, { frames: 1 }, { closed: 1 }, { blocked: [script] }])
      expect(why(img('#a'), audit(more))).toEqual([[], ['outOfReach']]);
    expect(why({ ...img('#a'), frames: 1 }, audit({ frames: 1 }))).toEqual([['#a'], []]);
  });

  it('R15 says when a new problem may have been there before', () => {
    for (const before of [unsure('#a'), audit({ rules: [], ran: [] }), audit({ empty: true })])
      expect(targets(compare(before, img('#a')).maybeOld)).toEqual(['#a']);
    expect(compare(audit(), img('#a')).maybeOld).toEqual([]);
  });
});
