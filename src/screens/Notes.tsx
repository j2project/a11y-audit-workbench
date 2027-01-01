import { whyIncomplete } from '../domain';
import type { Audit } from '../domain';
import { Note } from '../system';
import { unseen } from '../unseen';

/** Why an audit isn’t complete, and what no check looked at. Both stand open above the results, never behind a click. */
export function Notes({ audit }: { audit: Audit }) {
  const incomplete = whyIncomplete(audit);
  const parts = unseen(audit);
  return (
    <>
      {incomplete && <Note tone="stopped">{incomplete}</Note>}
      {parts.length > 0 && (
        <section className="stack stack--s" aria-label="Not checked on this page">
          {parts.map((text) => (
            <Note key={text} tone="stopped" icon="missing">
              {text}
            </Note>
          ))}
        </section>
      )}
    </>
  );
}
