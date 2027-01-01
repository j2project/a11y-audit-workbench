import { useState } from 'react';
import { answered } from '../answers';
import { CRITERIA } from '../criteria';
import { inPile, rowsOf } from '../domain';
import { NOT_A_CERTIFICATE } from '../report';
import { saveFile } from '../save';
import { Button, Dialog, useNotify } from '../system';
import type { Held } from '../useAudits';

export function SaveReport({ held }: { held: Held }) {
  const { audit, answers } = held;
  const [open, setOpen] = useState(false);
  const notify = useNotify();
  const rows = rowsOf(audit, answers);
  const save = (ending: Parameters<typeof saveFile>[1]) => {
    const text = saveFile(held, ending);
    setOpen(false);
    notify({ text, icon: 'note' });
  };
  return (
    <>
      <Button
        variant="primary"
        icon="note"
        tip="Lets you choose a file: a web page, plain text, or only the answers"
        onClick={() => setOpen(true)}
      >
        Save the report
      </Button>
      <Dialog
        title="Save the report"
        icon="note"
        open={open}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button
              icon="edit"
              tip="A file with the 55 questions and the answers so far, for software to read"
              onClick={() => save('answers.json')}
            >
              Only the answers
            </Button>
            <Button icon="note" tip="A file for any text program" onClick={() => save('txt')}>
              As plain text
            </Button>
            <Button
              variant="primary"
              icon="record"
              tip="A file that opens in any browser"
              onClick={() => save('html')}
            >
              As a web page
            </Button>
          </>
        }
      >
        <p>
          The report starts with what wasn’t checked, because that is what people cut off least.
          Right now that is {inPile(rows, 'notChecked').length} of {CRITERIA.length}.
        </p>
        <p>
          {answered(answers)} of {CRITERIA.length} are answered by a person. Their names and notes
          go into the file, and so do pieces of the page’s code.
        </p>
        <p>{NOT_A_CERTIFICATE}</p>
      </Dialog>
    </>
  );
}
