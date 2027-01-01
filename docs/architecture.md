# Architecture: Accessibility Audit Workbench

Status: built, version 0.1.0. December 31, 2026.

![Three piles of the same size: found, needs a person, not checked.](images/architecture.svg)

A tool in the browser that audits a page somebody pasted. The idea that shapes it: **“nothing found” and “fine” are different states,** and the type system keeps them apart.

## What drove the design

| # | Quality | Target | Measured by | State |
|---|---|---|---|---|
| Q1 | Honest result | 55 of 55 criteria have a state, and 0 are green without a person | Unit test | Checked on every push |
| Q2 | A pasted page stays in | 0 requests and 0 accesses to the tool, with 8 hostile pages | Browser tests | Checked on every push |
| Q3 | Speed | An audit of a 200 kB page ends within 5 seconds on the GitHub runner, and is stopped after 20 | Timing test | Measured, 2026-12-31: not met on a laptop. 8 seconds for 198 kB with 11,908 tags and 12,654 elements, on a laptop with four cores (Intel i5-8265U) and little else running. While other builds ran on it, 15 to 17 seconds, and one of eight audits was stopped at 20. The GitHub runner hasn’t measured it, and will write its time into each log. The stop after 20 seconds is checked on every push |
| Q4 | It’s audited with itself | 0 findings on its own screens, and 55 of 55 criteria answered | axe, and [the file with answers](own-audit/README.md) | Measured, 2026-12-31: half met. 0 findings by software, checked on every push. 0 of 55 answered by a person, so this one is open |

**Limits we were given:** GitHub Pages only, so no server that could load other people’s pages. axe-core 4.14. React 19.3, Vite 8.4, TypeScript 6.0: the lint tools don’t accept TypeScript 7 yet. No cost.

**The three choices with the highest price**
1. A pasted page runs in a closed frame without network, so its styles and pictures from elsewhere are missing. Color results can be wrong, and the tool says so. [0001](adr/0001-pasted-pages-run-in-a-closed-frame.md)
2. No score. People will ask for one. [0002](adr/0002-no-score.md)
3. The checks are axe-core’s. What it doesn’t know, the tool doesn’t find. [0003](adr/0003-axe-core-does-the-checks.md)

**What this doesn’t solve**
- Whether a page can be used. That takes people, among them people with disabilities.
- Whether a page meets a law or a contract.
- Pages that need a sign-in, a click, a script or a server to show their content. Of a page that is empty without its scripts, the tool says just that.
- What is inside a frame or a closed shadow root. The tool counts them and says that nobody checked them.
- What changes with the width. Every page is checked at 768 pixels.

## Context

```mermaid
flowchart LR
  %% view: context
  accTitle: Who and what is around the workbench
  accDescr: A designer or developer pastes a page and gets findings and questions. They answer the questions and save a report. A person who decides reads the report.
  maker([Designer or developer]) -->|a page, answers| tool[Audit workbench]
  tool -->|findings, open questions| maker
  tool -->|report| decider([Person who decides])
  criteria[(WCAG 2.2 criteria)] -->|names and links| tool
```

Rounded ends are people and systems that aren’t ours. Rectangles are our code. Cylinders are stored data.

## Parts

```mermaid
flowchart TB
  %% view: parts
  accTitle: The parts of the workbench and what each may use
  accDescr: The screens hand a page to the frame builder, which refuses it or makes a closed frame with the checks inside. The receiver starts the checks, asks the frame where an element is, and takes messages only from that frame. The sorting rules turn results and answers into states for each criterion. The report and the comparison use those states.
  screens[Screens] -->|a page| builder[Frame builder]
  samples[(Sample pages)] -->|a page| builder
  builder -->|a closed frame| runner[Check runner]
  receiver -->|start, show, stop| runner
  runner -->|results, blocked connections| receiver[Receiver]
  receiver -->|checked results| rules[Sorting rules]
  builder -->|what was taken out| rules
  criteria[(Criteria list)] -->|55 criteria| rules
  screens -->|answers of a person| rules
  rules -->|states| report[Report]
  rules -->|two audits| compare[Comparison]
```

