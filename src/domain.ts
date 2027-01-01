import type { Answer, Answers } from './answers';
import type { MovesOn, Removed } from './audit/frame';
import type { Begun, Blocked, RanRule } from './audit/messages';
import { tagAt } from './audit/places';
import type { Ending } from './audit/receive';
import { CRITERIA, criteriaOf } from './criteria';
import type { Criterion, CriterionId } from './criteria';
import { fixFor } from './fixes';
import { unseenFirst } from './unseen';

/** The rules, with no page and no frame, so they can be read and tested alone. */

/** One audit of one page. Results arrive in pieces, so it is filled while the checks run. */
export interface Audit extends Readonly<Begun> {
  readonly id: string;
  readonly name: string;
  readonly source: string;
  readonly date: string;
  readonly removed: readonly Removed[];
  readonly movesOn: MovesOn | null;
  /** Closed shadow roots. The other parts that no check gets into are counted in the frame. */
  readonly closed: number;
  readonly ran: readonly RanRule[];
  readonly blocked: readonly Blocked[];
  /** How many connections were blocked. The list holds the first ones. */
  readonly blockedCount: number;
  /** Null while the checks run. */
  readonly ended: Ending | null;
}

const NOTHING_YET: Begun = { axe: '', rules: [], seen: [], counts: [], empty: false, frames: 0 };

export type NewAudit = Pick<
  Audit,
  'id' | 'name' | 'source' | 'date' | 'removed' | 'movesOn' | 'closed'
>;
export const newAudit = (a: NewAudit): Audit => ({
  ...a,
  ...NOTHING_YET,
  ran: [],
  blocked: [],
  blockedCount: 0,
  ended: null,
});

/** A frame that loaded twice held another page for a while. So nothing it said can stay. */
export const endAudit = (a: Audit, how: Ending): Audit =>
  how === 'again'
    ? { ...a, ...NOTHING_YET, axe: a.axe, ran: [], movesOn: null, ended: how }
    : { ...a, ended: a.ended ?? how };

/** One element that failed a check, or that a check couldn’t decide about. */
export interface Finding {
  readonly id: string;
  readonly rule: string;
  /** Empty means good practice: useful, but no criterion asks for it. */
  readonly criteria: readonly CriterionId[];
  readonly title: string;
  readonly why: readonly string[];
  readonly fix: string;
  readonly link: string;
  /** Without a ref it is only in the code, because it was taken out before the page was drawn. */
  readonly place: {
    readonly ref: number | null;
    readonly at: number | null;
    /** The name of a formatting tag, when “at” is the place of the tag around it. */
    readonly inside: string | null;
    readonly target: string;
  };
  /** Which one of how many, for the same check. */
  readonly nth: number;
  readonly of: number;
  /** Colors were measured without the styles and pictures from elsewhere. */
  readonly colorsMayDiffer: boolean;
}

/** Places that a check couldn’t decide about. The list can be cut off, the count never is. */
export interface Undecided {
  readonly places: readonly Finding[];
  readonly count: number;
}

/**
 * The state of one criterion. There is no “passed by software”: a check that found nothing leads to “ask a person”.
 * “checked” can’t be built without the answer of a person. Each state carries what is undecided, so it can’t get lost.
 */
export type State = { readonly unsure: Undecided } & (
  | { readonly is: 'found'; readonly findings: readonly Finding[]; readonly answer?: Answer }
  | { readonly is: 'ask' }
  | { readonly is: 'checked'; readonly answer: Answer }
  | { readonly is: 'notChecked'; readonly why: 'noRule' }
  | { readonly is: 'notChecked'; readonly why: 'didntRun'; readonly rules: readonly string[] }
);

const COLOR_RULES = new Set(['color-contrast', 'link-in-text-block']);
const FROM_ELSEWHERE = /^(style|img|font)-src|^default-src/;
const isAddress = (b: Blocked) => b.address !== 'inline' && b.address !== 'eval';

/** Styles, fonts or pictures from another address are missing, so the page may look different here. */
export const looksDifferent = (a: Audit) =>
  a.removed.some((r) => r.what === 'link' && /^\s*(alternate )?stylesheet/i.test(r.detail)) ||
  a.blocked.some((b) => isAddress(b) && FROM_ELSEWHERE.test(b.what));

export const blockedAddresses = (a: Audit) => a.blocked.filter(isAddress);
export const moreBlocked = (a: Audit) => a.blockedCount - a.blocked.length;
export const blockedScripts = (a: Audit) => a.blocked.length - blockedAddresses(a).length;

