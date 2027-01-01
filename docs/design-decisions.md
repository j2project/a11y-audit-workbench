# Design decisions: Accessibility Audit Workbench

Choices about the screens, December 31, 2026. No person has tried them yet, so they can still change. Choices about how it’s built are in the [decision records](adr/README.md).

| # | Decision | Turned down | Why | What it gives up |
|---|---|---|---|---|
| 1 | “Found”, “needs a person” and “not checked” stand side by side in the same size | Findings first, the rest behind a link | What is behind a link doesn’t exist for most people | The first screen looks like more work |
| 2 | No green anywhere until a person has answered | Green for “no findings” | Green ends the search | The tool feels strict |
| 3 | The explanation says who is stopped by the problem, before the rule | The rule’s number first | People repair for people | Experts have to look one line lower |
| 4 | Questions for a person are tasks: “Go through the page with Tab. Can you always see where you are?” | The words of the standard | Somebody without training can do it | Less exact. The link to the criterion is beside it |
| 5 | One sample passes every check and still fails a person | Only a page full of mistakes | It shows in one minute why the second pile exists | It has to be built with care, and explained |
| 6 | The report starts with what wasn’t checked | With the findings | That is the page people cut off least | It’s an unusual first page |
| 7 | The page that looks fine comes first, and its result says how many things are wrong with it | Let the visitor find out alone | Most visitors stay for two minutes. The surprise has to come in the first one | Somebody who likes to search gets a hint too early. What is wrong stays closed until they press |
| 8 | Beside a question stands what the code says: each picture’s text, each link’s address | Only the question | “Does the text say what the picture says?” can’t be answered without seeing both | More to read in one card |
| 9 | “Yes” always means “no problem seen” | The natural answer to each question | One slip of attention would turn an answer around | Some questions had to be turned until they fit |
| 10 | The mark is drawn over the page, not into it | An outline on the element itself | The page stays exactly as it was checked | The tool has to ask the frame where the element is |
| 11 | What no check looked at stands above the results, in sentences | In the closed part “Left out or blocked here” | “Nothing found” is read first. What it doesn’t cover has to be there in the same moment | The top of the screen gets longer for real pages |
| 12 | An exception of the standard stands below the question, as “Doesn’t count” | Put it into the question, or leave it to the link | The question stays short, and nobody reports a logo for its contrast | One more line in the card |
| 13 | The tool asks before an audit with answers has to go | Remove it with a message and Undo | Once it’s gone, an hour of somebody’s work can be gone with it | One more question, from the seventh audit on |
