# Contributing

## Set up

You need Node 22 or newer. `.nvmrc` names the version the checks use.

```console
npm install
npm run dev
npm run check
```

`npm run check` runs what GitHub runs: formatting, types, lint, unit tests with coverage, the build and the browser tests. The browser tests use the Chrome on your computer.

## Where things go

- **The rules live in `src/domain.ts`**, with nothing from React in it. If a rule changes, change it there and in the [technical specification](docs/technical-specification.md).
- **A pasted page isn’t trusted.** `src/audit/frame.ts` closes it in, and `src/audit/runner.ts` is the only script in there. It’s built into a file of its own. If you change either, run `e2e/hostile.spec.ts`, and read the [threat model](docs/threat-model.md) first.
- **A new version of axe-core** can find other things. Compare the findings on the samples with `src/samples.ts`, and write differences into the changelog.
- **`src/system` is a copy.** It comes from [Healthcare AI Components](https://github.com/j2project/healthcare-ai-components). Change the part there, release it, and copy it here with that repo’s `scripts/sync-system.mjs`. The same goes for the files listed in `src/system/SYSTEM.json`.
- `index.html` and the files in `public` are made by a script in the same repo.
- [Design decisions](docs/design-decisions.md) says why things are the way they are. Read it before you change how something behaves.

## Pull requests

- One purpose for each. Formatting never travels with a change in behavior.
- A fault that is fixed has a test that fails without the fix.
- An exception to a lint rule names one rule, sits on one line and says why.
- Use made-up people and records only.
