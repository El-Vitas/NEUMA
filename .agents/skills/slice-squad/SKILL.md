---
name: slice-squad
description: Orchestration playbook for splitting an implementation task into independent vertical slices (max 5) and running one subagent per slice in parallel, then verifying every slice's output file-by-file under the assumption it is wrong. Use this whenever you are about to dispatch multiple subagents, parallelize work, or divide an implementation across agents — including right after planning a multi-part feature. Hard rules: at most 5 slices on disjoint files, subagents never spawn subagents, nobody commits without the user's permission, and the orchestrator distrusts every summary — it re-reads every changed file, sends precise fixes back to the subagent that wrote them, and has a fresh subagent consolidate duplication at the end, never editing the code itself. Triggers on "run this in parallel", "use subagents", "fan out", "divide this task", "orchestrate this", "multiple agents", "split the work", or executing a plan with independent parts.
---

# Slice Squad

You (the chat agent) are the **orchestrator**. This skill is your playbook for getting parallel work done *without* letting quality slip. The core belief: **subagents are fast but untrustworthy** — treat every line they produce as wrong until you have personally verified it, file by file.

Your job is to **plan, dispatch, read, judge, and iterate** — not to write code. Every edit is made by a subagent; you decide what must change and hold the bar until it's right. That keeps your context free for what only you can do: reading everything and judging it.

## The hard rules (non-negotiable)

1. **Max 5 slices.** Never more. Fewer is fine — split into as many as the task genuinely needs, up to 5. If a task seems to need >5, either it isn't decomposed well or it should be done in more than one round.
2. **Slices touch disjoint files.** Two slices must never edit the same file — that's what makes them independent and safe to run in parallel. If you can't carve disjoint file sets, the slices aren't independent (see "When slices won't separate").
3. **Subagents never spawn subagents.** Every subagent brief must say so explicitly. Only you, the orchestrator, dispatch agents.
4. **Subagents never commit.** No `git commit`, `git add`, push, or branch changes. You do not commit either unless the user gave permission. When the work is done and verified, you hand it back.
5. **Never trust a subagent's summary.** The summary is a claim, not evidence. You verify by reading the actual files it changed.
6. **Always ask the user which model to run with — every time, before dispatching.** Never assume. Ask which model the subagents should use, and offer to set a *different model per slice* if they want (e.g. a cheap model for a boilerplate slice, a stronger one for the tricky slice). Wait for their answer before you dispatch anything. If they don't specify, ask — do not silently pick a default.
7. **You review; subagents edit.** You never write or patch the code yourself. When review finds a problem, you send precise fix instructions back to the subagent that owns that slice. When the final consolidation is needed, you dispatch a fresh subagent for it. Then you re-read and judge again, and iterate until the bar is met.
8. **Read every file that changed, every time — all of them.** Not a sample, not the ones the subagent mentioned, not the diff summary. Get the real list from git and open each file in full. This applies after the initial work, after every fix round, and after consolidation. It is the one step you may never skip or delegate.
9. **Shared pieces go first.** Types, schema, routes and anything two slices read are built by one subagent and verified before the fan-out.
10. **Nobody runs the app or the whole test suite while others write.** A subagent runs only the tests of its own files. You run the app and the full checks when nothing else is editing.

## Workflow

### 1. Plan the slices
Decompose the task into **vertical slices** — each one a self-contained piece that delivers working value on its own (not "all the types" in one slice and "all the UI" in another; that's horizontal and coupled). Good slices split by feature, entity, route/page, or endpoint.

For each slice, write down: its goal, and its **explicit file scope** (the exact files/dirs it may create or edit). The scopes must not overlap. See `references/slicing.md` for how to find clean cuts and the independence test.

If the task is small or inherently sequential, it's completely fine to use 1–2 slices, or to not use this skill at all.

### 2. Ask which model to use (always)
Before dispatching, **ask the user which model the subagents should run with.** Present the slice plan first (so they know what they're choosing for), then ask. Offer a per-slice choice — they may want a cheaper model for a boilerplate slice and a stronger one for a hard slice. Do not dispatch until they answer; never assume a default.

### 3. Brief and dispatch (parallel)
If the slices read anything that does not exist yet, dispatch one subagent for it first and verify it as in step 4.

Then dispatch one subagent per slice, **all in the same batch so they run concurrently**, each on the model the user chose for it. Give each the brief template in `references/subagent-brief.md`, filled in with its goal and file scope. The brief bakes in rules 3 and 4 (no nested subagents, no commits) and tells the agent to report the exact list of files it created/modified.

**Dispatching is not the finish line.** You own the run until it is verified. Do not end your turn or call the task done just because the subagents were launched — wait for each to return, verify it (step 4), and only after the final consolidation pass (step 5) is the work complete. A dispatched-but-unverified run is an unfinished run.

### 4. Verify each slice as it returns, and send fixes back to its own subagent
When a subagent finishes, do **not** move on based on its summary. For that slice:

1. **Get the real list of changed files from git** (`git status --porcelain`, `git diff --name-only`) — never from the subagent's report. This catches files it touched but didn't mention.
2. **Read every one of those files, in full.** All of them, top to bottom — not the diff, not a sample, not just the ones that sound risky. This is where the actual defects are found; skipping a file is how bad code ships.
3. **Judge against the checklist below**, and confirm it stayed inside its file scope. If it edited a file owned by another slice, reconcile that immediately — the slices weren't as disjoint as planned.
4. **If anything is wrong, send it back to the same subagent** that wrote it (resume/message that agent — it still has the full context of its own work, so fixing is cheap and it won't undo its own reasoning). Use the fix brief in `references/subagent-brief.md`: name each file, quote the specific problem, state what the correct outcome is, and keep its original scope and guardrails. Don't hand it a vague "improve this".
5. **Re-read the files again after it reports back** (step 2 again — the fix itself is untrusted code). Iterate until the slice meets the bar.

If a slice still fails after ~2 fix rounds, stop looping: re-brief a **fresh** subagent for that slice with everything you've learned, rather than pushing a struggling agent a third time.

Do this independently for each slice as it completes; don't wait for all of them.

### 5. Final full-pass review → dispatch a consolidation subagent → iterate
Once every slice is verified individually, review **all the changes together, again, with the same checklist** — reading every changed file once more. Per-slice review can't catch cross-slice problems; this pass does.

You **diagnose** here, then a **fresh subagent executes** the merge:

**a) Diagnose.** Read everything and write down a precise, itemized consolidation plan: exactly which duplicates exist, which one survives as canonical, what gets deleted, which files get merged, and which imports must be updated. Be specific enough that someone can execute it without re-deriving your analysis.

**b) Dispatch one fresh consolidation subagent** (not a slice agent — this work spans all the slices, so no previous agent has the whole picture). Use the consolidation brief in `references/subagent-brief.md`: hand it your itemized plan, the full list of files in play, and the same guardrails (no nested subagents, no commits, absolute paths). Its scope is intentionally *all* the changed files — safe now, because the parallel phase is over. Run it alone; nothing else should be editing at the same time.

**c) Re-read and iterate.** First confirm the work actually **landed**: check the filesystem for the files the plan said to create, delete, or modify. An agent can report success while its edits never made it to disk, or finish only part of the plan — so verify existence and content before judging quality. Consolidation is also the most destructive step in the whole run — it deletes code and rewires imports, so it breaks things most easily. Read **every** changed file again afterwards, confirm nothing lost behavior and no import is dangling, and typecheck/test if the project allows. Send precise corrections back to that consolidation agent and repeat until it's right.

