import { WIDTH, inKb, sizeOf } from './audit/frame';
import { answered, begunIn } from './answers';
import type { Answer, Answers, Drafts } from './answers';
import { visible } from './audit/places';
import { CRITERIA, READ_ON } from './criteria';
import {
  blockedAddresses,
  blockedScripts,
  didntRun,
  elementOf,
  findingsOf,
  goodPractice,
  headline,
  inOrder,
  inPile,
  looksDifferent,
  many,
  moreBlocked,
  moreOf,
  moreUndecided,
  rowsOf,
  undecidedPlaces,
} from './domain';
import type { Audit, Finding, Row } from './domain';
import { QUESTIONS } from './questions';
import { unseen } from './unseen';

export const TOOL = 'Accessibility Audit Workbench 0.1.0';
export const NOT_A_CERTIFICATE =
  'This report isn’t a certificate and not a legal opinion. It says what was looked at, by whom, and what is still open.';

/** The report as headings, sentences and lists. Text and web page are both made from this, so they can’t differ. */
export interface Part {
  readonly title: string;
  readonly text?: string;
  readonly items: readonly { readonly head: string; readonly lines: readonly string[] }[];
}

export const ANSWER_WORDS: Readonly<Record<Answer['is'], string>> = {
  noProblem: 'No problem seen',
  problem: 'Problem found',
  doesntApply: 'Doesn’t apply to this page',
};

const nameOf = (r: Pick<Row, 'criterion'>) =>
  `${r.criterion.id} ${r.criterion.name} (level ${r.criterion.level})`;
const signature = (a: Answer) => `${ANSWER_WORDS[a.is]}. ${a.by}, ${a.on}: ${a.note}`;

function findingLines(a: Audit, f: Finding, decided: boolean): string[] {
  return [
    `Element: ${elementOf(a, f)}`,
    ...f.why.map((w) => `${decided ? 'Reason' : 'Why the check couldn’t decide'}: ${w}`),
    ...(decided ? [`How to repair it: ${f.fix}`] : []),
    ...(f.colorsMayDiffer ? ['Colors may differ from the real page.'] : []),
  ];
}

/** Findings of the same check stand together. The last one says how many places the list leaves out. */
function findingItems(a: Audit, findings: readonly Finding[], decided = true) {
  return findings.map((f, i) => {
    const last = findings[i + 1]?.rule !== f.rule;
    const more = last ? (decided ? moreOf : moreUndecided)(a, f.rule) : 0;
    return {
      head: `${f.criteria.length ? `${f.criteria.join(' and ')}: ` : ''}${f.title}`,
      lines: [
        ...findingLines(a, f, decided),
        ...(more > 0 ? [`And ${more} more places like this.`] : []),
      ],
    };
  });
}

const END: Readonly<Record<NonNullable<Audit['ended']>, string>> = {
  done: 'The checks ran to the end.',
  stopped: 'Somebody stopped the checks early.',
  time: 'The checks were stopped after 20 seconds.',
  again: 'The page loaded a second time during the audit, so its results were thrown away.',
};

function aboutTheAudit(a: Audit): Part {
  const scripts = blockedScripts(a);
  return {
    title: 'What was checked, and how',
    items: [
      {
        head: `“${a.name}”, ${inKb(sizeOf(a.source))}, checked on ${a.date}`,
        lines: [
          `Checked with ${TOOL} and axe-core ${a.axe || '(it didn’t start)'}, against WCAG 2.2, levels A and AA, as read on ${READ_ON}.`,
          `The page was ${WIDTH} pixels wide, without its own scripts and without a network.`,
          a.ended ? END[a.ended] : 'The checks were still running.',
          ...(didntRun(a).length ? [`These checks didn’t run: ${didntRun(a).join(', ')}.`] : []),
          ...(looksDifferent(a)
            ? ['Styles, fonts or pictures from elsewhere were missing, so colors may differ.']
            : []),
        ],
      },
      ...(a.removed.length
        ? [
            {
              head: 'Taken out before the audit',
              lines: a.removed.map((r) => `${r.what}: ${r.detail}`),
            },
          ]
        : []),
      ...(blockedAddresses(a).length || scripts
        ? [
            {
              head: 'Blocked while the page was open',
              lines: [
                ...blockedAddresses(a).map((b) => `${b.what}: ${b.address}`),
                ...(moreBlocked(a) > 0 ? [`And ${moreBlocked(a)} more.`] : []),
                ...(scripts ? ['Scripts inside the page'] : []),
              ],
            },
          ]
        : []),
    ],
  };
}

