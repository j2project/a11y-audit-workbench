import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HEIGHT, WIDTH } from '../audit/frame';
import type { Box } from '../audit/messages';
import { excerpt } from '../audit/places';
import { receive } from '../audit/receive';
import type { Listener, Session } from '../audit/receive';
import { blockedAddresses, blockedScripts, looksDifferent, moreBlocked } from '../domain';
import type { Audit } from '../domain';
import type { Held } from '../useAudits';
import { Button, Heading, More, Note, StateMessage, calm } from '../system';
import type { Tone } from '../system';

/** What is marked: an element on the page and its place in the code. */
export interface Mark {
  readonly ref: number | null;
  readonly at: number | null;
  /** The name of a formatting tag, when “at” is the place of the tag around it. */
  readonly inside: string | null;
  readonly tone: Tone;
}

/** A page taller than this is drawn only in part. The checks look at all of it. */
const DRAWN = 20_000;

/** How large the page is drawn. Never smaller than half, so words stay readable on a phone. */
function useScale(view: React.RefObject<HTMLDivElement | null>) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, Math.max(0.5, el.clientWidth / WIDTH)));
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [view]);
  return scale;
}

function Code({ source, mark }: { source: string; mark: Mark | null }) {
  if (!mark) return <p className="small muted">Choose something from the list to see its code.</p>;
  if (mark.at === null)
    return (
      <p className="small muted">
        {mark.inside
          ? `The tool can’t say where this <${mark.inside}> stands in the code.`
          : 'This element isn’t in the code you gave. The browser adds it by itself.'}
      </p>
    );
  const { line, before, tag, after } = excerpt(source, mark.at);
  return (
    <figure className="code" data-tone={mark.tone}>
      <figcaption className="small muted">
        In the code, line {line}
        {mark.inside &&
          `. The tool can’t mark a <${mark.inside}>, so this is the closest tag around it`}
      </figcaption>
      <pre>
        {before}
        <mark>{tag}</mark>
        {after}
      </pre>
    </figure>
  );
}

function Missing({ audit }: { audit: Audit }) {
  const addresses = blockedAddresses(audit);
  const scripts = blockedScripts(audit);
  const more = moreBlocked(audit);
  const total = audit.removed.length + addresses.length + more + (scripts ? 1 : 0);
  if (total === 0) return null;
  return (
    <More icon="filter" title={`Left out or blocked here (${total})`}>
      <ul className="about-list small" data-scrolls>
        {audit.removed.map((r, i) => (
          <li key={i}>
            Taken out: {r.what} <code>{r.detail}</code>
          </li>
        ))}
        {addresses.map((b) => (
          <li key={`${b.what} ${b.address}`}>
            Blocked connection: <code>{b.address}</code> ({b.what})
          </li>
        ))}
        {more > 0 && <li>And {more} more connections</li>}
        {scripts > 0 && <li>Blocked: scripts inside the page</li>}
      </ul>
    </More>
  );
}

const GONE = {
  time: {
    title: 'The page was closed after 20 seconds',
    text: 'Its checks took too long. What they found until then is kept, and the code is still here.',
  },
  again: {
    title: 'The page loaded a second time',
    text: 'After that nobody knows which page the results belong to. So they were thrown away.',
  },
} as const;

export function PagePanel({
  held,
  mark,
  on,
  onSession,
  onBack,
}: {
  held: Held;
  mark: Mark | null;
  on: Listener;
  onSession: (session: Session | null) => void;
  onBack: () => void;
}) {
  const { audit, html } = held;
  const view = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const session = useRef<Session>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [height, setHeight] = useState(HEIGHT);
  const scale = useScale(view);
  const gone = audit.ended === 'time' || audit.ended === 'again' ? GONE[audit.ended] : null;
  const ref = mark?.ref;

  // The frame lives outside React: it loads, talks and can stop answering.
  const latest = useRef(on);
  useEffect(() => {
    latest.current = on;
  });
  useLayoutEffect(() => {
    if (!frame.current) return;
    const s = receive(frame.current, {
      begun: (...x) => latest.current.begun(...x),
      results: (x) => latest.current.results(x),
      blocked: (...x) => latest.current.blocked(...x),
      place: (b) => {
        setBox(b);
        latest.current.place(b);
      },
      ended: (how, tall) => {
        if (tall > 0) setHeight(Math.min(DRAWN, Math.max(200, tall)));
        latest.current.ended(how, tall);
      },
    });
    session.current = s;
    onSession(s);
    return () => {
      s.close();
      session.current = null;
      onSession(null);
    };
  }, [audit.id, onSession]);

  // Asked again when the page gets its full height, because elements can move then.
  useEffect(() => {
    if (typeof ref === 'number' && audit.ended !== null) session.current?.show(ref);
  }, [ref, height, audit.ended]);

  const shown = box && box.ref === ref && box.width > 0 && box.height > 0 ? box : null;
  useEffect(() => {
    const el = view.current;
    if (!shown || !el) return;
    el.scrollTo({
      top: (shown.y + shown.height / 2) * scale - el.clientHeight / 2,
      left: (shown.x + shown.width / 2) * scale - el.clientWidth / 2,
      behavior: calm() ? 'instant' : 'smooth',
    });
  }, [shown, scale]);

  return (
    <section className="j-card page" aria-labelledby="page-title">
      <div className="row row--between">
        <Heading level={2} icon="record">
          <span id="page-title" tabIndex={-1}>
            The page
          </span>
        </Heading>
        <Button
          className="page__back"
          variant="quiet"
          icon="arrowLeft"
          tip="Goes back to what you were reading in the list"
          onClick={onBack}
        >
          Back to the list
        </Button>
      </div>
      {gone ? (
        <StateMessage icon="stopped" tone="stopped" title={gone.title}>
          {gone.text}
        </StateMessage>
      ) : (
        <div
          ref={view}
          className="page__view"
          data-scrolls
          role="region"
          aria-label="The page as a picture, closed to the keyboard and to screen readers. The code of what you choose in the list is below."
          tabIndex={0} // eslint-disable-line jsx-a11y/no-noninteractive-tabindex -- it scrolls, so the keyboard has to reach it
        >
          <div className="page__sheet" style={{ width: WIDTH * scale, height: height * scale }}>
            {/* “inert” keeps the mouse, the keyboard and screen readers out. The sandbox allows one thing: our checks. */}
            <iframe
              key={audit.id}
              ref={frame}
              title="The page that is being audited"
              sandbox="allow-scripts"
              inert
              srcDoc={html}
              style={{ width: WIDTH, height, transform: `scale(${scale})` }}
            />
            {shown && mark && (
              <div
                className="page__mark"
                data-tone={mark.tone}
                data-ref={shown.ref}
                style={{
                  left: shown.x * scale,
                  top: shown.y * scale,
                  width: shown.width * scale,
                  height: shown.height * scale,
                }}
              />
            )}
          </div>
        </div>
      )}
      {!gone && mark && !shown && (mark.ref === null || box?.ref === mark.ref) && (
        <p className="small muted">This element can’t be seen on the page. Its code is below.</p>
      )}
      {!gone && shown && shown.y >= height && (
        <p className="small muted">
          This element is further down than this picture goes. Its code is below.
        </p>
      )}
      {looksDifferent(audit) && (
        <Note tone="check">
          Styles or pictures from elsewhere are missing, so this can look different from the real
          page.
        </Note>
      )}
      <Code source={audit.source} mark={mark} />
      <Missing audit={audit} />
    </section>
  );
}
