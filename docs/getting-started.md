# Getting started

DiffTriage is a monorepo with three packages:

- `@amachan2020/difftriage-core` — the scanning engine (rules, scoring, reporters).
- `difftriage` — the CLI.
- `@amachan2020/difftriage-github-action` — the GitHub Action entrypoint.

## Prerequisites

- Node.js >= 20 (the GitHub Action runs on `node20`).
- npm (the repo uses npm workspaces).
- git (DiffTriage reads diffs via the git CLI).

## Install the CLI

```bash
npm install -g difftriage
```

## Run the CLI

```bash
difftriage scan . --base origin/main --head HEAD
```

By default the CLI diffs `origin/main...HEAD`. Point it at any base/head refs:

```bash
difftriage scan . --base main --head feature-branch
```

Write a JSON report to a file:

```bash
difftriage scan . --format json --output difftriage-report.json
```

Gate a script on risk (exits 1 when risk is high or above):

```bash
difftriage scan . --fail-on high
```

## Develop from source

```bash
npm ci
npm run build
```

Run the local built CLI:

```bash
node packages/cli/dist/index.js scan . --base origin/main --head HEAD
```

## Run the tests

```bash
npm test        # unit + integration tests
npm run lint    # eslint
npm run build   # type-check + emit
```

## Try it on a fixture

The repo ships fixtures under `test-fixtures/`. The integration tests build
throwaway git repos to exercise the full pipeline; see
`packages/core/src/scan.integration.test.ts` for a working example of scanning a
real diff.

## Next steps

- [Rules reference](rules.md)
- [Configuration](configuration.md)
- [GitHub Action](github-action.md)
- [Security model](security-model.md)
