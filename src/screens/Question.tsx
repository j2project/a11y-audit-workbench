import { useId, useState } from 'react';
import { criterion } from '../criteria';
import type { CriterionId } from '../criteria';
import { sign } from '../domain';
import type { Answer, Audit, Draft, Finding, Missing } from '../domain';
import type { Seen } from '../audit/messages';
import { MOST, visible } from '../audit/places';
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
              onClick={() => onMark({ ref: s.ref, at: s.at, tone: 'person' })}
            >
              <span className="look__kind small">{KIND[s.kind]}</span>
              <span>
                {s.text ? `“${visible(s.text)}”` : NOTHING[s.kind]}
                {s.goes && `, goes to ${visible(s.goes)}`}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      {kinds.some((kind) => seen.filter((s) => s.kind === kind).length === MOST) && (
        <p className="small muted">
          The list ends after {MOST} of each kind. The page can have more, so go through it too.
        </p>
      )}
    </div>
  );
}

function Unsure({
  findings,
  mark,
  onMark,
}: {
  findings: readonly Finding[];
  mark: Mark | null;
  onMark: (mark: Mark) => void;
}) {
  const title = useId();
  if (findings.length === 0) return null;
  return (
    <div className="stack stack--s">
      <p className="small look__title" id={title}>
        The check couldn’t decide here
      </p>
      <ul className="look" aria-labelledby={title}>
        {findings.map((f) => (
          <li key={f.id}>
            <Button
              variant="quiet"
              icon="question"
              tip="Marks it on the page and in the code"
              aria-pressed={mark?.ref === f.place.ref}
              onClick={() => onMark({ ref: f.place.ref, at: f.place.at, tone: 'person' })}
            >
              {f.why[0] ?? f.title}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface QuestionProps {
  audit: Audit;
  id: CriterionId;
  unsure: readonly Finding[];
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
      {q.how === 'use' && (
        <Note tone="plain" icon="external">
          The page here can’t be used, only seen. Open it in a tab of its own for this one.
        </Note>
      )}
      <LookAt audit={audit} id={id} mark={p.mark} onMark={p.onMark} />
      <Unsure findings={p.unsure} mark={p.mark} onMark={p.onMark} />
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
              tip="Removes this answer, so the question is open again"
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
