# The tool, audited with itself

**0 of 55 answered by a person.** Software found 0 problems on the tool’s own screens, and that is checked on every push. The other half takes a person, and nobody has done it yet. The answers go into [answers.json](answers.json), where each of the 55 criteria is still `null`.

## How to answer them

1. Start the tool, on your computer or online.
2. Press “Audit the repaired page”. Now the screen shows everything the tool has: piles, a list, a page and a report.
3. Press “Audit this screen itself”. The tool takes the screen you see as a page and audits it. The headline then says “in the part it could check”, because the picture of a page on that screen is a frame, and no check looks into one.
4. Go through “Ask a person” and “Not checked”. Many questions need the real tool, with a keyboard, a phone or a screen reader. Open it in a second tab for that.
5. Write down what you looked at, with your name. If something is wrong, answer “No, I found a problem”. That counts as an answer too, and the problem goes into [the list of defects](../defects.md).
6. Press “Save the report”, then “Only the answers”. Do this before you close or reload the tab, because answers aren’t kept, and the tool can’t load them again.
7. Put the saved file here as `answers.json`, and change “0 of 55” in this file, the README, the architecture and the specification. A unit test compares the four with the file.

Only a person can do this. Nobody else may fill in the file, also not a tool that writes code.
