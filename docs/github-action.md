# GitHub Action

DiffTriage runs as a JavaScript action on `node24`. It reads the `pull_request`
event, scans the diff, writes a JSON report, sets outputs, and creates or
updates a single PR comment.

## Recommended workflow

```yaml
name: DiffTriage

on:
  pull_request:
    types: [opened, synchronize, reopened, edited]

permissions:
  contents: read
  pull-requests: read
  issues: write

jobs:
  difftriage:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
          persist-credentials: false

      - uses: amachan2020/difftriage@v0
        with:
          risk-threshold: high
          comment: true
```

## Why these settings

- `types: [opened, synchronize, reopened, edited]` — the default
  `pull_request` activity covers opened/synchronize/reopened; adding `edited`
  makes DiffTriage rerun when a contributor improves the PR description, which the
  `missing_pr_description` rule cares about.
- `fetch-depth: 0` — DiffTriage diffs against the base branch, so it needs full
  history rather than a shallow clone.
- `permissions` — least privilege. `issues: write` is required to create/update
  the PR comment; PRs share the issue comments API. `contents: read` and
  `pull-requests: read` cover the rest.
- `persist-credentials: false` — DiffTriage never needs the checkout token for
  git operations; dropping it reduces exposure.

## Inputs

| Input            | Default                 | Description                           |
| ---------------- | ----------------------- | ------------------------------------- |
| `config`         | `difftriage.config.yml` | Path to the config file               |
| `risk-threshold` | `high`                  | Risk level that fails the action      |
| `comment`        | `true`                  | Whether to create/update a PR comment |
| `github-token`   | `${{ github.token }}`   | Token used for the PR comment         |

## Outputs

| Output        | Description                                           |
| ------------- | ----------------------------------------------------- |
| `risk`        | Overall risk level (`low`/`medium`/`high`/`critical`) |
| `score`       | Numeric risk score                                    |
| `report-path` | Path to the written `difftriage-report.json`          |

## Comment behavior

DiffTriage posts one managed comment identified by a hidden marker
(`<!-- difftriage-report -->`). On later runs it finds that comment and updates it
in place instead of posting a new one, so the PR is not spammed.

## A note on `pull_request_target`

DiffTriage's recommended workflow uses `pull_request`, not
`pull_request_target`. Privileged triggers that run against untrusted PR content
carry real security risks. DiffTriage never executes project code, but the
workflow examples deliberately avoid `pull_request_target` so you are not
encouraged into a risky pattern. If you need to comment on PRs from forks where
the default token is read-only, prefer a separate, minimal workflow that handles
only comment posting.
