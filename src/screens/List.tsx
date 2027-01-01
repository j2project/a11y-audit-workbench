import type { ReactNode } from 'react';
import { tagAt } from '../audit/places';
import type { CriterionId } from '../criteria';
import { moreOf, safeLink } from '../domain';
import type { Audit, Finding, Row } from '../domain';
import { QUESTIONS } from '../questions';
import { Badge, Button, Icon, Note, useTip } from '../system';
import type { Tone } from '../system';

/** One line of the list that opens in place. Only one is open at a time, so the page and the reading stay side by side. */
export function Item({
  id,
  open,
  tip,
  tone,
  title,
  sub,
  onToggle,
  children,
}: {
  id: string;
  open: boolean;
  tip: string;
  tone: Tone;
  title: ReactNode;
  sub?: ReactNode;
  onToggle: () => void;
  children: ReactNode;
}) {
  const t = useTip(tip);
  return (
    <li className="item" data-tone={tone} data-open={open || undefined} data-keep tabIndex={-1}>
      <button
        type="button"
        id={`head-${id}`}
        className="item__head"
        aria-expanded={open}
        aria-controls={open ? `item-${id}` : undefined}
        {...t.props}
        onClick={(e) => {
          t.hide();
          // A double-click would open it and close it again.
          if (e.detail < 2) onToggle();
        }}
      >
        <span className="item__title">
          <span>{title}</span>
          {sub && <span className="small muted item__sub">{sub}</span>}
        </span>
        <Icon name="chevron" size="s" />
      </button>
      {t.node}
      {open && (
        <div className="item__body" id={`item-${id}`}>
          {children}
        </div>
      )}
    </li>
  );
}

/** The group above says who is stopped. Here come the reason and the repair. */
export function FindingBody({ audit, finding }: { audit: Audit; finding: Finding }) {
  const link = safeLink(finding.link);
  const more = moreOf(audit, finding.rule);
  return (
    <div className="stack">
      <div className="stack stack--s">
        <h4 className="small">Why it was found</h4>
        <ul className="about-list small">
          {finding.why.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </div>
      <p>
        <strong>How to repair it:</strong> {finding.fix}
      </p>
      {finding.colorsMayDiffer && (
        <Note tone="check">
          Colors may differ from the real page, because its styles are missing.
        </Note>
      )}
      {more > 0 && (
        <p className="small muted">
          The same check found {more} more places. The list shows the first ones.
        </p>
      )}
      {link && (
        <p className="small">
          <a href={link} target="_blank" rel="noreferrer">
            More about this check
            <span className="vh"> (opens a new tab)</span>
          </a>{' '}
          <Icon name="external" size="s" />
        </p>
      )}
    </div>
  );
}

export const elementOf = (audit: Audit, f: Finding) =>
  f.place.at === null ? f.place.target : tagAt(audit.source, f.place.at, 120);

/** On a narrow screen the page stands below the list. On a wide one it is beside it, and this isn’t shown. */
export const ShowOnPage = () => (
  <Button
    className="item__go"
    icon="arrowRight"
    tip="Goes to the page, where it is marked"
    onClick={() => document.getElementById('page-title')?.focus()}
  >
    Show it on the page
  </Button>
);

/** What a row says before it is opened. */
export function RowBadge({ row, lookHere }: { row: Row; lookHere: boolean }) {
  const { state } = row;
  if (lookHere && (state.is === 'ask' || state.is === 'notChecked'))
    return <Badge tone="person">Look here</Badge>;
  if (state.is === 'ask' && state.unsure.length > 0)
    return <Badge tone="person">The check can’t decide</Badge>;
  if (state.is === 'notChecked' && state.why === 'didntRun')
    return <Badge tone="stopped">The check didn’t run</Badge>;
  return null;
}

export function Group({
  id,
  name,
  level,
  children,
}: {
  id: CriterionId;
  name: string;
  level: string;
  children: ReactNode;
}) {
  return (
    <li className="group">
      <h3>
        <span className="num">{id}</span> {name} <span className="small muted">level {level}</span>
      </h3>
      <p className="small muted">{QUESTIONS[id].who}</p>
      <ul className="items">{children}</ul>
    </li>
  );
}
