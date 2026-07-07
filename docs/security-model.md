# Security model

DiffTriage is deliberately narrow in what it touches. This is a core design goal,
not an afterthought: a tool that reviews other people's PRs must not itself
become an attack surface.

## What DiffTriage does

- Reads changed files and git metadata for a diff range.
- Reads dependency manifests (`package.json`) and checks for lockfiles.
- Reads PR title/body when running as a GitHub Action.
- Runs regex and structural checks in-process.
- Writes a JSON report and (optionally) one PR comment.

## What DiffTriage does not do

- Does not execute project code.
- Does not install project dependencies.
- Does not run npm scripts (including lifecycle scripts).
- Does not send code, diffs, or secrets to any external AI provider.
- Does not print raw secrets. Secret evidence is always masked, e.g.
  `OPENAI_API_KEY=sk-****abcd`.
- Does not require write access to repository contents.

## Untrusted input

The diff, file contents, dependency manifests, and PR text are all treated as
untrusted data. DiffTriage only pattern-matches and parses this content; it never
evaluates or executes it. Malformed JSON in a manifest is handled gracefully
(the affected rule simply produces no finding rather than throwing).

## Token usage

The GitHub token is used solely to list and upsert the single DiffTriage PR
comment through the issue comments API. The recommended workflow grants
`issues: write` and keeps everything else read-only, and uses
`persist-credentials: false` so the checkout token is not left on disk for git
operations DiffTriage never performs.

## Privileged triggers

The documented workflows use `pull_request`, not `pull_request_target`.
Processing untrusted PR content under a privileged trigger can expose repository
secrets and write access. DiffTriage avoids recommending that pattern.

## Reporting a vulnerability

See [SECURITY.md](../SECURITY.md) for how to report security issues privately.
