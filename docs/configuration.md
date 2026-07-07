# Configuration

DiffTriage reads `difftriage.config.yml` from the repository root by default. Pass
`--config <path>` (CLI) or the `config` input (Action) to use a different file.
A partial config is merged over the built-in defaults, so you only need to set
what you want to change. Arrays (like `ignore` or `test_patterns`) are replaced
wholesale rather than merged.

## Full default config

```yaml
risk_threshold: medium

rules:
  large_pr:
    enabled: true
    max_files_changed: 30
    max_lines_changed: 800
  require_tests:
    enabled: true
  dependency_added:
    enabled: true
  risky_dependency_spec:
    enabled: true
  lockfile_missing:
    enabled: true
  secret_candidate:
    enabled: true
  sensitive_file_changed:
    enabled: true
  generated_code_marker:
    enabled: true
  missing_pr_description:
    enabled: true
    min_body_length: 80
  ci_or_security_config_changed:
    enabled: true

paths:
  source_patterns:
    - "src/**"
    - "lib/**"
    - "app/**"
    - "packages/**/src/**"
  test_patterns:
    - "**/*.test.ts"
    - "**/*.spec.ts"
    - "**/*.test.tsx"
    - "**/*.spec.tsx"
    - "**/__tests__/**"
    - "test/**"
    - "tests/**"
  ignore:
    - "docs/**"
    - "*.md"
    - "CHANGELOG.md"
    - "LICENSE"

sensitive_paths:
  - ".github/workflows/**"
  - ".github/actions/**"
  - "Dockerfile"
  - "docker-compose.yml"
  - "infra/**"
  - "terraform/**"
  - "**/auth/**"
  - "**/security/**"
  - "**/*secret*"
  - "**/*token*"
  - "**/*credential*"

dependency_files:
  npm:
    manifest: "package.json"
    lockfiles:
      - "package-lock.json"
      - "npm-shrinkwrap.json"
```

## Fields

- `risk_threshold` — informational default risk gate. The CLI `--fail-on` flag
  and the Action `risk-threshold` input control actual failure behavior.
- `rules.*.enabled` — toggle any rule on or off.
- `rules.large_pr.max_files_changed` / `max_lines_changed` — size thresholds.
- `rules.missing_pr_description.min_body_length` — minimum acceptable PR body
  length.
- `paths.source_patterns` — globs that define "source" for the tests rule.
- `paths.test_patterns` — globs that define "tests".
- `paths.ignore` — globs excluded from all rules (docs, changelog, etc.).
- `sensitive_paths` — globs treated as security/CI/infra sensitive.
- `dependency_files.npm` — manifest and lockfile names for npm.

Glob matching uses `minimatch` with `dot: true`, so dotfiles and dot-directories
(like `.github`) match normally. A pattern like `**/auth/**` matches a directory
named `auth` anywhere in the tree; `**/*secret*` matches any path segment
containing `secret`.

## Scoring

Findings are weighted by severity:

| Severity | Weight |
| -------- | ------ |
| info     | 0      |
| low      | 1      |
| medium   | 3      |
| high     | 7      |
| critical | 12     |

The overall risk level is derived from the total score and the highest single
severity:

- `critical` — any critical finding, or total score >= 18.
- `high` — any high finding, or total score >= 9.
- `medium` — total score >= 4.
- `low` — everything else.

The Markdown report shows at most three findings per rule so a single noisy rule
cannot dominate; the JSON report always contains the full set.
