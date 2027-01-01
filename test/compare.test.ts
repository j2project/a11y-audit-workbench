import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare';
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
    expect([targets(c.unknown), c.partly]).toEqual([['#a'], ['image-alt']]);
  });
});
