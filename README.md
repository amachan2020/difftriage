# DiffTriage

DiffTriage is a PR risk checker for maintainers working in the AI coding era. It
is a local CLI and a GitHub Action that scans pull request diffs and produces a
practical reviewer-risk report, so you can focus review time on the parts of a
PR that actually carry risk.

DiffTriage does not try to prove that code was written by AI. Instead, it flags
signals that often deserve a closer look: large unexplained diffs, missing
tests, risky dependency changes, possible secrets, sensitive file changes,
generated-code markers, and thin PR descriptions.

## Why it exists

Review throughput has become the bottleneck as more PRs arrive faster. DiffTriage
triages that queue. It reads the diff, git metadata, dependency manifests, and
(in Action mode) the PR text, then reports an overall risk level with concrete
findings and next steps. It never replaces human review; it helps reviewers
focus first.

## What it checks

| Rule                            | What it flags                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------- |
| `large_pr`                      | Diffs above configurable file or line thresholds                                |
| `no_tests_changed`              | Source changed without matching test changes                                    |
| `dependency_added`              | New npm dependencies added to the manifest                                      |
| `risky_dependency_spec`         | New or changed unpinned (`*`, `latest`) or remote (`git`, `http`, `file`) specs |
| `lockfile_missing`              | Dependency changes without a lockfile update                                    |
| `secret_candidate`              | Token-shaped and credential-shaped values (masked in output)                    |
| `sensitive_file_changed`        | Auth, security, CI, infra, and deployment paths                                 |
| `generated_code_marker`         | Files carrying `@generated` / `DO NOT EDIT` markers                             |
| `missing_pr_description`        | Empty or very short PR descriptions (Action mode)                               |
| `ci_or_security_config_changed` | Workflow, CODEOWNERS, Dockerfile, and script changes                            |

See [docs/rules.md](docs/rules.md) for full details on each rule.

## Quick start: CLI

```bash
npm install -g difftriage

# Scan the working repository against origin/main
difftriage scan . --base origin/main --head HEAD

# Machine-readable output
difftriage scan . --format json --output difftriage-report.json

# Fail the command when risk is high or above (useful in scripts)
difftriage scan . --fail-on high
```

Exit codes: `0` scan succeeded and risk is below the `--fail-on` threshold, `1`
risk met or exceeded the threshold, `2` the scan failed (invalid config or
runtime error).

To run from a source checkout instead of npm, use `npm ci`, `npm run build`,
then `node packages/cli/dist/index.js scan .`.

## Quick start: GitHub Action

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

`fetch-depth: 0` gives DiffTriage the full history it needs to diff against the
base branch. The `issues: write` permission is required to post the PR comment,
because pull requests share the issue comments API. See
[docs/github-action.md](docs/github-action.md) for details.

## Example report

```markdown
## DiffTriage PR Risk: Medium

DiffTriage found 4 review signals in this pull request.

### Main reviewer focus

1. Review dependency changes before merge.
2. Ask for test evidence for changed source files.
3. Inspect CI/security-related files carefully.

### Findings

| Severity | Rule                   | File                          | Finding                               |
| -------- | ---------------------- | ----------------------------- | ------------------------------------- |
| Medium   | dependency_added       | package.json                  | New dependency added: axios           |
| Medium   | no_tests_changed       | src/auth.ts                   | Source changed without matching tests |
| High     | secret_candidate       | .env.example                  | Possible secret-like value found      |
| Medium   | sensitive_file_changed | .github/workflows/release.yml | CI workflow changed                   |
```

## Configuration

DiffTriage reads `difftriage.config.yml` from the repository root. Every rule can
be toggled and tuned. See [docs/configuration.md](docs/configuration.md) for the
full schema and defaults.

## Security model

DiffTriage is intentionally minimal in what it touches:

- Does not execute project code.
- Does not install project dependencies.
- Does not run npm scripts.
- Does not send code to external AI providers.
- Does not print raw secrets (evidence is always masked).
- Reads changed files and git metadata only.
- Uses the GitHub token only to create or update one PR comment when enabled.

See [docs/security-model.md](docs/security-model.md).

## Roadmap

- v0.2: SARIF output, GitHub Checks annotations, optional Gitleaks and Semgrep
  adapters, CODEOWNERS-aware hints, per-rule suppression, baseline mode.
- v0.3: language-specific dependency rules (pnpm, yarn, pip, poetry, cargo, go),
  risk trend reporting, repository policy presets.
- v0.4: optional local LLM summary (Ollama / OpenAI-compatible), contributor
  history signals, GitHub App mode.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Security reports go through
[SECURITY.md](SECURITY.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