function toFindings(a: Audit, pick: 'failed' | 'unsure'): Finding[] {
  const differs = looksDifferent(a);
  return a.ran.flatMap((ran) => {
    const rule = a.rules.find((r) => r.id === ran.id);
    if (!rule || !ran.ran) return [];
    return ran[pick].map((place, i) => ({
      id: `${rule.id}-${pick}-${i}`,
      rule: rule.id,
      criteria: criteriaOf(rule.tags),
      title: rule.help,
      why: place.why,
      fix: fixFor(rule.id),
      link: rule.link,
      place: { ref: place.ref, at: place.at, inside: place.inside, target: place.target },
      nth: i + 1,
      of: pick === 'failed' ? ran.failedCount : ran.unsureCount,
      colorsMayDiffer: differs && COLOR_RULES.has(rule.id),
    }));
  });
}

/** The tag is taken out before the checks run, so axe-core can’t report it. This tool does. */
const MOVES_ON = 'page-moves-on';
function movesOnFinding(a: Audit): Finding[] {
  if (!a.movesOn) return [];
  const { seconds, at } = a.movesOn;
  return [
    {
      id: MOVES_ON,
      rule: MOVES_ON,
      criteria: ['2.2.1'],
      title: 'The page moves on by itself',
      why: [
        `After ${seconds} seconds it loads again or opens another page, and nobody can stop it.`,
      ],
      fix: fixFor(MOVES_ON),
      link: 'https://www.w3.org/WAI/WCAG22/Techniques/failures/F41',
      place: { ref: null, at, inside: null, target: 'meta[http-equiv="refresh"]' },
      nth: 1,
      of: 1,
      colorsMayDiffer: false,
    },
  ];
}

/** The link comes out of the frame, so only the two places it can really lead to are allowed. */
export function safeLink(link: string): string | null {
  const at = URL.canParse(link) ? new URL(link).origin : '';
  return ['https://dequeuniversity.com', 'https://www.w3.org'].includes(at) ? link : null;
}

/** The tag as it stands in the code. A formatting tag has no place of its own, so the one around it is named too. */
export function elementOf(a: Audit, { place }: Finding, most?: number): string {
  if (place.at === null) return place.target;
  const tag = tagAt(a.source, place.at, most);
  return place.inside === null ? tag : `<${place.inside}> inside ${tag}`;
}

export const findingsOf = (a: Audit) => [...movesOnFinding(a), ...toFindings(a, 'failed')];
export const goodPractice = (a: Audit) => findingsOf(a).filter((f) => f.criteria.length === 0);

/** A list holds the first places of each check. This is how many more there are. */
export const moreOf = (a: Audit, rule: string) => {
  const ran = a.ran.find((r) => r.id === rule);
  return ran ? ran.failedCount - ran.failed.length : 0;
};
export const undecidedIn = (a: Audit) => toFindings(a, 'unsure');
export const moreUndecided = (a: Audit, rule: string) => {
  const ran = a.ran.find((r) => r.id === rule);
  return ran ? ran.unsureCount - ran.unsure.length : 0;
};
const undecidedFor = (a: Audit, belongs: (criteria: readonly CriterionId[]) => boolean) => {
  const places = undecidedIn(a).filter((f) => belongs(f.criteria));
  const rules = [...new Set(places.map((f) => f.rule))];
  return {
    places,
    count: rules.reduce((sum, rule) => sum + moreUndecided(a, rule), places.length),
  };
};
export const undecidedPlaces = (a: Audit) => undecidedFor(a, () => true);
export const undecidedPractice = (a: Audit) => undecidedFor(a, (c) => c.length === 0);

export const cutOff = (a: Audit) => a.ran.filter((r) => moreOf(a, r.id) > 0).map((r) => r.id);

/** Problems that belong to a criterion, also the ones that the list leaves out. */
export function problemsBySoftware(a: Audit): number {
  const shown = findingsOf(a).filter((f) => f.criteria.length > 0);
  const rules = [...new Set(shown.map((f) => f.rule))];
  return shown.length + rules.reduce((sum, rule) => sum + moreOf(a, rule), 0);
}

/** A rule that crashed, or that the clock cut off. Nobody knows what it would have found. */
export const didntRun = (a: Audit) =>
  a.rules.filter((r) => !a.ran.some((x) => x.id === r.id && x.ran)).map((r) => r.id);

