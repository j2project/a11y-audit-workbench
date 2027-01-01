import type { NodeResult } from 'axe-core';
import type { Place, RanRule } from './messages';
import { MOST } from './places';

export const didntRun = (id: string): RanRule => ({
  id,
  ran: false,
  failed: [],
  failedCount: 0,
  unsure: [],
  unsureCount: 0,
});

type Checked = Pick<NodeResult, 'none' | 'all' | 'any'>;

/** axe-core files a rule that crashed under “can’t tell”, with the id “error-occurred”. Here it counts as not checked. */
const crashed = (node: Checked) =>
  [...node.none, ...node.all, ...node.any].some((check) => check.id === 'error-occurred');

export function ranRule<N extends Checked>(
  id: string,
  failed: readonly N[],
  unsure: readonly N[],
  toPlace: (node: N) => Place,
): RanRule {
  if (unsure.some(crashed)) return didntRun(id);
  return {
    id,
    ran: true,
    failed: failed.slice(0, MOST).map(toPlace),
    failedCount: failed.length,
    unsure: unsure.slice(0, MOST).map(toPlace),
    unsureCount: unsure.length,
  };
}
