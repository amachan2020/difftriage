# difftriage

DiffTriage is a CLI and GitHub Action for scanning pull request diffs and
surfacing review-risk signals such as missing tests, risky dependency changes,
possible secrets, sensitive path changes, generated-code markers, and thin PR
descriptions.

## Install

```bash
npm install -g difftriage
```

## Use

```bash
difftriage scan . --base origin/main --head HEAD
difftriage scan . --format json --output difftriage-report.json
difftriage scan . --fail-on high
```

See the project README for configuration, GitHub Action usage, and the security
model: https://github.com/amachan2020/difftriage
