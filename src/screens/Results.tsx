import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Listener, Session } from '../audit/receive';
import type { CriterionId } from '../criteria';
import {
  answered,
  complete,
  didntRun,
  endAudit,
  goodPractice,
  headline,
  inPile,
  many,
  rowsOf,
  withAnswer,
  withoutAnswer,
} from '../domain';
import type { Answer, Answers, Audit, Draft, Finding, Pile, Row } from '../domain';
import { Button, Heading, Note, useAnnounce, useKeepFocus, useNotify } from '../system';
import { hiddenOn } from '../samples';
import type { Held } from '../useAudits';
import { FindingBody, Group, Item, RowBadge, ShowOnPage, elementOf } from './List';
import { PagePanel } from './PagePanel';
import type { Mark } from './PagePanel';
import { PILES, Piles } from './Piles';
import { Question } from './Question';
import { SampleHint } from './SampleHint';

/** An id without dots, so it can stand in a selector. */
const keyId = (key: string) => key.replaceAll('.', '-');

const markOf = (f: Finding, tone: Mark['tone']): Mark => ({
  ref: f.place.ref,
  at: f.place.at,
  tone,
});

/** Why the audit isn’t complete. Without this line, a short list of problems would look like good news. */
function Incomplete({ audit }: { audit: Audit }) {
  const missing = didntRun(audit).length;
  if (audit.ended === 'again')
    return (
      <Note tone="stopped">
        The page loaded a second time, so its results were thrown away. All 55 count as not checked.
      </Note>
    );
  if (audit.rules.length === 0)
    return (
      <Note tone="stopped">
        The checks never answered, so nothing is known about this page. Load this tool again, then
        try once more.
      </Note>
    );
  if (missing === 0) return null;
  return (
    <Note tone="stopped">
      {audit.ended === 'time' && 'Stopped after 20 seconds. '}
      {audit.ended === 'stopped' && 'Stopped by you. '}
      {many(missing, 'check', 'checks')} of {audit.rules.length} didn’t run, and what they would
      have looked at counts as not checked.
    </Note>
  );
}

export interface ResultsProps {
  held: Held;
  name: string;
  onName: (name: string) => void;
  changeAudit: (id: string, next: (a: Audit) => Audit) => void;
  changeAnswers: (id: string, next: (a: Answers) => Answers) => void;
  /** Buttons for the whole audit. */
  actions: ReactNode;
}

