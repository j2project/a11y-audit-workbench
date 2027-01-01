<img src="public/favicon.svg" width="56" alt="">

# Accessibility Audit Workbench

[![Check and publish](https://github.com/j2project/a11y-audit-workbench/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/j2project/a11y-audit-workbench/actions/workflows/check.yml)

Paste a page or pick a sample, and this tool checks it for accessibility problems. Beside what it found, it shows what a person still has to look at, and what nobody has checked.

**[Try it](https://j2project.github.io/a11y-audit-workbench/)** · [Technical specification](docs/technical-specification.md) · [Design decisions](docs/design-decisions.md) · [Release notes](docs/releases/0.1.0.md)

![The audit of a clinic page with planted mistakes. Three piles of the same size say 11 found, 10 to ask a person, 34 not checked. Below, a finding is open, and its picture is marked on the page beside it and in the code.](docs/images/audit-of-the-flawed-page.png)

> Sample pages with made-up data. A result here isn’t a certificate and not a legal opinion.

## The problem

A tool says “0 problems”, and the page gets called accessible. But software can look at only a part of the criteria, and it can’t tell whether words are true. One of the sample pages has a picture of a ramp. Its text says “Our friendly team at the front desk”. Every check is content with that. Somebody who can’t see the picture, and needs the ramp, never learns that there is one.

## What I designed

![Three piles of the same size: found, needs a person, not checked.](docs/images/architecture.svg)

- **Three piles in the same size.** Each of the 55 criteria of WCAG 2.2, levels A and AA, is in one of them: found, ask a person, or not checked. What is unknown takes up as much room as what was found. Places where a check couldn’t decide stay visible, also beside a problem.
- **No score, and no green from software alone.** “Software found nothing” leads to a question. Only an answer with a name, a date and a note moves a criterion on.
- **55 questions in plain words.** “Go through the page with Tab. Can you always see where you are?” Beside the question stands what the code says, such as each picture and its text.
- **The page and the finding side by side.** Choose a finding, and it’s marked on the page and in the code, with who is stopped by it and how to repair it.
- **A closed frame.** A pasted page isn’t trusted. It runs without its own scripts and without a network, and it can’t reach the tool.

![A question for a person: does the text say what the picture says? The picture is marked on the page, and its text stands beside it.](docs/images/a-question-for-a-person.png)

## See it in two minutes

1. Press “Audit the page that looks fine”. Software finds nothing.
2. Press “1.1.1 Non-text Content” above the piles, then the picture. Read its text, and look at the page.
3. Answer “No, I found a problem”, with a few words and a name. The criterion moves to “Found”.
4. Press “Audit another page”, then “Audit the flawed page”. Choose a finding, and see it on the page and in the code.
5. Press “Audit the repaired page”, then “Compare with the audit before”.

## What this shows

| Skill | Where to look |
|---|---|
| Accessibility beyond the automated check | 55 questions for a person in [`questions.ts`](src/questions.ts), and the page that passes every check and still fails people |
| Honest interface for uncertain results | Three equal piles, and a type for a state that has no value for “passed by software” in [`domain.ts`](src/domain.ts) |
| Handling content nobody can trust | The [threat model](docs/threat-model.md), the closed frame in [`frame.ts`](src/audit/frame.ts), and eight hostile pages in [`hostile.spec.ts`](e2e/hostile.spec.ts) |
| Deciding with a test before building | [Decision 0001](docs/adr/0001-pasted-pages-run-in-a-closed-frame.md) with what the first try showed, and the change from “rule by rule” to groups of rules in the [architecture](docs/architecture.md) |
| Saying what isn’t done | [The tool, audited with itself](docs/own-audit/README.md), and [the list of defects](docs/defects.md) |

## Run it

You need Node 22 or newer. There’s no account to create and no key to add.

```console
npm ci
npm run dev
```

`npm run check` runs everything: types, lint, unit tests, the build and the browser tests. The browser tests look for WCAG 2.2 AA problems in light and dark, and they check the layout at five widths from 320 to 1440 px. They use the Chrome on your computer, and the full Chromium on GitHub.

## Limits

- **The tool’s own audit is only half done: 0 of 55 answered by a person.** Software found nothing on its screens, and this tool exists because that isn’t enough. [How the answers get in](docs/own-audit/README.md).
- Nobody has gone through it with a screen reader yet, and nobody who audits pages for a living has looked at it. An independent AI reviewer has. [What it found](docs/defects.md) is repaired.
- The clinic and its pages are made up. The mistakes in them were planted.
- The checks are those of axe-core. What it doesn’t know, this tool doesn’t find.
- A pasted page runs without its scripts, and without styles and pictures from elsewhere. So colors can be judged wrong, and the tool says when. A page that is empty without its scripts can’t be checked this way, and the tool says that too.
- What is inside a frame or a closed shadow root isn’t checked. The tool counts them above the results.
- Every page is checked at one width, 768 pixels.
- A large page takes a while. One of 198 kB took 8 seconds on a laptop with little else running, and 15 to 17 on the same laptop when it was busy. After 20 seconds the tool stops, and says which checks didn’t run. A page with more than 20,000 tags, or with more than 500 inside each other, is refused.
- The tool doesn’t know who gave an answer, or whether they really looked. It keeps the name.
- Only the light or dark theme is kept. The tab keeps six audits, and asks before one with answers has to go. Loading the page again removes every audit and every answer, and a saved report can’t be loaded back in.
- Only Chrome was tested.

## Related work

The parts come from [Healthcare AI Components](https://github.com/j2project/healthcare-ai-components). See more at [j2pro.net/portfolio](https://j2pro.net/portfolio/).

## Credits

Designed and directed by Julian Gutierrez, built with AI coding tools, reviewed and tested. MIT license. The checks come from [axe-core](https://github.com/dequelabs/axe-core), under the Mozilla Public License 2.0. Fonts: Inter and Space Grotesk, under the SIL Open Font License.
