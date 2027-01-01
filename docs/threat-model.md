# Threat model: Accessibility Audit Workbench

Status: built, version 0.1.0. December 31, 2026. Scope: the tool in the browser, the closed frame and the saved report. Out of scope: the browser itself and GitHub. This is not a claim of security, compliance or certification.

## What needs protecting

1. The visitor’s browser: a pasted page must not do anything outside its frame.
2. The meaning of a result: “not checked” must never look like “fine”.

## Threats

“How bad, how likely” is a judgment, not a measurement.

| ID | Flow | What could go wrong | Kind | How bad, how likely | Control | Tested by | What remains |
|---|---|---|---|---|---|---|---|
| T1 | F1 | A pasted page holds a script that acts in the visitor’s name | Elevation of privilege | High, possible | A sandboxed frame without the right of the same origin, and a content policy that allows only one script, by its full address | R7, R8 | A hole in the browser itself. A test runs code in the frame on purpose, and it reaches nothing |
| T2 | F2 | The page sends something away, for example through a picture | Information disclosure | Medium, possible | The content policy blocks every connection. Tags that open another address are taken out. Nobody can click in the frame. The tool’s own policy stops the frame from going to another address, and a second load ends the audit | R7, R9, R21 | A way around the policy that nobody has found yet |
| T3 | F3 | The page sends false results | Spoofing | Medium, possible | Only messages from our frame, with this audit’s key, in the right shape | R10 | The frame holds page and checks together. Because its scripts are blocked, the page can’t read the key. That rests on T1. A third check, of the sender’s address, is tested only by a unit test, because in a browser the other two already stop everything we sent |
| T4 | F3 | Code from the page is shown in the results and starts to run in the tool | Tampering | High, possible | Everything from the page is text outside the frame | R12 | Nothing known |
| T5 | F2 | A page makes the browser hang | Denial of service | Low, likely | Limits on size, on the number of tags, on how deep they stand inside each other, on how far a page may grow, and on the time of the first reading. After 20 seconds the frame is taken away | R11, R13 | The page is read and cleaned in the tool’s own tab, before the frame exists. Within the limits, that held the tab for up to 2.1 seconds on our laptop, and longer on a slow one. In a browser that runs the frame in the tool’s own process, one slow rule can hold the tab for longer than 20 seconds. Chrome doesn’t |
| T6 | F5 | Someone presents the report as a certificate | A false claim | High, likely | It starts with what wasn’t checked, and with the sentence that it isn’t a certificate | R16, R17 | Somebody can cut that page off |
| T7 | F5 | Somebody writes “checked” without looking | A person who agrees without looking | High, likely | A name, a date and a note for each answer | R1, R16 | The tool can’t know who looked |
| T8 | F1 | Somebody pastes a page with real patient data | Information disclosure | High, unlikely | A line at the field asks not to. Nothing leaves the tab, and only the light or dark theme is kept | R14 | It would be in the saved report |
| T9 | F2 | The page has elements named like the browser’s own functions, and the checks trip over them or report nothing | Tampering | Medium, possible | Names that hide a function of the page or of a form are taken out and listed, also those of fields that belong to a form from outside it. The runner loads before the page and keeps its own references. An error in a rule counts as “not checked” | R2, R11, R21 | The list of names was found by trying each one that a form knows, with this version of axe-core. A later one may trip over others. Then the rule didn’t run, and the page says so |
| T10 | F6 | An order meant for the frame is caught or answered by something else | Spoofing | Low, unlikely | Orders carry no page content. Answers count only from our frame, with this audit’s key | R10 | Nothing known |

## Did we do a good enough job?

Good enough for a prototype that keeps no data and has no accounts. Each of the ten threats has a control and a test. Eight hostile pages try to get out, and in each of them the test counts what arrived at a server of the attacker: nothing did. Each guard was also taken out once, to see its test fail.

**What an independent AI reviewer checked.** An AI that hadn’t written the code went through the first version on December 31, 2026. It compared the names, levels and links of the 55 criteria with W3C, ran axe-core by itself on the three samples, and sent hostile pages of its own. None of them sent a request or ran code in the tool. It took out 18 guards one by one, and for 17 a test failed. The other one, `frame-src`, is also covered by `default-src`. And it found 18 things that were wrong. The worst were about the second thing to protect, the meaning of a result: places nobody could decide that disappeared, “repaired” for something nobody knew, and no word about parts that nobody had looked at. One browser test for false messages proved nothing, because its messages had the wrong shape. All 18 are repaired and stand in [the list of defects](defects.md).

**No person from the field has looked at it:** nobody who audits pages for a living, nobody who does browser security, and nobody who uses a screen reader every day.

Not good enough for a tool that people rely on. The same kind of tool built the frame, wrote the attacks and reviewed both, so all three can miss the same thing. The frame needs a second pair of eyes, from somebody who does browser security for a living.

Not looked at: pages that attack the person with words, and browsers other than Chrome. Do it again when the tool loads pages by address or stores anything.
