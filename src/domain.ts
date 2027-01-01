import type { MovesOn, Removed } from './audit/frame';
import type { Blocked, RanRule, RuleInfo, Seen } from './audit/messages';
import type { Ending } from './audit/receive';
import { CRITERIA, criteriaOf } from './criteria';
import type { Criterion, CriterionId } from './criteria';
import { fixFor } from './fixes';

/** The rules, with no page and no frame, so they can be read and tested alone. */

/** One audit of one page. Results arrive in pieces, so it is filled while the checks run. */
export interface Audit {
  readonly id: string;
  readonly name: string;
  readonly source: string;
  readonly date: string;
  readonly removed: readonly Removed[];
  readonly movesOn: MovesOn | null;
  readonly axe: string;
  readonly rules: readonly RuleInfo[];
  readonly ran: readonly RanRule[];
  readonly seen: readonly Seen[];
  readonly blocked: readonly Blocked[];
  /** Null while the checks run. */
  readonly ended: Ending | null;
}

export type NewAudit = Pick<Audit, 'id' | 'name' | 'source' | 'date' | 'removed' | 'movesOn'>;
export const newAudit = (a: NewAudit): Audit => ({
  ...a,
  axe: '',
  rules: [],
  ran: [],
  seen: [],
  blocked: [],
  ended: null,
});

/** A frame that loaded twice held another page for a while. So nothing it said can stay. */
export const endAudit = (a: Audit, how: Ending): Audit =>
  how === 'again'
    ? { ...a, rules: [], ran: [], seen: [], movesOn: null, ended: how }
    : { ...a, ended: a.ended ?? how };

/** Every answer of a person has a name, a date and a note. There is no way to build one without them. */
export interface Signed {
  readonly by: string;
  readonly on: string;
  readonly note: string;
}
export type FineAnswer = Signed & { readonly is: 'noProblem' | 'doesntApply' };
export type ProblemAnswer = Signed & { readonly is: 'problem' };
export type Answer = FineAnswer | ProblemAnswer;
export type Answers = Readonly<Partial<Record<CriterionId, Answer>>>;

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
    readonly target: string;
  };
  /** Colors were measured without the styles and pictures from elsewhere. */
  readonly colorsMayDiffer: boolean;
}

/**
 * The state of one criterion. There is no “passed by software”: a check that found nothing leads to “ask a person”.
 * “checked” can’t be built without the answer of a person.
 */
export type State =
  | { readonly is: 'found'; readonly findings: readonly Finding[]; readonly answer?: ProblemAnswer }
  | { readonly is: 'ask'; readonly unsure: readonly Finding[] }
  | { readonly is: 'checked'; readonly answer: FineAnswer; readonly unsure: readonly Finding[] }
  | { readonly is: 'notChecked'; readonly why: 'noRule' }
  | { readonly is: 'notChecked'; readonly why: 'didntRun'; readonly rules: readonly string[] };

const COLOR_RULES = new Set(['color-contrast', 'link-in-text-block']);
const FROM_ELSEWHERE = /^(style|img|font)-src|^default-src/;
const isAddress = (b: Blocked) => b.address !== 'inline' && b.address !== 'eval';

/** Styles, fonts or pictures from another address are missing, so the page may look different here. */
export const looksDifferent = (a: Audit) =>
  a.removed.some((r) => r.what === 'link' && /^\s*(alternate )?stylesheet/i.test(r.detail)) ||
  a.blocked.some((b) => isAddress(b) && FROM_ELSEWHERE.test(b.what));

export const blockedAddresses = (a: Audit) => a.blocked.filter(isAddress);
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
      place: { ref: place.ref, at: place.at, target: place.target },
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
      place: { ref: null, at, target: 'meta[http-equiv="refresh"]' },
      colorsMayDiffer: false,
    },
  ];
}

/** The link comes out of the frame, so only the two places it can really lead to are allowed. */
export function safeLink(link: string): string | null {
  const at = URL.canParse(link) ? new URL(link).origin : '';
  return ['https://dequeuniversity.com', 'https://www.w3.org'].includes(at) ? link : null;
}

