# Security Policy

## Reporting a vulnerability

If you discover a security issue in DiffTriage, please report it privately rather
than opening a public issue.

- Use GitHub's private vulnerability reporting ("Report a vulnerability" under
  the repository's Security tab), or
- Contact the maintainers through the address listed on the project's GitHub
  organization page.

Please include:

- A description of the issue and its impact.
- Steps to reproduce, or a proof of concept.
- Affected version or commit.

We aim to acknowledge reports within a few business days and will keep you
updated on remediation progress. Please give us reasonable time to release a fix
before any public disclosure.

## Scope

DiffTriage is designed to minimize its own attack surface. It does not execute
project code, install dependencies, run npm scripts, or transmit code to third
parties. See [docs/security-model.md](docs/security-model.md) for the full
model. Reports that concern these guarantees are especially valuable.

## Supported versions

DiffTriage is pre-1.0. Security fixes target the latest release on the default
branch.
