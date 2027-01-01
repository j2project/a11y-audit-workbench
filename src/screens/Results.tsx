import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Listener, Session } from '../audit/receive';
import { answered, takeBack, withAnswer, withDraft } from '../answers';
import type { Answer } from '../answers';
import type { CriterionId } from '../criteria';
import {
  elementOf,
  endAudit,
  goodPractice,
  headline,
  inPile,
  rowsOf,
  undecidedPractice,
  whyIncomplete,
  whyUnknown,
} from '../domain';
import type { Audit, Finding, Pile, Row } from '../domain';
import { Button, Heading, useAnnounce, useKeepFocus, useNotify } from '../system';
import { hiddenOn } from '../samples';
import type { Held } from '../useAudits';
import { FindingBody, Group, Item, RowBadge, ShowOnPage } from './List';
import { Notes } from './Notes';
import { PagePanel } from './PagePanel';
import type { Mark } from './PagePanel';
import { PILES, Piles } from './Piles';
import { Question, Unsure } from './Question';
import { SampleHint } from './SampleHint';

/** An id without dots, so it can stand in a selector. */
const keyId = (key: string) => key.replaceAll('.', '-');

const markOf = (f: Finding, tone: Mark['tone']): Mark => ({ ...f.place, tone });

/** What the question says under “Found”, after its criterion, because there can be eleven of them in one list. */
const ROW_WORDS: Readonly<Record<Answer['is'], string>> = {
  problem: 'a person found a problem',
  noProblem: 'a person saw no problem, and software found one',
  doesntApply: 'a person says it doesn’t apply, and software found a problem',
};

export interface ResultsProps {
  held: Held;
  name: string;
  onName: (name: string) => void;
  changeAudit: (id: string, next: (a: Audit) => Audit) => void;
  change: (id: string, next: (held: Held) => Held) => void;
  /** Buttons for the whole audit. */
  actions: ReactNode;
}

export function Results({ held, name, onName, changeAudit, change, actions }: ResultsProps) {
  const { audit, answers, drafts } = held;
  const id = audit.id;
  const area = useRef<HTMLDivElement>(null);
  const session = useRef<Session>(null);
  const notify = useNotify();
  const announce = useAnnounce();
  // Undefined means nobody has chosen yet, so the first finding opens by itself.
  const [chosenPile, setPile] = useState<Pile>();
  const [chosenItem, setItem] = useState<string | null>();
  const [chosenMark, setMark] = useState<Mark | null>();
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
    begun: (begun) => changeAudit(id, (a) => ({ ...a, ...begun })),
    results: (ran) => changeAudit(id, (a) => ({ ...a, ran: [...a.ran, ...ran] })),
    blocked: (blocked, blockedCount) => changeAudit(id, (a) => ({ ...a, blocked, blockedCount })),
    place: () => undefined,
    ended: (how) => changeAudit(id, (a) => endAudit(a, how)),
  }));
  // Somebody who can’t see the headline appear hears it, with the reason when the audit ended early. Once for each end.
  const told = useRef<Audit['ended']>(null);
  useEffect(() => {
    if (audit.ended === told.current) return;
    told.current = audit.ended;
    const why = whyIncomplete(audit);
    announce(`${headline(audit, answers)}${why ? ` ${why}` : ''}`);
  }, [audit, answers, announce]);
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
    const n = answered(withAnswer(held, c, a).answers);
    change(id, (h) => withAnswer(h, c, a));
    setItem(null);
    setMark(null);
    notify({
      tone: 'person',
      icon: 'yourTurn',
      text: `Answer added to ${c}. ${n} of 55 answered.`,
      undo: () => change(id, (h) => takeBack(h, c)),
    });
  };
  const openAgain = (c: CriterionId) => {
    const old = answers[c];
    if (!old) return;
    if (!name) onName(old.by);
    change(id, (h) => takeBack(h, c));
    notify({
      tone: 'person',
      icon: 'undo',
      text: `Answer to ${c} taken back. Its note is in the form again. ${answered(answers) - 1} of 55 answered.`,
      undo: () => change(id, (h) => withAnswer(h, c, old)),
    });
  };

  const question = (row: Row, title: ReactNode) => {
    const c = row.criterion.id;
    const key = `${c}-question`;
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
          unsure={row.state.unsure}
          answer={answers[c]}
          draft={{ is: null, note: '', ...drafts[c], by: name }}
          mark={mark}
          onDraft={({ by, ...rest }) => {
            onName(by);
            change(id, (h) => withDraft(h, c, rest));
          }}
          onMark={setMark}
          tell={hidden.find((p) => p.criterion === c)?.what}
          onAnswer={(a) => answer(c, a)}
          onTakeBack={() => openAgain(c)}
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
        title={
          <>
            {f.title}
            <span className="vh">, {c ?? 'good practice'}</span>
          </>
        }
        sub={
          <>
            {f.of > 1 && (
              <span>
                Place {f.nth} of {f.of}{' '}
              </span>
            )}
            <code>{elementOf(audit, f, 120)}</code>
          </>
        }
        onToggle={() => toggle(key, markOf(f, 'check'))}
      >
        <FindingBody audit={audit} finding={f} />
        <ShowOnPage />
      </Item>
    );
  };

  const listed = inPile(rows, pile);
  const practice = goodPractice(audit);
  const unsurePractice = undecidedPractice(audit);
  const unknown = whyUnknown(audit);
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
      {!running && <Notes audit={audit} />}
      {asks.length > 0 && !hinted && <SampleHint asks={asks} onAsk={openQuestion} />}
      {!running && (
        <Piles
          rows={rows}
          answers={answered(answers)}
          unknown={unknown}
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
                {unknown
                  ? `${unknown} So nobody knows what would be here.`
                  : 'Software found nothing. That says little: it can look at only some of the 55, and it can’t tell whether words are true.'}
              </p>
            )}
            <ul className={pile === 'found' ? 'groups' : 'items'}>
              {listed.map((row) =>
                row.state.is === 'found' ? (
                  <Group key={row.criterion.id} {...row.criterion}>
                    {row.state.findings.map((f) => finding(f, row.criterion.id))}
                    {question(
                      row,
                      `${row.criterion.id}: ${row.state.answer ? ROW_WORDS[row.state.answer.is] : 'the question for a person'}`,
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
            {pile === 'found' && practice.length + unsurePractice.count > 0 && (
              <div className="stack stack--s">
                <h3>Good practice</h3>
                <p className="small muted">
                  Useful to repair, but no criterion asks for it. It isn’t counted above.
                </p>
                <ul className="items">{practice.map((f) => finding(f, null))}</ul>
                <Unsure audit={audit} unsure={unsurePractice} mark={mark} onMark={setMark} />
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