export const findingsOf = (a: Audit) => [...movesOnFinding(a), ...toFindings(a, 'failed')];
export const goodPractice = (a: Audit) => findingsOf(a).filter((f) => f.criteria.length === 0);

/** A list holds the first places of each check. This is how many more there are. */
export const moreOf = (a: Audit, rule: string) => {
  const ran = a.ran.find((r) => r.id === rule);
  return ran ? ran.failedCount - ran.failed.length : 0;
};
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
  // A person can add a problem. Only a repaired page takes away one that software found.
  if (answer?.is === 'problem') return { is: 'found', findings, answer };
  if (findings.length > 0) return { is: 'found', findings };
  const unsure = toFindings(a, 'unsure').filter((f) => f.criteria.includes(c.id));
  if (answer) return { is: 'checked', answer, unsure };
  const rules = a.rules.filter((r) => criteriaOf(r.tags).includes(c.id)).map((r) => r.id);
  if (rules.length === 0) return { is: 'notChecked', why: 'noRule' };
  const missing = didntRun(a).filter((id) => rules.includes(id));
  return missing.length > 0
    ? { is: 'notChecked', why: 'didntRun', rules: missing }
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
export const answered = (answers: Answers) => CRITERIA.filter((c) => answers[c.id]).length;

export const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** Answers “how bad is it?” in words, because there is no score. */
export function headline(a: Audit, answers: Answers): string {
  if (a.ended === 'again') return 'This audit can’t be used';
  if (a.rules.length === 0) return 'The checks didn’t start';
  const rows = rowsOf(a, answers);
  const bySoftware = problemsBySoftware(a);
  const byPerson = rows.filter((r) => r.state.is === 'found' && r.state.answer).length;
  const open = inPile(rows, 'ask').length + inPile(rows, 'notChecked').length;
  const inCriteria = rows.filter(
    (r) => r.state.is === 'found' && r.state.findings.length > 0,
  ).length;
  const software =
    bySoftware === 0
      ? `nothing${complete(a) ? '' : ', but not every check ran'}`
      : `${many(bySoftware, 'problem', 'problems')} in ${many(inCriteria, 'criterion', 'criteria')}`;
  const person = byPerson === 0 ? '' : `, and a person found ${byPerson}`;
  const rest =
    open === 0
      ? 'A person has answered the rest.'
      : `${many(open, 'question is', 'questions are')} still open.`;
  return `Software found ${software}${person}. ${rest}`;
}

/** Control characters and marks that turn the direction of text have no place in a name or a note. */
const UNSEEN = /[\p{Bidi_Control}\u200B\u2060\uFEFF]|(?!\n)\p{Cc}/gu;
export const plain = (text: string, most: number) => text.replace(UNSEEN, '').trim().slice(0, most);

export interface Draft {
  readonly is: Answer['is'] | null;
  readonly by: string;
  readonly note: string;
}
export type Missing = Readonly<Partial<Record<'is' | 'by' | 'note', string>>>;

/** Turns what a person typed into an answer, or says what is missing. */
export function sign(
  draft: Draft,
  on: string,
): { readonly answer: Answer } | { readonly missing: Missing } {
  const by = plain(draft.by, 80);
  const note = plain(draft.note, 1000);
  if (draft.is && by && note) return { answer: { is: draft.is, by, on, note } };
  return {
    missing: {
      ...(draft.is ? {} : { is: 'Choose an answer first.' }),
      ...(note ? {} : { note: 'Say in a few words what you looked at.' }),
      ...(by ? {} : { by: 'Add your name, so others know who looked.' }),
    },
  };
}

export const withAnswer = (all: Answers, id: CriterionId, answer: Answer): Answers => ({
  ...all,
  [id]: answer,
});
export const withoutAnswer = (all: Answers, id: CriterionId): Answers =>
  Object.fromEntries(Object.entries(all).filter(([key]) => key !== id));
