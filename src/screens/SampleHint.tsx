import { criterion } from '../criteria';
import type { CriterionId } from '../criteria';
import type { Audit } from '../domain';
import { SAMPLES } from '../samples';
import { Button, Heading } from '../system';

const sampleOf = (audit: Audit) =>
  Object.values(SAMPLES).find((s) => s.source === audit.source && audit.ended === 'done');

/** What to press next, for the samples only. */
export function SampleNext({
  audit,
  canCompare,
  onRepaired,
  onCompare,
}: {
  audit: Audit;
  canCompare: boolean;
  onRepaired: () => void;
  onCompare: () => void;
}) {
  const sample = sampleOf(audit);
  if (sample?.id === 'flawed')
    return (
      <Button
        icon="play"
        tip="Checks the same page without its mistakes. Then you can compare the two"
        onClick={onRepaired}
      >
        Audit the repaired page
      </Button>
    );
  if (sample?.id !== 'repaired' || !canCompare) return null;
  return (
    <Button
      icon="scale"
      tip="Shows what was repaired, what is new, and what is still there"
      onClick={onCompare}
    >
      Compare with the audit before
    </Button>
  );
}

/** The page that looks fine is the reason this tool exists. So its result says where to look. */
export function SampleHint({
  asks,
  onAsk,
}: {
  asks: readonly CriterionId[];
  onAsk: (id: CriterionId) => void;
}) {
  return (
    <section className="j-card stack" aria-labelledby="hint-title">
      <Heading level={2} icon="yourTurn" tone="person" sub="Each question leads to one of them.">
        <span id="hint-title">Three things on this page stop people, and no check sees them</span>
      </Heading>
      <div className="row">
        {asks.map((id) => (
          <Button
            key={id}
            icon="question"
            tip="Opens this question, and shows where to look"
            onClick={() => onAsk(id)}
          >
            {id} {criterion(id)?.name}
            <span className="vh"> (opens the question)</span>
          </Button>
        ))}
      </div>
    </section>
  );
}
