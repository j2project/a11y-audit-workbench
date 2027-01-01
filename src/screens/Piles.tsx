import { CRITERIA } from '../criteria';
import { inPile } from '../domain';
import type { Pile, Row } from '../domain';
import { Icon, Progress, useTip } from '../system';
import type { IconName, Tone } from '../system';

interface Look {
  readonly title: string;
  readonly tone: Tone;
  readonly icon: IconName;
  /** “unknown” says why nobody knows whether there is something. */
  readonly text: (n: number, unknown: string | null) => string;
  readonly tip: string;
}

/** The three piles have the same size and stand side by side. What is behind a link doesn’t exist for most people. */
export const PILES: Readonly<Record<Pile, Look>> = {
  found: {
    title: 'Found',
    tone: 'check',
    icon: 'lookCloser',
    text: (n, unknown) => {
      if (n > 0) return 'Checks found a problem here.';
      return unknown ? `Nothing known. ${unknown}` : 'Nothing. That isn’t the same as fine.';
    },
    tip: 'Lists every problem, with its place on the page',
  },
  ask: {
    title: 'Ask a person',
    tone: 'person',
    icon: 'question',
    text: () => 'Software found nothing or can’t decide.',
    tip: 'Lists the questions that a person has to answer',
  },
  notChecked: {
    title: 'Not checked',
    tone: 'plain',
    icon: 'missing',
    text: () => 'No check looked at these. Nobody knows.',
    tip: 'Lists what no software looked at, with a question for each',
  },
  checked: {
    title: 'Checked by a person',
    tone: 'supported',
    icon: 'yourTurn',
    text: () => 'Somebody looked and signed with a name.',
    tip: 'Lists the answers, with name, date and note',
  },
};

function PileButton({
  pile,
  count,
  unknown,
  chosen,
  onChoose,
}: {
  pile: Pile;
  count: number;
  chosen: boolean;
  unknown: string | null;
  onChoose: (pile: Pile) => void;
}) {
  const look = PILES[pile];
  const t = useTip(look.tip);
  return (
    <>
      <button
        type="button"
        className="pile"
        data-tone={pile === 'checked' && count === 0 ? 'plain' : look.tone}
        data-pile={pile}
        aria-pressed={chosen}
        {...t.props}
        onClick={(e) => {
          t.hide();
          // The second half of a double-click on something that stood here a moment ago.
          if (e.detail < 2) onChoose(pile);
        }}
      >
        <Icon name={look.icon} />
        <span className="pile__count num">{count}</span>
        <span className="pile__title">{look.title}</span>
        <span className="pile__text small">{look.text(count, unknown)}</span>
      </button>
      {t.node}
    </>
  );
}

export function Piles({
  rows,
  answers,
  unknown,
  chosen,
  onChoose,
}: {
  rows: readonly Row[];
  answers: number;
  unknown: string | null;
  chosen: Pile;
  onChoose: (pile: Pile) => void;
}) {
  const count = (pile: Pile) => inPile(rows, pile).length;
  return (
    <section className="stack stack--s" aria-labelledby="piles-title">
      <h2 id="piles-title" className="piles__title">
        WCAG 2.2 asks {CRITERIA.length} things of a page. This is where each one stands.
      </h2>
      <div className="piles">
        {(['found', 'ask', 'notChecked'] as const).map((pile) => (
          <PileButton
            key={pile}
            pile={pile}
            count={count(pile)}
            unknown={unknown}
            chosen={chosen === pile}
            onChoose={onChoose}
          />
        ))}
      </div>
      <div className="answered">
        <PileButton
          pile="checked"
          count={count('checked')}
          unknown={unknown}
          chosen={chosen === 'checked'}
          onChoose={onChoose}
        />
        <Progress done={answers} total={CRITERIA.length} noun="answered by a person" />
      </div>
    </section>
  );
}
