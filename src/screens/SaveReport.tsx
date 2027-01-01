import { useState } from 'react';
import { CRITERIA } from '../criteria';
import { answered, inPile, rowsOf } from '../domain';
import { NOT_A_CERTIFICATE, answersFile, reportHtml, reportText } from '../report';
import { Button, Dialog, useNotify } from '../system';
import type { Held } from '../useAudits';

/** Hands a file to the browser. Whether the person keeps it is up to them, so nobody is told “saved”. */
function offer(name: string, type: string, text: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  link.download = name;
  link.click();
  // The browser needs the address a moment longer than this click.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

const fileName = (name: string) =>
  `audit-${
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40) || 'page'
  }`;

export function SaveReport({ held: { audit, answers } }: { held: Held }) {
  const [open, setOpen] = useState(false);
  const notify = useNotify();
  const rows = rowsOf(audit, answers);
  const save = (ending: string, type: string, text: string) => {
    const name = `${fileName(audit.name)}.${ending}`;
    offer(name, type, text);
    setOpen(false);
    notify({ text: `Your browser got the file ${name}.`, icon: 'note' });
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
              onClick={() => save('answers.json', 'application/json', answersFile(audit, answers))}
            >
              Only the answers
            </Button>
            <Button
              icon="note"
              tip="A file for any text program"
              onClick={() => save('txt', 'text/plain', reportText(audit, answers))}
            >
              As plain text
            </Button>
            <Button
              variant="primary"
              icon="record"
              tip="A file that opens in any browser"
              onClick={() => save('html', 'text/html', reportHtml(audit, answers))}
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
