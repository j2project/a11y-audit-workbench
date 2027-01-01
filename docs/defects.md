# Defects

What was wrong while version 0.1.0 was built, how it was found, and the test that would catch it now. A defect is listed when it was in code that already passed its tests, or when a check stopped it.

**Open:** none that is serious. Two small ones:

- With text at twice the size on a screen 320 px wide, the name of the tool in the header is up to 5 px too wide. The header is a shared part, so it has to be repaired in [Healthcare AI Components](https://github.com/j2project/healthcare-ai-components).
- The page foot says “All people, records and results are made up”. That is true for the samples and not for the results of a page somebody pastes. It’s the same shared part.

| # | What was wrong | Found by | How bad | Fix | Test that catches it now |
|---|---|---|---|---|---|
| 1 | After `<noscript><p>Please turn on scripts.</noscript>`, the rest of the page was gone. A parser without scripts doesn’t close that paragraph, so everything after it was taken out too. The audit then found nothing in what was missing | a browser test | High: “nothing found” about a page that nobody had looked at | The text for browsers without scripts is cut out of the code before it is read, the way a browser with scripts skips it | `frame.test.ts`: R21 keeps what stands after a noscript. `hostile.spec.ts`: a page that moves on |
| 2 | Answers were lost without a word when somebody started the next audit | the known-defects list | High: up to 55 answers, and no way back | A message with Undo, and “Go back to this audit” on the comparison. When space runs out, audits without answers go first | `flow.spec.ts`: answers stay with their audit. `useAudits.test.ts` |
| 3 | The build dropped the license notice of axe-core from `runner.js` | the known-defects list | High for a public repo: the license asks for it | The notice is put at the start of the file again | `build.spec.ts`: the checks carry the license notice |
| 4 | “Nothing is stored here”, although the light or dark theme is | the known-defects list | Medium: a promise that wasn’t true | “Only the light or dark theme is kept”, on the screens and in the papers | `promises.spec.ts`: R14 looks into the storage after an audit |
| 5 | Pasted code was gone when somebody came back to repair it | the known-defects list | Medium | The app keeps it until the tab is closed | `flow.spec.ts`: the pasted code is still there |
| 6 | With text at twice the size, the three piles ran over the edge of a phone | the known-defects list | Medium: in a tool about accessibility | The piles may get narrower than their longest word | `promises.spec.ts`: R20 text at twice the size, at 320 and 390 px |
| 7 | The first finding wasn’t open and not marked after an audit. The list and the findings had a different order | looking at the pictures | Medium: the connection between finding and page is the point of the screen | The first one in the list opens | `flow.spec.ts`: R5 choosing a finding |
| 8 | A page with a Turkish “İ” in its title lost the connection to its code. That letter gets longer in small print, so the counting was off | the known-defects list | Low: a mark in the code was missing | The end of a title is searched without changing the text | `places.test.ts`: R5 isn’t confused by letters that get longer |
| 9 | The list of links beside a question ended after 50 and didn’t say so | the known-defects list | Medium: a person would think they had seen them all | A sentence says where the list ends | `flow.spec.ts`: R22 a question about links |
| 10 | “There is only one audit so far”, when there was none | the known-defects list | Low | Two different titles | `promises.spec.ts`: R14, at its end |
| 11 | The place to put the focus was read while the screen was being drawn | a type or lint check | Low | It’s looked up when the button is pressed | The lint rule `react-hooks/refs` |
| 12 | An audit that ended early or couldn’t be used still said “Nothing. That isn’t the same as fine.” in the first pile. Nobody knew that there was nothing | looking at the pictures | High: unknown was shown as nothing | The pile and the title say that not every check ran | `domain.test.ts`: R11 says that not every check ran. `hostile.spec.ts`: a page that gets itself loaded again |
| 13 | On a phone, pressing “Picture” in a question marked it on a page far below, and nothing showed that | looking at the pictures | Medium | “Show it on the page” and “Back to the list”, as with a finding | `flow.spec.ts`: on a phone, a question leads to its place |
| 14 | “Back to the list” went to the title of the list and not to the line one came from | a browser test | Medium: with the keyboard, that is a long way back | It looks for the open line first | `flow.spec.ts`: on a phone, a question leads to its place on the page and back |
| 15 | The hint on the page that looks fine pushed the question and the picture out of the first screen | looking at the pictures | Medium: this is the point of the tool | The hint makes room once it is followed, and the three questions carry the words “Look here” | `flow.spec.ts`: a double-click on a way to a question |
| 16 | A question had a heading two levels below the one before | a browser test | Low, and a finding by the tool’s own checks | The line is the name of the list, not a heading | `quality.spec.ts`: no detectable problems, in each view |
| 17 | The links to the sample pages were 21 pixels high | a browser test | Medium on a phone | 44 pixels | `quality.spec.ts`: full-size targets |
| 18 | The repaired problems in the comparison had no order, and good practice had no name there | looking at the pictures | Low | By criterion, good practice last and named | `flow.spec.ts`: R15. `domain.test.ts`: R15 puts findings in order |
