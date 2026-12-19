---
name: formal-models
description: Use when a change touches code where the order of events can lose data (concurrent writes, saves, restores, sessions, the live channel, moves) or a rule that must hold for every input (permissions, tree shape, ids). Says when to write or update a TLA+ or Lean model in formal/, when a property test is enough, and how to check it.
metadata:
  version: '1.0'
  scope: [general]
  auto_invoke: 'When changing versions, saves, restores, the live channel, page moves, sessions or tokens, or the block permission rules; when fixing a race or a lost update; when asked about formal verification, TLA+ or Lean'
---

# Formal models: when to add one

Pick the lightest tool that can answer the question.

| The question | Tool | Where |
|---|---|---|
| Does this pure function keep a rule for many inputs? | Property test (`fast-check`) | `tests/` next to the other tests, `*.properties.test.ts` or `*.properties.spec.ts` |
| Can some order of events lose or duplicate data? | TLA+ model | `formal/<name>/` |
| Must this rule hold for every input, not only the ones tried? | Lean model | `formal/<name>/`, vectors in `packages/shared/tests/` |
| Does the feature work end to end? | The `verify` skill | the running app |

A property test is the first step. Reach for TLA+ or Lean when a property test cannot see the problem (it needs two
actors interleaving) or cannot settle it (it needs a proof for all inputs).

## Write a TLA+ model when

- Two things can run at the same time on the same data: a restore and the live save, two moves, two tabs refreshing
  one session, a save while the page is trashed, two writers of one block.
- A multi-step operation can be interrupted by another one between its steps.
- A bug was a race, a lost update or a stale read. The model of the fix is the regression test: it must find the bug
  with the fix off.

Today's models and the code they mirror are listed in `formal/README.md`.

## Write a Lean model when

- A rule is small, pure and security-relevant, and "for every input" matters: permission resolution, access tokens,
  tree rules (no cycles), id derivation.
- Today: `formal/block-permissions` mirrors `resolveBlockRole`.

## How to do it

1. Read `formal/README.md` and the existing model closest to the problem. Copy its layout.
2. **TLA+:** state in the header which code the model mirrors. Write the property first. Keep three configurations:
   `MC_pass.cfg` (the fixed behaviour passes), `MC_must_fail_without_fix.cfg` (the fix off finds the bug) and
   `MC_must_fail_sanity.cfg` (the interesting state is reachable). A model that cannot fail proves nothing.
3. **Lean:** mirror the function, state the theorems, add them to `Audit.lean`, make `Vectors.lean` print the cases and
   write a TypeScript test that compares the real function with them. No `sorry`, no axioms beyond the standard ones.
4. Run `bun run formal:check`. Both must pass; CI runs it.
5. When you change the code a model mirrors, change the model with it. A model that no longer describes the code is
   worse than none, because it passes.

## What a pass means

A pass is "no counterexample inside these bounds" for TLA+, and a proof for Lean, of the model and not of the code. The
distance between model and code is where bugs hide: say what the model leaves out in its header.