export function reportParts(a: Audit, answers: Answers, drafts: Drafts): readonly Part[] {
  const rows = rowsOf(a, answers);
  const not = inPile(rows, 'notChecked');
  const ask = inPile(rows, 'ask');
  const answeredRows = rows.flatMap((r) => {
    const answer = answers[r.criterion.id];
    return answer ? [{ head: nameOf(r), lines: [signature(answer)] }] : [];
  });
  const found = inOrder(findingsOf(a)).filter((f) => f.criteria.length > 0);
  const practice = goodPractice(a);
  const undecided = undecidedPlaces(a);
  const begun = begunIn(drafts);
  const questions = (list: readonly Row[]) =>
    list.map((r) => {
      const { ask: question, except } = QUESTIONS[r.criterion.id];
      const { count } = r.state.unsure;
      return {
        head: nameOf(r),
        lines: [
          `To answer: ${question}`,
          ...(except ? [`Doesn’t count: ${except}`] : []),
          ...(count > 0
            ? [`Software couldn’t decide at ${many(count, 'place', 'places')}. See below.`]
            : []),
        ],
      };
    });
  return [
    {
      title: `Not checked by anybody: ${not.length} of ${CRITERIA.length}`,
      text: 'No software looks at these, or its check didn’t run, and no person has answered.',
      items: questions(not),
    },
    {
      title: `Waiting for a person: ${ask.length} of ${CRITERIA.length}`,
      text: 'Software looked and found nothing, or couldn’t decide. That isn’t the same as fine.',
      items: questions(ask),
    },
    {
      title: `Places where software couldn’t decide: ${undecided.count}`,
      text: 'Also those of criteria with a problem or an answer. Somebody has to look at each.',
      items: findingItems(a, inOrder(undecided.places), false),
    },
    {
      title: `Problems that software found, in ${many(new Set(found.flatMap((f) => f.criteria)).size, 'criterion', 'criteria')}`,
      items: findingItems(a, found),
    },
    {
      title: `Answered by a person: ${answered(answers)} of ${CRITERIA.length}`,
      text: 'The tool can’t know whether somebody really looked. It keeps the name.',
      items: answeredRows,
    },
    ...(begun.length
      ? [
          {
            title: `Begun by a person and not added: ${begun.length}`,
            text: 'These don’t count as answers.',
            items: begun.map(({ criterion, draft }) => ({
              head: nameOf({ criterion }),
              lines: [
                ...(draft.is ? [`Chosen: ${ANSWER_WORDS[draft.is]}`] : []),
                ...(draft.note.trim() ? [`Note: ${draft.note}`] : []),
              ],
            })),
          },
        ]
      : []),
    ...(practice.length
      ? [
          {
            title: 'Good practice',
            text: 'Useful, but no criterion asks for it.',
            items: findingItems(a, practice),
          },
        ]
      : []),
    aboutTheAudit(a),
  ];
}

const intro = (a: Audit, answers: Answers) => [
  headline(a, answers),
  ...unseen(a),
  `${answered(answers)} of ${CRITERIA.length} answered by a person.`,
];

const titleOf = (a: Audit) => `Accessibility audit: ${a.name}`;

/** A line break in the page’s code could write a line that looks like the report’s own words. */
const oneLine = (text: string) => text.replace(/\s+/g, ' ');

export function reportText(a: Audit, answers: Answers, drafts: Drafts = {}): string {
  const lines = [titleOf(a), `Checked on ${a.date}`, '', ...intro(a, answers), NOT_A_CERTIFICATE];
  for (const part of reportParts(a, answers, drafts)) {
    lines.push('', part.title.toUpperCase());
    if (part.text) lines.push(part.text);
    if (part.items.length === 0) lines.push('None.');
    for (const item of part.items)
      lines.push('', oneLine(item.head), ...item.lines.map((l) => `  ${oneLine(l)}`));
  }
  return `${visible(lines.join('\n'))}\n`;
}

const SAFE: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
export const escape = (text: string) => visible(text).replace(/[&<>"']/g, (c) => SAFE[c] ?? '');

const STYLE =
  'body{max-width:46rem;margin:2rem auto;padding:0 1rem;font:1rem/1.55 system-ui,sans-serif;color:#0b141b;background:#fff}h1,h2,h3{line-height:1.25}h2{margin-top:2.5rem;border-top:1px solid #8a959b;padding-top:1rem}h3{margin-bottom:.25rem;font-size:1rem}p,ul{margin:.25rem 0}li,h3,p{overflow-wrap:anywhere}.note{border-left:4px solid #8a5d10;padding-left:1rem}';

/** A page without any script. Everything that came from the audited page or from a person is written as text. */
export function reportHtml(a: Audit, answers: Answers, drafts: Drafts = {}): string {
  const [summary = '', ...more] = intro(a, answers).map(escape);
  const parts = reportParts(a, answers, drafts).map((part) => {
    const items = part.items.map(
      (i) =>
        `<h3>${escape(i.head)}</h3><ul>${i.lines.map((l) => `<li>${escape(l)}</li>`).join('')}</ul>`,
    );
    const text = part.text ? `<p>${escape(part.text)}</p>` : '';
    return `<section><h2>${escape(part.title)}</h2>${text}${items.join('') || '<p>None.</p>'}</section>`;
  });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>${escape(titleOf(a))}</title>
<style>${STYLE}</style>
</head>
<body>
<main>
<h1>${escape(titleOf(a))}</h1>
<p>Checked on ${escape(a.date)}</p>
<p><strong>${summary}</strong></p>
${more.map((line) => `<p>${line}</p>`).join('\n')}
<p class="note">${escape(NOT_A_CERTIFICATE)}</p>
${parts.join('\n')}
</main>
</body>
</html>
`;
}

/** The answers alone, as data. The tool keeps its own answers in this shape, in docs/own-audit/answers.json. */
export const answersFile = (a: Audit, answers: Answers) =>
  `${JSON.stringify(
    {
      page: a.name,
      audited: a.date,
      criteria: 'WCAG 2.2, levels A and AA',
      answered: answered(answers),
      answers: Object.fromEntries(CRITERIA.map((c) => [c.id, answers[c.id] ?? null])),
    },
    null,
    2,
  )}\n`;
