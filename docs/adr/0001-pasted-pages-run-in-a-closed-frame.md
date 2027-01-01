# 0001: Pasted pages run in a closed frame without network

- Status: Accepted
- Date: 2026-12-31
- Decided by: Julian Gutierrez

## Situation
The checks need a real page with layout, not only its code. The page comes from somebody we don’t know.

## Options
| Option | What it gives | What it costs |
|---|---|---|
| A sandboxed frame with its own content policy | Layout and color can be checked, and the page stays locked in | Its own scripts don’t run, and styles and pictures from elsewhere are missing |
| Put the page into the tool after cleaning it | Simple | One mistake in the cleaning, and the page is inside |
| Only the three samples | No danger | Nobody can try their own page |
| A server with a browser in it | Real pages | No server on GitHub Pages, and a server that opens any address is a target |

## Decision
The frame, with `sandbox="allow-scripts"` and nothing else, no connection, and one allowed script, by its full address. Before that, tags that load something, move the page or change its base are taken out and listed. The architecture has the full policy.

## What the first try showed
December 31, 2026, in Chrome, before anything else was built:

- axe-core runs in the closed frame with this policy. On a small page and on a page of 198 kB with 8,700 elements, it gave the same results as on an open page. No rule crashed.
- The frame inherits the policy of the tool’s page. So that policy has to allow the runner, and inline styles.
- A frame without an address isn’t covered by `frame-src 'none'`, but every address it tries to go to is. That became a fourth layer.
- Even a script that does run inside can’t read the tool’s page or its storage. The browser refuses both.

So the decision stands.

## What follows
- Color findings carry a warning when styles were missing.
- Eight hostile pages belong to the tests.
- What the frame can’t show has to be said: an empty page, pages in frames, closed shadow roots.
- The page is read in the tool’s own tab before the frame exists. So it needs limits of its own, and the architecture has them.

## When to look again
When an update of axe-core or of a browser gives other results in the frame than on an open page.