/** Did every check run? If not, “nothing found” says even less. */
export const complete = (a: Audit) => a.rules.length > 0 && didntRun(a).length === 0;

const placeInList = (f: Finding) => {
  const at = CRITERIA.findIndex((c) => c.id === f.criteria[0]);
  return at === -1 ? CRITERIA.length : at;
};
/** By criterion, as in the standard. Good practice comes last, because it belongs to none. */
export const inOrder = (findings: readonly Finding[]) =>
  [...findings].sort((a, b) => placeInList(a) - placeInList(b));

function stateOf(
  c: Criterion,
  a: Audit,
  answer: Answer | undefined,
  found: readonly Finding[],
): State {
  const findings = found.filter((f) => f.criteria.includes(c.id));
  const unsure = undecidedFor(a, (criteria) => criteria.includes(c.id));
  // A person can add a problem. Only a repaired page takes away one that software found.
  if (findings.length > 0 || answer?.is === 'problem')
    return { is: 'found', findings, unsure, ...(answer ? { answer } : {}) };
  if (answer) return { is: 'checked', answer, unsure };
  const rules = a.rules.filter((r) => criteriaOf(r.tags).includes(c.id)).map((r) => r.id);
  if (rules.length === 0) return { is: 'notChecked', why: 'noRule', unsure };
  const missing = didntRun(a).filter((id) => rules.includes(id));
  return missing.length > 0
    ? { is: 'notChecked', why: 'didntRun', rules: missing, unsure }
    : { is: 'ask', unsure };
}

export interface Row {
  readonly criterion: Criterion;
  readonly state: State;
}

/** One state for each of the 55, always. */
export function rowsOf(a: Audit, answers: Answers): readonly Row[] {
  const found = findingsOf(a);
  return CRITERIA.map((c) => ({ criterion: c, state: stateOf(c, a, answers[c.id], found) }));
}

export type Pile = State['is'];
export const inPile = (rows: readonly Row[], pile: Pile) => rows.filter((r) => r.state.is === pile);

export const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** Why “nothing found” says nothing here. Null when every check ran on something that could be seen. */
export function whyUnknown(a: Audit): string | null {
  if (!complete(a)) return 'Not every check ran.';
  return a.empty ? 'The checks had nothing to look at.' : null;
}

/** Why an audit isn’t complete. Without this line, a short list of problems would look like good news. */
export function whyIncomplete(a: Audit): string | null {
  if (a.ended === 'again')
    return 'The page loaded a second time, so its results were thrown away. All 55 count as not checked.';
  if (a.rules.length === 0)
    return 'The checks never answered, so nothing is known about this page. Load this tool again, then try once more.';
  const missing = didntRun(a).length;
  if (missing === 0) return null;
  const early =
    a.ended === 'time'
      ? 'Stopped after 20 seconds. '
      : a.ended === 'stopped'
        ? 'Stopped by you. '
        : '';
  return `${early}${many(missing, 'check', 'checks')} of ${a.rules.length} didn’t run. Everything that is open because of that counts as not checked.`;
}

/** Answers “how bad is it?” in words, because there is no score. */
export function headline(a: Audit, answers: Answers): string {
  if (a.ended === 'again') return 'This audit can’t be used';
  if (a.rules.length === 0) return 'The checks didn’t start';
  const rows = rowsOf(a, answers);
  const bySoftware = problemsBySoftware(a);
  const byPerson = rows.filter(
    (r) => r.state.is === 'found' && r.state.answer?.is === 'problem',
  ).length;
  const open = inPile(rows, 'ask').length + inPile(rows, 'notChecked').length;
  const inCriteria = rows.filter(
    (r) => r.state.is === 'found' && r.state.findings.length > 0,
  ).length;
  const partly = a.frames > 0 || a.closed > 0 ? ' in the part it could check' : '';
  const software =
    bySoftware === 0
      ? `nothing${complete(a) ? partly : ', but not every check ran'}`
      : `${many(bySoftware, 'problem', 'problems')} in ${many(inCriteria, 'criterion', 'criteria')}`;
  const person = byPerson === 0 ? '' : `, and a person found ${byPerson}`;
  const rest =
    open === 0
      ? 'A person has answered the rest.'
      : `${many(open, 'question is', 'questions are')} still open.`;
  return `${unseenFirst(a)}Software found ${software}${person}. ${rest}`;
}
