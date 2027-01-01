import { useState } from 'react';
import { answered, begunIn, hasWork } from './answers';
import { refusal } from './audit/frame';
import { many } from './domain';
import { SAMPLES } from './samples';
import { Compare } from './screens/Compare';
import { MakeRoom } from './screens/MakeRoom';
import { Results } from './screens/Results';
import { SampleNext } from './screens/SampleHint';
import { SaveReport } from './screens/SaveReport';
import { Start, whyNot } from './screens/Start';
import type { Pasted } from './screens/Start';
import { snapshot } from './snapshot';
import {
  Button,
  Shell,
  StateMessage,
  useFreshPage,
  useNotify,
  usePageTitle,
  useRoute,
} from './system';
import { nextToGo, useAudits } from './useAudits';

const NAME = 'Accessibility Audit Workbench';
const OWN = 'This tool’s own screen';
const go = (route: string) => {
  window.location.hash = `#/${route}`;
};

const TITLES = new Map([
  ['', 'Choose a page'],
  ['results', 'Results'],
  ['compare', 'Compare'],
]);

function Nowhere({ page }: { page: string }) {
  const empty = page === 'results';
  return (
    <>
      <h1>{empty ? 'No results yet' : 'There is no such page'}</h1>
      <StateMessage
        level={2}
        icon="record"
        title={empty ? 'Nothing was audited in this tab' : 'This address leads nowhere'}
        action={
          <Button
            variant="primary"
            icon="arrowRight"
            tip="Goes to the samples and the field for your own page"
            onClick={() => go('')}
          >
            Choose a page
          </Button>
        }
      >
        Only the light or dark theme is kept. Loading the page again removes every audit and every
        answer.
      </StateMessage>
    </>
  );
}

function Workbench({
  audits: { list, start, again, change, changeAudit },
}: {
  audits: ReturnType<typeof useAudits>;
}) {
  const route = useRoute();
  const notify = useNotify();
  // Kept for the next question, so a person types it once.
  const [name, setName] = useState('');
  const [pasted, setPasted] = useState<Pasted>({ source: '', name: '' });
  // A new audit that has to wait until somebody says what happens to the oldest one.
  const [waiting, setWaiting] = useState<Pasted | null>(null);
  const held = list.at(-1);
  const running = held?.audit.ended === null;
  // While the checks run, the page has to stay on the screen. A hidden page has no sizes and no colors.
  const page = running ? 'results' : route;
  const showsResults = page === 'results' && held !== undefined;
  useFreshPage(page);
  usePageTitle(
    NAME,
    running ? 'Checking' : (TITLES.get(page) ?? 'No such page'),
    showsResults && !running ? 55 - answered(held.answers) : 0,
  );

  const goBack = (id: string) => {
    again(id);
    go('results');
  };
  const startNow = (title: string, source: string) => {
    setWaiting(null);
    start(title, source);
    go('results');
    if (!held || !hasWork(held)) return;
    const left = answered(held.answers);
    const words = left
      ? many(left, 'answer stays', 'answers stay')
      : many(begunIn(held.drafts).length, 'half-written answer stays', 'half-written answers stay');
    notify({
      tone: 'person',
      icon: 'yourTurn',
      text: `Your ${words} with “${held.audit.name}”. Undo goes back to it.`,
      undo: () => goBack(held.audit.id),
    });
  };
  const oldest = nextToGo(list);
  const begin = (title: string, source: string) => {
    if (oldest && hasWork(oldest)) setWaiting({ name: title, source });
    else startNow(title, source);
  };
  const auditThis = () => {
    const source = snapshot();
    const no = refusal(source);
    if (no) notify({ tone: 'stopped', text: whyNot(no), stay: true });
    else begin(OWN, source);
  };

  return (
    <>
      {held && (
        // It stays in the page while another screen is open, because a frame that leaves the page starts again.
        <div hidden={!showsResults}>
          <Results
            key={held.audit.id}
            held={held}
            name={name}
            onName={setName}
            changeAudit={changeAudit}
            change={change}
            actions={
              <>
                <SaveReport held={held} />
                <SampleNext
                  audit={held.audit}
                  canCompare={list.length > 1}
                  onRepaired={() => begin(SAMPLES.repaired.name, SAMPLES.repaired.source)}
                  onCompare={() => go('compare')}
                />
                <Button
                  icon="record"
                  tip="Goes back to the samples and the field for your own page"
                  onClick={() => go('')}
                >
                  Audit another page
                </Button>
                {held.audit.name !== OWN && (
                  <Button
                    variant="quiet"
                    icon="refresh"
                    tip="Takes the screen you see now as a page and audits it, with this same tool"
                    onClick={auditThis}
                  >
                    Audit this screen itself
                  </Button>
                )}
              </>
            }
          />
        </div>
      )}
      <MakeRoom
        oldest={waiting && oldest ? oldest : null}
        onKeep={() => setWaiting(null)}
        onRemove={() => {
          if (waiting) startNow(waiting.name, waiting.source);
        }}
      />
      {page === '' && <Start pasted={pasted} onPasted={setPasted} onStart={begin} />}
      {page === 'compare' && <Compare list={list} onAgain={goBack} />}
      {!showsResults && page !== '' && page !== 'compare' && <Nowhere page={page} />}
    </>
  );
}

export function App() {
  const route = useRoute();
  const audits = useAudits();
  const last = audits.list.at(-1);
  const ready = last !== undefined && last.audit.ended !== null;
  return (
    <Shell
      name={NAME}
      slug="a11y-audit-workbench"
      purpose="Shows what software found on a page, what it couldn’t decide, and what nobody has looked at yet."
      notice="Prototype with made-up sample pages. A result isn’t a certificate."
      caseStudy={false}
      tryThis={[
        'Audit the page that looks fine, and answer the question about its picture.',
        'Audit the flawed page, and press a finding to see it on the page and in the code.',
        'Audit the repaired page, and compare the two.',
      ]}
      limits={[
        'Software checks only a part of WCAG 2.2. Every other question needs a person.',
        'There is no score, and a result isn’t a certificate or a legal opinion.',
        'A pasted page runs without its scripts, and without styles and pictures from elsewhere.',
        'Only the light or dark theme is kept. Loading this page again removes every audit and every answer.',
        'The 55 questions about this tool itself are still open. A person has to answer them.',
      ]}
      nav={
        ready
          ? [
              { href: '#/', label: 'Pages', icon: 'record', current: route === '' },
              {
                href: '#/results',
                label: 'Results',
                icon: 'lookCloser',
                current: route === 'results',
              },
              { href: '#/compare', label: 'Compare', icon: 'scale', current: route === 'compare' },
            ]
          : []
      }
    >
      <Workbench audits={audits} />
    </Shell>
  );
}