| Box | File | Job | May use |
|---|---|---|---|
| Screens | `src/screens/`, `src/App.tsx`, `src/useAudits.ts`, `src/snapshot.ts` | Input, results, questions, comparison. Draws the mark over the frame. Hands over its own screen as a page, so the tool can be audited with itself | Everything below, through functions |
| Sample pages | `public/samples/`, `src/samples.ts` | Three made-up pages, and a list of the mistakes planted in each | Nothing |
| Frame builder | `src/audit/frame.ts`, `src/audit/places.ts` | Refuses a page that is too large or would make the tab stand still. Remembers where each tag stands in the pasted code, except for formatting tags. Cleans the page, lists what it took out, counts the closed parts, writes the content policy | Check runner, by its address |
| Check runner | `src/audit/runner.ts`, `src/audit/ran.ts` | Runs inside the frame, loaded before the page: axe-core in small groups of rules. Says where an element is, what the page says in its pictures, links and headings, and which connections were blocked | axe-core |
| Receiver | `src/audit/receive.ts`, `src/audit/messages.ts` | A new key for each audit. Is it our frame, this key, the right shape? Ends an audit after 20 seconds, or when the frame loads again | Zod |
| Criteria list | `src/criteria.ts`, `src/questions.ts` | 55 criteria, and a question for a person for each | Nothing |
| Sorting rules | `src/domain.ts`, `src/fixes.ts`, `src/answers.ts`, `src/unseen.ts` | From results, answers and the list of what was taken out to one of four states, with the places nobody could decide and a repair in plain words for each rule. What no check looked at, as sentences. Adding, beginning and taking back an answer. No page, no frame | Criteria list |
| Report | `src/report.ts`, `src/save.ts` | A file to save, as text and as HTML, and the answers alone as data | Sorting rules, criteria list |
| Comparison | `src/compare.ts` | Repaired, new, still there, and what can’t be compared, with the reason | Sorting rules |

**The rule that holds it together:** the type for a state has no value for “passed by software”. Somebody who wants to show a green check has to bring the name of a person.

## The closed frame

Four layers, so one mistake isn’t enough:

1. **Cleaning.** All `link`, `base` and `http-equiv` tags are taken out and listed. So are `noscript` text, pages inside the page, and names that hide a function of the browser. Writing a page down and reading it again can turn text into a tag, so this repeats until nothing changes anymore. A page that sends itself elsewhere after some seconds becomes a finding, because that is a WCAG problem too.
2. **The frame.** `sandbox="allow-scripts"` and nothing else, so it has no origin and no storage. From outside it’s `inert`: nobody can click or tab into it.
3. **The content policy inside.** Everything is off, and then this is allowed:

| Rule | Why |
|---|---|
| `default-src 'none'` | No connection, no frame inside the frame |
| `script-src` with the full address of `runner.js` | Our checks, and none of the page’s own scripts |
| `style-src 'unsafe-inline'` | The page’s own styles are needed to measure colors |
| `img-src data:` and `font-src data:` | Only what is inside the pasted text |
| `form-action 'none'` and `base-uri 'none'` | `default-src` doesn’t cover these two |

4. **The policy of the tool’s own page.** The frame inherits it, so both have to allow the runner. Its `frame-src 'none'` lets the closed frame in, because that one has no address, and stops it from loading any other page.

Messages go both ways. The tool sends the key, “start”, “show this element” and “stop”. The frame sends results, where an element is, and the connections that were blocked. The mark is drawn by the tool, over the frame, so the pasted page isn’t changed while it is looked at.

**How an element finds its place in the code.** Before the page is read, each tag gets a number as an attribute. Formatting tags don’t: `b`, `big`, `code`, `em`, `font`, `i`, `nobr`, `s`, `small`, `strike`, `strong`, `tt` and `u`. When one of them isn’t closed, a browser opens it again in each new paragraph, but at most three that are alike. A number would make each one different, and the page would grow far beyond what people get. A finding on such a tag names the nearest element around it. A test compares the elements with those of an untouched page.

## Limits on the size of a page

Reading and cleaning the page happens in the tool’s own tab, before the closed frame exists. So the stop after 20 seconds can’t help there, and the page is refused instead:

| Limit | What it stops | Measured without it |
|---|---|---|
| 200 kB | Everything larger | |
| 1,000 tags that have to be taken out | `base`, `link` and the like, by the thousand | 32,000 `base`: 27 seconds |
| 20,000 tags | Too many of any kind | 39,000 `div` inside each other: 9.5 seconds |
| 500 tags inside each other | Tags that are never closed. A browser stops at 512 by itself | 19,000 `div` on GitHub’s computer: let through, because it read them in less than a second |
| A first reading, in small pieces, that ends at 30,000 elements or after 1 second | A small page that grows | 700 different `b` that are never closed: 37 seconds |

The page of almost 200 kB that the timing test uses has 11,908 tags, so it stays well below. Before the limit of 500 was added on January 1, 2027, the longest that the tab stood still in our tries was 2.1 seconds: 13,000 `div` inside each other. That page is refused now. The other times were measured on the same laptop on December 31, 2026. A slower computer takes longer. There, a large page without any mistake can also come near the limit of 1 second: the page of the timing test needs 0.06 seconds on that laptop, and 0.6 when Chrome is slowed down six times.

**Why groups of rules.** Rule by rule was planned. On a page of almost 200 kB that took 29 seconds, because axe-core reads the whole page again each time. Twelve rules at a time took a few seconds. The two slow ones, color contrast and target size, run last and alone, so everything else is there if they don’t end.

## Data flow

