# 0003: axe-core does the checks

- Status: Accepted
- Date: 2026-12-31
- Decided by: Julian Gutierrez

## Situation
The other repos already use axe-core in their tests.

## Options
| Option | What it gives | What it costs |
|---|---|---|
| axe-core | Known, kept up to date, says “can’t decide” by itself, runs in the browser | About 665 kB, loaded only when an audit starts |
| Our own rules | Everything visible | Years of work by others, thrown away |
| Several engines | More findings | They overlap and contradict, and somebody has to sort that out |

## Decision
axe-core. The part that is new here is what happens with the results.

## What follows
Its version stands on each report. After an update, the findings on the sample pages are compared, and differences go into the changelog.

## When to look again
When a kind of mistake that people meet often isn’t found.
