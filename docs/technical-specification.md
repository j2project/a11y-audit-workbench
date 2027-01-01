# Technical specification: Accessibility Audit Workbench

Version 0.1.0. A prototype with made-up sample pages. A result isn’t a certificate.

Status: built, version 0.1.0. December 31, 2026.

## 1. Purpose and scope

Show what software found on a page, what it couldn’t decide, and what nobody has looked at, so that “no problems found” is never read as “accessible”.

**In scope**
- Three sample pages: one with planted mistakes, the same one repaired, and one that passes every automated check and still fails a person.
- Pasted HTML, up to 200 kB.
- Results by WCAG 2.2 criterion, with the place on the page, an explanation and a way to fix it.
- A list of questions for a person, with a note and a result for each.
- A comparison of two audits, and a report to save.

**Out of scope:** checking a page by its address, whole websites, PDF files, a score, a certificate, a VPAT or conformance report, saving on a server, and a comparison across all parts of a component library.

## 2. Requirements

| ID | The tool must | Checked by |
|---|---|---|
| R1 | Give each of the 55 level A and AA criteria of WCAG 2.2 one state: problem found, needs a person, checked by a person, not checked | Unit test over the list, and a browser test of an answer |
| R2 | Never show “passed” for a criterion because software found nothing | Unit test, and a browser test with the page that looks fine |
| R3 | Show what the checks couldn’t decide in the same size and place as what they found. It stays visible in every state of a criterion and in both forms of the report, with its full number. A list that is cut says how many more there are | Unit and browser tests |
| R4 | Name the criterion, the element, the reason and a fix for each finding | Unit test, and a browser test that finds every planted mistake |
| R5 | Show the element on the page and in the code when a finding is chosen. A formatting tag such as `b` has no place of its own. Then the nearest element around it is shown, and the tool says so | Unit and browser tests |
| R6 | List a finding that belongs to no criterion apart, as “good practice” | Unit test |
| R7 | Run a pasted page in a frame that can’t reach the tool or its storage. The visitor can’t click or tab into it, and the audit stops if it loads a second time | Browser tests with pages that try |
| R8 | Stop every script in a pasted page except the checks | Browser test with a page that tries |
| R9 | Stop a pasted page from loading or sending anything over the network. Name each connection that was blocked, and say that styles and pictures from elsewhere are missing | Browser test that counts requests |
| R10 | Take results only from its own frame, for the audit that is running, in the right shape | Unit and browser tests |
| R11 | Check in small groups of rules, and stop after 20 seconds. Say which rules didn’t run. A rule that ended with an error counts as one that didn’t run | Browser test with a page that takes too long |
| R12 | Show pasted code as text everywhere outside the frame, also in the report | Unit and browser tests with a planted script |
| R13 | Refuse input over 200 kB, and say how large it is. Refuse a page that would make the tab stand still, with its number of tags or the likely reason | Unit and browser tests |
| R14 | Keep everything in the tab. Nothing is sent, and closing the tab removes it. Only the light or dark theme is kept | Browser test that looks into the storage |
| R15 | Compare two audits as repaired, new, and still there. What can’t be compared stands apart, with the reason: the check didn’t run, it couldn’t decide at a place that may be the same element, its list was cut, or more of the page is out of reach than before. “Repaired” needs a check that ran and decided. Matching is by rule and place, and the page says that a moved element counts as new | Unit and browser tests |
| R16 | Put into the report: date, versions of the checks, what was checked, what wasn’t, who answered the questions, and that it isn’t a certificate | Unit and browser tests |
| R17 | Offer no number for “how accessible” a page is | A browser test that searches every screen for “score”, “%”, “passed”, “compliant” and “certified”, and a review by eye |
| R18 | Be audited with itself: 0 findings by software, and an answer by a person for each of the 55 criteria, with name and date. **Half done:** 0 findings by software, and 0 of 55 answered by a person | Browser tests with axe, and a unit test over [the file with the answers](own-audit/README.md) |
| R19 | Work completely from the keyboard, also while the frame is on the page. Announce the end of an audit with its result, and give each button a name of its own | Browser tests |
| R20 | Fit five widths from 320 to 1440 px, light and dark | Browser test |
| R21 | Say what was taken out of a page before the audit, and keep a page that sends itself elsewhere after some seconds as a finding | Unit test for each kind |
| R22 | Show beside a question what the code says: text alternatives, links with their address, headings, fields with their labels, title and language | Unit and browser tests |
| R23 | Say above the results and at the start of the report what no check looked at: a page that is empty, pages in frames, closed shadow roots, and what scripts would add. Never say only “found nothing” about an empty page | Unit and browser tests |
| R24 | Keep answers and half-written answers with their audit. Ask before an audit with either of them is removed, and offer its report first. An answer that is taken back leaves its note, and can be brought back | Unit and browser tests |

