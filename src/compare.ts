import { cutOff, didntRun, findingsOf } from './domain';
import type { Audit, Finding } from './domain';

export interface Comparison {
  readonly repaired: readonly Finding[];
  readonly fresh: readonly Finding[];
  readonly still: readonly Finding[];
  /** Found before, but this time the check didn’t run or its list was cut off. That is not the same as repaired. */
  readonly unknown: readonly Finding[];
  /** Checks that failed in so many places that only the first ones are compared. */
  readonly partly: readonly string[];
}

/** The same rule at the same place. An element that moved has another place, so it counts as new. */
const keyOf = (f: Finding) => `${f.rule} at ${f.place.target}`;

export function compare(before: Audit, after: Audit): Comparison {
  const old = findingsOf(before);
  const now = findingsOf(after);
  const oldKeys = new Set(old.map(keyOf));
  const nowKeys = new Set(now.map(keyOf));
  const silent = new Set([...didntRun(after), ...cutOff(after)]);
  const gone = old.filter((f) => !nowKeys.has(keyOf(f)));
  // An audit that never started, or was thrown away, knows nothing about any rule.
  const unsure = (f: Finding) => after.rules.length === 0 || silent.has(f.rule);
  return {
    repaired: gone.filter((f) => !unsure(f)),
    unknown: gone.filter(unsure),
    fresh: now.filter((f) => !oldKeys.has(keyOf(f))),
    still: now.filter((f) => oldKeys.has(keyOf(f))),
    partly: [...new Set([...cutOff(before), ...cutOff(after)])],
  };
}
