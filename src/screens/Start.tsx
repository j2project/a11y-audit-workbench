import { useState } from 'react';
import { LIMIT, MOST_TAGS, MOST_UNWANTED, inKb, refusal, sizeOf } from '../audit/frame';
import type { Refusal } from '../audit/frame';
import { plain } from '../answers';
import { SAMPLES } from '../samples';
import type { SampleId } from '../samples';
import { Badge, Button, Heading, Icon, Note, TextField } from '../system';
import type { IconName, Tone } from '../system';

const count = (n: number) => n.toLocaleString('en-US');

export function whyNot(r: Refusal): string {
  if (r.why === 'empty') return 'Paste the HTML code of a page first.';
  if (r.why === 'noCode')
    return 'This has no HTML tags in it. Copy the code of the page, and not only its text.';
  if (r.why === 'tooManyTags')
    return `This has ${count(r.tags)} tags, and the limit is ${count(MOST_TAGS)}. With more, this tab would stand still. Take out a part that repeats, such as a long list or table.`;
  if (r.why === 'tooManyUnwanted')
    return `This has ${count(r.tags)} link, base, meta and noscript tags, which are taken out before the audit, and the limit is ${count(MOST_UNWANTED)}. Take some of them out yourself.`;
  if (r.why === 'tangled')
    return 'This code would make this tab stand still, so it isn’t checked. Most likely many tags are never closed, or stand inside each other too deep. Close them, or take out a part.';
  return `This is ${inKb(r.size)}, and the limit is ${inKb(LIMIT)}. Take out a part, such as long scripts or pictures inside the code.`;
}

const CARDS: readonly {
  id: SampleId;
  title: string;
  text: string;
  press: string;
  icon: IconName;
  tone: Tone;
  first?: boolean;
}[] = [
  {
    id: 'looks-fine',
    title: 'The page that looks fine',
    text: 'Every automated check comes back empty. Three things on this page still stop people.',
    press: 'Audit the page that looks fine',
    icon: 'question',
    tone: 'person',
    first: true,
  },
  {
    id: 'flawed',
    title: 'The page with mistakes',
    text: 'The same clinic page with planted mistakes, from pale gray text to a field without a label.',
    press: 'Audit the flawed page',
    icon: 'lookCloser',
    tone: 'check',
  },
  {
    id: 'repaired',
    title: 'The same page, repaired',
    text: 'The planted mistakes are gone. Audit it after the flawed one, and compare the two.',
    press: 'Audit the repaired page',
    icon: 'edit',
    tone: 'plain',
  },
];

export interface Pasted {
  readonly source: string;
  readonly name: string;
}

export function Start({
  pasted: { source, name },
  onPasted,
  onStart,
}: {
  /** Kept by the app, so the code is still here when somebody comes back to repair it. */
  pasted: Pasted;
  onPasted: (pasted: Pasted) => void;
  onStart: (name: string, source: string) => void;
}) {
  const [error, setError] = useState<string>();
  const large = sizeOf(source) > LIMIT / 2;
  return (
    <div className="stack stack--l">
      <header className="intro">
        <h1>“Nothing found” isn’t the same as “fine”.</h1>
        <p>
          Software can check a part of a page for accessibility. This tool shows that part, and puts
          two more piles beside it: what a person has to look at, and what nobody has checked.
        </p>
      </header>
      <ul className="samples" aria-label="Sample pages">
        {CARDS.map((c) => (
          <li key={c.id} className="j-card stack sample" data-first={c.first}>
            <Heading level={2} icon={c.icon} tile tone={c.tone}>
              {c.title}
            </Heading>
            {c.first && (
              <div>
                <Badge tone="person">Start here</Badge>
              </div>
            )}
            <p>{c.text}</p>
            <div className="sample__press">
              <Button
                variant={c.first ? 'primary' : 'secondary'}
                icon="play"
                tip="Checks this made-up page and shows the three piles"
                onClick={() => onStart(SAMPLES[c.id].name, SAMPLES[c.id].source)}
              >
                {c.press}
              </Button>
              <a className="small" href={`samples/${c.id}.html`} target="_blank" rel="noreferrer">
                Open it in its own tab<span className="vh">: {c.title}</span>{' '}
                <Icon name="external" size="s" />
              </a>
            </div>
          </li>
        ))}
      </ul>
      <section className="j-card stack" aria-labelledby="own-title">
        <Heading level={2} icon="code" tile>
          <span id="own-title">Your own page</span>
        </Heading>
        <TextField
          label="HTML code of the page"
          hint={`Up to ${inKb(LIMIT)}. Don’t paste a page with patient data or other private data. Nothing leaves this tab, but it would stand in a report you save.`}
          value={source}
          onChange={(v) => {
            onPasted({ source: v, name });
            setError(undefined);
          }}
          error={error}
          multiline
        />
        <TextField
          label="Name for the report (optional)"
          value={name}
          onChange={(v) => onPasted({ source, name: v })}
          placeholder="Pasted page"
        />
        {large && !error && (
          <Note tone="check">
            This is a large page. Checking it can take up to 20 seconds, and this tab may stand
            still for some of them.
          </Note>
        )}
        <Note tone="plain">
          The page is opened in a closed frame, without its scripts and without a network. Styles
          and pictures from elsewhere will be missing.
        </Note>
        <div>
          <Button
            icon="play"
            tip="Opens the code in a closed frame and checks it"
            onClick={() => {
              const no = refusal(source);
              if (no) setError(whyNot(no));
              else onStart(plain(name, 80).replace(/\s+/g, ' ') || 'Pasted page', source);
            }}
          >
            Audit the pasted page
          </Button>
        </div>
      </section>
    </div>
  );
}
