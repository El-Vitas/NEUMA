# Subagent briefs

Three templates: the **slice brief** (initial work), the **fix brief** (sent back to the same agent after review), and the **consolidation brief** (a fresh agent, after all slices pass). The guardrails are part of every brief — never omit them.

## 1. Slice brief

Fill this in for each slice and pass it as the subagent's prompt.

```
You are implementing ONE vertical slice of a larger task. Work only within your scope.

## Your slice
<goal: what this slice must deliver, concretely>

## File scope (STRICT) — absolute paths
You may create/edit ONLY these files/directories:
<explicit list, as ABSOLUTE paths, of the files and dirs this slice owns>
Do NOT touch any file outside this scope. If you believe you need to edit a file
outside it, STOP and report that instead of editing it.

Any scratch, notes, or report file you need goes here (nowhere else):
<absolute path of the scratch dir, or "don't write any — report in your final message">

## Rules (hard)
- Do NOT spawn subagents. Do all the work yourself.
- Do NOT run git commit, git add, push, or change branches. Do not commit anything.
- Follow the project's conventions (read AGENTS.md and nearby files first): naming,
  file naming, export style, folder structure, language of identifiers.
- Change files with the editing tools, never with scripts.
- Stay inside your file scope. Assume other slices are handling everything else.
- Do NOT start the app or run the whole test suite: others are writing at the same time.
  Run only the tests of your own files.
- Never write anything into the directories you read your instructions or config from.
  Those are inputs, not output targets. Write only to the paths listed above.

## When done, report
- The exact list of files you created or modified (full paths).
- A one-line note per file of what it does.
- Anything you had to assume, and anything you think overlaps with other slices
  (shared constants, types, helpers you created that might be duplicated elsewhere).
```

## 2. Fix brief (back to the same slice agent)

Send this to the agent that wrote the slice — it still holds the context of its own work, so it fixes cheaply and won't undo its own reasoning. Be specific: vague feedback produces vague fixes.

```
I reviewed your slice by reading the files. These issues must be fixed. Your file
scope and all previous rules still apply (no subagents, no commits, absolute paths).

<for each issue:>
- File: <absolute path>[:line]
  Problem: <the specific defect — what is wrong, not "improve this">
  Required outcome: <what correct looks like>

Do not change anything outside these fixes and your original scope. When done, report
the files you touched and, per issue, what you changed.
```

## 3. Consolidation brief (a fresh agent, after all slices pass)

The slices were built in isolation, so they duplicated work and over-fragmented files. This agent's only job is to merge — it needs the whole picture, which no slice agent has.

```
Several independent slices of one task were just implemented in parallel by separate
agents that could not see each other's work. Your job is ONLY to consolidate the
result — not to add features or change behavior.

## Files in play (absolute paths)
<full list of every file the slices created/modified, plus the shared dirs you may touch>

## Consolidation plan (execute exactly this)
<your itemized diagnosis: each duplicate found, which version survives as canonical,
what to delete, which files to merge, which imports to update>

## Rules (hard)
- Behavior must not change. This is a structural cleanup — no new features, no fixes
  beyond what the plan states.
- Do NOT spawn subagents. Do NOT run git commit/add/push or change branches.
- Follow the project's conventions (read its convention file first).
- Update every import/reference you break. Leave nothing dangling.
- Never write into the directories you read your instructions or config from.

## When done, report
- Every file created, modified, or deleted (absolute paths).
- Per plan item: what you merged/deleted and where the canonical version now lives.
- Anything in the plan you could NOT do, and why — do not silently skip an item.
```

## Notes for the orchestrator
- **Always give absolute paths.** A subagent's cwd is the repo root and it does NOT inherit your scratch/temp directory — so a relative path, or no path at all, makes it write inside the repo. Worse, it tends to write *next to whatever it read its instructions from*, which is how stray files land in tooling/config folders. Spell out the absolute destination for both its deliverables and any scratch file, and it obeys.
- Dispatch all slice briefs **in one batch** so they run in parallel.
- The "report" section exists to *speed up your verification* — but it is a claim, not proof. You still read every file yourself (SKILL.md step 4).
- The "overlaps with other slices" note is your early warning for the consolidation pass — but don't rely on it; find duplication yourself in step 5.
- If a subagent reports it needed to edit outside its scope, that means the slices weren't disjoint — reconcile before continuing (re-cut, or have one agent own the shared part).
- **Fixes go back to the agent that wrote the code**, not to you and not to a new agent — it already has the context. Only after ~2 failed rounds do you re-brief a fresh agent for that slice.
- **Consolidation always gets a fresh agent**, because it needs the cross-slice picture no slice agent has. Give it your itemized plan — if you hand it a vague "clean up duplication", it will make copies look consistent instead of actually merging them.
- After *any* subagent reports back — slice, fix, or consolidation — you read all the changed files again. Their fix is untrusted code too.
