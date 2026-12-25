# Formal models

When to add one, and which kind, is in `.agents/skills/formal-models/SKILL.md`. `AGENTS.md` points agents to it.

Two kinds of model, for two kinds of question.

- **TLA+** answers "can some order of events lose data?" It tries every interleaving inside stated bounds. Checked by
  TLC; each model keeps a configuration that must fail, so a passing run means something.
- **Lean 4** answers "does this rule hold for every input?" It proves the property, not just tries many inputs.
  The model also prints the answer for every small case, and the TypeScript tests check the real code against them.

```bash
bun run formal:check     # TLA+ needs Java 11 or newer; Lean needs elan (https://github.com/leanprover/elan)
```

TLC is downloaded to `~/.cache/neuma-formal` on first use; Lean comes from `~/.elan`, each model pinning its version.

| Model | Kind | What it says | Code it mirrors |
|---|---|---|---|
| `restore-vs-live-save` | TLA+ | Restoring a version never erases what it replaced, even if the live save runs in the middle | `PageBlockWriter.restore`, `PageVersionRepository.record` |
| `concurrent-proposal-apply` | TLA+ | Applying two proposals of one page at once never writes one of them away | `PageProposalService.apply`, `PageProposalRepository.holdingPage` |
| `block-permissions` | Lean | A client never edits; the nearest block that declares permissions decides; blocks that declare nothing change nothing | `resolveBlockRole` in `packages/shared/src/block/block.permissions.lib.ts` |

## The Lean model and the code

`block-permissions/Vectors.lean` prints every small case with the role the model gives. The result lives in
`packages/shared/tests/block/block.permissions.lean-vectors.json` and `block.permissions.lean-vectors.test.ts` checks
`resolveBlockRole` against it. When the model changes, regenerate the file:

```bash
cd formal/block-permissions && lake exe vectors > ../../packages/shared/tests/block/block.permissions.lean-vectors.json
```

`run-lean.sh` fails if a proof does not build, if a theorem rests on an axiom beyond Lean's standard ones, or if the
file is out of date. Changing the model so a property stops being true fails the build: that is the point.

## How a TLA+ model is laid out

- `<Name>.tla` is the model. Its header says which code it mirrors.
- `MC_pass.cfg` is the fixed behaviour: TLC must finish with no error.
- `MC_must_fail_without_fix.cfg` turns the fix off: TLC must find the bug. If it stops finding it, the model no longer
  describes the problem and the passing run proves nothing.
- `MC_must_fail_sanity.cfg` asks for something that cannot hold (the restore never finishes): TLC must find a run where
  it does, so the properties are not passing only because nothing ever happens.

## What a pass means

TLC explores every order of events inside the bounds of the configuration (three contents, at most three edits, at
most eight versions). A pass means no counterexample inside those bounds, not that the code is correct. A model
describes the code at a chosen level: when the code changes in a way the model does not show, change the model with it.
