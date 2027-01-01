import { CRITERIA } from './criteria';
import type { CriterionId } from './criteria';

/** Every answer of a person has a name, a date and a note. There is no way to build one without them. */
export interface Signed {
  readonly by: string;
  readonly on: string;
  readonly note: string;
}
export type Answer = Signed & { readonly is: 'noProblem' | 'problem' | 'doesntApply' };
export type Answers = Readonly<Partial<Record<CriterionId, Answer>>>;

export const answered = (answers: Answers) => CRITERIA.filter((c) => answers[c.id]).length;

/** Control characters and marks that turn the direction of text have no place in a name or a note. */
const UNSEEN = /[\p{Bidi_Control}\u200B\u2060\uFEFF]|(?!\n)\p{Cc}/gu;
export const plain = (text: string, most: number) => text.replace(UNSEEN, '').trim().slice(0, most);

/** What somebody has begun to write. It stays with the audit it was written for. */
export interface Begun {
  readonly is: Answer['is'] | null;
  readonly note: string;
}
export type Drafts = Readonly<Partial<Record<CriterionId, Begun>>>;
export type Draft = Begun & { readonly by: string };
export type Missing = Readonly<Partial<Record<'is' | 'by' | 'note', string>>>;

/** An empty form that somebody only looked at isn’t work that could get lost. */
export const begunIn = (drafts: Drafts) =>
  CRITERIA.flatMap((criterion) => {
    const draft = drafts[criterion.id];
    return draft && (draft.is || draft.note.trim()) ? [{ criterion, draft }] : [];
  });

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

/** What a person did with the questions of one audit. It’s lost when the audit goes. */
export interface Work {
  readonly answers: Answers;
  readonly drafts: Drafts;
}

export const hasWork = ({ answers, drafts }: Work) =>
  answered(answers) + begunIn(drafts).length > 0;

const without = (all: object, id: CriterionId) =>
  Object.fromEntries(Object.entries(all).filter(([key]) => key !== id));

export const withDraft = <W extends Work>(work: W, id: CriterionId, draft: Begun): W => ({
  ...work,
  drafts: { ...work.drafts, [id]: draft },
});
export const withAnswer = <W extends Work>(work: W, id: CriterionId, answer: Answer): W => ({
  ...work,
  answers: { ...work.answers, [id]: answer },
  drafts: without(work.drafts, id),
});
/** The words go back into the form, so nobody has to write them twice. */
export const takeBack = <W extends Work>(work: W, id: CriterionId): W => {
  const answer = work.answers[id];
  if (!answer) return work;
  const { is, note } = answer;
  return withDraft({ ...work, answers: without(work.answers, id) }, id, { is, note });
};
