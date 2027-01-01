import { useId, useState } from 'react';
import { criterion } from '../criteria';
import type { CriterionId } from '../criteria';
import { sign } from '../answers';
import type { Answer, Draft, Missing } from '../answers';
import { elementOf, many } from '../domain';
import type { Audit, Undecided } from '../domain';
import type { Seen } from '../audit/messages';
import { visible } from '../audit/places';
import { QUESTIONS } from '../questions';
import { ANSWER_WORDS } from '../report';
import { Badge, Button, Choices, Icon, More, Note, TextField } from '../system';
import { ShowOnPage } from './List';
import type { Mark } from './PagePanel';

const OPTIONS = [
  { key: 'noProblem', label: 'Yes, no problem seen' },
  { key: 'problem', label: 'No, I found a problem' },
  { key: 'doesntApply', label: 'The page has nothing like that' },
] as const;

/** What a screen reader gets when there are no words. An empty text can be right, so this doesn’t judge. */
const NOTHING: Readonly<Record<Seen['kind'], string>> = {
  picture: '(empty, so a screen reader skips it)',
  link: '(no name)',
  heading: '(no words)',
  field: '(no label)',
  button: '(no name)',
  title: '(no title)',
  language: '(no language named)',
};
const KIND: Readonly<Record<Seen['kind'], string>> = {
  picture: 'Picture',
  link: 'Link',
  heading: 'Heading',
  field: 'Field',
  button: 'Button',
  title: 'Title',
  language: 'Language',
};

