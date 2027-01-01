import { useId, useState } from 'react';
import { MOST } from '../audit/places';
import { compare } from '../compare';
import type { WhyNot } from '../compare';
import { elementOf, inOrder, many } from '../domain';
import type { Audit, Finding } from '../domain';
import { Button, Heading, Note, StateMessage } from '../system';
import type { IconName, Tone } from '../system';
import { labelOf } from '../useAudits';
import type { Held } from '../useAudits';

const WHY: Readonly<Record<WhyNot, string>> = {
  didntRun: 'The check didn’t run this time.',
  undecided: 'The check couldn’t decide this time, here or at a place that could be this element.',
  outOfReach: 'More of the page is out of reach for the checks than before, so it can be there.',
  cutOff: 'The check found too many places this time to list them all.',
};

function Column({
  title,
  text,
  icon,
  tone,
  audit,
  findings,
  why,
}: {
  title: string;
  text: string;
  icon: IconName;
  tone: Tone;
  audit: Audit;
  findings: readonly Finding[];
  /** One more line for some of them. */
  why?: (f: Finding) => string | undefined;
}) {
  return (
    <section className="j-card stack compare__col" data-tone={tone}>
      <Heading level={2} icon={icon} tile tone={tone} sub={text}>
        {findings.length} {title}
      </Heading>
      <ul className="stack stack--s">
        {inOrder(findings).map((f) => (
          <li key={f.id} className="compare__item">
            <span>
              <span className="num">{f.criteria.join(', ') || 'Good practice:'} </span>
              {f.title}
            </span>
            <code className="small">{elementOf(audit, f, 120)}</code>
            {why?.(f) && <span className="small muted">{why(f)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Compares what software found in two audits. Answers of people belong to one page and aren’t compared. */
export function Compare({
  list,
  onAgain,
}: {
  list: readonly Held[];
  onAgain: (id: string) => void;
}) {
  const now = list.at(-1);
  const earlier = list.slice(0, -1);
  const [chosen, choose] = useState<string>();
  const before = earlier.find((h) => h.audit.id === chosen) ?? earlier.at(-1);
  const id = useId();
  if (!now || !before)
    return (
      <>
        <h1>Compare two audits</h1>
        <StateMessage
          icon="scale"
          title={now ? 'There is only one audit so far' : 'There is no audit yet'}
          level={2}
        >
          Audit a page, and audit it again after a repair. Then this place shows what was repaired,
          what is new, and what is still there.
        </StateMessage>
      </>
    );
  const c = compare(before.audit, now.audit);
  return (
    <div className="stack stack--l">
      <header className="stack stack--s">
        <h1>
          {c.repaired.length} repaired, {c.fresh.length} new, {c.still.length} still there
          {c.unknown.length > 0 && `, ${c.unknown.length} can’t be compared`}
        </h1>
        <p>
          Now: <strong>{labelOf(now)}</strong>
        </p>
        <div className="j-field compare__with">
          <label htmlFor={id}>Compared with</label>
          <select
            id={id}
            className="j-input"
            value={before.audit.id}
            onChange={(e) => choose(e.target.value)}
          >
            {earlier.map((h) => (
              <option key={h.audit.id} value={h.audit.id}>
                {labelOf(h)}
              </option>
            ))}
          </select>
          <Button
            icon="undo"
            tip="Opens the audit chosen here with its answers. The checks run once more"
            onClick={() => onAgain(before.audit.id)}
          >
            Go back to this audit
          </Button>
        </div>
      </header>
      {c.unknown.length > 0 && (
        <Note tone="stopped">
          {many(c.unknown.length, 'problem', 'problems')} from before can’t be compared, because
          this time nobody knows. That doesn’t mean repaired.
        </Note>
      )}
      {c.partly.length > 0 && (
        <Note tone="check">
          These checks failed in more than {MOST} places, and only the first {MOST} are compared:{' '}
          {c.partly.join(', ')}.
        </Note>
      )}
      {c.maybeOld.length > 0 && (
        <Note tone="check">
          {c.maybeOld.length} of the new ones may have been there before. That time the check didn’t
          run, couldn’t decide, or couldn’t reach all of the page.
        </Note>
      )}
      <div className="compare">
        <Column
          title="repaired"
          text="Found before, and not anymore"
          icon="check"
          tone="past"
          audit={before.audit}
          findings={c.repaired}
        />
        <Column
          title="new"
          text="Not found before"
          icon="flag"
          tone="stopped"
          audit={now.audit}
          findings={c.fresh}
        />
        <Column
          title="still there"
          text="Found both times"
          icon="lookCloser"
          tone="check"
          audit={now.audit}
          findings={c.still}
        />
        {c.unknown.length > 0 && (
          <Column
            title="can’t be compared"
            text="Found before, and this time nobody knows"
            icon="missing"
            tone="stopped"
            audit={before.audit}
            findings={c.unknown.map((u) => u.finding)}
            why={(f) => c.unknown.filter((u) => u.finding === f).map((u) => WHY[u.why])[0]}
          />
        )}
      </div>
      <Note tone="plain">
        This compares only what software found, by check and by place. An element that moved counts
        as new. Both have to be the same page, before and after. The tool can’t know that.
        “Repaired” means that the check ran and is quiet now: the element is different, hidden or
        gone. A person still has to look.
      </Note>
    </div>
  );
}