export function Results({ held, name, onName, changeAudit, changeAnswers, actions }: ResultsProps) {
  const { audit, answers } = held;
  const id = audit.id;
  const area = useRef<HTMLDivElement>(null);
  const session = useRef<Session>(null);
  const notify = useNotify();
  const announce = useAnnounce();
  // Undefined means nobody has chosen yet, so the first finding opens by itself.
  const [chosenPile, setPile] = useState<Pile>();
  const [chosenItem, setItem] = useState<string | null>();
  const [chosenMark, setMark] = useState<Mark | null>();
  const [drafts, setDrafts] = useState<Partial<Record<CriterionId, Omit<Draft, 'by'>>>>({});
  // Once somebody has followed the hint, its place goes to the question. The questions themselves say “look here”.
  const [hinted, setHinted] = useState(false);
  useKeepFocus(area, ['.list__title']);

  const running = audit.ended === null;
  const rows = rowsOf(audit, answers);
  const hidden = running ? [] : hiddenOn(audit.source);
  const asks = hidden.flatMap((p) => (p.criterion ? [p.criterion] : []));
  const fullest = (['found', 'ask', 'notChecked'] as const).find((p) => inPile(rows, p).length > 0);
  const pile = chosenPile ?? fullest ?? 'checked';
  const top = running || pile !== 'found' ? undefined : inPile(rows, 'found')[0];
  const first = top?.state.is === 'found' ? top.state.findings[0] : undefined;
  const firstItem = top && first ? `${top.criterion.id}-${first.id}` : null;
  const item = chosenItem === undefined ? firstItem : chosenItem;
  const mark = chosenMark === undefined ? (first ? markOf(first, 'check') : null) : chosenMark;

  const [on] = useState<Listener>(() => ({
    begun: (axe, rules, seen) => changeAudit(id, (a) => ({ ...a, axe, rules, seen })),
    results: (ran) => changeAudit(id, (a) => ({ ...a, ran: [...a.ran, ...ran] })),
    blocked: (blocked) => changeAudit(id, (a) => ({ ...a, blocked })),
    place: () => undefined,
    ended: (how) => {
      changeAudit(id, (a) => endAudit(a, how));
      announce(how === 'done' ? 'The audit is done.' : 'The audit ended early.');
    },
  }));
  const [onSession] = useState(() => (s: Session | null) => {
    session.current = s;
  });

  const choosePile = (next: Pile) => {
    setPile(next);
    setItem(null);
    setMark(null);
  };
  const toggle = (key: string, next: Mark | null) => {
    setItem(item === key ? null : key);
    setMark(item === key ? null : next);
  };
  const openQuestion = (c: CriterionId) => {
    const row = rows.find((r) => r.criterion.id === c);
    if (!row) return;
    setHinted(true);
    setPile(row.state.is);
    setItem(`${c}-question`);
    setMark(null);
    // The list has to be drawn before focus can go to the question.
    requestAnimationFrame(() => {
      const el = document.getElementById(`head-${keyId(`${c}-question`)}`);
      el?.focus();
      el?.scrollIntoView({ block: 'center' });
    });
  };
  const answer = (c: CriterionId, a: Answer) => {
    const n = answered(withAnswer(answers, c, a));
    changeAnswers(id, (all) => withAnswer(all, c, a));
    setItem(null);
    setMark(null);
    notify({
      tone: 'person',
      icon: 'yourTurn',
      text: `Answer added to ${c}. ${n} of 55 answered.`,
      undo: () => changeAnswers(id, (all) => withoutAnswer(all, c)),
    });
  };

  const question = (row: Row, title: ReactNode) => {
    const c = row.criterion.id;
    const key = `${c}-question`;
    const unsure = 'unsure' in row.state ? row.state.unsure : [];
    return (
      <Item
        key={key}
        id={keyId(key)}
        open={item === key}
        tone={PILES[row.state.is].tone}
        tip="Opens the question, and shows where to look"
        title={title}
        sub={<RowBadge row={row} lookHere={asks.includes(c)} />}
        onToggle={() => toggle(key, null)}
      >
        <Question
          audit={audit}
          id={c}
          unsure={unsure}
          answer={answers[c]}
          draft={{ is: null, note: '', ...drafts[c], by: name }}
          mark={mark}
          onDraft={({ by, ...rest }) => {
            onName(by);
            setDrafts((d) => ({ ...d, [c]: rest }));
          }}
          onMark={setMark}
          tell={hidden.find((p) => p.criterion === c)?.what}
          onAnswer={(a) => answer(c, a)}
          onTakeBack={() => changeAnswers(id, (all) => withoutAnswer(all, c))}
        />
      </Item>
    );
  };

  const finding = (f: Finding, c: CriterionId | null) => {
    const key = `${c ?? 'practice'}-${f.id}`;
    return (
      <Item
        key={key}
        id={keyId(key)}
        open={item === key}
        tone="check"
        tip="Shows it on the page and in the code"
        title={f.title}
        sub={<code>{elementOf(audit, f)}</code>}
        onToggle={() => toggle(key, markOf(f, 'check'))}
      >
        <FindingBody audit={audit} finding={f} />
        <ShowOnPage />
      </Item>
    );
  };

  const listed = inPile(rows, pile);
  const practice = goodPractice(audit);
  return (
    <div className="stack stack--l" ref={area}>
      <header className="stack stack--s">
        <h1>{running ? 'Checking the page' : headline(audit, answers)}</h1>
        <p className="muted">
          {audit.name}. {audit.date}
          {audit.axe && `, with axe-core ${audit.axe}`}.
        </p>
        {running ? (
          <div className="row">
            <label className="running">
              <span className="small">
                {audit.ran.length} of {audit.rules.length || '…'} checks done
              </span>
              <progress max={audit.rules.length || 1} value={audit.ran.length} />
            </label>
            <Button
              icon="stop"
              tip="Stops after the check that is running now, and keeps what was found"
              onClick={() => session.current?.stop()}
            >
              Stop here
            </Button>
          </div>
        ) : (
          <div className="row">{actions}</div>
        )}
      </header>
      {!running && <Incomplete audit={audit} />}
      {asks.length > 0 && !hinted && <SampleHint asks={asks} onAsk={openQuestion} />}
      {!running && (
        <Piles
          rows={rows}
          answers={answered(answers)}
          everyCheckRan={complete(audit)}
          chosen={pile}
          onChoose={choosePile}
        />
      )}
      <div className="work" data-running={running || undefined}>
        {!running && (
          <section className="stack list" aria-labelledby="list-title">
            <Heading level={2} icon={PILES[pile].icon} tone={PILES[pile].tone}>
              <span id="list-title" className="list__title" tabIndex={-1}>
                {PILES[pile].title}
              </span>
            </Heading>
            {listed.length === 0 && pile !== 'found' && <p className="muted">Nothing here yet.</p>}
            {listed.length === 0 && pile === 'found' && (
              <p className="muted">
                {complete(audit)
                  ? 'Software found nothing. That says little: it can look at only some of the 55, and it can’t tell whether words are true.'
                  : 'Not every check ran, so nobody knows what would be here.'}
              </p>
            )}
            <ul className={pile === 'found' ? 'groups' : 'items'}>
              {listed.map((row) =>
                row.state.is === 'found' ? (
                  <Group key={row.criterion.id} {...row.criterion}>
                    {row.state.findings.map((f) => finding(f, row.criterion.id))}
                    {question(
                      row,
                      row.state.answer ? 'A person found a problem' : 'The question for a person',
                    )}
                  </Group>
                ) : (
                  question(
                    row,
                    <>
                      <span className="num">{row.criterion.id}</span> {row.criterion.name}
                    </>,
                  )
                ),
              )}
            </ul>
            {pile === 'found' && practice.length > 0 && (
              <div className="stack stack--s">
                <h3>Good practice</h3>
                <p className="small muted">
                  Useful to repair, but no criterion asks for it. It isn’t counted above.
                </p>
                <ul className="items">{practice.map((f) => finding(f, null))}</ul>
              </div>
            )}
          </section>
        )}
        <PagePanel
          held={held}
          mark={mark}
          on={on}
          onSession={onSession}
          onBack={() => {
            const find = (what: string) => area.current?.querySelector<HTMLElement>(what);
            (find('.item[data-open] .item__head') ?? find('.list__title'))?.focus();
          }}
        />
      </div>
    </div>
  );
}