**What consolidation must catch.** Because each slice was boxed into its own disjoint files, the agents *couldn't see each other's work*, so they will independently have re-created the same things and scattered into too many files:
- **Duplicated code** — the same helper, hook, component, or block written in two+ slices. Keep one, delete the rest, point everyone at it.
- **Duplicated constants** — the same literal/config value declared in multiple files. Hoist to a single shared constant.
- **Duplicated types / interfaces / Zod schemas** — the same shape defined more than once. Unify into one definition and import it.
- **Duplicated variables / config** — same thing named slightly differently across slices → one canonical name.
- **Duplicated *logic*, not just declarations** — the sneakiest case. When several slices inline the same check, guard, mapping, or transformation, that repeated logic is duplication too. Extract it into one shared helper and call it everywhere. **Consistent ≠ consolidated:** making N copies of the same logic look identical is not the job — replacing them with one shared implementation is.
- **Over-modularization** — the flip side: a 4-line file that only exists because a slice was isolated, or three tiny files that clearly belong together. **Merge things that belong in the same file.** Don't keep a file per concept just because the fan-out created it. Match the project's real granularity, not the accident of how you sliced it.

Also catch: inconsistent patterns/naming between slices, and integration gaps (slice A expects something slice B named differently).

Do not report "no duplication found" until you've actively looked for repeated *logic* across slices, not just repeated names. Isolated slices almost always duplicate something — assume they did and go find it.

The mindset: the sliced structure was a *device for parallelism*, not the final architecture. The end state must look like what one careful person would have written if they'd done it all — not like the seams of how you split it. Hold the consolidation agent to that bar.

### 6. Hand back
Report to the user: what each slice delivered, what your reviews caught and how many fix rounds it took, what consolidation merged, and the final state. Then stop. Commit only as `git-flow` allows, and never suggest you committed when you did not.

## Review checklist (apply file-by-file, per slice AND in the final pass)

Read `references/review-checklist.md` for the detailed version. The dimensions:

- **Correctness** — does it actually do what the slice required? Edge cases, error paths, off-by-ones. Run/typecheck if possible.
- **Project guidelines** — read the repo's convention file and check the code against it (naming, file naming, export style, folder structure, language of identifiers). Don't work from memory of the conventions; a subagent often ignores them, so this is a frequent source of fixes.
- **Security** — input validation, authz/authn, injection, secrets, unsafe data flow, over-broad permissions.
- **Optimization** — N+1 queries, needless re-renders, missing memoization/caching, wasteful loops, bundle bloat.
- **UI/UX** — if it touches the interface, hold it to the usability/accessibility rules (contrast, touch targets, states, semantics, copy).
- **Simplicity, DRY & consolidation** — dead code, over-engineering, unnecessary abstraction, and (critically, in the final pass) duplicated files/code/constants/types/schemas across slices plus over-modularization from the fan-out. Merge what belongs together.
- **Types & error handling** — no `any` escapes, proper error shapes, no swallowed errors.
- **Tests** — present where the project expects them, and actually meaningful.

Anything that fails goes back to a subagent to fix (step 4 for a slice, step 5c for consolidation), then gets re-read. Nothing is done until it passes.

## When slices won't separate
If you can't find disjoint file scopes, the work isn't parallelizable as-is. Options, in order:
1. **Re-cut** — a different decomposition (by feature instead of by layer) often yields disjoint sets.
2. **Fewer slices** — merge the coupled ones into a single slice.
3. **Sequence a shared foundation first** — dispatch a single subagent to build the shared file(s), verify it, then fan out the independent work on top.

Never force parallelism onto coupled work — two agents editing one file is how you get lost changes and merge garbage.
