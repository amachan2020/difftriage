# Contributing to DiffTriage

Thanks for your interest in improving DiffTriage. This guide covers the basics
for getting a change merged.

## Development setup

```bash
npm ci
npm run build
npm test
npm run lint
```

DiffTriage is a monorepo using npm workspaces:

- `packages/core` — scanning engine (rules, scoring, reporters). Start here for
  most changes.
- `packages/cli` — the `difftriage` CLI.
- `packages/github-action` — the GitHub Action entrypoint.

## Adding or changing a rule

1. Add the rule in `packages/core/src/rules/<ruleName>.ts`, implementing the
   `Rule` interface. Emit findings via `makeFinding` (IDs are assigned centrally
   by the scan orchestrator).
2. Register it in `packages/core/src/rules/index.ts` (order matters; it drives
   the pre-sort order of findings).
3. If it introduces config, extend `types.ts`, `config/defaultConfig.ts`, and
   `config/schema.ts`.
4. Add unit tests in `packages/core/src/rules/<ruleName>.test.ts` covering both
   the trigger and non-trigger cases.
5. Document it in `docs/rules.md`.

Every rule must have tests. Secret-related output must be masked and must never
include the raw secret value in any field.

## Testing

- `npm test` runs unit and integration tests via vitest.
- Integration tests build throwaway git repositories; they need `git` on PATH.
- Snapshot tests cover the Markdown reporter. If you intentionally change the
  report format, update snapshots with `npx vitest run -u` and review the diff.

## Before opening a PR

```bash
npm run lint
npm test
npm run build
npm run action:bundle
```

If you changed the GitHub Action source, commit the regenerated
`dist/action/index.js`. CI verifies the committed bundle is up to date.

## Commit and PR guidelines

- Keep PRs focused and reasonably small; DiffTriage itself will thank you.
- Write a clear description: intent, what you tested, and reviewer focus areas.
- Include tests for new behavior.

## Good first issues

Look for issues labeled `good first issue`. Rule additions, new secret patterns,
and documentation improvements are approachable starting points.

## Code of conduct

By participating you agree to abide by the
[Code of Conduct](CODE_OF_CONDUCT.md).
