import { cutOff, didntRun, elementOf, findingsOf, moreUndecided, undecidedIn } from './domain';
import type { Audit, Finding } from './domain';
import { outOfReach } from './unseen';

/** Why an audit can’t say whether a problem is there or not. */
export type WhyNot = 'didntRun' | 'undecided' | 'outOfReach' | 'cutOff';

export interface Comparison {
  /** Found before. This time the check ran, could decide, and is quiet. */
  readonly repaired: readonly Finding[];
  readonly fresh: readonly Finding[];
  readonly still: readonly Finding[];
  /** Found before, and this time nobody knows. That is not the same as repaired. */
  readonly unknown: readonly { readonly finding: Finding; readonly why: WhyNot }[];
  /** Those of the new ones that the audit before couldn’t have known about. So they may be old. */
  readonly maybeOld: readonly Finding[];
  /** Checks that failed in so many places that only the first ones are compared. */
  readonly partly: readonly string[];
}

/** The same rule at the same place. An element that moved has another place, so it counts as new. */
const keyOf = (f: Finding) => `${f.rule} at ${f.place.target}`;
/** With its code, so that another element that took over the place isn’t mistaken for it. */
const exactly = (a: Audit, f: Finding) => `${keyOf(f)}: ${elementOf(a, f)}`;

/** Asks the audit “to” about a problem that only “from” reports. Null means that it can tell: the problem isn’t there. */
function judge(from: Audit, to: Audit): (f: Finding) => WhyNot | null {
  const silent = new Set(didntRun(to));
  const cut = new Set(cutOff(to));
  const undecided = undecidedIn(to);
  const known = new Set(undecidedIn(from).map((f) => exactly(from, f)));
  const places = outOfReach(from);
  const grew = outOfReach(to).some((n, i) => n > (places[i] ?? 0));
  return (f) => {
    // An audit that never started, or was thrown away, knows nothing about any rule.
    if (to.rules.length === 0 || silent.has(f.rule)) return 'didntRun';
    // An undecided place that was undecided in the other audit too is another element. Any other one could be this one.
    const couldBe = undecided.some(
      (u) => u.rule === f.rule && (keyOf(u) === keyOf(f) || !known.has(exactly(to, u))),
    );
    if (couldBe || moreUndecided(to, f.rule) > 0) return 'undecided';
    if (grew) return 'outOfReach';
    return cut.has(f.rule) ? 'cutOff' : null;
  };
}

export function compare(before: Audit, after: Audit): Comparison {
  const old = findingsOf(before);
  const now = findingsOf(after);
  const oldKeys = new Set(old.map(keyOf));
  const nowKeys = new Set(now.map(keyOf));
  const inAfter = judge(before, after);
  const inBefore = judge(after, before);
  const gone = old.filter((f) => !nowKeys.has(keyOf(f))).map((f) => ({ f, why: inAfter(f) }));
  const fresh = now.filter((f) => !oldKeys.has(keyOf(f)));
  return {
    repaired: gone.flatMap(({ f, why }) => (why === null ? [f] : [])),
    unknown: gone.flatMap(({ f, why }) => (why === null ? [] : [{ finding: f, why }])),
    fresh,
    maybeOld: fresh.filter((f) => inBefore(f) !== null),
    still: now.filter((f) => oldKeys.has(keyOf(f))),
    partly: [...new Set([...cutOff(before), ...cutOff(after)])],
  };
}