```mermaid
flowchart TB
  %% view: data-flow
  accTitle: What travels, and where trust ends
  accDescr: Four trust zones. Whoever wrote the pasted page isn’t trusted. The page lives in a closed frame. The workbench builds the frame, sends it short orders, and takes back only messages in a known shape. The saved report leaves the browser.
  subgraph paste [Trust zone: whoever wrote the page]
    page([Pasted page])
  end
  subgraph tab [Trust zone: the workbench]
    builder[Frame builder]
    receiver[Receiver]
    rules[Sorting rules]
  end
  subgraph frame [Trust zone: the closed frame]
    runner[Check runner]
  end
  subgraph out [Trust zone: outside the browser]
    file[(Saved report)]
  end
  page -->|F1 HTML as text| builder
  builder -->|F2 cleaned page and checks| runner
  runner -->|F3 results| receiver
  receiver -->|F4 checked results| rules
  rules -->|F5 report| file
  receiver -->|F6 orders| runner
```

| Flow | From, to | What travels | How | About a person? | Crosses a line? |
|---|---|---|---|---|---|
| F1 | Pasted page to frame builder | HTML, up to 200 kB | Typed or pasted | Possibly. The page asks people not to paste any | Yes |
| F2 | Frame builder to check runner | The cleaned page, the content policy, axe-core | The `srcdoc` of a sandboxed frame | The same | Yes |
| F3 | Check runner to receiver | Rules, elements, texts and addresses from the page, blocked connections | `postMessage` | The same | Yes |
| F4 | Receiver to sorting rules | Checked results | Function call | The same | No |
| F5 | Sorting rules to a saved file | The report | A download | Names of the people who answered | Yes |
| F6 | Receiver to check runner | The key, and “start”, “show this element” or “stop” | `postMessage` | No | Yes |

## Main path

```mermaid
sequenceDiagram
  %% view: main-path
  accTitle: From a pasted page to a report
  accDescr: The person pastes a page. The workbench builds a closed frame and sends it a new key. The checks run inside, in small groups of rules, and send results with that key. The workbench sorts them by criterion, the person answers open questions and saves the report.
  participant P as Person
  participant W as Workbench
  participant F as Closed frame
  P->>W: Paste a page
  W->>W: Size, cleaning, a list of what was taken out
  W->>F: Page, content policy, checks
  W->>F: Start, with a new key
  F->>F: Run axe-core, twelve rules at a time
  F-->>W: Results with the key
  W->>W: Our frame? Right key? Right shape?
  W-->>P: 11 criteria with problems, 10 to look at, 34 not checked
  P->>W: Answer questions, with a name
  P->>W: Save the report
  W-->>P: A file that says what wasn’t checked
```

The numbers are those of the flawed sample page.

## When it fails

```mermaid
sequenceDiagram
  %% view: failure-path
  accTitle: A page that never lets the checks finish
  accDescr: The pasted page is so large or so nested that the checks take too long. After 20 seconds the workbench removes the frame, keeps the rules that were done, says which ones didn’t run, and shows what the person can do.
  participant P as Person
  participant W as Workbench
  participant F as Closed frame
  P->>W: Paste a page
  W->>F: Page, content policy, checks
  F-->>W: Results of the rules that are done
  Note over W,F: 20 seconds
  W->>F: Remove the frame
  W-->>P: Stopped. The rules that didn’t run count as not checked
```

| What happens | What the person sees | Requirement |
|---|---|---|
| The page tries to send something | Nothing leaves. A line names the connection that was blocked | R9 |
| The frame loads a second time | The audit ends and says why. Its results are thrown away | R7 |
| One single rule doesn’t end | The tool takes the frame away after 20 seconds without an answer. In Chrome the frame has a process of its own, so the tool stays usable while the checks run. In a browser that puts both into one process, the tab stands still until that rule ends | R11 |
| Styles from elsewhere are missing | “Colors may differ from the real page”, beside each color finding | R9 |
| Results from another window, or without the key | They’re thrown away | R10 |
| Too large, or too many tags | The size or the number, the limit, and what to do. Nothing is checked | R13 |
| The page would make the tab stand still | The likely reason: tags that are never closed, or too deep inside each other | R13 |
| The page is empty, or has frames or closed parts | A note above the results and at the start of the report, and a headline that says so | R23 |
| No room for one more audit | A question before one with answers goes, and a way to save its report | R24 |

There is no states view: the four states of a criterion are in the specification, section 3. They change only when a page is audited again or a person answers.

There is no deployment view: everything runs in the visitor’s browser, from GitHub Pages. The checks on GitHub test the same build.

## If it had to grow

| Pressure | First change |
|---|---|
| Check real pages by address | A browser extension or a server with a browser in it. Both are new products with new threats |
| A component library with 100 parts | Run axe in the library’s own checks and bring only the results here |
| Teams | Accounts, owners and history. Then answers are about people, and the privacy question starts |