## 3. The four states

| State | When | Who can change it |
|---|---|---|
| Problem found | At least one check failed, or a person answered “problem” | Repair the page and audit again. A person can change their own answer |
| Needs a person | A check couldn’t decide, or the checks for this criterion ran and found nothing | A person, with a note |
| Checked by a person | Somebody answered, with a name and a date: no problem seen, or doesn’t apply | The same or another person |
| Not checked | Nobody has answered, and axe-core has no rule for this criterion, or the rule didn’t run or ended with an error | A person, with a note |

In each of the four states, there can also be places where a check couldn’t decide. They stay with the criterion, whatever else was found or answered there.

So “software found nothing” leads to a question and never to green. Every one of the 55 criteria has a question for a person, also the ones that no software checks. The software part comes from axe-core’s own tags, so nobody has to keep a second list.

Two things to know. axe-core reports a rule that crashed as “can’t tell”, with the id `error-occurred`. Here that counts as “not checked”. And a page that sends itself elsewhere loses that tag before axe-core looks, so this tool reports it itself, under 2.2.1. Not when the tag waits in a `template`, because there it does nothing.

## 4. Data

- The criteria list has number, name, level and link for each of the 55, typed from the W3C recommendation, with the date it was read. A test checks the number of entries.
- Which rule belongs to which criterion comes from the tags of axe-core.
- The questions for people are written for this tool, in plain words. “Yes” always means that no problem was seen. Where the standard has an exception that people meet often, it stands below the question as “Doesn’t count”. They were compared with the text of WCAG 2.2, and some with W3C’s pages “Understanding”, by AI and not by a person from the field.
- A new audit starts without answers, also for the same page. An answer belongs to what the person looked at.

## 5. Tests

| Layer | Tool | Covers |
|---|---|---|
| Rules | Vitest | States, sorting, comparing, the report |
| Pages that attack | Playwright | R7 to R12, with the eight pages below |
| What nobody knows | Playwright | R3, R13, R15, R23 and R24, in `unknown.spec.ts`. Each of these tests failed on the version before |
| Whole tasks | Playwright | Audit the flawed page, repair, compare |
| Itself | axe on its own screens, and the list of answers | R18. The shared check also looks into frames. It leaves the closed frame out, because nobody can reach it, and a test proves that this is the reason |

**The eight hostile pages:** a script that runs at the start. A script on a picture that fails to load. Pictures and styles from another address. A form that sends itself. A page that moves on or changes its base address. A frame inside the frame. Elements named like the browser’s own functions, to confuse the checks. A page nested so deep that the checks don’t end.

## 6. What was tried before anything else

All three were done on December 31, 2026. The results stand in [decision 0001](adr/0001-pasted-pages-run-in-a-closed-frame.md).

1. Run axe-core inside a closed frame with the content policy from the architecture, section “The closed frame”. If the checks can’t start there, or give other results than on an open page, decision 0001 falls.
2. See whether the policy of the tool’s own page also applies inside the frame. The standard says that such a frame inherits it. Then both have to allow the runner. It does.
3. Measure the slowest single rule on the 200 kB page. That was color contrast with 4.4 seconds, on a busy laptop. In Chrome the tool stood still for 31 milliseconds at most, because the frame runs in a process of its own.

## 7. What a real version would need

- An audit by people who do this for a living, and by people who use assistive technology.
- A way to check real pages: from inside the browser or on a server, because a closed frame can’t load them.
- Sharing and history, with an owner for each finding.
