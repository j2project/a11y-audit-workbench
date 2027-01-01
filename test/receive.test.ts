import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIME_LIMIT, receive } from '../src/audit/receive';
import type { Listener } from '../src/audit/receive';
import { place, ran, rule } from './make';

/** What the runner says first, about a page with nothing special. */
const begun = (axe: string, ...rules: string[]) => ({
  is: 'begun',
  axe,
  rules: rules.map((id) => rule(id, [])),
  seen: [],
  counts: [],
  empty: false,
  frames: 0,
});

function setUp() {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  const orders = vi
    .spyOn(frame.contentWindow ?? window, 'postMessage')
    .mockImplementation(() => undefined);
  const log: string[] = [];
  const on: Listener = {
    begun: ({ axe, rules }) => log.push(`begun ${axe} ${rules.length}`),
    results: (rules) => log.push(`results ${rules.map((r) => r.id).join(' ')}`),
    blocked: (list, count) => log.push(`blocked ${list.length} of ${count}`),
    ended: (how, height) => log.push(`ended ${how} ${height}`),
    place: (box) => log.push(`place ${box.ref}`),
  };
  const session = receive(frame, on);
  const load = () => frame.dispatchEvent(new Event('load'));
  const key = () => (orders.mock.calls[0]?.[0] as { key: string } | undefined)?.key; // The call takes anything, so the test says what was sent.
  const say = (data: object, from: { source?: Window | null; origin?: string } = {}) =>
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { key: key(), ...data },
        source: frame.contentWindow,
        origin: 'null',
        ...from,
      }),
    );
  const begin = () => {
    load();
    say(begun('4.14.1', 'a', 'b'));
  };
  return { frame, log, session, load, key, say, begin, orders };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

const results = (...ids: string[]) => ({ is: 'results', rules: ids.map((id) => ran(id)) });

describe('taking in results', () => {
  it('R9 hands on what was blocked, also after the end', () => {
    const one = setUp();
    one.begin();
    one.say({ is: 'ended', height: 1 });
    one.say({
      is: 'blocked',
      list: [{ what: 'img-src', address: 'https://a.example/x.png' }],
      count: 130,
    });
    expect(one.log.slice(1)).toEqual(['ended done 1', 'blocked 1 of 130']);
  });

  it('R10 starts the checks with a new key for each audit, and takes the answers', () => {
    const one = setUp();
    const two = setUp();
    one.begin();
    two.begin();
    expect(one.key()).toMatch(/^[\w-]{36}$/);
    expect(one.key()).not.toBe(two.key());
    one.say(results('a'));
    one.say(results('b'));
    one.say({ is: 'ended', height: 900 });
    expect(one.log).toEqual(['begun 4.14.1 2', 'results a', 'results b', 'ended done 900']);
    expect(two.log).toEqual(['begun 4.14.1 2']);
  });

  it.each([
    ['another window', { source: window }, {}],
    ['a page with an address', { origin: 'https://a.example' }, {}],
    ['the wrong key', {}, { key: 'guessed' }],
    ['no key', {}, { key: undefined }],
  ])('R10 throws away what comes with or from: %s', (_, from, data) => {
    const x = setUp();
    x.begin();
    x.say({ ...results('a'), ...data }, from);
    expect(x.log).toHaveLength(1);
  });

  it.each([
    ['a text instead of an object', 'hello'],
    ['an unknown kind', { is: 'constructor' }],
    ['a list that isn’t one', { is: 'results', rules: { length: 1 } }],
    ['a negative place', { is: 'results', rules: [ran('a', [place({ ref: -1 })])] }],
    [
      'endless text',
      { is: 'results', rules: [ran('a', [place({ target: 'x'.repeat(100_000) })])] },
    ],
    ['a height that isn’t a number', { is: 'ended', height: Number.NaN }],
  ])('R10 throws away the wrong shape: %s', (_, data) => {
    const x = setUp();
    x.begin();
    if (typeof data === 'string')
      window.dispatchEvent(
        new MessageEvent('message', { data, source: x.frame.contentWindow, origin: 'null' }),
      );
    else x.say(data);
    expect(x.log).toHaveLength(1);
  });

  it('R10 counts each check once, and only one that was announced', () => {
    const x = setUp();
    x.begin();
    x.say(results('a', 'invented'));
    x.say(results('a'));
    x.say(begun('9', 'c'));
    x.say(results('c'));
    expect(x.log).toEqual(['begun 4.14.1 2', 'results a']);
  });

  it('R10 takes nothing more after the end', () => {
    const x = setUp();
    x.begin();
    x.say({ is: 'ended', height: 900 });
    x.say(results('b'));
    x.say({ is: 'ended', height: 1 });
    expect(x.log).toEqual(['begun 4.14.1 2', 'ended done 900']);
  });
});

describe('how an audit ends', () => {
  it('R11 ends after 20 seconds, and never twice', () => {
    const x = setUp();
    x.begin();
    vi.advanceTimersByTime(TIME_LIMIT - 1);
    expect(x.log).toHaveLength(1);
    vi.advanceTimersByTime(60_000);
    expect(x.log).toEqual(['begun 4.14.1 2', 'ended time 0']);
  });

  it('R11 ends after 20 seconds also when the checks never start', () => {
    const x = setUp();
    vi.advanceTimersByTime(TIME_LIMIT);
    expect(x.log).toEqual(['ended time 0']);
  });

  it('R11 says “stopped” when a person stopped it, and “done” when the stop came too late', () => {
    const early = setUp();
    early.begin();
    early.session.stop();
    early.say({ is: 'ended', height: 9 });
    expect(early.log.at(-1)).toBe('ended stopped 9');
    const late = setUp();
    late.begin();
    late.say(results('a', 'b'));
    late.session.stop();
    late.say({ is: 'ended', height: 9 });
    expect(late.log.at(-1)).toBe('ended done 9');
  });

  it('R7 ends when the frame loads a second time, and hears nothing after that', () => {
    const x = setUp();
    x.begin();
    x.load();
    x.say(results('a'));
    vi.advanceTimersByTime(60_000);
    expect(x.log).toEqual(['begun 4.14.1 2', 'ended again 0']);
  });

  it('R7 also ends an audit that was already done when the frame loads again', () => {
    const x = setUp();
    x.begin();
    x.say({ is: 'ended', height: 900 });
    x.load();
    expect(x.log.at(-1)).toBe('ended again 0');
  });

  it('listens to nobody after it was closed', () => {
    const x = setUp();
    x.begin();
    x.session.close();
    x.say(results('a'));
    vi.advanceTimersByTime(60_000);
    expect(x.log).toHaveLength(1);
  });

  it('asks where an element is, and passes the answer on', () => {
    const x = setUp();
    x.begin();
    x.session.show(4);
    expect(x.orders.mock.lastCall?.[0]).toEqual({ is: 'show', key: x.key(), ref: 4 });
    x.say({ is: 'place', ref: 4, x: 1, y: 2, width: 3, height: 4 });
    expect(x.log.at(-1)).toBe('place 4');
  });
});
