import { useId, useState } from 'react';
import { MOST } from '../audit/places';
import { compare } from '../compare';
import type { Audit, Finding } from '../domain';
import { inOrder, many } from '../domain';
import { Button, Heading, Note, StateMessage } from '../system';
import type { IconName, Tone } from '../system';
import type { Held } from '../useAudits';
import { elementOf } from './List';

function Column({
  title,
  text,
  icon,
  tone,
  audit,
  findings,
}: {
  title: string;
  text: string;
  icon: IconName;
  tone: Tone;
  audit: Audit;
  findings: readonly Finding[];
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
            <code className="small">{elementOf(audit, f)}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}

const label = (h: Held) => `${h.audit.name}, ${h.audit.date}`;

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
        </h1>
        <p>
          Now: <strong>{label(now)}</strong>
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
                {label(h)}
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
          {many(c.unknown.length, 'problem', 'problems')} from before can’t be compared, because the
          check didn’t run this time or found too many places to list. That doesn’t mean repaired.
        </Note>
      )}
      {c.partly.length > 0 && (
        <Note tone="check">
          These checks failed in more than {MOST} places, and only the first {MOST} are compared:{' '}
          {c.partly.join(', ')}.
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
      </div>
      <Note tone="plain">
        This compares only what software found, by check and by place. An element that moved counts
        as new. Both have to be the same page, before and after. The tool can’t know that.
        “Repaired” means that the check is quiet now. A person still has to look.
      </Note>
    </div>
  );
}
