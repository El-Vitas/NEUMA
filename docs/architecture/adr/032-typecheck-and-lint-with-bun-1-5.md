# 032: Type check and lint with `bun check` and `bun lint`

**Status:** Accepted

## Context

Bun 1.5.0 (2026-12-18) ships `bun check`, a TypeScript checker, and `bun lint`, a linter that reads the project's ESLint flat config. Of the roughly 43 seconds `bun run check` took, ESLint was about 85%.

We ran both against the repository on Bun 1.5.0:

| Step | Backend | Portal |
| --- | --- | --- |
| ESLint | 23 s, 2.5 GB | 31 s, 3.3 GB |
| `bun lint` | 0.9 s, 0.5 GB | 6.7 s, 1.5 GB |
| `tsc` 7.0.2 without cache | 1.6 s, 1.3 GB | 1.6 s, 1.3 GB |
| `bun check` without cache | 0.35 s, 0.28 GB | 0.27 s, 0.3 GB |

With stricter options `tsc` and `bun check` reported the same 338 errors on the backend. A file with three deliberate violations, one of them from our own `local/` rule, was flagged identically by ESLint and `bun lint`.

## Decision

`typecheck` runs `bun check --no-script --incremental` and `lint` and `lint:check` run `bun lint --no-script` on the same directories ESLint covered. Bun is raised to 1.5.0 in `packageManager` and in the three Dockerfiles. `--no-script` is needed because both commands otherwise run the package's own script of the same name.

ESLint, `typescript-eslint` and the rest stay installed: `bun lint` loads `eslint.config.mjs`, and the portal's 50 JavaScript-side rules (the Next plugin and ours) still run through it.

## Consequences

- Positive: the check goes from about 43 s to a few seconds, and uses a fraction of the memory.
- Negative: `bun lint` and `bun check` are new and marked as young by Bun; a rule that behaves differently from ESLint would show up as a changed result, so CI keeps failing on any problem.
- Negative: Bun does not ship a language server, so editors keep using TypeScript.
