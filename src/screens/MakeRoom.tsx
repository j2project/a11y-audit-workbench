import { useState } from 'react';
import { answered, begunIn } from '../answers';
import { many } from '../domain';
import { saveFile } from '../save';
import { Button, Dialog } from '../system';
import { MOST_AUDITS } from '../useAudits';
import type { Held } from '../useAudits';

/** Asks before somebody’s answers go. The report can be saved first, and it holds what was only begun too. */
export function MakeRoom({
  oldest,
  onKeep,
  onRemove,
}: {
  oldest: Held | null;
  onKeep: () => void;
  onRemove: () => void;
}) {
  const [saved, setSaved] = useState('');
  // The dialog fades for a moment after it closes, and its words have to stay that long.
  const [shown, setShown] = useState(oldest);
  if (oldest && oldest !== shown) {
    setShown(oldest);
    setSaved('');
  }
  if (!shown) return null;
  const answers = answered(shown.answers);
  const begun = begunIn(shown.drafts).length;
  const work = [
    ...(answers ? [many(answers, 'answer', 'answers')] : []),
    ...(begun ? [many(begun, 'half-written answer', 'half-written answers')] : []),
  ].join(' and ');
  return (
    <Dialog
      title="Remove the oldest audit?"
      icon="record"
      tone="stopped"
      open={oldest !== null}
      onClose={onKeep}
      footer={
        <>
          <Button tip="Closes this. No new audit starts, and nothing is removed" onClick={onKeep}>
            Keep it
          </Button>
          <Button
            icon="play"
            tip="Removes that audit with its answers, and starts the new one"
            onClick={onRemove}
          >
            Remove it and audit
          </Button>
          <Button
            variant="primary"
            icon="note"
            tip="Hands a web page with its findings, answers and notes to your browser"
            onClick={() => setSaved(saveFile(shown, 'html'))}
          >
            Save its report
          </Button>
        </>
      }
    >
      <p>
        This tab keeps {MOST_AUDITS} audits, and somebody has worked on each of them. Before a new
        one can start, the oldest has to go.
      </p>
      <p>
        “{shown.audit.name}”, audit {shown.number}, has {work}. Once it’s removed, nothing brings
        that back.
      </p>
      <p role="status">{saved}</p>
    </Dialog>
  );
}