/** What the software reads at each place. A person compares it with what they see. */
function LookAt({
  audit,
  id,
  mark,
  onMark,
}: {
  audit: Audit;
  id: CriterionId;
  mark: Mark | null;
  onMark: (mark: Mark) => void;
}) {
  const title = useId();
  const kinds = QUESTIONS[id].shows ?? [];
  const seen = audit.seen.filter((s) => kinds.includes(s.kind));
  if (seen.length === 0) return null;
  const countOf = (kind: Seen['kind']) => audit.counts.find((c) => c.kind === kind)?.count ?? 0;
  const listed = (kind: Seen['kind'], end = seen.length) =>
    seen.slice(0, end).filter((s) => s.kind === kind).length;
  return (
    <div className="stack stack--s">
      <p className="small look__title" id={title}>
        What the code says. Press one to see it on the page
      </p>
      <ul className="look" aria-labelledby={title}>
        {seen.map((s, i) => (
          <li key={i}>
            <Button
              variant="quiet"
              tip="Marks it on the page and in the code"
              aria-pressed={mark?.ref === s.ref}
              onClick={() => onMark({ ref: s.ref, at: s.at, inside: s.inside, tone: 'person' })}
            >
              <span className="look__kind small">
                {KIND[s.kind]}
                {countOf(s.kind) > 1 && ` ${listed(s.kind, i + 1)}`}
              </span>
              <span>
                {s.text ? `“${visible(s.text)}”` : NOTHING[s.kind]}
                {s.goes && `, goes to ${visible(s.goes)}`}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      {kinds
        .filter((kind) => countOf(kind) > listed(kind))
        .map((kind) => (
          <p key={kind} className="small muted">
            {KIND[kind]}: the list shows the first {listed(kind)} of {countOf(kind)}. Go through the
            page for the others.
          </p>
        ))}
    </div>
  );
}

/** Places that the checks couldn’t decide about, with their full number. */
export function Unsure({
  audit,
  unsure: { places, count },
  mark,
  onMark,
}: {
  audit: Audit;
  unsure: Undecided;
  mark: Mark | null;
  onMark: (mark: Mark) => void;
}) {
  const title = useId();
  if (count === 0) return null;
  return (
    <div className="stack stack--s">
      <p className="small look__title" id={title}>
        Software couldn’t decide at {many(count, 'place', 'places')}. Press one to see it
      </p>
      <ul className="look" aria-labelledby={title}>
        {places.map((f) => (
          <li key={f.id}>
            <Button
              variant="quiet"
              icon="question"
              tip="Marks it on the page and in the code"
              aria-pressed={mark?.ref === f.place.ref}
              onClick={() => onMark({ ...f.place, tone: 'person' })}
            >
              <span>
                {f.of > 1 && `Place ${f.nth} of ${f.of}: `}
                {f.why[0] ?? f.title} <code className="small">{elementOf(audit, f, 120)}</code>
              </span>
            </Button>
          </li>
        ))}
      </ul>
      {count > places.length && (
        <p className="small muted">
          The list shows the first {places.length}. There are {count - places.length} more.
        </p>
      )}
    </div>
  );
}

export interface QuestionProps {
  audit: Audit;
  id: CriterionId;
  unsure: Undecided;
  answer: Answer | undefined;
  draft: Draft;
  mark: Mark | null;
  onDraft: (draft: Draft) => void;
  onMark: (mark: Mark) => void;
  onAnswer: (answer: Answer) => void;
  onTakeBack: () => void;
  /** What is wrong here. Only for the samples, and closed until somebody asks for it. */
  tell: string | undefined;
}

export function Question(p: QuestionProps) {
  const { audit, id, answer, draft } = p;
  const q = QUESTIONS[id];
  const [missing, setMissing] = useState<Missing>({});
  const link = criterion(id)?.link;
  const set = (part: Partial<Draft>) => {
    p.onDraft({ ...draft, ...part });
    setMissing((m) => Object.fromEntries(Object.entries(m).filter(([k]) => !(k in part))));
  };
  return (
    <div className="stack question">
      <p className="question__ask">{q.ask}</p>
      <p className="small">
        <strong>Who is stopped:</strong> {q.who}
      </p>
      {q.except && (
        <p className="small">
          <strong>Doesn’t count:</strong> {q.except}
        </p>
      )}
      {q.how === 'use' && (
        <Note tone="plain" icon="external">
          The page here can’t be used, only seen. Open it in a tab of its own for this one.
        </Note>
      )}
      <LookAt audit={audit} id={id} mark={p.mark} onMark={p.onMark} />
      <Unsure audit={audit} unsure={p.unsure} mark={p.mark} onMark={p.onMark} />
      {p.mark && <ShowOnPage />}
      {p.tell && (
        <More title="Tell me what is wrong here" icon="info">
          <p>{p.tell}</p>
        </More>
      )}
      {answer ? (
        <div className="stack stack--s signed">
          <Badge tone="person">{ANSWER_WORDS[answer.is]}</Badge>
          <p>{answer.note}</p>
          <p className="small muted">
            {answer.by}, {answer.on}
          </p>
          <div>
            <Button
              key="back"
              icon="undo"
              tip="Opens the question again. Your note stays in the form"
              onClick={(e) => {
                if (e.detail < 2) p.onTakeBack();
              }}
            >
              Take this answer back
            </Button>
          </div>
        </div>
      ) : (
        <>
          <Choices
            legend="Your answer"
            options={OPTIONS}
            value={draft.is}
            onChange={(is) => set({ is })}
            error={missing.is}
          />
          <TextField
            label="What did you look at?"
            hint="A few words, so the next person can follow."
            value={draft.note}
            onChange={(note) => set({ note })}
            error={missing.note}
            multiline
          />
          <TextField
            label="Your name"
            hint="It stands in the report beside this answer."
            value={draft.by}
            onChange={(by) => set({ by })}
            error={missing.by}
          />
          <div>
            <Button
              key="add"
              variant="primary"
              icon="check"
              tip="Adds your answer to this audit, with your name and today’s date"
              onClick={() => {
                const signed = sign(
                  draft,
                  new Date().toLocaleDateString('en-US', { dateStyle: 'long' }),
                );
                if ('answer' in signed) p.onAnswer(signed.answer);
                else setMissing(signed.missing);
              }}
            >
              Add this answer
            </Button>
          </div>
        </>
      )}
      <p className="small">
        <a href={link} target="_blank" rel="noreferrer">
          The exact words of {id} at W3C
          <span className="vh"> (opens a new tab)</span>
        </a>{' '}
        <Icon name="external" size="s" />
      </p>
    </div>
  );
}
