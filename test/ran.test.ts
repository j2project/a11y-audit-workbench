import { describe, expect, it } from 'vitest';
import { MOST } from '../src/audit/places';
import { ranRule } from '../src/audit/ran';
import { place } from './make';

const node = (id: string) => ({
  none: [],
  all: [],
  any: [{ id, impact: 'serious', message: '', data: null }],
});
const read = (failed: string[], unsure: string[]) =>
  ranRule('image-alt', failed.map(node), unsure.map(node), () => place());

describe('what one rule of axe-core turns into', () => {
  it('R3 keeps what failed and what couldn’t be decided apart', () =>
    expect(read(['has-alt'], ['has-alt', 'has-alt'])).toMatchObject({
      ran: true,
      failedCount: 1,
      unsureCount: 2,
    }));

  it('R11 counts a rule that ended with an error as one that didn’t run', () =>
    expect(read(['has-alt'], ['has-alt', 'error-occurred'])).toEqual({
      id: 'image-alt',
      ran: false,
      failed: [],
      failedCount: 0,
      unsure: [],
      unsureCount: 0,
    }));

  it('names only the first places of many, and still counts them all', () => {
    const r = read(Array<string>(MOST + 7).fill('has-alt'), []);
    expect([r.failed.length, r.failedCount]).toEqual([MOST, MOST + 7]);
  });
});
