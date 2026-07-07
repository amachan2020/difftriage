# @amachan2020/difftriage-github-action

GitHub Action entrypoint for DiffTriage.

The action scans pull request diffs, writes a JSON report, sets risk outputs,
and can create or update one managed PR comment.

Most users should consume the repository action directly:

```yaml
- uses: amachan2020/difftriage@v0
  with:
    risk-threshold: high
    comment: true
```

See the project README for the full workflow example and security model:
https://github.com/amachan2020/difftriage
