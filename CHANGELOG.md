# Changelog

Notable changes to Accessibility Audit Workbench. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-31

The first release: a proof of concept.

### Added

- Three sample pages of a made-up clinic: one that passes every check and still stops people, one with planted mistakes, and the same one repaired.
- A field for the HTML code of your own page, up to 200 kB. It runs in a closed frame, without its scripts and without a network.
- Results by criterion, in three piles of the same size: found, ask a person, not checked.
- Each finding with its reason, who it stops, a repair, and a mark on the page and in the code.
- A question for a person for each of the 55 criteria, and answers with a name, a date and a note.
- A comparison of two audits, and a way back to an earlier one with its answers.
- A report to save, as a web page or as plain text, that starts with what wasn’t checked.
- An audit of the tool’s own screen, with the tool.

### Known limits

- 0 of 55 questions about the tool itself are answered by a person.
- Nobody has gone through it with a screen reader yet, and nobody who audits pages for a living has looked at it.
- Every page is checked at one width, 768 pixels, without its scripts and without styles and pictures from elsewhere.
- A saved report can’t be loaded back in.
- Only Chrome was tested.
